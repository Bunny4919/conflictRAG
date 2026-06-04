# ConflictRAG: Production-Grade Multi-Source RAG Answer Engine

ConflictRAG is a real-world Retrieval-Augmented Generation (RAG) system featuring intent classification, semantic retrieval, side-by-side conflict detection, automated grounding evaluation, and a real-time system audit dashboard. It is structured as a monorepo containing a high-performance **FastAPI backend** and a modern, modular **React + TypeScript frontend**.

---

## 🗺️ System Architecture

```
                       ┌───────────────────────┐
                       │      Frontend UI      │
                       │ (React 19, TS, CSS)   │
                       └───────────┬───────────┘
                                   │
                                   ▼ [POST /api/query]
                       ┌───────────────────────┐
                       │      FastAPI App      │
                       └───────────┬───────────┘
                                   │
         ┌─────────────────────────┼─────────────────────────┐
         ▼                         ▼                         ▼
┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│   Query Intell   │      │ Vector Retrieval │      │ Conflict Radar   │
│ (Intent/Entity)  │      │ (In-Memory Qdrant│      │ (Discrepancy     │
│  Extraction      │      │  all-MiniLM-L6)  │      │  Resolution)     │
└──────────────────┘      └──────────────────┘      └──────────────────┘
         │                         │                         │
         └─────────────────────────┼─────────────────────────┘
                                   ▼
                        ┌─────────────────────┐
                        │   LLM Generator     │
                        │ (Cited Markdown Res)│
                        └──────────┬──────────┘
                                   │
         ┌─────────────────────────┴─────────────────────────┐
         ▼                                                   ▼
┌──────────────────┐                                ┌──────────────────┐
│ RAGAS Evaluation │                                │ Relational DB Log│
│ (Faithfulness,   │                                │ (SQLAlchemy,     │
│  Precision/Recall│                                │  SQLite/Postgres)│
└──────────────────┘                                └──────────────────┘
```

---

## 📂 Project Structure

```
conflict-rag/
├── README.md                   # Setup guide and architecture overview
├── backend/
│   ├── main.py                 # FastAPI entrance & lifespan manager
│   ├── api/
│   │   ├── config.py           # Configuration values (Pydantic settings)
│   │   ├── schemas.py          # Pydantic request/response validation schemas
│   │   ├── routes/
│   │   │   ├── query.py        # /api/query RAG execution path
│   │   │   ├── feedback.py     # /api/feedback RLHF submission
│   │   │   └── analytics.py    # /api/analytics aggregated DB metrics
│   │   └── services/
│   │       ├── query_understanding.py  # Intent extraction & query expansion
│   │       ├── conflict_detection.py   # Side-by-side contradiction checks
│   │       ├── generator.py            # cited generator (with local synthesis fallback)
│   │       └── evaluator.py            # RAGAS metrics calculator
│   ├── retrieval/
│   │   ├── engine.py           # In-memory Qdrant client & TF-IDF embedding fallback
│   │   └── seed_data.md        # Seed markdown document dataset
│   ├── database/
│   │   ├── connection.py       # DB pool setup (SQLite/PostgreSQL)
│   │   └── models.py           # SQLAlchemy tables
│   ├── tests/
│   │   └── test_backend.py     # Pytest suite
│   └── requirements.txt        # Backend dependencies
└── frontend/
    ├── package.json            # Frontend packages (Tailwind, Recharts, Framer Motion)
    ├── tsconfig.json           # TS configurations
    ├── vite.config.js          # Vite packager settings
    ├── tailwind.config.js      # Tailwind class utility overrides
    ├── postcss.config.js       # CSS prefixes config
    ├── index.html              # Frontend HTML root
    └── src/
        ├── App.tsx             # Main React view (Modularized under 500 lines)
        ├── main.tsx            # DOM mounting entry
        ├── index.css           # Global CSS variables, scrollbars & animations
        ├── types/
        │   └── chat.ts         # TypeScript interfaces
        ├── hooks/
        │   └── useChat.ts      # State management custom hook
        ├── services/
        │   └── api/
        │       └── chatService.ts # Client API methods
        └── components/
            ├── chat/           # Chat list modules
            ├── dashboard/
            │   └── AnalyticsDashboard.tsx # Recharts-powered system monitor panel
            └── panels/
                ├── ConflictRadar.tsx      # SVG-based discrepancy chart
                ├── EvaluationPanel.tsx    # RAGAS progress bars
                └── SourcesPanel.tsx       # Checked sources matching scores
```

---

## ⚡ Setup & Run Instructions

### Prerequisites
* Python 3.10+
* Node.js 18+ (with `npm`)

### 1. Run Backend (FastAPI)

1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # macOS/Linux:
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the backend server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```
   The backend will be running at `http://localhost:8000`. Swagger API docs are accessible at `http://localhost:8000/docs`.
   *Note: On startup, the backend automatically sets up a local SQLite database (`conflictrag.db`) and indexes the seed documents into Qdrant.*

### 2. Run Frontend (Vite)

1. Open a new terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## 🧪 Running Tests

To run the automated Python backend tests, run the following commands in the active virtual environment:
```bash
cd backend
pytest
```

---

## 📊 Core RAG Components

1. **Query Intelligence**: Intent classifier (math, visa, scholarship, admission) coupled with entity extraction and query rewriting to maximize vector search hits.
2. **Retrieval**: Uses Qdrant in-memory client. If `sentence-transformers` is installed, it runs embeddings locally. Otherwise, it defaults to a lightweight, zero-download TF-IDF / Cosine Similarity local vectorizer.
3. **Conflict Radar**: Identifies numerical, date, or logical contradictions across retrieved documents. Calculates severity and updates an interactive concentric SVG radar.
4. **Evaluator**: Computes RAGAS-like metrics (Faithfulness, Relevancy, Precision, Recall) dynamically using word-overlaps and retrieval scores.
5. **System Audit Dashboard**: A side-panel powered by Recharts plotting real-time confidence history lines, evaluation metrics stacking areas, conflict severity distributions, and reinforcement learning rewards derived from user thumbs up/down feedback.
