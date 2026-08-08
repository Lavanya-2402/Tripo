import asyncio
import logging
import smtplib
from email.message import EmailMessage
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    """Thin SMTP mailer. Sends are executed in a worker thread (smtplib is blocking)
    so callers on the async event loop never stall on this. Every public method is
    best-effort: a missing/broken SMTP configuration logs a warning and returns False
    instead of raising, so a notification failure never breaks the request that
    triggered it (e.g. itinerary creation)."""

    def is_configured(self) -> bool:
        return bool(settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD)

    def _send_sync(self, to_email: str, subject: str, html_body: str, text_body: str) -> bool:
        msg = EmailMessage()
        from_name = settings.EMAIL_FROM_NAME or "Tripo"
        from_addr = settings.EMAIL_FROM or settings.SMTP_USER
        msg["From"] = f"{from_name} <{from_addr}>"
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.set_content(text_body)
        msg.add_alternative(html_body, subtype="html")

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True

    async def send_email(self, to_email: str, subject: str, html_body: str, text_body: Optional[str] = None) -> bool:
        if not to_email:
            return False
        if not self.is_configured():
            logger.warning(
                "EmailService: SMTP_HOST/SMTP_USER/SMTP_PASSWORD not fully configured — "
                f"skipping email '{subject}' to {to_email}. Set these in .env to enable real delivery."
            )
            return False
        try:
            return await asyncio.to_thread(self._send_sync, to_email, subject, html_body, text_body or "")
        except Exception as e:
            logger.error(f"EmailService: failed to send '{subject}' to {to_email}: {e}")
            return False


email_service = EmailService()


def _format_date(d) -> str:
    try:
        return d.strftime("%d %b %Y")
    except Exception:
        return str(d) if d else ""


def build_itinerary_ready_email(user_name: str, itinerary) -> tuple[str, str, str]:
    """Builds the (subject, html_body, text_body) tuple for the "your personalized
    itinerary is ready" notification sent after every itinerary is planned."""
    greeting_name = user_name or "Traveler"
    destination = getattr(itinerary, "destination", "your destination")
    departure = _format_date(getattr(itinerary, "departure_date", None))
    return_d = _format_date(getattr(itinerary, "return_date", None))
    travelers = getattr(itinerary, "travelers", 1)
    items = getattr(itinerary, "items", []) or []
    day_count = max((getattr(i, "day", 1) for i in items), default=1)

    subject = f"Your personalized itinerary for {destination} is ready — please check it, {greeting_name}!"

    dates_line = f"{departure} — {return_d}" if return_d else departure

    items_rows = "".join(
        f"<tr><td style='padding:6px 10px;border-bottom:1px solid #eee;'>Day {i.day}</td>"
        f"<td style='padding:6px 10px;border-bottom:1px solid #eee;text-transform:capitalize;'>{i.time_slot}</td>"
        f"<td style='padding:6px 10px;border-bottom:1px solid #eee;'>{i.title}</td></tr>"
        for i in sorted(items, key=lambda x: (x.day, x.time_slot))[:12]
    )

    html_body = f"""
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1e293b;">
      <h2 style="color:#0f172a;">Hi {greeting_name}, this is your personalized itinerary — please check!</h2>
      <p>Your {day_count}-day trip to <strong>{destination}</strong> has just been planned by Tripo's AI travel assistant.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
        <tr>
          <td style="padding:6px 10px;font-weight:bold;color:#64748b;">Destination</td>
          <td style="padding:6px 10px;">{destination}</td>
        </tr>
        <tr>
          <td style="padding:6px 10px;font-weight:bold;color:#64748b;">Dates</td>
          <td style="padding:6px 10px;">{dates_line}</td>
        </tr>
        <tr>
          <td style="padding:6px 10px;font-weight:bold;color:#64748b;">Travelers</td>
          <td style="padding:6px 10px;">{travelers}</td>
        </tr>
      </table>
      {"<table style='width:100%;border-collapse:collapse;font-size:13px;'><thead><tr><th style='text-align:left;padding:6px 10px;border-bottom:2px solid #0f172a;'>Day</th><th style='text-align:left;padding:6px 10px;border-bottom:2px solid #0f172a;'>Time</th><th style='text-align:left;padding:6px 10px;border-bottom:2px solid #0f172a;'>Plan</th></tr></thead><tbody>" + items_rows + "</tbody></table>" if items else ""}
      <p style="margin-top:20px;">Please log in to Tripo to review the full day-by-day plan, confirm bookings, and make any changes before departure.</p>
      <p style="color:#94a3b8;font-size:12px;margin-top:24px;">This itinerary is AI-generated decision support and is not a confirmed booking until Tripo issues a booking confirmation. See our Terms & Conditions for details.</p>
    </div>
    """

    text_body = (
        f"Hi {greeting_name}, this is your personalized itinerary — please check!\n\n"
        f"Your {day_count}-day trip to {destination} has just been planned by Tripo's AI travel assistant.\n"
        f"Dates: {dates_line}\n"
        f"Travelers: {travelers}\n\n"
        "Please log in to Tripo to review the full day-by-day plan, confirm bookings, and make any changes before departure."
    )

    return subject, html_body, text_body


async def send_itinerary_ready_email(to_email: str, user_name: str, itinerary) -> bool:
    subject, html_body, text_body = build_itinerary_ready_email(user_name, itinerary)
    return await email_service.send_email(to_email, subject, html_body, text_body)
