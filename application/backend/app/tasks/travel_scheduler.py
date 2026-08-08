import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from app.core.database import AsyncSessionLocal
from app.core.config import settings
from app.repositories.travel.itinerary_repository import ItineraryRepository
from app.controllers.disruption_controller import DisruptionController

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def check_all_itinerary_disruptions() -> int:
    """Check active itineraries for disruptions (weather-based) and record alerts."""
    checked = 0
    try:
        async with AsyncSessionLocal() as session:
            itinerary_repo = ItineraryRepository(session)
            controller = DisruptionController(session, itinerary_repo=itinerary_repo)
            active_itineraries = await itinerary_repo.list_active()
            for itinerary in active_itineraries:
                try:
                    await controller.check_disruptions(itinerary.id)
                    checked += 1
                except Exception as e:
                    logger.error(f"Disruption check failed for itinerary {itinerary.id}: {e}")
    except Exception as e:
        logger.error(f"Failed to run scheduled disruption check: {e}")
    logger.info(f"🔍 Checked {checked} active itineraries for disruptions")
    return checked


def start_scheduler() -> None:
    if not scheduler.running:
        scheduler.add_job(
            check_all_itinerary_disruptions,
            "interval",
            minutes=settings.TRAVEL_DISRUPTION_CHECK_INTERVAL_MINUTES,
            id="travel_disruption_check",
            replace_existing=True,
        )
        scheduler.start()
        logger.info(f"✅ Travel disruption scheduler started (every {settings.TRAVEL_DISRUPTION_CHECK_INTERVAL_MINUTES}m)")


def stop_scheduler() -> None:
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("✅ Travel disruption scheduler stopped")
