# SAKHI Architectural Blueprint

## 1. System Topology

SAKHI is designed with a decoupled, modular 3-tier architecture:

```
[ User (Voice Audio / Text Input) ]
                 |
                 v
   +----------------------------+
   |   React + Vite Frontend    |  (Desktop-First SaaS, Tailwind, Recharts)
   +----------------------------+
                 |
        REST API / HTTP JSON
                 |
                 v
   +----------------------------+
   |      FastAPI Backend       |
   |----------------------------|
   | - Auth & Business Scoping  |
   | - Deterministic Calculator |  <-- Python Decimal Arithmetic
   | - Speech & LLM Orchestrator|  <-- Fallback-protected provider
   +----------------------------+
         |                 |
         v                 v
   +-----------+    +-----------------------+
   | SQLite DB |    | Local Ollama / Whisper|
   | (Dev/Prod)|    | (Qwen2.5 / Whisper)   |
   +-----------+    +-----------------------+
```

## 2. Voice-to-Ledger Intelligence Pipeline

The voice pipeline implements a strict Human-in-the-Loop (HITL) pattern to ensure **Zero Hallucination** in financial ledgers:

```
1. Audio Input (WebM/WAV)
       │
       ▼
2. Speech-to-Text (faster-whisper)
       │  Language auto-detection (Kannada, Hindi, English)
       ▼
3. Raw Transcript
       │
       ▼
4. LLM Structured Extraction (Ollama / Qwen2.5-1.5B)
       │  Produces JSON: event_type, product, qty, total_amount, payment_method
       ▼
5. Validation Layer (Pydantic & Python business rules)
       │  Validates positive amounts, valid units, missing information flags
       ▼
6. Interactive Confirmation Gate (UI Modal)
       │  User reviews, optionally edits fields, and confirms
       ▼
7. Database Commit & Atomic Inventory Sync
```

## 3. Strict Financial Isolation & Integrity
- **No Mock Figures**: When a user registers, every dashboard KPI reads ₹0.00 until actual transactions are saved.
- **Tenant Isolation**: Every query filters by `business_id == current_user.business_id`. One business can never access or modify records of another enterprise.
- **Cash vs. Credit Separation**:
  - Credit sales are recorded as receivables, increasing `customer.outstanding_balance`.
  - Cash received strictly counts cash payments and settlement transactions, never pending credit.
- **Deterministic Python Engine**:
  - All calculations (`get_total_revenue`, `get_total_expenses`, `get_cash_received`, `get_outstanding_receivables`, `estimate_profit`) reside in `app.services.financial.calculator`.
  - The LLM never calculates balances directly. It receives verified JSON numbers calculated by Python and explains them in simple language.
