"""
Data models for routing
"""
from dataclasses import dataclass, field
from typing import List, Tuple


@dataclass
class Stop:
    latitude: float
    longitude: float
    stop_number: int
    service_time_minutes: int = 15
    address: str = ""


@dataclass
class Route:
    route_id: int
    stops: List[Stop] = field(default_factory=list)
    total_distance_km: float = 0.0
    total_duration_minutes: float = 0.0
    total_service_time_minutes: float = 0.0
    optimized_distance_km: float = 0.0
    optimized_duration_minutes: float = 0.0
    savings_km: float = 0.0
    savings_percent: float = 0.0
    route_geometries: List[List[Tuple[float, float]]] = field(default_factory=list)
    segment_details: List[dict] = field(default_factory=list)
    vehicle_id: str = ""


@dataclass
class Depot:
    latitude: float
    longitude: float
    name: str = "Depot"
    address: str = ""