# 🌦️ Spotter Weather Routing

### Weather-Aware Truck Route Optimization

A full-stack weather-aware truck routing platform built with React, Django, and Python. It analyzes road routes, evaluates forecast conditions at estimated arrival times, and ranks alternatives using weather-related driving risk.

## 🚀 Features

- Geocoding of origin and destination
- Up to three alternative driving routes
- Weather forecast sampling at route checkpoints
- Load-aware risk classification
- Route ranking based on severe miles, high-risk miles, average risk, and duration
- Interactive Leaflet map with route visualization
- Checkpoint weather and estimated arrival times
- Forecast slider supporting 0–48-hour offsets
- Route comparison and risk analysis

## 🛠️ Tech Stack

**Frontend**
- React.js
- JavaScript
- Leaflet
- Vite

**Backend**
- Python
- Django
- REST API

**External Services**
- Open-Meteo Weather API
- OSRM Routing API
- OpenStreetMap Nominatim
- OpenStreetMap Tiles

## 📂 Project Structure

```text
Spotter-Weather-Routing/
├── backend/
│   ├── config/
│   ├── routing/
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   └── package.json
├── docs/
│   └── WALKTHROUGH.md
├── .gitignore
└── README.md
```

## ⚙️ Run Locally

### Backend

```bash
cd backend
python -m venv .venv
```

Windows Git Bash:

```bash
source .venv/Scripts/activate
```

Install dependencies and start Django:

```bash
pip install -r requirements.txt
python manage.py test routing
python manage.py runserver
```

Backend runs by default at `http://127.0.0.1:8000/`.

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL, usually `http://localhost:5173`.

Set `VITE_API_URL` if you need to configure a different backend API base URL.

## 🌍 Data Sources

- **Nominatim:** Geocoding
- **OSRM:** Driving routes and route geometry
- **Open-Meteo:** Weather forecasts
- **OpenStreetMap:** Map tiles

Public services may impose usage limits and availability restrictions.

## 📊 Risk Analysis

Weather conditions are evaluated at route checkpoints using estimated arrival times. Risk assessment considers wind, rainfall, snowfall, and truck load.

Routes are ranked using:
1. Severe and no-travel exposure
2. High-risk exposure
3. Average risk
4. Estimated travel duration

The forecast offset allows users to inspect changing weather conditions along the selected route.

## 🔌 API Endpoints

### `POST /api/routes/`

Generates and evaluates route alternatives.

### `POST /api/weather/`

Reevaluates checkpoint weather for a route and forecast offset.

## 🧪 Testing

Run backend tests:

```bash
cd backend
python manage.py test routing
```

Build frontend:

```bash
cd frontend
npm run build
```

## 🚀 Deployment

For production deployment, configure environment variables including:

- `DJANGO_SECRET_KEY`
- `DJANGO_DEBUG`
- `DJANGO_ALLOWED_HOSTS`
- `CORS_ALLOWED_ORIGINS`
- `VITE_API_URL`

Use appropriate hosted services and follow external API usage and attribution requirements.

## 👨‍💻 Author

**Nitin Tripathi**

Weather-aware logistics routing project built with React and Django.