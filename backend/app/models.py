from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime


class Client(BaseModel):
    id: Optional[UUID]
    phone: str
    name: str
    created_at: Optional[datetime]


class Program(BaseModel):
    id: Optional[UUID]
    title: str
    menu: str
    difficulty: str
    duration_minutes: int
    capacity_limit: int


class Slot(BaseModel):
    id: Optional[UUID]
    program_id: UUID
    chef_id: UUID
    starts_at: datetime
    duration_minutes: int
    capacity: int
    free_places: int
    status: str
    price: float
    address: str


class Booking(BaseModel):
    id: Optional[UUID]
    client_id: UUID
    slot_id: UUID
    status: str
    payment_status: str
    equipment_choice: str
    allergies: Optional[str]
    created_at: Optional[datetime]
