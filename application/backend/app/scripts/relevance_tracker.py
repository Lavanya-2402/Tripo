"""
Standalone relevance-tracking utility for Tripo's conversational AI answers.

Tripo's success KPI (see docs/application/ABOUT_APPLICATION.md, section 9) requires
itinerary/answer relevance of >= 90%. This module is the single source of truth for
scoring "how relevant is this answer to the question that was asked", and it is used
two ways:

  1. Live scoring — app/controllers/chat_controller.py calls `record_answer_relevance`
     after every chat turn to score + persist the answer's relevance in real time.
  2. Standalone auditing — run this file directly to backfill/audit relevance scores
     over existing conversation history and print a pass-rate report, independent of
     the running API process:

        python -m app.scripts.relevance_tracker --backfill --limit 200

The admin observability dashboard (/admin/observability/summary) aggregates the
`answer_relevance_logs` table this module writes to and highlights whether the
rolling average is at or above the 90% target.
"""
import argparse
import asyncio
import logging
import re
from dataclasses import dataclass
from typing import List, Optional
from uuid import UUID

logger = logging.getLogger(__name__)

# Tripo's KPI: itinerary/answer relevance must be >= 90% (see REQUIREMENT.md).
RELEVANCE_PASS_THRESHOLD = 0.90

_LOW_SUBSTANCE_PHRASES = [
    "experiencing issues processing your request",
    "i am experiencing issues",
]


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+", (text or "").lower())


def _lexical_overlap_score(query: str, answer: str) -> float:
    """Fraction of the query's distinct terms that also appear in the answer —
    a cheap proxy for topical relevance that needs no model/API call."""
    q_tokens = set(_tokenize(query))
    a_tokens = set(_tokenize(answer))
    if not q_tokens or not a_tokens:
        return 0.0
    return len(q_tokens & a_tokens) / len(q_tokens)


def _substance_score(answer: str) -> float:
    """Penalizes empty, very short, or generic-failure answers that technically
    responded but didn't actually address anything."""
    if not answer or not answer.strip():
        return 0.0
    lowered = answer.lower()
    if any(p in lowered for p in _LOW_SUBSTANCE_PHRASES):
        return 0.2
    if len(answer.strip()) < 20:
        return 0.4
    return 1.0


_embedder = None


def _get_embedder():
    global _embedder
    if _embedder is None:
        from app.core.config import settings
        from app.services.retrieval.embeddings import get_embedder
        _embedder = get_embedder(settings)
    return _embedder


async def _semantic_similarity(query: str, answer: str) -> Optional[float]:
    """Cosine similarity between query/answer embeddings, reusing the same
    embedder as the RAG retrieval pipeline. Returns None (falls back to
    lexical-only scoring) if the embedding model isn't available."""
    try:
        embedder = _get_embedder()
        q_vec, a_vec = await embedder.embed([query, answer])
        dot = sum(x * y for x, y in zip(q_vec, a_vec))
        norm_q = sum(x * x for x in q_vec) ** 0.5
        norm_a = sum(y * y for y in a_vec) ** 0.5
        if norm_q == 0 or norm_a == 0:
            return None
        cosine = dot / (norm_q * norm_a)
        # Map cosine's [-1, 1] range onto a [0, 1] relevance scale.
        return max(0.0, min(1.0, (cosine + 1) / 2))
    except Exception as e:
        logger.warning(f"Semantic relevance scoring unavailable, using lexical-only score: {e}")
        return None


@dataclass
class RelevanceResult:
    score: float
    is_relevant: bool
    method: str


async def score_relevance(query: str, answer: str) -> RelevanceResult:
    """Blends semantic similarity (when available) with lexical overlap and an
    answer-substance heuristic into a single 0-1 relevance score. This is a
    lightweight, dependency-light proxy for RAG "answer relevance" (in the spirit
    of RAGAS/DeepEval faithfulness scoring) that needs no external judge-LLM call,
    so it's cheap enough to run on every chat turn without hurting latency."""
    lexical = _lexical_overlap_score(query, answer)
    substance = _substance_score(answer)
    semantic = await _semantic_similarity(query, answer)

    if semantic is not None:
        score = 0.6 * semantic + 0.25 * lexical + 0.15 * substance
        method = "embedding_cosine+lexical"
    else:
        score = 0.7 * lexical + 0.3 * substance
        method = "lexical_only"

    score = max(0.0, min(1.0, score))
    return RelevanceResult(score=score, is_relevant=score >= RELEVANCE_PASS_THRESHOLD, method=method)


async def record_answer_relevance(
    db,
    *,
    query: str,
    answer: str,
    session_id: Optional[UUID] = None,
    user_id: Optional[UUID] = None,
    generation_path: Optional[str] = None,
) -> RelevanceResult:
    """Scores one Q/A turn and persists it to answer_relevance_logs. Best-effort:
    any persistence failure is logged and swallowed so it never breaks the
    caller's request (e.g. the live /chat endpoint)."""
    from app.models.system.relevance_log import AnswerRelevanceLog

    result = await score_relevance(query, answer)
    try:
        db.add(AnswerRelevanceLog(
            session_id=session_id,
            user_id=user_id,
            generation_path=generation_path,
            query=(query or "")[:4000],
            answer=(answer or "")[:4000],
            relevance_score=result.score,
            is_relevant=result.is_relevant,
            scoring_method=result.method,
        ))
        await db.flush()
    except Exception as e:
        logger.warning(f"Failed to persist relevance log: {e}")
    return result


# ─── Standalone CLI: backfill/audit relevance over existing conversation history ──

async def _run_backfill(limit: int) -> None:
    import json as _json
    from sqlalchemy import select
    from app.core.database import AsyncSessionLocal
    from app.models.rag.conversation import ConversationMessage

    async with AsyncSessionLocal() as db:
        stmt = (
            select(ConversationMessage)
            .where(ConversationMessage.role == "assistant")
            .order_by(ConversationMessage.created_at.desc())
            .limit(limit)
        )
        assistant_msgs = (await db.execute(stmt)).scalars().all()

        scored_relevant, total = 0, 0
        for msg in assistant_msgs:
            prev_stmt = (
                select(ConversationMessage)
                .where(
                    ConversationMessage.session_id == msg.session_id,
                    ConversationMessage.role == "user",
                    ConversationMessage.created_at < msg.created_at,
                )
                .order_by(ConversationMessage.created_at.desc())
                .limit(1)
            )
            user_msg = (await db.execute(prev_stmt)).scalar_one_or_none()
            if not user_msg:
                continue

            answer_text = msg.content
            try:
                parsed = _json.loads(msg.content)
                answer_text = parsed.get("text", msg.content)
            except Exception:
                pass

            result = await record_answer_relevance(
                db,
                query=user_msg.content,
                answer=answer_text,
                session_id=msg.session_id,
                generation_path=msg.generation_path,
            )
            total += 1
            if result.is_relevant:
                scored_relevant += 1
            print(f"[{result.score:.2f}] {'PASS' if result.is_relevant else 'FAIL'}  {user_msg.content[:70]!r}")

        await db.commit()

        if total:
            pass_rate = scored_relevant / total * 100
            print(
                f"\nBackfilled {total} answers. "
                f"Relevance pass rate (>= {int(RELEVANCE_PASS_THRESHOLD * 100)}%): {pass_rate:.1f}%"
            )
        else:
            print("No scoreable conversation turns found (need at least one user+assistant pair per session).")


def main():
    parser = argparse.ArgumentParser(description="Tripo answer-relevance tracker")
    parser.add_argument("--backfill", action="store_true", help="Score and persist relevance for recent conversation history")
    parser.add_argument("--limit", type=int, default=200, help="Max assistant messages to backfill (default: 200)")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

    if args.backfill:
        asyncio.run(_run_backfill(args.limit))
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
