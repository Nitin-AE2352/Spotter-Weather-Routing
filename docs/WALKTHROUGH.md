# Loom Walkthrough Outline (6-7 minutes)

## 0:00-0:45 — Problem and setup

Introduce the route-planning console. Enter an origin, destination, local departure time, and truck load. Point out the 10-, 25-, and 50-mile checkpoint spacing options.

## 0:45-2:00 — Route generation

Submit the Denver-to-Colorado-Springs example. Explain that Nominatim geocodes locations and OSRM returns road geometry and travel times. Show all returned routes and note that the planner requests up to three; when OSRM has fewer native alternatives, the API requests waypoint alternatives. Point out the live route count if a public provider cannot produce three distinct paths.

## 2:00-3:30 — Recommendation and risk model

Show severe miles, high miles, weighted average risk, and duration. Describe the exact lexicographic recommendation order. Change load weight and re-analyze to demonstrate the 30,000- and 40,000-pound wind adjustments; mention that 55 mph always produces No Travel.

## 3:30-4:45 — Map and checkpoints

Select each route and show the route geometry and risk-colored checkpoints. Toggle alternate routes and the selected-route weather overlay. Open a checkpoint popup and review arrival time, wind, rain, snow, and risk. Compare it with the checkpoint table.

## 4:45-5:45 — Forecast exploration

Move the slider from departure to a later offset, such as +5 hours. Show the checkpoint ETAs and hourly weather update along the selected corridor. Explain that the ranked recommendation remains based on the entered departure forecast.

## 5:45-6:30 — Architecture and caveats

Summarize React/Leaflet, Django, OSRM, OpenStreetMap Nominatim, and Open-Meteo. Mention that the public services are rate-limited demonstration endpoints and should be replaced with production-backed providers before deployment.
