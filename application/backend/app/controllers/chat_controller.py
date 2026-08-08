import json
import logging
from typing import List, Optional, Any
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.schemas.rag.chat import ChatResponse, ConversationSessionResponse, ConversationMessageResponse, Citation
from app.repositories.rag.conversation_repository import ConversationSessionRepository, ConversationMessageRepository
from app.core.config import settings
from app.services.chat.chat_service import ChatService
from app.services.chat.providers import GeminiChatProvider, MockChatProvider

logger = logging.getLogger(__name__)

class ChatController:
    """MVC Controller for the conversational travel assistant."""
    def __init__(self, db: AsyncSession = None):
        self.db = db
        self.session_repo = ConversationSessionRepository(db) if db else None
        self.message_repo = ConversationMessageRepository(db) if db else None

    async def send_message(
        self,
        user_id: UUID,
        message: str,
        session_id: Optional[UUID],
        file: Optional[Any] = None,
        audio_url: Optional[str] = None,
        image_url: Optional[str] = None,
        welcome_message: Optional[str] = None,
        rag_services: Optional[Any] = None
    ) -> ChatResponse:
        # 1. Get or create session
        session = None
        if session_id:
            session = await self.session_repo.get_by_id_and_user(session_id, user_id)
        if not session:
            session = await self.session_repo.create({"user_id": user_id})
            
            # Save the welcome message that frontend chose (or select one randomly if not passed)
            welcome_text = welcome_message
            if not welcome_text:
                import random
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
                welcome_text = random.choice(WELCOME_MESSAGES)
            
            welcome_content = json.dumps({
                "text": welcome_text,
                "tableData": None,
                "links": None,
                "pdfFile": None,
                "workspace_needed": False
            })
            await self.message_repo.create({
                "session_id": session.id,
                "role": "assistant",
                "content": welcome_content,
                "citations": [],
                "generation_path": "system"
            })
        
        # 2. Get history context from Redis Cache (or fallback to DB)
        from app.core.redis import get_active_window, cache_message
        from app.services.chat.memory_compactor import compact_session_history

        active_msgs = await get_active_window(str(session.id))
        
        # Fallback: if Redis is empty or down, fetch from DB and populate Redis active cache
        if active_msgs is None:
            recent_msgs = await self.message_repo.list_recent(session.id, limit=10)
            active_msgs = []
            for m in recent_msgs:
                content_text = m.content
                if m.role == "assistant" and content_text.strip().startswith("{"):
                    try:
                        content_text = json.loads(content_text.strip()).get("text", "")
                    except Exception:
                        pass
                msg_dict = {"role": m.role, "content": content_text}
                active_msgs.append(msg_dict)
                # Seed into Redis for fast next requests
                await cache_message(str(session.id), msg_dict)
        
        # Construct prompt context including PG summary and active window
        context_parts = []
        if session.summary:
            context_parts.append(f"System Memory Summary of older turns: {session.summary}")
            
        for m in active_msgs:
            context_parts.append(f"{m.get('role')}: {m.get('content')}")
            
        context_str = "\n".join(context_parts) if context_parts else None

        # 3. Instantiate Provider
        if settings.GEMINI_API_KEY:
            provider = GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
        else:
            provider = MockChatProvider()
            
        chat_service = ChatService(provider, db=self.db)
        
        # 4. Handle attachment downloads from Storage for the LLM
        import base64
        import mimetypes
        from urllib.parse import urlparse
        from app.services.storage.storage_service import storage_service
        from app.utils.pdf_generator import generate_minimal_pdf

        def extract_file_key(url: str) -> str:
            if not url:
                return ""
            if "/storage/view/" in url:
                return url.split("/storage/view/")[-1]
            if "/view/" in url:
                return url.split("/view/")[-1]
            if url.startswith("http"):
                try:
                    path = urlparse(url).path
                    if "/storage/view/" in path:
                        return path.split("/storage/view/")[-1]
                    if "/view/" in path:
                        return path.split("/view/")[-1]
                except Exception:
                    pass
            return url.lstrip("/")

        file_dict = None
        # Handle uploaded images
        if image_url:
            try:
                img_key = extract_file_key(image_url)
                if storage_service.file_exists(img_key):
                    file_content = storage_service.download_file(img_key)
                    base64_data = base64.b64encode(file_content).decode("utf-8")
                    guessed_mime, _ = mimetypes.guess_type(img_key)
                    file_dict = {
                        "base64": base64_data,
                        "mime_type": guessed_mime or "image/png"
                    }
            except Exception as ex:
                logger.error(f"Failed to download image from storage: {ex}")

        # Handle uploaded audios (voice recordings)
        elif audio_url:
            try:
                aud_key = extract_file_key(audio_url)
                if storage_service.file_exists(aud_key):
                    file_content = storage_service.download_file(aud_key)
                    base64_data = base64.b64encode(file_content).decode("utf-8")
                    guessed_mime, _ = mimetypes.guess_type(aud_key)
                    file_dict = {
                        "base64": base64_data,
                        "mime_type": guessed_mime or "audio/webm"
                    }
            except Exception as ex:
                logger.error(f"Failed to download audio from storage: {ex}")

        # Fallback to legacy base64 if no URLs but file object is present
        elif file:
            file_dict = {"base64": file.base64, "mime_type": file.mime_type}

        res = await chat_service.get_response(user_message=message, context=context_str, file=file_dict, rag_services=rag_services)

        # 5. Handle Server-Generated PDF Upload
        if res.get("pdfFile"):
            try:
                pdf_filename = res.get("pdfFile")
                # Generate minimal pdf bytes
                pdf_bytes = generate_minimal_pdf(
                    title=pdf_filename.replace(".pdf", "").replace("_", " ").title(),
                    text_content=res.get("text", ""),
                    table_data=res.get("tableData")
                )
                # Define upload path key
                pdf_key = f"generated_pdfs/{session.id}/{pdf_filename}"
                storage_service.upload_file(
                    file_content=pdf_bytes,
                    file_key=pdf_key,
                    content_type="application/pdf"
                )
                # Build download link URL
                if settings.R2_PUBLIC_URL:
                    download_url = f"{settings.R2_PUBLIC_URL.rstrip('/')}/{pdf_key}"
                else:
                    download_url = f"/api/v1/storage/view/{pdf_key}"
                # Replace the name with the fetch URL
                res["pdfFile"] = download_url
            except Exception as ex:
                logger.error(f"Failed to generate or upload PDF to bucket: {ex}")
        
        # Serialized JSON response to write to DB content field
        response_json_str = json.dumps(res)
        
        # 6. Persist turn in DB
        user_msg = await self.message_repo.create({
            "session_id": session.id, 
            "role": "user", 
            "content": message,
            "audio_url": audio_url,
            "image_url": image_url
        })
        
        # Save to message_attachments table if URL is provided
        if audio_url:
            from app.models.rag.conversation import MessageAttachment
            file_key = extract_file_key(audio_url)
            attachment = MessageAttachment(
                message_id=user_msg.id,
                file_type="audio",
                file_url=audio_url,
                file_key=file_key
            )
            self.db.add(attachment)
            
        if image_url:
            from app.models.rag.conversation import MessageAttachment
            file_key = extract_file_key(image_url)
            attachment = MessageAttachment(
                message_id=user_msg.id,
                file_type="image",
                file_url=image_url,
                file_key=file_key
            )
            self.db.add(attachment)
            
        generation_path = "gemini" if settings.GEMINI_API_KEY else "mock"
        await self.message_repo.create({
            "session_id": session.id,
            "role": "assistant",
            "content": response_json_str,
            "citations": [],
            "generation_path": generation_path,
        })

        # Cache new user and assistant message into Redis active window
        await cache_message(str(session.id), {"role": "user", "content": message})
        await cache_message(str(session.id), {"role": "assistant", "content": res.get("text", "")})

        # Score how relevant this answer was to what was asked (Tripo KPI target: >= 90%).
        # Best-effort — persistence/scoring failures never break the chat response.
        from app.scripts.relevance_tracker import record_answer_relevance
        relevance_result = await record_answer_relevance(
            self.db,
            query=message,
            answer=res.get("text", ""),
            session_id=session.id,
            user_id=user_id,
            generation_path=generation_path,
        )

        await self.db.commit()
        
        # Trigger history memory compaction
        await compact_session_history(str(session.id), provider, self.db)
        
        # 6. Parse links to citations if present
        citations = []
        if res.get("links"):
            for lnk in res["links"]:
                citations.append(Citation(
                    source_id=lnk.get("href", "#"),
                    title=lnk.get("label", "Link"),
                    snippet=lnk.get("description")
                ))
                
        return ChatResponse(
            session_id=session.id,
            answer=response_json_str,
            citations=citations,
            generation_path=generation_path,
            confidence=relevance_result.score,
            pending_confirmation=None,
            tool_results=[]
        )

    async def list_sessions(self, user_id: UUID) -> List[ConversationSessionResponse]:
        if not self.session_repo:
            raise ValueError("Database session is not initialized")
        sessions = await self.session_repo.list_by_user(user_id)
        return [ConversationSessionResponse.model_validate(s) for s in sessions]

    async def get_session_messages(self, user_id: UUID, session_id: UUID) -> List[ConversationMessageResponse]:
        if not self.session_repo or not self.message_repo:
            raise ValueError("Database session is not initialized")
        
        session = await self.session_repo.get_by_id_and_user(session_id, user_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
        
        messages = await self.message_repo.list_by_session(session_id)
        return [ConversationMessageResponse.model_validate(m) for m in messages]

    async def delete_session(self, user_id: UUID, session_id: UUID) -> bool:
        if not self.session_repo:
            raise ValueError("Database session is not initialized")
        
        session = await self.session_repo.get_by_id_and_user(session_id, user_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
        
        success = await self.session_repo.delete(session_id)
        await self.db.commit()
        return success
