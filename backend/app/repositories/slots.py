from ..db import database
from typing import List, Dict
from uuid import UUID


class SlotRepository:
    TABLE = 'slots'

    @staticmethod
    def _map_slot_record(record: Dict) -> dict:
        return {
            'id': record['id'],
            'program': {
                'id': record['program_id'],
                'title': record['program_title'],
                'description': record['program_menu'],
                'difficulty': record['program_difficulty'],
                'durationMinutes': record['program_duration_minutes']
            },
            'chef': {
                'id': record['chef_id'],
                'name': record['chef_name'],
                'photoUrl': record.get('chef_photo_url')
            },
            'startsAt': record['starts_at'],
            'durationMinutes': record['duration_minutes'],
            'capacity': record['capacity'],
            'freePlaces': record['free_places'],
            'status': record['status'],
            'price': float(record['price']),
            'address': record['address'],
            'availableSeats': record['free_places'],
            'createdAt': record['created_at'],
            'updatedAt': record['updated_at']
        }

    @staticmethod
    async def list_active(limit: int = 50) -> List[dict]:
        query = """
            SELECT s.*, p.title AS program_title, p.menu AS program_menu,
                   p.difficulty AS program_difficulty, p.duration_minutes AS program_duration_minutes,
                   c.name AS chef_name, c.photo_url AS chef_photo_url
            FROM slots s
            JOIN programs p ON p.id = s.program_id
            JOIN chefs c ON c.id = s.chef_id
            WHERE s.status = 'active'
            ORDER BY s.starts_at
            LIMIT :limit
        """
        records = await database.fetch_all(query=query, values={"limit": limit})
        return [SlotRepository._map_slot_record(record) for record in records]

    @staticmethod
    async def get(slot_id: UUID) -> dict:
        query = """
            SELECT s.*, p.title AS program_title, p.menu AS program_menu,
                   p.difficulty AS program_difficulty, p.duration_minutes AS program_duration_minutes,
                   c.name AS chef_name, c.photo_url AS chef_photo_url
            FROM slots s
            JOIN programs p ON p.id = s.program_id
            JOIN chefs c ON c.id = s.chef_id
            WHERE s.id = :id
        """
        record = await database.fetch_one(query=query, values={"id": str(slot_id)})
        return SlotRepository._map_slot_record(record) if record else None

    @staticmethod
    async def create(program_id: UUID, chef_id: UUID, starts_at, duration_minutes: int, capacity: int, price: float, address: str) -> dict:
        query = f"INSERT INTO {SlotRepository.TABLE} (program_id, chef_id, starts_at, duration_minutes, capacity, free_places, price, address) VALUES (:program_id, :chef_id, :starts_at, :duration_minutes, :capacity, :free_places, :price, :address) RETURNING id"
        values = {
            "program_id": str(program_id),
            "chef_id": str(chef_id),
            "starts_at": starts_at,
            "duration_minutes": duration_minutes,
            "capacity": capacity,
            "free_places": capacity,
            "price": price,
            "address": address,
        }
        slot_id = await database.fetch_val(query=query, values=values)
        return await SlotRepository.get(slot_id)

    @staticmethod
    async def update(slot_id: UUID, **fields) -> dict:
        set_parts = []
        values = {"id": str(slot_id)}
        for k, v in fields.items():
            set_parts.append(f"{k} = :{k}")
            values[k] = v
        if not set_parts:
            return await SlotRepository.get(slot_id)
        set_clause = ', '.join(set_parts)
        query = f"UPDATE {SlotRepository.TABLE} SET {set_clause} WHERE id = :id RETURNING id"
        updated_id = await database.fetch_val(query=query, values=values)
        return await SlotRepository.get(updated_id) if updated_id else None
