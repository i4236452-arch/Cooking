from databases import Database
from pydantic import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = None
    POSTGRES_DB: str = 'cooking'
    POSTGRES_USER: str = 'cooking'
    POSTGRES_PASSWORD: str = 'cooking'
    POSTGRES_HOST: str = 'localhost'
    POSTGRES_PORT: str = '5432'

    def build_database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        return f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"


settings = Settings()

# Use databases for simple async DB access
database = Database(settings.build_database_url())


async def connect():
    await database.connect()


async def disconnect():
    await database.disconnect()
