def test_create_customer(client, auth_headers, business):
    biz_id = business["id"]
    r = client.post(
        f"/api/v1/businesses/{biz_id}/customers/",
        json={"name": "Priya Sharma", "phone": "9876543210"},
        headers=auth_headers,
    )
    assert r.status_code == 201
    data = r.json()
    assert data["name"] == "Priya Sharma"
    assert float(data["outstanding_balance"]) == 0.0


def test_customer_payment_reduces_balance(client, auth_headers, business):
    from datetime import datetime
    biz_id = business["id"]

    # Create customer
    c = client.post(
        f"/api/v1/businesses/{biz_id}/customers/",
        json={"name": "Meena"},
        headers=auth_headers,
    ).json()

    # Create a credit sale linked to customer
    client.post(
        f"/api/v1/businesses/{biz_id}/transactions/",
        json={
            "transaction_type": "sale",
            "transaction_date": datetime.utcnow().isoformat(),
            "total_amount": "500.00",
            "cash_amount": "0",
            "credit_amount": "500.00",
            "customer_id": c["id"],
            "payment_method": "credit",
        },
        headers=auth_headers,
    )

    # Check outstanding balance is now 500
    c_updated = client.get(
        f"/api/v1/businesses/{biz_id}/customers/{c['id']}",
        headers=auth_headers,
    ).json()
    assert float(c_updated["outstanding_balance"]) == 500.0

    # Record partial payment of 200
    client.post(
        f"/api/v1/businesses/{biz_id}/customers/{c['id']}/payments",
        json={
            "amount": "200.00",
            "payment_date": datetime.utcnow().isoformat(),
            "payment_method": "cash",
        },
        headers=auth_headers,
    )

    # Balance should now be 300
    c_final = client.get(
        f"/api/v1/businesses/{biz_id}/customers/{c['id']}",
        headers=auth_headers,
    ).json()
    assert float(c_final["outstanding_balance"]) == 300.0
