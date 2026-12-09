import json
from unittest.mock import patch

from django.test import Client, SimpleTestCase

from .risk import classify_weather, score_route
from .services import sample_line


class WeatherRiskTests(SimpleTestCase):
    def test_wind_thresholds(self):
        self.assertEqual(classify_weather(24.9, 0, 0, 0), "Low")
        self.assertEqual(classify_weather(25, 0, 0, 0), "Moderate")
        self.assertEqual(classify_weather(35, 0, 0, 0), "High")
        self.assertEqual(classify_weather(45, 0, 0, 0), "Severe")
        self.assertEqual(classify_weather(55, 0, 0, 0), "No Travel")

    def test_load_wind_rules(self):
        self.assertEqual(classify_weather(45, 0, 0, 30000), "Severe")
        self.assertEqual(classify_weather(45, 0, 0, 30001), "No Travel")
        self.assertEqual(classify_weather(35, 0, 0, 40000), "High")
        self.assertEqual(classify_weather(35, 0, 0, 40001), "Severe")

    def test_precipitation_thresholds(self):
        self.assertEqual(classify_weather(0, 0.1, 0, 0), "Moderate")
        self.assertEqual(classify_weather(0, 0.5, 0, 0), "Severe")
        self.assertEqual(classify_weather(0, 1.01, 0, 0), "No Travel")
        self.assertEqual(classify_weather(0, 0, 3.01, 0), "No Travel")

    def test_route_score_weights_miles(self):
        result = score_route([
            {"segment_miles": 10, "risk": "Severe"},
            {"segment_miles": 30, "risk": "Low"},
        ], 3600)
        self.assertEqual(result["severe_miles"], 10)
        self.assertEqual(result["average_risk"], 0.75)

    def test_checkpoint_samples_cover_route_distance(self):
        samples = sample_line([[0, 0], [1, 0]], 25)
        self.assertEqual(samples[0]["distance_miles"], 0)
        self.assertGreaterEqual(len(samples), 3)
        self.assertAlmostEqual(sum(point["segment_miles"] for point in samples), samples[-1]["distance_miles"], places=1)


class RoutePlanningApiTests(SimpleTestCase):
    @patch("routing.views.build_checkpoint_weather")
    @patch("routing.views.route_alternatives")
    @patch("routing.views.geocode")
    def test_recommendation_uses_risk_priority_before_duration(self, geocode, route_alternatives, build_weather):
        geocode.side_effect = [
            {"lat": 39.7, "lon": -105.0, "label": "Denver"},
            {"lat": 38.8, "lon": -104.8, "label": "Colorado Springs"},
        ]
        route_alternatives.return_value = [
            {"geometry": {"coordinates": [[-105.0, 39.7], [-104.8, 38.8]]}, "duration": 1000, "distance": 10000},
            {"geometry": {"coordinates": [[-105.0, 39.7], [-104.8, 38.8]]}, "duration": 2000, "distance": 11000},
            {"geometry": {"coordinates": [[-105.0, 39.7], [-104.8, 38.8]]}, "duration": 3000, "distance": 12000},
        ]
        build_weather.side_effect = [
            [{"lat": 39.7, "lon": -105.0, "distance_miles": 0, "segment_miles": 10, "eta": "2026-12-10T08:00:00+00:00", "wind_mph": 0, "rain_in_hr": 0, "snow_in_hr": 0, "temperature_f": 40, "risk": "Severe"}],
            [{"lat": 39.7, "lon": -105.0, "distance_miles": 0, "segment_miles": 10, "eta": "2026-12-10T08:00:00+00:00", "wind_mph": 0, "rain_in_hr": 0, "snow_in_hr": 0, "temperature_f": 40, "risk": "High"}],
            [{"lat": 39.7, "lon": -105.0, "distance_miles": 0, "segment_miles": 10, "eta": "2026-12-10T08:00:00+00:00", "wind_mph": 0, "rain_in_hr": 0, "snow_in_hr": 0, "temperature_f": 40, "risk": "Low"}],
        ]

        response = Client().post("/api/routes/", data=json.dumps({
            "origin": "Denver",
            "destination": "Colorado Springs",
            "departure": "2026-12-10T08:00:00Z",
            "load_lbs": 35000,
            "spacing_miles": 10,
        }), content_type="application/json")

        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["recommended_route_id"], 3)
        self.assertEqual([route["id"] for route in result["routes"]], [3, 2, 1])
        self.assertEqual(result["routes"][0]["color"], "#5672d8")