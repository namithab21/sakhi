# SAKHI (ಸಖಿ / सखी)
### Multilingual Voice-to-Business Intelligence Platform for Women-Led Micro-Enterprises

SAKHI is a production-minded web application engineered for women micro-entrepreneurs across India—such as home-based food producers, tailoring shops, handicraft artisans, and Self-Help Groups (SHGs). It enables entrepreneurs to run their businesses through natural voice interaction in **Kannada**, **Hindi**, or **English**, backed by deterministic accounting calculations, batch costing, customer credit management, and an explainable AI business advisor.

---

## Key Features

1. **Voice-to-Ledger Intelligence**: Speak natural sentences (e.g., *"Today I sold 10 packets of papad for 250 rupees"*, *"ಇಂದು ನಾನು 20 ಪ್ಯಾಕೆಟ್ ಮಾರಿದ್ದೇನೆ"*, *"आज मैंने 500 रुपये का कच्चा माल खरीदा"*). The voice module transcribes and extracts structured events with a human-in-the-loop confirmation gate before any database entry is committed.
2. **Strict Data Integrity Guarantee**:
   - Zero mock data or fabricated numbers.
   - Financial balances originate strictly from verified database records.
   - For a fresh account, revenue, expenses, and credit show ₹0 with clean empty states.
3. **Deterministic Financial Engine**:
   - Written in Python using `Decimal` arithmetic.
   - The LLM never calculates balances or modifies tables directly.
   - Distinguishes revenue, cash received, and outstanding credit without assuming credit sales equal cash in hand.
4. **Inventory & Atomic Batch Production**:
   - Raw material catalogue and finished product stock.
   - Batch-based manufacturing: consumes raw materials, incorporates packaging and direct expenses, and increments finished products atomically.
   - Calculates exact production cost per unit.
5. **Customer & Credit Ledger**:
   - Track credit given to retail buyers and partial/full settlement payments.
6. **SAKHI AI Business Advisor**:
   - Explains business telemetry in plain language without hallucinations or unwarranted financial guarantees.

---

## Tech Stack

- **Backend**: Python 3.14, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, Python-Jose (JWT), Passlib (Bcrypt).
- **Frontend**: React 18, Vite, Tailwind CSS v3, React Router v7, TanStack Query, Recharts, Lucide React, Zustand.
- **Database**: SQLite (WAL mode, foreign keys enforced) with seamless migration compatibility to PostgreSQL.
- **Speech & AI**: `faster-whisper` (multilingual STT), Ollama / Qwen2.5 1.5B (modular provider with deterministic fallback).
- **Testing**: Pytest (backend, 28 tests passing), Vitest (frontend, 3 tests passing).

---

## Quick Start Guide

### 1. Prerequisites
- Python 3.10+ (Tested on Python 3.14)
- Node.js 18+ (Tested on Node.js v24.14.0, npm 11.9.0)

### 2. Backend Setup
```bash
cd backend
# Create and activate virtual environment (optional but recommended)
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI server
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
API Documentation will be available at: `http://127.0.0.1:8000/api/docs`

### 3. Frontend Setup
```bash
cd frontend
# Install dependencies
npm install

# Start development server
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Running Automated Tests
```bash
# Run backend tests (28 tests)
cd backend
python -m pytest tests/ -v

# Run frontend tests
cd frontend
npx vitest run
```

---

## Project Structure
```text
sakhi/
├── backend/
│   ├── app/
│   │   ├── api/v1/         # Endpoints (auth, biz, transactions, products, production, customers, analytics, voice, advisor)
│   │   ├── core/           # Config, database setup, JWT security
│   │   ├── models/         # SQLAlchemy models (User, Business, Transaction, Product, Batch, Customer)
│   │   ├── schemas/        # Pydantic v2 validation models
│   │   └── services/       # Financial calculator, AI extractor, LLM provider, Speech
│   ├── tests/              # Pytest suite
│   ├── main.py             # FastAPI entrypoint
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/     # UI primitives & Sidebar layout
│   │   ├── hooks/          # React Query API integrations
│   │   ├── pages/          # Auth, Dashboard, Transactions, Inventory, Production, Customers, Analytics, Voice, Advisor, Settings
│   │   ├── store/          # Zustand auth state
│   │   └── test/           # Vitest unit test suite
│   └── package.json
├── ARCHITECTURE.md
├── DATABASE_SCHEMA.md
├── API_DOCUMENTATION.md
├── TEST_REPORT.md
└── IMPLEMENTATION_REPORT.md
```
