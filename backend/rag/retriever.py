# Retrieves relevant scheme rule chunks from ChromaDB using semantic search.
# Filters queries strictly by scheme_id so only guidelines for the selected scheme are returned.

import os
import chromadb
from chromadb.utils import embedding_functions

# Disable tokenizer parallelism warning when running in multithreaded servers.
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
os.environ.setdefault("HF_HUB_OFFLINE", "1")

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROMA_DIR = os.path.join(BASE_DIR, "data", "chroma_db")

_collection = None


# Opens and caches the persistent ChromaDB collection for querying scheme rules.
def _get_read_collection():
    global _collection
    if _collection is None:
        client = chromadb.PersistentClient(path=CHROMA_DIR)
        embedding_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name="all-MiniLM-L6-v2"
        )
        _collection = client.get_or_create_collection(
            name="schemes",
            embedding_function=embedding_fn
        )
    return _collection


# Queries ChromaDB for the top k chunks matching a question, restricted to a specific scheme.
def get_scheme_rules(scheme_id: str, question: str, k: int = 4) -> list[str]:
    collection = _get_read_collection()

    results = collection.query(
        query_texts=[question],
        n_results=k,
        where={"scheme_id": scheme_id}
    )

    if results and "documents" in results and len(results["documents"]) > 0:
        return results["documents"][0]

    return []
