# Spotter Route

Weather-aware truck route planning with a React/Leaflet frontend and Django API. A trip is geocoded, up to three driving alternatives are requested, checkpoint forecasts are sampled at the estimated arrival time, and routes are ranked by severe miles, high-risk miles, weighted average risk, then duration.

## Run locally

Start the backend from PowerShell:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py test routing
python manage.py runserver
```

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). Set `VITE_API_URL` in the frontend environment to change the API base; the default is `http://127.0.0.1:8000/api`.

## Data sources

- Geocoding: OpenStreetMap Nominatim
- Driving alternatives and geometry: public OSRM demo service
- Hourly checkpoint conditions: Open-Meteo
- Basemap: OpenStreetMap tiles

The app does not require API keys for a local demonstration, but the public services have usage limits and no uptime guarantees. For production hosting, use provider accounts or self-hosted services, set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `VITE_API_URL`, and follow each provider's attribution and usage policies. The forecast provider's hourly horizon may limit useful trip departure dates.

## Risk model

At each checkpoint, the worst applicable wind, rain, snow, and load-adjusted wind classification is used. Snowfall from Open-Meteo is converted from centimeters to inches per hour before classification. Route exposure is weighted by checkpoint segment miles; “No Travel” miles count with severe miles for the first recommendation criterion. Forecast slider changes reevaluate weather along the selected corridor at an offset of 0–48 hours. The ranked recommendation remains based on the entered departure time.

## API

- `POST /api/routes/`: `origin`, `destination`, ISO `departure`, `load_lbs`, and `spacing_miles` (10, 25, or 50)
- `POST /api/weather/`: a route's `checkpoints`, `departure`, `load_lbs`, `duration_seconds`, and `offset_hours` (0–48)

## Deployment and walkthrough

The repository includes the application and local setup, but does not include deployment credentials, a hosted URL, or a Loom recording. Deploy the Django API and static frontend to your preferred hosts, then record the trip setup, route comparison, map/heatmap, checkpoint ETAs, load threshold behavior, and forecast slider in the walkthrough.