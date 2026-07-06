from ..db import database
from typing import Optional
from uuid import UUID


class ClientRepository:
    TABLE = 'clients'

    @staticmethod
    async def get_by_phone(phone: str) -> Optional[dict]:
        query = f"SELECT * FROM {ClientRepository.TABLE} WHERE phone = :phone"
        return await database.fetch_one(query=query, values={"phone": phone})

    @staticmethod
    async def get_by_id(client_id: UUID) -> Optional[dict]:
        query = f"SELECT * FROM {ClientRepository.TABLE} WHERE id = :id"
        return await database.fetch_one(query=query, values={"id": str(client_id)})

    @staticmethod
    async def create(phone: str, name: str) -> dict:
        query = f"INSERT INTO {ClientRepository.TABLE} (phone, name) VALUES (:phone, :name) RETURNING *"
        return await database.fetch_one(query=query, values={"phone": phone, "name": name})

    @staticmethod
    async def update(client_id: UUID, name: str) -> dict:
        query = f"UPDATE {ClientRepository.TABLE} SET name = :name WHERE id = :id RETURNING *"
        return await database.fetch_one(query=query, values={"id": str(client_id), "name": name})
