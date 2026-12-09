import { useEffect, useState } from "react";
import {
  AlertTriangle, ArrowDownUp, ArrowRight, Bell, Check, ChevronDown, Clock3,
  CloudRain, Crosshair, Gauge, Layers3, LoaderCircle, MapPin, Menu, Navigation,
  Route as RouteIcon, Search, ShieldCheck, Snowflake, Truck, Wind, X
} from "lucide-react";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";
const RISK_ORDER = { Low: 0, Moderate: 1, High: 2, Severe: 3, "No Travel": 4 };
const EMPTY_CHECKPOINTS = [];

function riskClass(risk = "Low") {
  return risk.toLowerCase().replace(" ", "-");
}

function riskColor(risk) {
  return ({ Low: "#168a71", Moderate: "#d2a33a", High: "#e77e42", Severe: "#cf5149", "No Travel": "#762e38" })[risk] || "#168a71";
}

function formatDuration(seconds = 0) {
  const totalMinutes = Math.round(seconds / 60);
  return `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;
}

function formatTime(value) {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function MapBounds({ route }) {
  const map = useMap();
  useEffect(() => {
    if (route?.coordinates?.length) map.fitBounds(route.coordinates.map(([lon, lat]) => [lat, lon]), { padding: [34, 34], maxZoom: 9 });
  }, [map, route]);
  return null;
}

function Sidebar({ open, onClose }) {
  return <>
    {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={onClose} />}
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Navigation size={19} /></div><div><strong>spotter<span> / </span>route</strong><small>FLEET WEATHER INTELLIGENCE</small></div><button className="icon-button sidebar-close" onClick={onClose} aria-label="Close navigation"><X size={17} /></button></div>
      <div className="workspace-switch"><span className="workspace-avatar">SL</span><span><b>Summit Logistics</b><small>Fleet operations</small></span><ChevronDown size={15} /></div>
      <p className="nav-caption">OPERATIONS</p>
      <nav className="side-nav"><a className="nav-active"><RouteIcon size={17} /> Route planner <span>01</span></a><a><Truck size={17} /> Fleet overview</a><a><ShieldCheck size={17} /> Safety center</a></nav>
      <div className="sidebar-bottom"><span className="online-dot" /><span>Weather services online</span><span className="system-live">LIVE</span></div>
    </aside>
  </>;
}

function RouteMap({ routes, selectedRoute, checkpoints, origin, destination }) {
  const [heatmap, setHeatmap] = useState(true);
  const [showAlternates, setShowAlternates] = useState(true);
  const center = selectedRoute?.coordinates?.length ? [selectedRoute.coordinates[0][1], selectedRoute.coordinates[0][0]] : [39.7392, -104.9903];

  return <div className="map-frame">
    <MapContainer center={center} zoom={6} scrollWheelZoom className="route-map">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {selectedRoute && <MapBounds route={selectedRoute} />}
      {showAlternates && routes.filter(item => item.id !== selectedRoute?.id).map(item => <Polyline key={item.id} positions={item.coordinates.map(([lon, lat]) => [lat, lon])} pathOptions={{ color: item.color, weight: 4, opacity: 0.38, dashArray: "7 8" }} />)}
      {selectedRoute && <Polyline positions={selectedRoute.coordinates.map(([lon, lat]) => [lat, lon])} pathOptions={{ color: selectedRoute.color, weight: 6, opacity: 0.96 }} />}
      {showAlternates && routes.filter(item => item.id !== selectedRoute?.id).flatMap(item => (item.departure_checkpoints || item.checkpoints || []).map((point, index) => <CircleMarker key={`${item.id}-${point.distance_miles}-${index}`} center={[point.lat, point.lon]} radius={4} pathOptions={{ color: "#fff", fillColor: riskColor(point.risk), fillOpacity: 0.9, weight: 1.5 }}>
        <Popup><div className="map-popup"><b>{item.name} · {Math.round(point.distance_miles)} mi</b><span>{point.risk} risk · ETA {formatTime(point.eta)}</span><span>{point.wind_mph} mph wind · {point.rain_in_hr} in/hr rain · {point.snow_in_hr} in/hr snow</span></div></Popup>
      </CircleMarker>))}
      {checkpoints.map((point, index) => <CircleMarker key={`${point.lat}-${point.lon}-${index}`} center={[point.lat, point.lon]} radius={heatmap ? 12 : 6} pathOptions={{ color: riskColor(point.risk), fillColor: riskColor(point.risk), fillOpacity: heatmap ? 0.22 : 0.9, weight: heatmap ? 9 : 2 }}>
        <Popup><div className="map-popup"><b>Checkpoint · {Math.round(point.distance_miles)} mi</b><span>{point.risk} risk · ETA {formatTime(point.eta)}</span><span>{point.wind_mph} mph wind · {point.rain_in_hr} in/hr rain · {point.snow_in_hr} in/hr snow</span></div></Popup>
      </CircleMarker>)}
      {selectedRoute && checkpoints.length === 0 && <>
        <CircleMarker center={[selectedRoute.coordinates[0][1], selectedRoute.coordinates[0][0]]} radius={7} pathOptions={{ color: "#fff", fillColor: "#168a71", fillOpacity: 1, weight: 3 }}><Popup>{origin?.label || "Origin"}</Popup></CircleMarker>
        <CircleMarker center={[selectedRoute.coordinates.at(-1)[1], selectedRoute.coordinates.at(-1)[0]]} radius={7} pathOptions={{ color: "#fff", fillColor: "#e56b4a", fillOpacity: 1, weight: 3 }}><Popup>{destination?.label || "Destination"}</Popup></CircleMarker>
      </>}
    </MapContainer>
    <div className="map-control-stack"><button className={`map-control ${heatmap ? "map-control-on" : ""}`} onClick={() => setHeatmap(!heatmap)} aria-label="Toggle weather heatmap" title="Toggle weather heatmap"><Layers3 size={16} /></button><button className={`map-control ${showAlternates ? "map-control-on" : ""}`} onClick={() => setShowAlternates(!showAlternates)} aria-label="Toggle alternate routes" title="Toggle alternate routes"><RouteIcon size={16} /></button></div>
    <div className="map-scale"><span className="scale-gradient" /><span>Low</span><span>Moderate</span><span>High</span><span>Severe</span></div>
    {!selectedRoute && <div className="map-empty"><div className="empty-pin"><Crosshair size={24} /></div><b>Your route map</b><span>Enter a trip and analyze routes to see the corridor.</span></div>}
  </div>;
}

export default function RoutePlanner() {
  const [origin, setOrigin] = useState("Denver, CO");
  const [destination, setDestination] = useState("Colorado Springs, CO");
  const [departure, setDeparture] = useState(() => {
    const now = new Date(Date.now() + 60 * 60 * 1000);
    now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [weight, setWeight] = useState("35000");
  const [spacing, setSpacing] = useState(25);
  const [forecast, setForecast] = useState(0);
  const [data, setData] = useState(null);
  const [forecastResult, setForecastResult] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [error, setError] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [showCheckpoints, setShowCheckpoints] = useState(true);

  const route = data?.routes.find(item => item.id === selectedId) || data?.routes.find(item => item.recommended) || data?.routes[0];
  const checkpoints = forecast > 0 && forecastResult?.routeId === route?.id && forecastResult?.offset === forecast
    ? forecastResult.checkpoints
    : route?.departure_checkpoints || route?.checkpoints || EMPTY_CHECKPOINTS;
  const currentRisk = checkpoints.reduce((highest, item) => RISK_ORDER[item.risk] > RISK_ORDER[highest] ? item.risk : highest, "Low");
  const alerts = checkpoints.filter(point => RISK_ORDER[point.risk] >= RISK_ORDER.High).length;
  const averageWind = checkpoints.length ? (checkpoints.reduce((sum, point) => sum + point.wind_mph, 0) / checkpoints.length).toFixed(0) : "—";

  useEffect(() => {
    if (!data || !route || forecast === 0) return undefined;
    let active = true;
    const timer = setTimeout(async () => {
      setWeatherLoading(true);
      try {
        const response = await fetch(`${API_URL}/weather/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ departure: data.departure, load_lbs: data.load_lbs, duration_seconds: route.duration_seconds, offset_hours: forecast, checkpoints: route.checkpoints }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load forecast for this offset.");
        if (active) setForecastResult({ routeId: route.id, offset: forecast, checkpoints: result.checkpoints });
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setWeatherLoading(false);
      }
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [forecast, data, route]);

  async function planRoute(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setForecast(0);
    try {
      const response = await fetch(`${API_URL}/routes/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ origin, destination, departure: new Date(departure).toISOString(), load_lbs: Number(weight), spacing_miles: spacing }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Route planning failed. Check your entries and try again.");
      result.routes = result.routes.map(item => ({ ...item, departure_checkpoints: item.checkpoints }));
      setData(result);
      setSelectedId(result.recommended_route_id);
      setForecastResult(null);
      setShowCheckpoints(true);
    } catch (requestError) {
      setError(requestError.message === "Failed to fetch" ? "Could not reach the Django API. Start the backend at 127.0.0.1:8000 and try again." : requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function swapPlaces() {
    setOrigin(destination);
    setDestination(origin);
  }

  return <div className="app-shell">
    <Sidebar open={mobileNav} onClose={() => setMobileNav(false)} />
    <main className="main-content">
      <header className="topbar"><div className="topbar-title"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={19} /></button><div className="crumb">Operations <span>/</span> <b>Route planner</b></div><h1>Weather-aware routing</h1></div><div className="topbar-actions"><div className="api-status"><span className="online-dot" /> WEATHER FEED</div><button className="icon-button" aria-label="Notifications"><Bell size={18} /></button><div className="user-initials">SL</div></div></header>
      <section className="intro-row"><div><div className="section-kicker">TRIP SAFETY CONSOLE <span>•</span> US ROUTING</div><h2>Plan the safer mile.</h2><p>Compare route conditions against truck load and arrival time.</p></div><div className="today-pill"><span /> SERVICE STATUS <b>OPERATIONAL</b></div></section>

      <section className="planner-panel">
        <div className="panel-heading"><div><span className="number-tag">01</span><div><h2>Trip details</h2><p>Set your departure and vehicle load</p></div></div><span className="planner-caption"><ShieldCheck size={15} /> Load-aware analysis</span></div>
        <form onSubmit={planRoute} className="planner-form">
          <div className="locations-row"><label className="field location-field"><span><MapPin size={14} /> ORIGIN</span><input value={origin} onChange={event => setOrigin(event.target.value)} placeholder="City, state or address" required /></label><button type="button" className="swap-button" onClick={swapPlaces} title="Swap origin and destination" aria-label="Swap origin and destination"><ArrowDownUp size={15} /></button><label className="field location-field"><span><Navigation size={14} /> DESTINATION</span><input value={destination} onChange={event => setDestination(event.target.value)} placeholder="City, state or address" required /></label></div>
          <div className="trip-options"><label className="field"><span><Clock3 size={14} /> DEPARTURE</span><input type="datetime-local" value={departure} onChange={event => setDeparture(event.target.value)} required /></label><label className="field"><span><Truck size={14} /> LOAD WEIGHT <small>LB</small></span><input type="number" min="0" step="500" value={weight} onChange={event => setWeight(event.target.value)} required /></label><label className="field sampling-field"><span><Crosshair size={14} /> WEATHER SAMPLES</span><select value={spacing} onChange={event => setSpacing(Number(event.target.value))}><option value="10">Every 10 miles</option><option value="25">Every 25 miles</option><option value="50">Every 50 miles</option></select></label><button type="submit" className="plan-button" disabled={loading}>{loading ? <LoaderCircle className="spin" size={17} /> : <Search size={17} />}<span>{loading ? "Analyzing" : "Analyze routes"}</span><ArrowRight size={16} /></button></div>
        </form>
        {error && <div className="error-banner" role="alert"><AlertTriangle size={16} /><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss"><X size={15} /></button></div>}
      </section>

      <section className="analysis-section">
        <div className="analysis-heading"><div><div className="section-kicker">02 <span>·</span> ROUTE INTELLIGENCE</div><h2>Route comparison <span>{data ? `${data.route_count} ${data.route_count === 1 ? "option" : "options"}` : "AWAITING TRIP"}</span></h2></div>{data && <div className="sort-note"><ShieldCheck size={15} /> Ranked: severe miles → high miles → average risk → time</div>}</div>
        {data?.message && <div className="info-banner">{data.message} The routing service returned {data.route_count} usable option(s).</div>}
        <div className="analysis-layout">
          <div className="map-column"><RouteMap routes={data?.routes || []} selectedRoute={route} checkpoints={checkpoints} origin={data?.origin} destination={data?.destination} /><div className="map-meta"><div><span className="route-line-key" style={{ background: route?.color || "#168a71" }} /> Selected route <span className="route-line-key dashed" /> Alternatives</div><span>{data ? `${route?.distance_miles} mi corridor` : "No route loaded"}</span></div></div>
          <aside className="route-panel"><div className="route-panel-heading"><div><h3>Available routes</h3><span>{data ? "Sorted by safety priority" : "Submit a trip to compare"}</span></div><RouteIcon size={17} /></div>
            {data?.routes?.length ? data.routes.map(item => <button key={item.id} className={`route-option ${route?.id === item.id ? "route-option-selected" : ""}`} onClick={() => { setSelectedId(item.id); setForecast(0); }}>
              <div className="route-option-top"><div className="route-option-name"><i style={{ background: item.color }} /><b>{item.name}</b>{item.recommended && <span className="recommend-mark"><Check size={11} /> SAFEST</span>}</div><span className={`risk-chip risk-${riskClass(item.risk)}`}>{item.risk}</span></div><span className="route-option-title">{item.title}</span>
              <div className="route-stats"><span><b>{formatDuration(item.duration_seconds)}</b><small>TIME</small></span><span><b>{item.distance_miles} mi</b><small>DISTANCE</small></span><span><b className={item.severe_miles > 0 ? "severe-number" : "safe-number"}>{item.severe_miles} mi</b><small>SEVERE*</small></span></div><div className="route-risk-track"><i style={{ width: `${Math.min(100, item.average_risk / 4 * 100)}%`, background: item.color }} /></div><span className="route-priority">{item.high_miles} high mi <span>·</span> avg risk {item.average_risk}/4</span>
            </button>) : <div className="route-empty"><RouteIcon size={20} /><span>Route alternatives and weather scores will appear here.</span></div>}
            <div className="ranking-footnote">* Severe miles include “No Travel” segments. Risk exposure is weighted by segment length.</div>
          </aside>
        </div>
      </section>

      <section className="conditions-panel">
        <div className="conditions-heading"><div><div className="section-kicker">03 <span>·</span> CORRIDOR CONDITIONS</div><h2>Weather along the route</h2></div><div className="forecast-label"><Clock3 size={14} /> Forecast offset <b>{forecast === 0 ? "Departure" : `+${forecast}h`}</b></div></div>
        <div className="forecast-control"><span>DEPARTURE</span><input aria-label="Forecast offset in hours" type="range" min="0" max="48" step="1" value={forecast} onChange={event => setForecast(Number(event.target.value))} disabled={!data || weatherLoading} /><span>+48H</span><output>{weatherLoading ? <LoaderCircle className="spin" size={14} /> : `+${forecast}h`}</output></div>
        <div className="condition-summary"><div className="condition-stat"><span className="condition-icon wind-icon"><Wind size={17} /></span><span><small>AVERAGE WIND</small><b>{averageWind}{averageWind !== "—" && " mph"}</b></span></div><div className="condition-stat"><span className="condition-icon rain-icon"><CloudRain size={17} /></span><span><small>HIGH-RISK CHECKPOINTS</small><b>{alerts}</b></span></div><div className="condition-stat"><span className={`condition-icon ${riskClass(currentRisk)}-icon`}><Gauge size={17} /></span><span><small>SELECTED ROUTE RISK</small><b className={`risk-text-${riskClass(currentRisk)}`}>{data ? currentRisk : "—"}</b></span></div><div className="condition-stat"><span className="condition-icon temp-icon"><Snowflake size={17} /></span><span><small>SAMPLING INTERVAL</small><b>{data ? `${data.spacing_miles} miles` : `${spacing} miles`}</b></span></div></div>
        {data && <div className="checkpoint-section"><button className="checkpoint-toggle" onClick={() => setShowCheckpoints(!showCheckpoints)}><span><MapPin size={15} /> Checkpoints <b>{checkpoints.length}</b></span><ChevronDown size={16} className={showCheckpoints ? "chevron-up" : ""} /></button>
          {showCheckpoints && <div className="checkpoint-table-wrap"><table className="checkpoint-table"><thead><tr><th>CHECKPOINT</th><th>ETA</th><th>WIND</th><th>RAIN</th><th>SNOW</th><th>RISK</th></tr></thead><tbody>{checkpoints.map((point, index) => <tr key={`${point.distance_miles}-${index}`}><td><span className="checkpoint-marker" style={{ background: riskColor(point.risk) }} />{Math.round(point.distance_miles)} mi</td><td>{formatTime(point.eta)}</td><td>{point.wind_mph} mph</td><td>{point.rain_in_hr} in/hr</td><td>{point.snow_in_hr} in/hr</td><td><span className={`risk-chip risk-${riskClass(point.risk)}`}>{point.risk}</span></td></tr>)}</tbody></table></div>}
        </div>}
        <p className="weather-source">Arrival-time forecast from Open-Meteo · checkpoints geospatially sampled along selected route</p>
      </section>
      <footer className="app-footer"><span>SPOTTER ROUTE <b>·</b> ROUTE PLANNING CONSOLE</span><span>Routing: OSRM <b>·</b> Map: OpenStreetMap</span></footer>
    </main>
  </div>;
}