from decimal import Decimal
from app.services.financial.calculator import estimate_profit, q2


def test_q2_rounding_up():
    assert q2(Decimal("10.555")) == Decimal("10.56")


def test_q2_rounding_down():
    assert q2(Decimal("10.554")) == Decimal("10.55")


def test_q2_zero():
    assert q2(Decimal("0")) == Decimal("0.00")


def test_estimate_profit_complete_data():
    profit, note = estimate_profit(
        revenue=Decimal("1000"),
        expenses=Decimal("300"),
        production_costs=Decimal("200"),
        cost_data_complete=True,
    )
    assert profit == Decimal("500.00")
    assert "ESTIMATE" not in note


def test_estimate_profit_incomplete_data():
    profit, note = estimate_profit(
        revenue=Decimal("1000"),
        expenses=Decimal("300"),
        production_costs=Decimal("0"),
        cost_data_complete=False,
    )
    assert profit == Decimal("700.00")
    assert "ESTIMATE" in note


def test_zero_revenue():
    profit, note = estimate_profit(
        revenue=Decimal("0"),
        expenses=Decimal("0"),
        production_costs=Decimal("0"),
        cost_data_complete=True,
    )
    assert profit == Decimal("0.00")


def test_loss_scenario():
    profit, note = estimate_profit(
        revenue=Decimal("500"),
        expenses=Decimal("800"),
        production_costs=Decimal("0"),
        cost_data_complete=True,
    )
    assert profit == Decimal("-300.00")


def test_profit_uses_decimal_arithmetic():
    # Ensure no float rounding issues
    profit, _ = estimate_profit(
        revenue=Decimal("0.10"),
        expenses=Decimal("0.10"),
        production_costs=Decimal("0"),
        cost_data_complete=True,
    )
    assert profit == Decimal("0.00")
