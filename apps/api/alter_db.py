import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
import os

DATABASE_URL = "postgresql+asyncpg://postgres.robljglnxqcqglnqcnci:fabinsunny-123@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"

async def main():
    engine = create_async_engine(DATABASE_URL)
    async with engine.begin() as conn:
        try:
            await conn.execute(text("ALTER TABLE scans ADD COLUMN scan_type VARCHAR DEFAULT 'quick'"))
            print("Successfully added scan_type column")
        except Exception as e:
            print("Error or already exists:", str(e))
    await engine.dispose()

asyncio.run(main())
