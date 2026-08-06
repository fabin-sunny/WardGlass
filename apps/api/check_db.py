import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
import os

DATABASE_URL = "postgresql+asyncpg://postgres.robljglnxqcqglnqcnci:fabinsunny-123@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"

async def main():
    engine = create_async_engine(DATABASE_URL)
    async with engine.begin() as conn:
        try:
            result = await conn.execute(text("SELECT id, scan_type FROM scans ORDER BY started_at DESC NULLS LAST LIMIT 5"))
            for row in result:
                print(row)
        except Exception as e:
            print("Error:", str(e))
    await engine.dispose()

asyncio.run(main())
