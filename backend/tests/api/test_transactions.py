from datetime import datetime


def test_create_transaction_sale(client, auth_headers, business):
    biz_id = business["id"]
    r = client.post(
        f"/api/v1/businesses/{biz_id}/transactions/",
        json={
            "transaction_type": "sale",
            "transaction_date": datetime.utcnow().isoformat(),
            "total_amount": "250.00",
            "cash_amount": "250.00",
            "credit_amount": "0",
            "payment_method": "cash",
            "notes": "Sold 10 packets of papad",
            "items": [
                {
                    "description": "Papad packets",
                    "quantity": "10",
                    "unit": "packet",
                    "unit_price": "25.00",
                    "total_price": "250.00",
                }
            ],
        },
        headers=auth_headers,
    )
    assert r.status_code == 201
    data = r.json()
    assert float(data["total_amount"]) == 250.0
    assert data["transaction_type"] == "sale"
    assert len(data["items"]) == 1


def test_list_transactions_empty(client, auth_headers, business):
    biz_id = business["id"]
    r = client.get(f"/api/v1/businesses/{biz_id}/transactions/", headers=auth_headers)
    assert r.status_code == 200
    assert r.json() == []


def test_delete_transaction(client, auth_headers, business):
    biz_id = business["id"]
    create = client.post(
        f"/api/v1/businesses/{biz_id}/transactions/",
        json={
            "transaction_type": "expense",
            "transaction_date": datetime.utcnow().isoformat(),
            "total_amount": "100.00",
            "cash_amount": "100.00",
            "credit_amount": "0",
        },
        headers=auth_headers,
    )
    tx_id = create.json()["id"]
    r = client.delete(f"/api/v1/businesses/{biz_id}/transactions/{tx_id}", headers=auth_headers)
    assert r.status_code == 204
    # Should not appear in list
    r2 = client.get(f"/api/v1/businesses/{biz_id}/transactions/", headers=auth_headers)
    assert all(tx["id"] != tx_id for tx in r2.json())


def test_data_isolation(client, auth_headers, business):
    """User A cannot access User B's transactions."""
    # Register second user
    client.post("/api/v1/auth/register", json={
        "email": "other@sakhi.com", "password": "pass1234", "full_name": "Other"
    })
    login2 = client.post("/api/v1/auth/login", json={
        "email": "other@sakhi.com", "password": "pass1234"
    })
    token2 = login2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # Try to access User A's business
    biz_id = business["id"]
    r = client.get(f"/api/v1/businesses/{biz_id}/transactions/", headers=headers2)
    assert r.status_code in (403, 404)


def test_invalid_transaction_type(client, auth_headers, business):
    biz_id = business["id"]
    r = client.post(
        f"/api/v1/businesses/{biz_id}/transactions/",
        json={
            "transaction_type": "invalid_type",
            "transaction_date": datetime.utcnow().isoformat(),
            "total_amount": "100.00",
            "cash_amount": "100.00",
            "credit_amount": "0",
        },
        headers=auth_headers,
    )
    assert r.status_code == 422


def test_update_and_delete_sale_reverse_customer_balance_and_stock(
    client, auth_headers, business, db
):
    from decimal import Decimal
    from app.models.customer import Customer
    from app.models.product import Product

    product = Product(
        business_id=business["id"], name="Cotton Kurti", unit="piece",
        selling_price=Decimal("100"), stock_quantity=Decimal("10"),
    )
    customer = Customer(
        business_id=business["id"], name="Asha",
        outstanding_balance=Decimal("0"),
    )
    db.add_all([product, customer])
    db.commit()
    db.refresh(product)
    db.refresh(customer)

    create = client.post(
        f"/api/v1/businesses/{business['id']}/transactions/",
        json={
            "transaction_type": "sale",
            "transaction_date": datetime.utcnow().isoformat(),
            "total_amount": "200.00",
            "cash_amount": "100.00",
            "credit_amount": "100.00",
            "customer_id": customer.id,
            "items": [{
                "product_id": product.id, "description": "Cotton Kurti",
                "quantity": "2", "unit": "piece", "unit_price": "100.00",
                "total_price": "200.00",
            }],
        },
        headers=auth_headers,
    )
    assert create.status_code == 201, create.text
    tx_id = create.json()["id"]
    db.refresh(product)
    db.refresh(customer)
    assert product.stock_quantity == Decimal("8.000")
    assert customer.outstanding_balance == Decimal("100.00")

    update = client.put(
        f"/api/v1/businesses/{business['id']}/transactions/{tx_id}",
        json={"credit_amount": "40.00"},
        headers=auth_headers,
    )
    assert update.status_code == 200, update.text
    db.refresh(customer)
    assert customer.outstanding_balance == Decimal("40.00")

    delete = client.delete(
        f"/api/v1/businesses/{business['id']}/transactions/{tx_id}",
        headers=auth_headers,
    )
    assert delete.status_code == 204, delete.text
    db.refresh(product)
    db.refresh(customer)
    assert product.stock_quantity == Decimal("10.000")
    assert customer.outstanding_balance == Decimal("0.00")
