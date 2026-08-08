import json
import logging
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.services.chat.providers import ChatProvider
from app.services.chat.system_prompts import TRAVEL_ASSISTANT_SYSTEM_PROMPT
from app.services.chat.guardrails import check_input_guardrails
from app.services.agents.master_agent import compiled_graph

logger = logging.getLogger(__name__)

class ChatService:
    def __init__(self, provider: ChatProvider, db: Optional[AsyncSession] = None):
        self.provider = provider
        self.db = db

    async def get_response(
        self,
        user_message: str,
        context: Optional[str] = None,
        system_prompt: str = TRAVEL_ASSISTANT_SYSTEM_PROMPT,
        file: Optional[Dict[str, str]] = None,
        rag_services: Optional[Any] = None
    ) -> Dict[str, Any]:
        """
        Orchestrates the chat request using the LangGraph multi-agent system.
        """
        # Step 1: Input Guardrails
        rejection = check_input_guardrails(user_message)
        if rejection:
            return {
                "text": rejection,
                "tableData": None,
                "links": None,
                "pdfFile": None
            }

        # Step 1.5: Optimize simple greetings to skip LLM/agent routing completely
        import re
        import random
        GREETING_TRIGGERS = {
            "hi", "hello", "hey", "hola", "greetings", "good morning", 
            "good afternoon", "good evening", "yo", "hi there", 
            "hello there", "hey there", "namaste", "sup", "howdy"
        }
        normalized = re.sub(r'[^\w\s]', '', user_message.lower().strip())
        if normalized in GREETING_TRIGGERS:
            WELCOME_MESSAGES = [
                "Hi! I am your travel friend. How can I help you plan your trip today?",
                "Hello! Where are you planning to go next? Tell me, and we can find some fun ideas!",
                "Hey there! Ready to plan a new trip? Just tell me where you want to go!",
                "Hi! I can help you check the weather, find hotels, or plan your days. What is on your mind?",
                "Hello! Let's plan your next vacation together. What city or country are we looking at?",
                "Hey! Glad you are here. Where are we traveling to next?",
                "Hi! I am here to help you plan your trip. Where would you like to go?",
                "Hello! I can help you find flights, hotels, and fun things to do. Where should we start?",
                "Hey there! Let's plan a fun trip. Tell me your destination and let's get started!",
                "Hi! Where are we heading next? I can help you get everything ready for your journey.",
                "Hello! Ready to explore the world? Tell me your dream destination and I'll build the perfect plan.",
                "Hi there! I can fetch real-time flights, hotels, and local weather. What city are we checking first?",
                "Welcome! Let's map out your next adventure. Where are you traveling to?",
                "Hey! Looking for travel ideas, packing lists, or budget guides? Just ask me anything!",
                "Hello! I can help organize your flights, accommodations, local cabs, and sights. Where to next?"
            ]
            return {
                "text": random.choice(WELCOME_MESSAGES),
                "tableData": None,
                "links": None,
                "pdfFile": None,
                "workspace_needed": False
            }

        # Step 2: Invoke LangGraph Multi-Agent Workflow
        initial_state = {
            "query": user_message,
            "history": context.split("\n") if context else [],
            "next_node": "router",
            "db": self.db,
            "weather_data": None,
            "itinerary_data": None,
            "booking_data": None,
            "file": file,
            "final_output": None,
            "rag_services": rag_services
        }
        
        try:
            result = await compiled_graph.ainvoke(initial_state)
            if result.get("final_output"):
                return result["final_output"]
        except Exception as e:
            logger.error(f"LangGraph execution failed: {e}")
            
        return {
            "text": "I am experiencing issues processing your request. Please try again in a moment.",
            "tableData": None,
            "links": None,
            "pdfFile": None
        }
