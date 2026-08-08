# create_and_populate_schema.py
# Script to build tables from DDL files and populate default seed data in PostgreSQL/Supabase
# Located in app/database/migrations/

import asyncio
import sys
from pathlib import Path

# Add backend directory to python path to allow absolute imports
backend_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(backend_dir))

from sqlalchemy import text
from app.core.database import engine, close_db
from app.core.config import settings
from app.core.hashing import get_password_hash

async def execute_ddl_files():
    # SQL files are in the parent directory (app/database/)
    sql_dir = Path(__file__).resolve().parent.parent
    file_names = [
        "001_master_tables.sql",
        "002_travel_tables.sql",
        "003_chat_tables.sql",
        "004_system_tables.sql"
    ]
    
    async with engine.begin() as conn:
        for file_name in file_names:
            file_path = sql_dir / file_name
            print(f"Executing DDL file: {file_name}...")
            with open(file_path, "r", encoding="utf-8") as f:
                sql_content = f.read()
            
            # Split sql_content by semicolon to run individual DDL commands
            # (PostgreSQL prepared statement executes only one command at a time)
            statements = [s.strip() for s in sql_content.split(";") if s.strip()]
            for statement in statements:
                # Remove leading/trailing comments or empty lines
                if statement:
                    await conn.execute(text(statement))
            
            print(f"Table DDL for {file_name} successfully executed.")

async def populate_seed_data():
    print("Generating secure password hashes for seed users...")
    admin_hash = get_password_hash("adminpassword")
    traveler_hash = get_password_hash("travelerpassword")
    
    seed_sql_raw = """
        -- Insert users
        INSERT INTO users (id, email, name, email_verified, password_hash, account_status, role, is_active)
        VALUES 
        ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'admin@tripo.com', 'Administrator', true, :admin_hash, 1, 2, true),
        ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'traveler@tripo.com', 'John Doe', true, :traveler_hash, 1, 1, true)
        ON CONFLICT (email) DO NOTHING;

        -- Insert user profile
        INSERT INTO user_profiles (id, user_id, first_name, last_name, phone_number, phone_country_code, current_city)
        VALUES 
        ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'John', 'Doe', '9876543210', '+91', 'Delhi')
        ON CONFLICT (user_id) DO NOTHING;

        -- Insert traveler profile
        INSERT INTO traveler_profiles (id, user_id, traveler_type, pace, budget_tier, daily_budget_usd, cuisine_preferences, dietary_restrictions, accommodation_style, transport_preference, accessibility_needs, interests, avoid, home_airport, preferred_airlines, seat_preference, home_currency)
        VALUES
        ('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'SOLO', 'MODERATE', 'MID_RANGE', 250.00, '["Indian", "Italian"]', '["Vegetarian"]', 'hotel', 'public_transit', '[]', '["Heritage", "Beaches"]', '[]', 'DEL', '["Air India"]', 'WINDOW', 'INR')
        ON CONFLICT (user_id) DO NOTHING;

        -- Insert user notifications
        INSERT INTO user_notifications (id, user_id, type, title, message, is_read, created_at)
        VALUES 
        ('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 1, 'Flight Delay Alert', 'Indigo Flight 6E-204 from Delhi to Goa has been delayed by 1 hour due to bad weather at transit.', false, NOW() - INTERVAL '1 hour'),
        ('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a66', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 2, 'Hotel Hold Confirmed', 'Your reservation draft hold at Boutique Beach Resort has been successfully verified by Tripo and confirmed.', false, NOW() - INTERVAL '3 hours'),
        ('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a77', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 3, 'New Re-plan Suggested', 'A disruption warning was triggered for your upcoming Goa itinerary. Click alerts to auto-heal with AI.', false, NOW() - INTERVAL '1 day')
        ON CONFLICT (id) DO NOTHING;
    """
    
    async with engine.begin() as conn:
        print("Populating default seed data into PostgreSQL...")
        
        # Split seed SQL by semicolon to execute individually
        statements = [s.strip() for s in seed_sql_raw.split(";") if s.strip()]
        for statement in statements:
            if statement:
                await conn.execute(
                    text(statement), 
                    {"admin_hash": admin_hash, "traveler_hash": traveler_hash}
                )
        print("Seed data successfully populated.")

async def main():
    try:
        await execute_ddl_files()
        await populate_seed_data()
        print("Database schema creation and population finished successfully.")
    except Exception as e:
        print(f"Error during schema creation or population: {e}", file=sys.stderr)
    finally:
        await close_db()

if __name__ == "__main__":
    asyncio.run(main())
