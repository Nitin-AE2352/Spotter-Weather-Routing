import json
from datetime import datetime

from django.http import JsonResponse
from django.views.decorators.http import require_POST

from .risk import RISK_RANK, score_route
from .services import ServiceError, build_checkpoint_weather, geocode, route_alternatives, sample_line


def _body(request):
    try:
        return json.loads(request.body or b"{}")
    except json.JSONDecodeError as error:
        raise ValueError("Request body must be valid JSON.") from error


def _parse_datetime(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


@require_POST
def plan_routes(request):
    try:
        body = _body(request)
        origin_text = str(body.get("origin", "")).strip()
        destination_text = str(body.get("destination", "")).strip()
        if not origin_text or not destination_text:
            raise ValueError("Origin and destination are required.")
        departure = _parse_datetime(body["departure"])
        load_lbs = float(body["load_lbs"])
        spacing = int(body.get("spacing_miles", 25))
        if load_lbs < 0 or spacing not in (10, 25, 50):
            raise ValueError("Load must be non-negative and sampling must be 10, 25, or 50 miles.")

        origin = geocode(origin_text)
        destination = geocode(destination_text)
        raw_routes = route_alternatives(origin, destination)
        routes = []
        for index, raw in enumerate(raw_routes):
            samples = sample_line(raw["geometry"]["coordinates"], spacing)
            checkpoints = build_checkpoint_weather(samples, departure, raw["duration"], load_lbs)
            metrics = score_route(checkpoints, raw["duration"])
            routes.append({
                "id": index + 1,
                "name": f"Route {chr(65 + index)}",
                "title": ["Fastest option", "Alternate option", "Waypoint alternate"][min(index, 2)],
                "color": ["#e56b4a", "#178c83", "#5672d8"][index % 3],
                "distance_miles": round(raw["distance"] / 1609.344, 1),
                "duration_seconds": int(raw["duration"]),
                "coordinates": raw["geometry"]["coordinates"],
                "checkpoints": checkpoints,
                **metrics,
            })

        routes.sort(key=lambda route: (route["severe_miles"], route["high_miles"], route["average_risk"], route["duration_seconds"]))
        recommendation = routes[0]["id"]
        for route in routes:
            route["recommended"] = route["id"] == recommendation
            route["risk"] = max((checkpoint["risk"] for checkpoint in route["checkpoints"]), key=RISK_RANK.get)
        return JsonResponse({
            "origin": origin,
            "destination": destination,
            "departure": departure.isoformat(),
            "load_lbs": load_lbs,
            "spacing_miles": spacing,
            "routes": routes,
            "recommended_route_id": recommendation,
            "route_count": len(routes),
            "message": "Three alternatives were not available." if len(routes) < 3 else None,
        })
    except (ValueError, KeyError, TypeError) as error:
        return JsonResponse({"error": str(error) or "Invalid route request."}, status=400)
    except ServiceError as error:
        return JsonResponse({"error": str(error)}, status=502)


@require_POST
def sample_weather(request):
    try:
        body = _body(request)
        departure = _parse_datetime(body["departure"])
        load_lbs = float(body["load_lbs"])
        duration_seconds = int(body["duration_seconds"])
        offset_hours = int(body.get("offset_hours", 0))
        if not 0 <= offset_hours <= 48:
            raise ValueError("Forecast offset must be between 0 and 48 hours.")
        checkpoints = body.get("checkpoints", [])
        samples = [{"lat": float(point["lat"]), "lon": float(point["lon"]), "distance_miles": float(point["distance_miles"]), "segment_miles": float(point["segment_miles"])} for point in checkpoints]
        return JsonResponse({"checkpoints": build_checkpoint_weather(samples, departure, duration_seconds, load_lbs, offset_hours)})
    except (ValueError, KeyError, TypeError) as error:
        return JsonResponse({"error": str(error) or "Invalid weather request."}, status=400)
    except ServiceError as error:
        return JsonResponse({"error": str(error)}, status=502)