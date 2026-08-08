import re
from typing import List, Optional
from uuid import uuid4


def chunk_text(text: str, *, max_chars: int = 800, overlap: int = 100, metadata: Optional[dict] = None) -> List[dict]:
    """Simple sentence-boundary chunker with a small overlap between consecutive chunks."""
    text = text.strip()
    if not text:
        return []

    sentences = re.split(r"(?<=[.!?])\s+", text)
    raw_chunks: List[str] = []
    current = ""

    for sentence in sentences:
        if len(current) + len(sentence) + 1 <= max_chars:
            current = f"{current} {sentence}".strip()
        else:
            if current:
                raw_chunks.append(current)
            current = sentence
    if current:
        raw_chunks.append(current)

    overlapped: List[str] = []
    for i, c in enumerate(raw_chunks):
        if i > 0 and overlap > 0:
            prev_tail = raw_chunks[i - 1][-overlap:]
            c = f"{prev_tail} {c}"
        overlapped.append(c)

    return [{"id": str(uuid4()), "text": c, "metadata": dict(metadata or {})} for c in overlapped]
