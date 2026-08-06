import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

DATABASE_URL = "postgresql+asyncpg://postgres.robljglnxqcqglnqcnci:fabinsunny-123@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"

async def main():
    engine = create_async_engine(DATABASE_URL)
    async with engine.begin() as conn:
        try:
            await conn.execute(text("UPDATE scans SET started_at = NOW() WHERE started_at IS NULL"))
            print("Successfully updated existing scans.")
        except Exception as e:
            print("Error:", str(e))
    await engine.dispose()

asyncio.run(main())
