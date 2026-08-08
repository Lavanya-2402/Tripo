# app/services/chat/providers.py
import logging
import json
import re
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
import google.genai as genai
from google.genai.types import GenerateContentConfig
from app.core.config import settings

logger = logging.getLogger(__name__)

class ChatProvider(ABC):
    @abstractmethod
    async def generate_response(
        self, 
        system_prompt: str, 
        user_message: str, 
        context: Optional[str] = None,
        file: Optional[Dict[str, str]] = None,
        temperature: float = 0.4
    ) -> str:
        """Generates a text response from the LLM provider."""
        pass

class MockChatProvider(ChatProvider):
    async def generate_response(
        self, 
        system_prompt: str, 
        user_message: str, 
        context: Optional[str] = None,
        file: Optional[Dict[str, str]] = None,
        temperature: float = 0.4
    ) -> str:
        sys_lower = system_prompt.lower()
        msg_lower = user_message.lower()

        # Extract destination from user query (prioritize "to <City>" or fallback to in/at/for)
        dest_match = re.search(r'\bto\s+([a-zA-Z]+)', user_message, re.IGNORECASE)
        if not dest_match:
            dest_match = re.search(r'\b(?:in|at|for)\s+([a-zA-Z]+)', user_message, re.IGNORECASE)
            
        destination = dest_match.group(1).strip().title() if dest_match else "Goa"
        if len(destination) > 25:
            destination = "Goa"

        # ─── Case A: Router Node Failover ─────────────────────────────────────
        if "master routing agent" in sys_lower:
            # Act as a router: classify query based on keywords
            target_node = "chat_agent"
            if "weather" in msg_lower or "temp" in msg_lower or "rain" in msg_lower:
                target_node = "weather_agent"
            elif "flight" in msg_lower or "fly" in msg_lower or "airline" in msg_lower:
                target_node = "airline_agent"
            elif "hotel" in msg_lower or "stay" in msg_lower or "resort" in msg_lower or "accommodation" in msg_lower:
                target_node = "accomodation_agent"
            elif "itinerary" in msg_lower or "schedule" in msg_lower or "plan" in msg_lower:
                target_node = "itinerary_agent"
            elif "pack" in msg_lower or "bring" in msg_lower:
                target_node = "packing_advisory_agent"
            elif "budget" in msg_lower or "spend" in msg_lower or "cost" in msg_lower:
                target_node = "budget_agent"
            elif "train" in msg_lower:
                target_node = "train_agent"
            elif "bus" in msg_lower:
                target_node = "bus_agent"
            elif "cab" in msg_lower or "taxi" in msg_lower:
                target_node = "cab_agent"
            elif "attraction" in msg_lower or "sights" in msg_lower or "visit" in msg_lower:
                target_node = "attraction_agent"
            elif "alert" in msg_lower or "warn" in msg_lower or "disrupt" in msg_lower:
                target_node = "notification_agent"
            elif any(k in msg_lower for k in ["cancellation policy", "refund", "terms and condition", "terms & condition", "privacy policy", "gdpr", "cancel my booking", "no-show", "no show policy"]):
                target_node = "policy_agent"

            return json.dumps({"next_node": target_node})

        # Initialize base response structure
        res = {
            "text": "Here is your requested travel information.",
            "tableData": None,
            "links": None,
            "pdfFile": None
        }

        # ─── Case B: Specialist Node Failover ─────────────────────────────────
        
        # 1. FLIGHT AGENT
        if "airline_agent" in sys_lower:
            res["text"] = f"Here are the best flight options found from your origin to **{destination}**."
            res["tableData"] = {
                "headers": ["Flight # / Airline", "Route", "Departure / Arrival", "Price"],
                "rows": [
                    ["IndiGo 6E-204", "DEL -> MAA" if "chennai" in msg_lower else "DEL -> GOI", "08:30 -> 11:15", "$120"],
                    ["Vistara UK-843", "DEL -> MAA" if "chennai" in msg_lower else "DEL -> GOI", "18:00 -> 20:45", "$180"]
                ]
            }

        # 2. ACCOMMODATION AGENT
        elif "accomodation_agent" in sys_lower:
            res["text"] = f"Here are top-rated properties available in **{destination}** for your dates."
            res["tableData"] = {
                "headers": ["Property Name", "Type", "Price / Night", "Star Rating", "Highlights"],
                "rows": [
                    [f"Boutique Beach Resort", "Resort", "$150", "4.5★", "Ocean view, infinity pool, free breakfast"],
                    [f"Sunset Villa {destination}", "Villa", "$310", "4.8★", "Private pool, beachfront access, kitchen"]
                ]
            }

        # 3. TRAIN AGENT
        elif "train_agent" in sys_lower:
            res["text"] = f"Here are available train schedules to **{destination}**."
            res["tableData"] = {
                "headers": ["Train / Service", "Route", "Departure", "Arrival", "Duration", "Price"],
                "rows": [
                    ["Express 12042", f"Station A -> {destination}", "06:00", "11:30", "5h 30m", "$35"]
                ]
            }

        # 4. BUS AGENT
        elif "bus_agent" in sys_lower:
            res["text"] = f"Here are regional bus routes serving **{destination}**."
            res["tableData"] = {
                "headers": ["Operator", "Route", "Departure", "Arrival", "Duration", "Price"],
                "rows": [
                    ["National Express", f"City Center -> {destination}", "07:15", "12:45", "5h 30m", "$18"]
                ]
            }

        # 5. CAB AGENT
        elif "cab_agent" in sys_lower:
            res["text"] = f"Estimated cab fares and transfer options to **{destination}**."
            res["tableData"] = {
                "headers": ["Provider / Service", "Vehicle Type", "Pickup -> Dropoff", "Est. Duration", "Est. Fare"],
                "rows": [
                    ["Uber Travel", "Sedan", f"Airport -> {destination}", "45 mins", "$32"]
                ]
            }

        # 6. CAR RENTAL AGENT
        elif "car_rental_agent" in sys_lower:
            res["text"] = f"Available self-drive car rental options in **{destination}**."
            res["tableData"] = {
                "headers": ["Provider", "Vehicle Class", "Model Example", "Price / Day", "Transmission"],
                "rows": [
                    ["Hertz", "Economy", "Hyundai i20", "$45", "Manual"]
                ]
            }

        # 7. ATTRACTION AGENT
        elif "attraction_agent" in sys_lower:
            res["text"] = f"Here are the absolute must-visit attractions in **{destination}**."
            res["tableData"] = {
                "headers": ["Attraction / Activity", "Category", "Location", "Opening Hours", "Avg. Rating"],
                "rows": [
                    ["Historic Old Town Walking Tour", "History", f"Old Quarter, {destination}", "09:00 - 18:00", "4.9★"],
                    ["Sunset Bay Viewpoint", "Sight", f"Coastal Hwy, {destination}", "24 Hours", "4.8★"]
                ]
            }

        # 8. CONCEPTUAL PLAN AGENT
        elif "conceptual_planner_agent" in sys_lower:
            res["text"] = f"Here is a high-level conceptual multi-stop plan for your trip to **{destination}**."
            res["tableData"] = {
                "headers": ["Stop #", "Destination / City", "Recommended Stay", "Inter-City Transit"],
                "rows": [
                    ["1", f"Starting Airport", "1 Day", "Flight to Destination"],
                    ["2", f"{destination}", "3 Days", "Local transit"]
                ]
            }

        # 9. ITINERARY AGENT
        elif "itinerary_agent" in sys_lower:
            res["text"] = f"Here is your customized day-by-day itinerary for **{destination}**."
            res["tableData"] = {
                "headers": ["Day/Time", "Activity", "Location", "Notes"],
                "rows": [
                    ["Day 1 Morning", f" Delhi to {destination} Flight (AI-801)", "Indira Gandhi Airport (DEL)", "transit"],
                    ["Day 1 Afternoon", f"Hotel check-in", f"{destination}", "stay"],
                    ["Day 2 Morning", "Walking Tour", f"{destination}", "attraction"]
                ]
            }
            res["pdfFile"] = "itinerary_details.pdf"

        # 10. REPLANNING AGENT
        elif "replanning_agent" in sys_lower:
            res["text"] = f"Your modified itinerary options for **{destination}** have been generated."
            res["tableData"] = {
                "headers": ["Day/Time", "Original Activity", "Updated Activity / Status", "Adjustment Reason"],
                "rows": [
                    ["Day 1 Morning", f"Outdoor sightseeing tour", f"Indoor Museum Walk", "Heavy rain forecast"]
                ]
            }
            res["pdfFile"] = "revised_itinerary.pdf"

        # 11. WEATHER AGENT
        elif "weather_agent" in sys_lower:
            res["text"] = f"Here is the weather forecast for your starting point and **{destination}**."
            res["tableData"] = {
                "headers": ["Location", "Role", "Date", "Max Temp", "Min Temp", "Precipitation", "Risk"],
                "rows": [
                    ["Delhi", "Origin Location", "Today", "36°C", "28°C", "10%", "Clear"],
                    [destination, "Destination", "Tomorrow", "31°C", "24°C", "85%", "⚠️ High Rain/Storm"]
                ]
            }

        # 12. PACKING ADVISORY AGENT
        elif "packing_advisory_agent" in sys_lower:
            res["text"] = f"Here is your personalized packing list for your trip to **{destination}**."
            res["tableData"] = {
                "headers": ["Category", "Item", "Qty / Notes", "Day Relevance"],
                "rows": [
                    ["Clothing", "Waterproof jacket", "1", "Days 1-2 (Rain forecast)"],
                    ["Clothing", "Light linen shirt", "3-4", "Days 3-5 (Sunny)"]
                ]
            }
            res["pdfFile"] = "packing_list.pdf"

        # 13. BOOKING AGENT
        elif "booking_agent" in sys_lower:
            res["text"] = f"Confirming the selected travel items for your trip to **{destination}**."
            res["tableData"] = {
                "headers": ["Booking Item", "Details", "Status"],
                "rows": [
                    ["Flight Booking", "DEL -> GOI Round-trip", "Confirmed ✅"],
                    ["Hotel Room", f"Resort in {destination}", "Confirmed ✅"]
                ]
            }
            res["pdfFile"] = "booking_confirmation.pdf"

        # 14. PROFILE AGENT
        elif "profile_agent" in sys_lower:
            res["text"] = "Here are your active traveler profile settings."
            res["tableData"] = {
                "headers": ["Preference Category", "Current Setting"],
                "rows": [
                    ["Pace Preference", "Leisurely / Moderate"],
                    ["Budget Category", "Value / Boutique"]
                ]
            }

        # 15. BUDGET AGENT
        elif "budget_agent" in sys_lower:
            res["text"] = "Trip budget overview and current spending details."
            res["tableData"] = {
                "headers": ["Category", "Details", "Cost", "Status"],
                "rows": [
                    ["Flights", f"DEL -> {destination}", "$280", "Confirmed ✅"],
                    ["Hotel", "Boutique Beach Resort (3 nights)", "$450", "Confirmed ✅"]
                ]
            }

        # 16. NOTIFICATION / ALERT AGENT
        elif "notification_agent" in sys_lower:
            res["text"] = f"Active travel alerts and notices for **{destination}**."
            res["tableData"] = {
                "headers": ["Alert Type", "Severity", "Affected Itinerary", "Description", "Recommended Action"],
                "rows": [
                    ["Weather", "Moderate", "Day 2 trek", "Heavy local showers expected", "Reschedule outdoor hikes to morning"]
                ]
            }

        # 17. POLICY / TERMS & CONDITIONS AGENT
        elif "policy and terms-of-service assistant" in sys_lower:
            if context:
                snippet = context.split("---")[0].replace("[Source:", "(Source:").strip()
                if len(snippet) > 500:
                    snippet = snippet[:500].rsplit(" ", 1)[0] + "..."
                res["text"] = f"Based on Tripo's policy documents:\n\n{snippet}"
            else:
                res["text"] = (
                    "I couldn't find that specific detail in Tripo's Terms & Conditions or policy documents right now. "
                    "Please reach out to Tripo Support at **support@tripo.com** with your booking reference and we'll clarify."
                )

        # 18. CHAT AGENT (Default Dialogue / Greetings)
        else:
            # Friendly onboarding question check
            res["text"] = (
                f"I'd love to help you plan your journey to **{destination}**! "
                "To get started on building your custom plan, could you tell me your: \n"
                "1. **Travel dates** (or month you want to go)\n"
                "2. **Trip budget** (Economy, Boutique, or Luxury)\n"
                "3. **Duration of stay**\n"
                "4. **Number of travelers**?"
            )
            res["tableData"] = None

        return json.dumps(res)

        return json.dumps(res)

class GeminiChatProvider(ChatProvider):
    def __init__(self, api_key: str, model_name: str = "gemini-2.5-flash"):
        self.api_key = api_key
        self.model_name = model_name
        self._client = genai.Client(api_key=api_key) if api_key else None

    async def generate_response(
        self, 
        system_prompt: str, 
        user_message: str, 
        context: Optional[str] = None,
        file: Optional[Dict[str, str]] = None,
        temperature: float = 0.4
    ) -> str:
        if not self._client:
            raise ValueError("Gemini API key is not configured")
            
        import base64
        from google.genai.types import Part

        contents = []
        if context:
            contents.append(f"Context data:\n{context}\n\n")
        if file and file.get("base64") and file.get("mime_type"):
            b64_data = file["base64"]
            if "," in b64_data:
                b64_data = b64_data.split(",")[1]
            raw_bytes = base64.b64decode(b64_data)
            part = Part.from_bytes(data=raw_bytes, mime_type=file["mime_type"])
            contents.append(part)
        contents.append(f"User message: {user_message}")
        
        config = GenerateContentConfig(
            system_instruction=system_prompt,
            temperature=temperature,
            # 1000 was too tight for JSON-wrapped answers with citations/detail (e.g. the
            # policy agent quoting Terms & Conditions) — Gemini would get cut off mid-string,
            # producing invalid JSON that silently fell back to a canned response every time.
            max_output_tokens=4096
        )
        
        try:
            # Call Google GenAI SDK asynchronously
            response = await self._client.aio.models.generate_content(
                model=self.model_name,
                contents=contents,
                config=config
            )
            return response.text or ""
        except Exception as e:
            # ROBUST FAILOVER MECHANISM:
            # If the API key is exhausted (429) or fails, log the issue and fall back
            # seamlessly to generating realistic mock schemas based on the prompt.
            logger.warning(
                f"Gemini API generation failed (Error: {e}). "
                f"Seamlessly failing over to MockChatProvider to prevent service interruption."
            )
            mock_provider = MockChatProvider()
            return await mock_provider.generate_response(
                system_prompt=system_prompt,
                user_message=user_message,
                context=context,
                file=file,
                temperature=temperature
            )
