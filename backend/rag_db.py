import os
import chromadb
from chromadb.utils import embedding_functions

PERSIST_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")

# Initialize ChromaDB client
client = chromadb.PersistentClient(path=PERSIST_DIR)

# HuggingFace MiniLM for fast local embeddings
embedding_func = embedding_functions.DefaultEmbeddingFunction()

# Create or get collection
collection = client.get_or_create_collection(
    name="company_knowledge",
    embedding_function=embedding_func
)

def add_document(text: str, source: str):
    # Simple chunking by paragraph
    chunks = [c.strip() for c in text.split('\n') if len(c.strip()) > 30]
    
    if not chunks:
        return 0
    
    # We combine adjacent short paragraphs slightly to have better context
    final_chunks = []
    current = ""
    for c in chunks:
        current += c + " "
        if len(current) > 300:
            final_chunks.append(current.strip())
            current = ""
    if current:
        final_chunks.append(current.strip())
        
    ids = [f"{source}_{i}" for i in range(len(final_chunks))]
    metadatas = [{"source": source} for _ in final_chunks]
    
    collection.add(
        documents=final_chunks,
        metadatas=metadatas,
        ids=ids
    )
    return len(final_chunks)

def query_knowledge(query: str, n_results: int = 3) -> list:
    if collection.count() == 0:
        return []
        
    results = collection.query(
        query_texts=[query],
        n_results=n_results
    )
    
    if not results['documents'] or not results['documents'][0]:
        return []
        
    return results['documents'][0]
