from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
import json
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.models.product import Product, RawMaterial
from app.models.transaction import Transaction
from app.models.customer import Customer
from app.services.financial.calculator import get_dashboard_summary
from app.services.ai.llm_provider import get_llm_provider
from sqlalchemy import func

router = APIRouter()

ADVISOR_SYSTEM = """You are SAKHI Advisor, a helpful business assistant for women micro-entrepreneurs in India.

You receive verified, real business data alongside the user's question.
You MUST only use the data provided. NEVER invent numbers or facts.
If data is insufficient, say so clearly and honestly.

Respond in simple, friendly language. Keep responses concise and actionable.
Use Indian context (rupees, local business terms).
NEVER claim predictions are guaranteed. Always say "based on your records".
If the user asks in Hindi, respond in Hindi. If Kannada, respond in Kannada.
"""


class AdvisorQuery(BaseModel):
    question: str
    language: str = "en"


@router.post("/ask")
async def ask_advisor(
    business_id: int,
    payload: AdvisorQuery,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    business = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
        Business.is_active == True,
    ).first()
    if not business:
        raise HTTPException(404, "Business not found")

    # 1. Python calculates verified business data - LLM never touches raw DB
    summary = get_dashboard_summary(db, business_id)

    low_products = db.query(Product).filter(
        Product.business_id == business_id,
        Product.is_active == True,
        Product.low_stock_threshold != None,
        Product.stock_quantity <= Product.low_stock_threshold,
    ).all()

    low_materials = db.query(RawMaterial).filter(
        RawMaterial.business_id == business_id,
        RawMaterial.is_active == True,
        RawMaterial.low_stock_threshold != None,
        RawMaterial.stock_quantity <= RawMaterial.low_stock_threshold,
    ).all()

    top_customers_outstanding = db.query(Customer).filter(
        Customer.business_id == business_id,
        Customer.outstanding_balance > 0,
    ).order_by(Customer.outstanding_balance.desc()).limit(5).all()

    # Build verified context
    context = {
        "business_name": business.name,
        "business_type": business.business_type,
        "total_revenue_inr": float(summary["total_revenue"]),
        "total_expenses_inr": float(summary["total_expenses"]),
        "cash_received_inr": float(summary["cash_received"]),
        "outstanding_receivables_inr": float(summary["outstanding_receivables"]),
        "estimated_profit_inr": float(summary["estimated_profit"]) if summary["estimated_profit"] is not None else None,
        "profit_note": summary.get("profit_note", ""),
        "transaction_count": summary["transaction_count"],
        "customer_count": summary["customer_count"],
        "low_stock_products": [
            {"name": p.name, "stock": float(p.stock_quantity), "unit": p.unit, "threshold": float(p.low_stock_threshold)}
            for p in low_products
        ],
        "low_stock_materials": [
            {"name": m.name, "stock": float(m.stock_quantity), "unit": m.unit, "threshold": float(m.low_stock_threshold)}
            for m in low_materials
        ],
        "customers_with_outstanding": [
            {"name": c.name, "outstanding_inr": float(c.outstanding_balance)}
            for c in top_customers_outstanding
        ],
        "data_integrity_note": "All figures are from actual recorded transactions only. No data has been fabricated.",
    }

    provider = get_llm_provider()
    if not await provider.is_available():
        return {
            "answer": (
                "The AI assistant is currently offline. "
                "Here is your business summary based on actual records: "
                f"Revenue: Rs.{context['total_revenue_inr']:.0f}, "
                f"Expenses: Rs.{context['total_expenses_inr']:.0f}, "
                f"Outstanding: Rs.{context['outstanding_receivables_inr']:.0f}."
            ),
            "data": context,
            "llm_available": False,
        }

    prompt = f"""Business Data (verified from actual records):
{json.dumps(context, indent=2)}

User Question: {payload.question}

Answer based ONLY on the data above. Do not invent any figures:"""

    try:
        answer = await provider.generate(prompt, system=ADVISOR_SYSTEM)
    except Exception as e:
        answer = (
            f"I'm having trouble connecting to the AI right now. "
            f"Based on your records: Revenue Rs.{context['total_revenue_inr']:.0f}, "
            f"Outstanding Rs.{context['outstanding_receivables_inr']:.0f}."
        )

    return {
        "answer": answer,
        "data": context,
        "llm_available": True,
    }
