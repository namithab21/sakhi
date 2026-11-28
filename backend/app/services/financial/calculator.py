from decimal import Decimal, ROUND_HALF_UP
from typing import Optional, Tuple
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.transaction import Transaction
from app.models.customer import Customer, CustomerPayment
from app.models.production import ProductionBatch
from app.models.product import Product, RawMaterial

ZERO = Decimal("0.00")
QUANTIZE_2 = Decimal("0.01")
QUANTIZE_4 = Decimal("0.0001")


def q2(value: Decimal) -> Decimal:
    return value.quantize(QUANTIZE_2, rounding=ROUND_HALF_UP)


def get_total_revenue(
    db: Session,
    business_id: int,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> Decimal:
    query = db.query(func.sum(Transaction.total_amount)).filter(
        Transaction.business_id == business_id,
        Transaction.transaction_type == "sale",
        Transaction.is_deleted == False,
    )
    if start_date:
        query = query.filter(Transaction.transaction_date >= start_date)
    if end_date:
        query = query.filter(Transaction.transaction_date <= end_date)
    result = query.scalar()
    return q2(Decimal(str(result)) if result else ZERO)


def get_total_expenses(
    db: Session,
    business_id: int,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> Decimal:
    query = db.query(func.sum(Transaction.total_amount)).filter(
        Transaction.business_id == business_id,
        Transaction.transaction_type.in_(["expense", "purchase"]),
        Transaction.is_deleted == False,
    )
    if start_date:
        query = query.filter(Transaction.transaction_date >= start_date)
    if end_date:
        query = query.filter(Transaction.transaction_date <= end_date)
    result = query.scalar()
    return q2(Decimal(str(result)) if result else ZERO)


def get_cash_received(
    db: Session,
    business_id: int,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> Decimal:
    """Cash actually received: sale cash + customer payments received. Never credit."""
    sale_query = db.query(func.sum(Transaction.cash_amount)).filter(
        Transaction.business_id == business_id,
        Transaction.transaction_type == "sale",
        Transaction.is_deleted == False,
    )
    if start_date:
        sale_query = sale_query.filter(Transaction.transaction_date >= start_date)
    if end_date:
        sale_query = sale_query.filter(Transaction.transaction_date <= end_date)
    sale_cash = Decimal(str(sale_query.scalar() or 0))

    payment_query = db.query(func.sum(CustomerPayment.amount)).filter(
        CustomerPayment.business_id == business_id,
    )
    if start_date:
        payment_query = payment_query.filter(CustomerPayment.payment_date >= start_date)
    if end_date:
        payment_query = payment_query.filter(CustomerPayment.payment_date <= end_date)
    payments = Decimal(str(payment_query.scalar() or 0))

    return q2(sale_cash + payments)


def get_outstanding_receivables(db: Session, business_id: int) -> Decimal:
    """Sum of all positive customer outstanding balances."""
    result = db.query(func.sum(Customer.outstanding_balance)).filter(
        Customer.business_id == business_id,
        Customer.outstanding_balance > 0,
        Customer.is_active == True,
    ).scalar()
    return q2(Decimal(str(result)) if result else ZERO)


def get_recorded_production_costs(
    db: Session,
    business_id: int,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> Decimal:
    query = db.query(func.sum(ProductionBatch.total_cost)).filter(
        ProductionBatch.business_id == business_id,
        ProductionBatch.status == "completed",
    )
    if start_date:
        query = query.filter(ProductionBatch.production_date >= start_date)
    if end_date:
        query = query.filter(ProductionBatch.production_date <= end_date)
    result = query.scalar()
    return q2(Decimal(str(result)) if result else ZERO)


def estimate_profit(
    revenue: Decimal,
    expenses: Decimal,
    production_costs: Decimal,
    cost_data_complete: bool,
) -> Tuple[Optional[Decimal], str]:
    """
    Returns (estimated_profit, disclosure_note).
    If cost_data_complete is False, profit is an estimate with disclaimer.
    """
    recorded_costs = expenses + production_costs
    estimate = q2(revenue - recorded_costs)
    if not cost_data_complete:
        return estimate, "ESTIMATE: labour and overhead costs may not be fully recorded."
    return estimate, "Based on all recorded costs."


def get_dashboard_summary(db: Session, business_id: int) -> dict:
    revenue = get_total_revenue(db, business_id)
    expenses = get_total_expenses(db, business_id)
    cash_received = get_cash_received(db, business_id)
    outstanding = get_outstanding_receivables(db, business_id)
    prod_costs = get_recorded_production_costs(db, business_id)
    profit_est, profit_note = estimate_profit(revenue, expenses, prod_costs, False)

    low_products = db.query(func.count(Product.id)).filter(
        Product.business_id == business_id,
        Product.is_active == True,
        Product.low_stock_threshold != None,
        Product.stock_quantity <= Product.low_stock_threshold,
    ).scalar() or 0

    low_materials = db.query(func.count(RawMaterial.id)).filter(
        RawMaterial.business_id == business_id,
        RawMaterial.is_active == True,
        RawMaterial.low_stock_threshold != None,
        RawMaterial.stock_quantity <= RawMaterial.low_stock_threshold,
    ).scalar() or 0

    tx_count = db.query(func.count(Transaction.id)).filter(
        Transaction.business_id == business_id,
        Transaction.is_deleted == False,
    ).scalar() or 0

    cust_count = db.query(func.count(Customer.id)).filter(
        Customer.business_id == business_id,
        Customer.is_active == True,
    ).scalar() or 0

    return {
        "total_revenue": revenue,
        "total_expenses": expenses,
        "cash_received": cash_received,
        "outstanding_receivables": outstanding,
        "estimated_profit": profit_est,
        "profit_note": profit_note,
        "low_stock_count": int(low_products) + int(low_materials),
        "transaction_count": int(tx_count),
        "customer_count": int(cust_count),
    }
