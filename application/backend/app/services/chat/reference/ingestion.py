import json
import logging
from pathlib import Path
from app.services.retrieval.chunking import chunk_text
from app.services.retrieval.embeddings import Embedder
from app.services.retrieval.stores import QdrantVectorStore

logger = logging.getLogger(__name__)


# __file__ is app/services/chat/reference/ingestion.py, so parents[3] is app/.
_APP_DIR = Path(__file__).resolve().parents[3]
DATA_FILE = _APP_DIR / "data" / "rag" / "destination_guides.json"
KNOWLEDGE_BASE_DIR = _APP_DIR / "data" / "knowledge_base"


def _load_destination_chunks() -> list:
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            destinations = json.load(f)
    except Exception as e:
        logger.error(f"Failed to load synthetic destination guides: {e}")
        return []

    chunks = []
    for dest in destinations:
        city = dest["city"]
        chunks.extend(chunk_text(dest["guide"], metadata={"city": city, "type": "guide"}))
        for i, review in enumerate(dest.get("reviews", [])):
            chunks.extend(chunk_text(review, metadata={"city": city, "type": "review", "review_index": i}))
    return chunks


def _load_policy_chunks() -> list:
    """Chunks every .txt file in app/data/knowledge_base/ (Tripo's Terms & Conditions,
    policy pack, etc.) and tags each chunk with metadata type="policy" so the policy
    agent can retrieve narrowly from just this corpus."""
    if not KNOWLEDGE_BASE_DIR.is_dir():
        return []

    chunks = []
    for path in sorted(KNOWLEDGE_BASE_DIR.glob("*.txt")):
        try:
            text = path.read_text(encoding="utf-8")
        except Exception as e:
            logger.error(f"Failed to read knowledge base file {path.name}: {e}")
            continue
        chunks.extend(chunk_text(
            text,
            max_chars=600,
            overlap=80,
            metadata={"type": "policy", "source": path.stem, "title": path.stem.replace("_", " ").title()},
        ))
    return chunks


async def ingest_if_empty(store: QdrantVectorStore, embedder: Embedder) -> int:
    """Idempotent per corpus: the destination guides/reviews and the policy/T&C
    knowledge base are gated independently, so a collection that was previously
    seeded with only one of them (e.g. an older deployment that predates the
    policy knowledge base) still gets the missing corpus ingested on the next
    startup, instead of being skipped outright just because the collection is
    non-empty."""
    all_chunks = []

    existing = await store.count()
    if existing == 0:
        all_chunks.extend(_load_destination_chunks())
    else:
        logger.info(f"Qdrant collection already has {existing} points, skipping destination guide ingestion")

    policy_already_indexed = await store.all_chunks(metadata_filter={"type": "policy"}, limit=1)
    if not policy_already_indexed:
        all_chunks.extend(_load_policy_chunks())
    else:
        logger.info("Policy knowledge base already indexed, skipping")

    if not all_chunks:
        return 0

    texts = [c["text"] for c in all_chunks]
    vectors = await embedder.embed(texts)
    await store.add(all_chunks, vectors)

    logger.info(f"Ingested {len(all_chunks)} chunks into Qdrant")
    return len(all_chunks)
