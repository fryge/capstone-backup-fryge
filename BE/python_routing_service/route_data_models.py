"""
Data models for routes and stops
"""
from dataclasses import dataclass
from typing import List, Optional, Tuple


@dataclass
class Stop:
    latitude: float
    longitude: float
    stop_number: int
    service_time_minutes: int = 15
    address: Optional[str] = None
    city: Optional[str] = None


@dataclass
class Depot:
    latitude: float
    longitude: float
    name: str = "Depot"


@dataclass
class Route:
    route_id: str
    vehicle_id: str
    stops: List[Stop]
    total_distance_km: float = 0
    total_duration_minutes: float = 0
    optimized_distance_km: float = 0
    optimized_duration_minutes: float = 0
    total_service_time_minutes: float = 0
    savings_km: float = 0
    savings_percent: float = 0
    segment_details: List[dict] = None
    route_geometries: List[List[Tuple[float, float]]] = None
    
    def __post_init__(self):
        if self.segment_details is None:
            self.segment_details = []
        if self.route_geometries is None:
            self.route_geometries = []