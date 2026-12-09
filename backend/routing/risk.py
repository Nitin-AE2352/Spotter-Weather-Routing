RISK_RANK = {"Low": 0, "Moderate": 1, "High": 2, "Severe": 3, "No Travel": 4}


def classify_weather(wind_mph, rain_in_hr, snow_in_hr, load_lbs):
    """Return the worst applicable condition, including truck load adjustments."""
    risks = ["Low"]

    if wind_mph >= 55:
        risks.append("No Travel")
    elif wind_mph >= 45 and load_lbs > 30000:
        risks.append("No Travel")
    elif wind_mph >= 45:
        risks.append("Severe")
    elif wind_mph >= 35 and load_lbs > 40000:
        risks.append("Severe")
    elif wind_mph >= 35:
        risks.append("High")
    elif wind_mph >= 25:
        risks.append("Moderate")

    if rain_in_hr > 1.0:
        risks.append("No Travel")
    elif rain_in_hr >= 0.5:
        risks.append("Severe")
    elif rain_in_hr >= 0.25:
        risks.append("High")
    elif rain_in_hr >= 0.1:
        risks.append("Moderate")

    if snow_in_hr > 3.0:
        risks.append("No Travel")
    elif snow_in_hr >= 2.0:
        risks.append("Severe")
    elif snow_in_hr >= 1.0:
        risks.append("High")
    elif snow_in_hr >= 0.5:
        risks.append("Moderate")

    return max(risks, key=RISK_RANK.get)


def score_route(checkpoints, duration_seconds):
    """Summarize risk in miles so routes of different lengths compare fairly."""
    severe_miles = 0.0
    high_miles = 0.0
    weighted_risk = 0.0
    scored_miles = 0.0

    for checkpoint in checkpoints:
        miles = checkpoint["segment_miles"]
        rank = RISK_RANK[checkpoint["risk"]]
        scored_miles += miles
        weighted_risk += rank * miles
        if checkpoint["risk"] in ("Severe", "No Travel"):
            severe_miles += miles
        elif checkpoint["risk"] == "High":
            high_miles += miles

    return {
        "severe_miles": round(severe_miles, 1),
        "high_miles": round(high_miles, 1),
        "average_risk": round(weighted_risk / scored_miles if scored_miles else 0, 2),
        "duration_seconds": duration_seconds,
    }