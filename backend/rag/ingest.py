# Ingests scheme guideline text files into a persistent ChromaDB vector store.
# Splits documents into overlapping character chunks and embeds them using sentence-transformers.

import os
import chromadb
from chromadb.utils import embedding_functions

# Directory paths for schemes text files and the persistent Chroma database.
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMES_DIR = os.path.join(BASE_DIR, "data", "schemes")
CHROMA_DIR = os.path.join(BASE_DIR, "data", "chroma_db")


# Splits a plain text string into fixed-size chunks with overlap using a plain while loop.
def split_text_into_chunks(text: str, chunk_size: int = 500, overlap: int = 100) -> list[str]:
    chunks = []
    start = 0
    text_length = len(text)
    step = chunk_size - overlap

    while start < text_length:
        end = start + chunk_size
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        start += step

    return chunks


# Returns a persistent ChromaDB collection configured with the all-MiniLM-L6-v2 embedding model.
def get_chroma_collection():
    os.makedirs(CHROMA_DIR, exist_ok=True)
    client = chromadb.PersistentClient(path=CHROMA_DIR)
    embedding_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
        model_name="all-MiniLM-L6-v2"
    )
    # Remove previous collection if it exists so re-indexing starts fresh.
    try:
        client.delete_collection("schemes")
    except Exception:
        pass

    return client.create_collection(
        name="schemes",
        embedding_function=embedding_fn
    )


# Reads all .txt files from data/schemes/, chunks them, and stores them in ChromaDB.
def ingest_all_schemes():
    collection = get_chroma_collection()
    total_chunks = 0

    for filename in os.listdir(SCHEMES_DIR):
        if not filename.endswith(".txt"):
            continue

        scheme_id = os.path.splitext(filename)[0]
        file_path = os.path.join(SCHEMES_DIR, filename)

        with open(file_path, "r", encoding="utf-8") as f:
            text = f.read()

        chunks = split_text_into_chunks(text, chunk_size=500, overlap=100)
        ids = [f"{scheme_id}_{i}" for i in range(len(chunks))]
        metadatas = [{"scheme_id": scheme_id, "source_file": filename} for _ in chunks]

        if chunks:
            collection.add(
                ids=ids,
                documents=chunks,
                metadatas=metadatas
            )
            total_chunks += len(chunks)
            print(f"Indexed {len(chunks)} chunks for {scheme_id}")

    print(f"Ingestion complete. Total chunks stored: {total_chunks}")


if __name__ == "__main__":
    ingest_all_schemes()

