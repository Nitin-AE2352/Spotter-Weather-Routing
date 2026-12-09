from datetime import datetime, timedelta, timezone
from math import asin, cos, radians, sin, sqrt

import requests


SESSION = requests.Session()
SESSION.headers.update({"User-Agent": "SpotterWeatherRouting/1.0 (route planning demo)"})
REQUEST_TIMEOUT = 20


class ServiceError(Exception):
    pass


def _get_json(url, params=None):
    try:
        response = SESSION.get(url, params=params, timeout=REQUEST_TIMEOUT)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as error:
        raise ServiceError(f"A route or weather service is unavailable: {error}") from error


def geocode(place):
    results = _get_json("https://nominatim.openstreetmap.org/search", {"q": place, "format": "jsonv2", "limit": 1})
    if not results:
        raise ServiceError(f"Could not find '{place}'. Try a city, state, or full address.")
    result = results[0]
    return {"lat": float(result["lat"]), "lon": float(result["lon"]), "label": result.get("display_name", place)}


def distance_miles(first, second):
    lat1, lon1 = first
    lat2, lon2 = second
    d_lat, d_lon = radians(lat2 - lat1), radians(lon2 - lon1)
    value = sin(d_lat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(d_lon / 2) ** 2
    return 3958.8 * 2 * asin(sqrt(value))


def route_alternatives(origin, destination):
    start = f"{origin['lon']},{origin['lat']}"
    end = f"{destination['lon']},{destination['lat']}"
    data = _get_json(
        f"https://router.project-osrm.org/route/v1/driving/{start};{end}",
        {"alternatives": "3", "overview": "full", "geometries": "geojson", "steps": "false"},
    )
    if data.get("code") != "Ok" or not data.get("routes"):
        raise ServiceError("The routing service could not find a drivable route between these places.")
    routes = data["routes"][:3]
    if len(routes) < 3:
        routes.extend(_waypoint_alternatives(origin, destination, routes))
    return routes[:3]


def _waypoint_alternatives(origin, destination, existing_routes):
    lat1, lon1 = origin["lat"], origin["lon"]
    lat2, lon2 = destination["lat"], destination["lon"]
    start = f"{lon1},{lat1}"
    end = f"{lon2},{lat2}"
    mid_lat = (lat1 + lat2) / 2
    east_west = (lon2 - lon1) * cos(radians(mid_lat))
    north_south = lat2 - lat1
    magnitude = sqrt(east_west ** 2 + north_south ** 2)
    if magnitude == 0:
        return []

    offset_miles = min(35, max(8, distance_miles((lat1, lon1), (lat2, lon2)) * 0.12))
    offset_lat = (east_west / magnitude) * offset_miles / 69
    offset_lon = (-north_south / magnitude) * offset_miles / (69 * max(cos(radians(mid_lat)), 0.2))
    route_signatures = {
        tuple((round(point[0], 3), round(point[1], 3)) for point in route["geometry"]["coordinates"][::max(1, len(route["geometry"]["coordinates"]) // 20)])
        for route in existing_routes
    }
    alternatives = []

    for sign in (-1, 1):
        via_lat = (lat1 + lat2) / 2 + sign * offset_lat
        via_lon = (lon1 + lon2) / 2 + sign * offset_lon
        try:
            nearest = _get_json(f"https://router.project-osrm.org/nearest/v1/driving/{via_lon},{via_lat}", {"number": 1})
            if nearest.get("code") != "Ok" or not nearest.get("waypoints"):
                continue
            snapped_lon, snapped_lat = nearest["waypoints"][0]["location"]
            route_data = _get_json(
                f"https://router.project-osrm.org/route/v1/driving/{start};{snapped_lon},{snapped_lat};{end}",
                {"overview": "full", "geometries": "geojson", "steps": "false"},
            )
            if route_data.get("code") != "Ok" or not route_data.get("routes"):
                continue
            route = route_data["routes"][0]
            coordinates = route["geometry"]["coordinates"]
            signature = tuple((round(point[0], 3), round(point[1], 3)) for point in coordinates[::max(1, len(coordinates) // 20)])
            if signature not in route_signatures:
                alternatives.append(route)
                route_signatures.add(signature)
        except ServiceError:
            continue
    return alternatives


def sample_line(coordinates, spacing_miles):
    points = [(point[1], point[0]) for point in coordinates]
    if len(points) < 2:
        return []
    samples = [{"lat": points[0][0], "lon": points[0][1], "distance_miles": 0.0}]
    traversed = 0.0
    next_sample = spacing_miles
    for start, end in zip(points, points[1:]):
        segment = distance_miles(start, end)
        while traversed + segment >= next_sample:
            ratio = (next_sample - traversed) / segment if segment else 0
            samples.append({
                "lat": start[0] + (end[0] - start[0]) * ratio,
                "lon": start[1] + (end[1] - start[1]) * ratio,
                "distance_miles": round(next_sample, 2),
            })
            next_sample += spacing_miles
        traversed += segment
    if samples[-1]["distance_miles"] != round(traversed, 2):
        samples.append({"lat": points[-1][0], "lon": points[-1][1], "distance_miles": round(traversed, 2)})
    for index, sample in enumerate(samples[:-1]):
        sample["segment_miles"] = round(samples[index + 1]["distance_miles"] - sample["distance_miles"], 2)
    samples[-1]["segment_miles"] = 0.0
    return samples


def _weather_locations(samples, departure, duration_seconds, load_lbs, offset_hours=0):
    if not samples:
        return []
    forecast_start = departure + timedelta(hours=offset_hours)
    params = {
        "latitude": ",".join(f"{point['lat']:.4f}" for point in samples),
        "longitude": ",".join(f"{point['lon']:.4f}" for point in samples),
        "hourly": "wind_speed_10m,precipitation,rain,snowfall,temperature_2m",
        "wind_speed_unit": "mph",
        "precipitation_unit": "inch",
        "timezone": "UTC",
        "forecast_days": 16,
    }
    locations = []
    for start in range(0, len(samples), 100):
        batch = samples[start:start + 100]
        batch_params = {
            **params,
            "latitude": ",".join(f"{point['lat']:.4f}" for point in batch),
            "longitude": ",".join(f"{point['lon']:.4f}" for point in batch),
        }
        data = _get_json("https://api.open-meteo.com/v1/forecast", batch_params)
        batch_locations = data if isinstance(data, list) else [data]
        if len(batch_locations) != len(batch):
            raise ServiceError("Weather service returned an incomplete set of checkpoint forecasts.")
        locations.extend(batch_locations)

    results = []
    for sample, location in zip(samples, locations):
        hourly = location.get("hourly", {})
        times = hourly.get("time", [])
        if not times:
            raise ServiceError("Weather service returned no hourly forecast for a route checkpoint.")
        eta = forecast_start + timedelta(seconds=duration_seconds * sample["distance_miles"] / max(samples[-1]["distance_miles"], 1))
        target = eta.replace(tzinfo=timezone.utc) if eta.tzinfo is None else eta.astimezone(timezone.utc)
        time_index = min(range(len(times)), key=lambda index: abs(datetime.fromisoformat(times[index]).replace(tzinfo=timezone.utc) - target))
        wind = float(hourly["wind_speed_10m"][time_index] or 0)
        rain = float(hourly.get("rain", hourly["precipitation"])[time_index] or 0)
        snow = float(hourly["snowfall"][time_index] or 0) / 2.54
        temperature = float(hourly["temperature_2m"][time_index] or 0)
        results.append({
            **sample,
            "eta": target.isoformat(),
            "wind_mph": round(wind, 1),
            "rain_in_hr": round(rain, 2),
            "snow_in_hr": round(snow, 2),
            "temperature_f": round(temperature * 9 / 5 + 32, 1),
            "risk": classify_weather(wind, rain, snow, load_lbs),
        })
    return results


def classify_weather(wind, rain, snow, load_lbs):
    from .risk import classify_weather as classify

    return classify(wind, rain, snow, load_lbs)


def build_checkpoint_weather(samples, departure, duration_seconds, load_lbs, offset_hours=0):
    return _weather_locations(samples, departure, duration_seconds, load_lbs, offset_hours)