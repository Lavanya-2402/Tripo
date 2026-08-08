from dataclasses import dataclass
from app.services.llm.router import ResilientLLMRouter
from app.services.chat.reference.rag_cache import RagCache
from app.services.retrieval.embeddings import Embedder
from app.services.retrieval.engine import RetrievalPipeline
from app.services.retrieval.stores import QdrantVectorStore


@dataclass
class RagServices:
    """App-wide singletons built once at startup — expensive to construct per
    request (loading the embedding model, opening the Qdrant client)."""
    cache: RagCache
    embedder: Embedder
    vector_store: QdrantVectorStore
    retrieval: RetrievalPipeline
    llm_router: ResilientLLMRouter
