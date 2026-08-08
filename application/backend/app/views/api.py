from fastapi import APIRouter
from app.views.auth_view import router as auth_router
from app.views.session_view import router as session_router
from app.views.user_view import router as user_router
from app.views.travel_view import router as travel_router
from app.views.chat_view import router as chat_router
from app.views.storage_view import router as storage_router
from app.views.integration_view import router as integration_router
from app.views.admin_view import admin_router, health_router

api_router = APIRouter()

api_router.include_router(auth_router)
api_router.include_router(session_router)
api_router.include_router(user_router)
api_router.include_router(travel_router)
api_router.include_router(chat_router)
api_router.include_router(storage_router)
api_router.include_router(integration_router)
api_router.include_router(admin_router)
api_router.include_router(health_router)
