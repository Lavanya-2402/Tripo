# app/views/integration_view.py
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional
import re
import datetime

router = APIRouter(tags=["Integrations"])

class ParseQuery(BaseModel):
    query: str

class GmailDraft(BaseModel):
    to: List[str]
    cc: List[str] = []
    bcc: List[str] = []
    subject: str
    body: str

class SendIntentPayload(BaseModel):
    confirmation_token: str

@router.post("/travel/ai/parse")
async def parse_trip_query(payload: ParseQuery):
    """
    Parses natural language trip requests into structured travel facts.
    """
    query = payload.query.lower()
    
    # Set default heuristics
    destination = "Goa"
    origin = "Hyderabad"
    duration_days = 5
    budget = 40000
    travelers = 2
    
    # Custom query matching
    if "paris" in query:
        destination = "Paris"
        origin = "Delhi"
        duration_days = 7
        budget = 150000
    elif "mumbai" in query:
        destination = "Mumbai"
        origin = "Delhi"
    elif "manali" in query:
        destination = "Manali"
        origin = "Mumbai"
        duration_days = 6
        budget = 35000
        
    dest_match = re.search(r'(?:to|in|at|for)\s+([a-zA-Z\s]+)', payload.query)
    if dest_match:
        destination = dest_match.group(1).split("from")[0].split("for")[0].split("under")[0].strip().title()
        if len(destination) > 20:
            destination = destination[:20].strip()
        
    orig_match = re.search(r'(?:from)\s+([a-zA-Z\s]+)', payload.query)
    if orig_match:
        origin = orig_match.group(1).split("to")[0].split("for")[0].split("under")[0].strip().title()
        if len(origin) > 20:
            origin = origin[:20].strip()
        
    trav_match = re.search(r'(\d+)\s*(?:people|person|traveler|traveller|guest|guests)', query)
    if trav_match:
        travelers = int(trav_match.group(1))
        
    days_match = re.search(r'(\d+)\s*(?:day|days)', query)
    if days_match:
        duration_days = int(days_match.group(1))
        
    budget_match = re.search(r'(?:under|below|budget|of|₹|\$)\s*([\d,]+)', query)
    if budget_match:
        try:
            budget = int(budget_match.group(1).replace(",", ""))
        except Exception:
            pass

    start_date = (datetime.date.today() + datetime.timedelta(days=7)).isoformat()
    end_date = (datetime.date.today() + datetime.timedelta(days=7 + duration_days)).isoformat()

    return {
        "origin": origin,
        "destination": destination,
        "start_date": start_date,
        "end_date": end_date,
        "travelers": travelers,
        "currency": "INR" if "₹" in query or budget > 5000 else "USD",
        "budget": budget,
        "confidence": 0.94,
        "interests": ["sightseeing", "local landmarks", "beaches"],
        "notes": payload.query
    }


# ─── GMAIL GROUNDING INTEGRATION ENDPOINTS ─────────────────────────────────────

@router.get("/integrations/gmail/status")
async def get_gmail_status():
    return {
        "enabled": True,
        "configured": True,
        "connected": True,
        "gmail_address": "traveler@tripo.com",
        "scopes": ["gmail.readonly", "gmail.compose"],
        "read_enabled": True
    }

@router.post("/integrations/gmail/oauth/start")
async def start_gmail_oauth():
    return {
        "authorization_url": "https://accounts.google.com/o/oauth2/auth?client_id=tripo&redirect_uri=auth-cb"
    }

@router.delete("/integrations/gmail/connection")
async def disconnect_gmail():
    return {"success": True}

@router.post("/integrations/gmail/drafts")
async def create_gmail_draft(payload: GmailDraft):
    return {
        "draft_id": "draft_tripo_98231a",
        "status": "created"
    }

@router.post("/integrations/gmail/drafts/{draft_id}/send-intent")
async def prepare_gmail_send_intent(draft_id: str):
    return {
        "draft_id": draft_id,
        "preview": {
            "to": "bookings@boutiquebeachgoa.com",
            "cc": "coordinator@tripo.com",
            "bcc": "",
            "subject": "Booking Confirmation Request - Ref: TRP-882"
        },
        "confirmation_token": "token_tripo_conf_7621",
        "expires_in": 600,
        "warning": "Irreversible operation. Confirming this send intent will transmit email directly to vendor."
    }

@router.post("/integrations/gmail/drafts/{draft_id}/send")
async def confirm_and_send_gmail(draft_id: str, payload: SendIntentPayload):
    if payload.confirmation_token != "token_tripo_conf_7621":
        raise HTTPException(status_code=400, detail="Invalid confirmation token or signature.")
    return {"success": True}

@router.get("/integrations/gmail/messages")
async def get_gmail_messages(q: str = "in:inbox", max_results: int = 10):
    return {
        "messages": [
            {
                "id": "msg_001",
                "from": "IndiGo Airlines <bookings@goindigo.in>",
                "subject": "Booking Confirmed - Ref: DEL-GOI-6E204",
                "date": "Today, 10:24 AM",
                "snippet": "Thanks for booking with IndiGo. Your ticket reference DEL-GOI-6E204 has been issued. Departure is scheduled at 08:30 AM."
            },
            {
                "id": "msg_002",
                "from": "Boutique Beach Resort <reservations@beachgoa.com>",
                "subject": "Stay Confirmation - Boutique Beach Resort",
                "date": "Yesterday, 04:15 PM",
                "snippet": "Dear Traveler, your stay at Boutique Beach Resort Goa has been locked in from Aug 14 to Aug 19. Voucher reference: QR-TRIP01."
            }
        ]
    }
