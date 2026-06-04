import os
import re
import math
from typing import List, Dict, Any, Tuple
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct

# Fallback Embedder if sentence-transformers is not available or errors out
class LocalTFIDFEmbedder:
    def __init__(self, dimension: int = 384):
        self.dimension = dimension
        self.vocab = {}
        self.vocab_size = 0
        # Stopwords to filter out
        self.stopwords = {
            "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "to", "of", "in", "on", "at", 
            "by", "for", "with", "about", "against", "between", "into", "through", "during", "before", 
            "after", "above", "below", "from", "up", "down", "in", "out", "on", "off", "over", "under", 
            "again", "further", "then", "once", "here", "there", "when", "where", "why", "how", "all", 
            "any", "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not", 
            "only", "own", "same", "so", "than", "too", "very", "s", "t", "can", "will", "just", "don", "should", "now"
        }

    def _tokenize(self, text: str) -> List[str]:
        # Normalize and split on non-alphanumeric characters
        text = text.lower()
        words = re.findall(r"\b[a-z0-9]+\b", text)
        return [w for w in words if w not in self.stopwords and len(w) > 1]

    def fit(self, texts: List[str]):
        # Build vocabulary from texts
        for text in texts:
            tokens = self._tokenize(text)
            for token in tokens:
                if token not in self.vocab:
                    self.vocab[token] = len(self.vocab)
        self.vocab_size = len(self.vocab)

    def encode(self, texts: Any, **kwargs) -> Any:
        # Support both string and list of strings
        single = False
        if isinstance(texts, str):
            texts = [texts]
            single = True

        vectors = []
        for text in texts:
            tokens = self._tokenize(text)
            vector = [0.0] * self.dimension
            
            # Simple term frequency
            tf = {}
            for token in tokens:
                tf[token] = tf.get(token, 0) + 1
            
            # Populate vector indices based on token hash or vocab index
            for token, count in tf.items():
                # If token in vocab, use its index. Otherwise, hash it to fit in the dimension.
                if token in self.vocab:
                    idx = self.vocab[token] % self.dimension
                else:
                    idx = abs(hash(token)) % self.dimension
                vector[idx] += count
            
            # Normalize vector
            norm = math.sqrt(sum(val ** 2 for val in vector))
            if norm > 0:
                vector = [val / norm for val in vector]
            
            vectors.append(vector)

        return vectors[0] if single else vectors


class QdrantRetrievalEngine:
    def __init__(self, collection_name: str = "conflict_rag"):
        self.collection_name = collection_name
        self.client = QdrantClient(":memory:")  # Use in-memory Qdrant client
        self.vector_size = 384  # Matching 'all-MiniLM-L6-v2' vector size
        self.embedder = None
        self._init_embedder()
        self._init_collection()

    def _init_embedder(self):
        try:
            # Try to load sentence-transformers
            from sentence_transformers import SentenceTransformer
            print("Successfully imported sentence-transformers. Loading model 'all-MiniLM-L6-v2'...")
            self.embedder = SentenceTransformer('all-MiniLM-L6-v2')
        except ImportError:
            print("sentence-transformers not installed. Initializing local TF-IDF semantic embedder...")
            self.embedder = LocalTFIDFEmbedder(dimension=self.vector_size)
        except Exception as e:
            print(f"Failed to load sentence-transformers: {e}. Falling back to local embedder...")
            self.embedder = LocalTFIDFEmbedder(dimension=self.vector_size)

    def _init_collection(self):
        # Create Qdrant collection
        if self.client.collection_exists(self.collection_name):
            self.client.delete_collection(self.collection_name)
        self.client.create_collection(
            collection_name=self.collection_name,
            vectors_config=VectorParams(size=self.vector_size, distance=Distance.COSINE),
        )

    def fit_fallback_embedder(self, documents: List[Dict[str, Any]]):
        # If using our local embedder, fit it on the corpus vocabulary
        if isinstance(self.embedder, LocalTFIDFEmbedder):
            texts = [doc["text"] for doc in documents]
            self.embedder.fit(texts)

    def add_documents(self, documents: List[Dict[str, Any]]):
        self.fit_fallback_embedder(documents)
        
        points = []
        for i, doc in enumerate(documents):
            vector = self.embedder.encode(doc["text"])
            # Ensure vector is a list of floats (SentenceTransformer returns numpy array)
            if hasattr(vector, "tolist"):
                vector = vector.tolist()
            
            points.append(PointStruct(
                id=i,
                vector=vector,
                payload={
                    "text": doc["text"],
                    "source": doc["source"],
                    "trust_weight": doc.get("trust_weight", 0.8),
                    "last_updated": doc.get("last_updated", "2024")
                }
            ))
        
        self.client.upsert(
            collection_name=self.collection_name,
            wait=True,
            points=points
        )
        print(f"Ingested {len(points)} document chunks into Qdrant collection '{self.collection_name}'")

    def search(self, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        # Vector search
        query_vector = self.embedder.encode(query)
        if hasattr(query_vector, "tolist"):
            query_vector = query_vector.tolist()

        results = self.client.query_points(
            collection_name=self.collection_name,
            query=query_vector,
            limit=limit
        )

        sources = []
        for res in results.points:
            sources.append({
                "name": res.payload["source"],
                "text": res.payload["text"],
                "trust_weight": res.payload.get("trust_weight", 0.8),
                "last_updated": res.payload.get("last_updated", "2024"),
                "score": float(res.score)
            })
        
        return sources

    def load_and_index_seed_data(self, seed_file_path: str):
        if not os.path.exists(seed_file_path):
            print(f"Seed file not found: {seed_file_path}")
            return
        
        with open(seed_file_path, "r", encoding="utf-8") as f:
            content = f.read()
        
        # Simple Markdown parsing to split sections and paragraphs
        sections = content.split("## Section ")
        chunks = []
        
        for section in sections:
            if not section.strip():
                continue
            
            lines = section.split("\n")
            title = lines[0].strip()
            # Determine source and trust weight
            source_name = "General Knowledge"
            trust_weight = 0.85
            last_updated = "2024"
            
            if "Technical University of Munich" in title or "TUM" in title:
                source_name = "TUM Informatics Portal"
                trust_weight = 0.95
                last_updated = "2024"
            elif "DAAD Scholarship" in title:
                source_name = "DAAD EPOS Registry"
                trust_weight = 0.90
                last_updated = "2024"
            elif "German Student Visa" in title:
                source_name = "German Federal Foreign Office"
                trust_weight = 0.98
                last_updated = "2024"
            elif "Indian Government" in title:
                source_name = "Official Portal of PM India"
                trust_weight = 0.99
                last_updated = "2024"

            # Parse paragraphs
            paragraphs = []
            current_p = []
            for line in lines[1:]:
                line = line.strip()
                if not line:
                    if current_p:
                        paragraphs.append(" ".join(current_p))
                        current_p = []
                else:
                    current_p.append(line)
            if current_p:
                paragraphs.append(" ".join(current_p))

            for p in paragraphs:
                if len(p) > 20: # ignore trivial lines
                    chunks.append({
                        "text": p,
                        "source": source_name,
                        "trust_weight": trust_weight,
                        "last_updated": last_updated
                    })
        
        # Add some conflicting articles to trigger the conflict detector!
        # Conflict 1: TUM GRE requirement
        chunks.append({
            "text": "For the DAAD scholarship application for the EPOS program, GRE scores are optional and generally not queried in the application portal.",
            "source": "DAAD Portal Catalog",
            "trust_weight": 0.90,
            "last_updated": "2023"
        })
        chunks.append({
            "text": "The Department of Informatics at TU Munich strictly requires the GRE General Test for all applicants with a Bachelor degree from outside the EU/EEA. Applications without GRE are rejected immediately.",
            "source": "TUM CIT Department Guide",
            "trust_weight": 0.97,
            "last_updated": "2024"
        })

        # Conflict 2: Indian PM election date
        chunks.append({
            "text": "Narendra Modi took the official oath for his third consecutive term as Prime Minister of India on June 9, 2024.",
            "source": "Press Information Bureau India",
            "trust_weight": 0.99,
            "last_updated": "2024"
        })
        chunks.append({
            "text": "Following parliamentary consensus, the PM elect term was slated to begin on June 4, 2024, immediately following elections.",
            "source": "Informal Political Blog India",
            "trust_weight": 0.65,
            "last_updated": "2023"
        })

        # Conflict 3: Blocked Account value
        chunks.append({
            "text": "The required amount for the German blocked account to demonstrate financial capacity for student visa applications is 11,208 EUR per year, corresponding to 934 EUR per month.",
            "source": "German Embassy Bulletin",
            "trust_weight": 0.98,
            "last_updated": "2024"
        })
        chunks.append({
            "text": "Effective for late 2024, the German blocked account required amount for student visas has been updated to 11,904 EUR per year, enabling a monthly withdrawal limit of 992 EUR.",
            "source": "Schengen Visa News Portal",
            "trust_weight": 0.88,
            "last_updated": "2024"
        })

        self.add_documents(chunks)
