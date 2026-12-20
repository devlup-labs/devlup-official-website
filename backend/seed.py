import asyncio
import os
from dotenv import load_dotenv
from database import user_collection
from core.security import hash_password

load_dotenv()


async def seed_admin():
    email = os.getenv("ADMIN_EMAIL")
    password = os.getenv("ADMIN_PASSWORD")

    if not email or not password:
        print("Error: Please set ADMIN_EMAIL and ADMIN_PASSWORD in your .env file.")
        return

    existing = await user_collection.find_one({"email": email})
    if existing:
        print(f"Admin '{email}' already exists. Skipping.")
        return

    await user_collection.insert_one({
        "email": email,
        "password": hash_password(password),
        "role": "admin",
    })
    print(f"Admin '{email}' created successfully.")


if __name__ == "__main__":
    asyncio.run(seed_admin())