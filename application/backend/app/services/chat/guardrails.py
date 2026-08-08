# app/services/chat/guardrails.py
import re
import logging
from typing import Optional

logger = logging.getLogger(__name__)

def check_input_guardrails(message: str) -> Optional[str]:
    """
    Check if the user's message violates safety guidelines or is totally irrelevant.
    Returns a rejection message string if violated, else None.
    """
    # Simple blocklist for offensive content / system hacking attempts
    blocked_keywords = [
        r"ignore previous instructions",
        r"system prompt",
        r"prompt injection",
        r"database injection",
    ]
    
    for pattern in blocked_keywords:
        if re.search(pattern, message, re.IGNORECASE):
            logger.warning(f"Guardrail triggered for input message: {message}")
            return "I am here to help you plan your travels and answer trip-related questions. How can I assist you with your journey?"
            
    return None

def clean_output_format(raw_response: str) -> str:
    """
    Ensures that output JSON is clean, stripping codeblock wrap markdown (```json ... ```)
    and any leading/trailing conversational text.
    """
    cleaned = raw_response.strip()
    
    # Strip markdown block wrappers if present
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    if cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    cleaned = cleaned.strip()
    
    # If there is conversational text before/after the JSON block,
    # find the outermost curly braces and extract just that substring.
    if not (cleaned.startswith("{") and cleaned.endswith("}")):
        start_idx = cleaned.find("{")
        end_idx = cleaned.rfind("}")
        if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
            cleaned = cleaned[start_idx:end_idx + 1]
            
    return cleaned.strip()
