# app/services/chat/memory_compactor.py
import logging
from typing import Optional
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.redis import get_active_window, trim_active_window
from app.models.rag.conversation import ConversationSession
from app.services.chat.providers import ChatProvider

logger = logging.getLogger(__name__)

COMPACT_PROMPT_TEMPLATE = """
You are a highly efficient assistant responsible for maintaining long-term conversational memory. 
You are given an existing Summary of the user's conversation history, followed by a sequence of New Messages. 

Your task is to merge the New Messages into the existing Summary, producing a single, concise paragraph that contains all essential facts, decisions, destinations, dates, budgets, and constraints. Do not include minor greetings or redundant conversational filler.

Existing Summary:
{existing_summary}

New Messages to incorporate:
{new_messages_text}

Respond ONLY with the updated summary paragraph. Do not include any intro, outro, or markdown formatting.
"""

async def compact_session_history(
    session_id: str, 
    provider: ChatProvider, 
    db: AsyncSession
) -> bool:
    """
    Evaluates the active window size of a session in Redis and compacts the oldest messages
    into a database-backed summary if the window exceeds the threshold (10 messages).
    """
    try:
        active_msgs = await get_active_window(session_id)
        if not active_msgs or len(active_msgs) <= 10:
            # Active window is small enough, no compaction needed
            return False

        logger.info(f"Triggering history compaction for session {session_id} (active count: {len(active_msgs)})")
        
        # We will extract the oldest 4 messages to summarize
        msgs_to_compact = active_msgs[:4]
        
        # Format the messages as text for the LLM
        new_messages_text = ""
        for msg in msgs_to_compact:
            role = msg.get("role", "user").upper()
            content = msg.get("content", "")
            if isinstance(content, dict):
                content = content.get("text", "")
            new_messages_text += f"{role}: {content}\n"

        # Retrieve the existing summary from PostgreSQL
        stmt = select(ConversationSession).where(ConversationSession.id == session_id)
        res = await db.execute(stmt)
        session_obj: Optional[ConversationSession] = res.scalar_one_or_none()
        
        existing_summary = ""
        if session_obj and session_obj.summary:
            existing_summary = session_obj.summary

        # Call LLM to summarize
        prompt = COMPACT_PROMPT_TEMPLATE.format(
            existing_summary=existing_summary or "(None)",
            new_messages_text=new_messages_text
        )

        # Generate updated summary
        updated_summary = await provider.generate_response(
            system_prompt="You are a system-level memory consolidation assistant.",
            user_message=prompt
        )
        updated_summary = updated_summary.strip()
        
        # Clean potential conversational wrappers if LLM returned them
        if updated_summary.startswith("Here is the updated summary:"):
            updated_summary = updated_summary[28:].strip()

        # Update the database
        if session_obj:
            session_obj.summary = updated_summary
            await db.commit()
            logger.info(f"History summary successfully updated in database for session {session_id}")
        else:
            logger.warning(f"Could not find ConversationSession object in DB for ID: {session_id}")

        # Trim the oldest 4 messages from Redis
        await trim_active_window(session_id, 4)
        logger.info(f"Trimmed 4 messages from Redis active window for session {session_id}")
        return True

    except Exception as e:
        logger.error(f"Error during conversation history compaction: {e}", exc_info=True)
        # Ensure rollback on fail so transaction is not stuck
        try:
            await db.rollback()
        except:
            pass
        return False
