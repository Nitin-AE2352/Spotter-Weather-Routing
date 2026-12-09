from django.urls import path

from .views import plan_routes, sample_weather

urlpatterns = [
    path("routes/", plan_routes, name="plan-routes"),
    path("weather/", sample_weather, name="sample-weather"),
]