# drop_schema.py
# Script to drop and recreate the public database schema in PostgreSQL/Supabase

import asyncio
import sys
from pathlib import Path

# Add backend directory to python path to allow absolute imports
backend_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(backend_dir))

from sqlalchemy import text
from app.core.database import engine, close_db
from app.core.config import settings

async def drop_schema():
    print(f"Connecting to database: {settings.DATABASE_URL.split('@')[-1]} (SSL config applied dynamically)")
    print("Dropping public schema cascade...")
    
    async with engine.begin() as conn:
        # Drop the public schema entirely
        await conn.execute(text("DROP SCHEMA IF EXISTS public CASCADE;"))
        print("Schema public dropped.")
        
        # Recreate public schema
        await conn.execute(text("CREATE SCHEMA public;"))
        print("Schema public recreated.")
        
        # Grant permissions
        await conn.execute(text("GRANT ALL ON SCHEMA public TO postgres;"))
        await conn.execute(text("GRANT ALL ON SCHEMA public TO public;"))
        print("Permissions granted.")

async def main():
    try:
        await drop_schema()
        print("Schema drop and recreate completed successfully.")
    except Exception as e:
        print(f"Error during schema drop: {e}", file=sys.stderr)
    finally:
        await close_db()

if __name__ == "__main__":
    asyncio.run(main())
