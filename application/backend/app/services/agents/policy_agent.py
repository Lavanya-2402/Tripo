import json
import logging
from app.core.config import settings
from app.services.chat.providers import GeminiChatProvider, MockChatProvider
from app.services.agents.state import AgentState
from app.services.chat.guardrails import clean_output_format

logger = logging.getLogger(__name__)

SUPPORT_CONTACT = "support@tripo.com"


def get_default_provider():
    if settings.GEMINI_API_KEY:
        return GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
    return MockChatProvider()


def _format_chunk_context(chunks) -> str:
    lines = []
    for c in chunks:
        title = c.metadata.get("title") or c.metadata.get("source") or "Tripo Policy"
        lines.append(f"[Source: {title}]\n{c.text}")
    return "\n\n---\n\n".join(lines)


async def policy_agent_node(state: AgentState) -> dict:
    """
    Answers questions about Tripo's Terms & Conditions and operational policies
    (booking, cancellation, refund, privacy, payment security, etc.) by retrieving
    grounded chunks from the RAG knowledge base (app/data/knowledge_base/*.txt) via
    the shared RetrievalPipeline, then asking the LLM to answer strictly from that
    retrieved context. Never invents refund amounts, deadlines or policy terms that
    aren't present in the retrieved chunks (see POLICY 23.3 in the knowledge base).
    """
    provider = get_default_provider()
    query = state["query"]
    rag = state.get("rag_services")

    chunks = []
    if rag and getattr(rag, "retrieval", None):
        try:
            chunks = await rag.retrieval.retrieve(query, metadata_filter={"type": "policy"}, limit=5)
        except Exception as e:
            logger.warning(f"PolicyAgent: retrieval failed, falling back to unfiltered search: {e}")
            try:
                chunks = await rag.retrieval.retrieve(query, limit=5)
                chunks = [c for c in chunks if c.metadata.get("type") == "policy"] or chunks
            except Exception as e2:
                logger.warning(f"PolicyAgent: retrieval unavailable: {e2}")

    if not chunks:
        final_output = {
            "text": (
                "I couldn't find that specific detail in Tripo's Terms & Conditions or policy documents right now. "
                f"Please reach out to Tripo Support at **{SUPPORT_CONTACT}** with your booking reference and we'll clarify."
            ),
            "tableData": None,
            "links": None,
            "pdfFile": None
        }
        return {"final_output": final_output, "next_node": "__end__"}

    context = _format_chunk_context(chunks)

    system_prompt = (
        "You are Tripo's policy and terms-of-service assistant. Answer the user's question about Tripo's "
        "Terms & Conditions, booking rules, cancellation rules, refund rules, privacy policy, payment security, "
        "or any other operational policy, using ONLY the policy context provided below. Each context block is "
        "tagged with its [Source: ...] document.\n\n"
        "Rules you MUST follow:\n"
        "1. Ground every factual claim (percentages, deadlines, timeframes, amounts) strictly in the provided context. "
        "Never invent a refund amount, cancellation deadline, or rule that is not present in the context.\n"
        "2. If the context does not contain enough information to answer, say so plainly and recommend the user "
        f"contact Tripo Support at {SUPPORT_CONTACT} with their booking reference. Do not guess.\n"
        "3. Mention the relevant policy/section (e.g. 'Policy 3 — Cancellation Policy' or 'Terms section 13 — Refunds') "
        "when citing a rule, so the user can see where it came from.\n"
        "4. Keep the tone clear, factual and reassuring — this may involve money, so precision matters more than warmth.\n\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Your grounded answer citing the relevant policy/section (Markdown supported).\",\n"
        "  \"tableData\": null,\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "Do not write markdown codeblocks. Return raw JSON text only."
    )

    try:
        raw_res = await provider.generate_response(
            system_prompt=system_prompt,
            user_message=query,
            context=context,
            file=state.get("file")
        )
        cleaned = clean_output_format(raw_res)
        parsed = json.loads(cleaned)
        final_output = {
            "text": parsed.get("text") or cleaned,
            "tableData": None,
            "links": None,
            "pdfFile": None
        }
    except Exception as e:
        logger.warning(f"PolicyAgent formatting failed, falling back to raw retrieved context: {e}")
        top = chunks[0]
        title = top.metadata.get("title") or "Tripo Policy"
        final_output = {
            "text": (
                f"Based on **{title}**: {top.text[:600].strip()}\n\n"
                f"For further clarification, please contact Tripo Support at **{SUPPORT_CONTACT}**."
            ),
            "tableData": None,
            "links": None,
            "pdfFile": None
        }

    return {"final_output": final_output, "next_node": "__end__"}
