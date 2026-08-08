# Tripo Backend Service

Industry-standard, asynchronous FastAPI production backend architecture utilizing MVC (Model-View-Controller) layered pattern, PostgreSQL (AsyncPG + SQLAlchemy 2.0), Redis caching, Cloudflare R2 storage, JWT authentication with session management, and Docker containerization.

An AI-assisted travel-planning platform: build traveler profiles, search flights/hotels/weather/attractions/currency, get an auto-assembled day-by-day itinerary, draft and confirm bookings, and check for travel disruptions.

## Architecture & Project Layout

```
application/backend/
├── app/
│   ├── main.py                # FastAPI Application & Lifespan Entrypoint
│   ├── config/                # Settings & Database Connection
│   ├── models/                # [M] Database Models (Users, Sessions, Profiles, Travel, System Logs)
│   ├── views/                 # [V] API Routers & View Handlers (Auth, Sessions, Users, Travel)
│   ├── controllers/           # [C] Business Logic & Service Controllers
│   ├── schemas/                # DTO Data Transfer Objects & Pydantic Validation Models
│   ├── repositories/          # Data Access Layer (Repository Pattern)
│   ├── services/               # Infrastructure Services (Redis Cache, Cloudflare R2 Storage, Travel API adapters)
│   ├── utils/                  # Security, Hashing, Geolocation & String Utilities
│   ├── data/                   # Bundled synthetic data (flights, hotels)
│   └── tasks/                  # Background Tasks & Scheduled Jobs (session cleanup, disruption checks)
├── scripts/                    # Database SQL Migration Scripts
├── Dockerfile                  # Multi-stage Containerization File
├── start.sh                    # Entrypoint Startup Script
└── requirements.txt             # Dependency Manifest
```

## Getting Started

### Local Setup
1. Copy `.env.example` to `.env` and configure environment variables.
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

### Running via Docker
Build and start the container:
```bash
docker build -t tripo-backend .
docker run -p 7860:7860 --env-file .env tripo-backend
```
