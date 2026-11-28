def test_register_success(client):
    r = client.post("/api/v1/auth/register", json={
        "email": "new@example.com",
        "password": "securepass123",
        "full_name": "New User",
    })
    assert r.status_code == 201
    data = r.json()
    assert data["email"] == "new@example.com"
    assert data["full_name"] == "New User"
    assert "hashed_password" not in data
    assert data["is_active"] is True


def test_register_duplicate_email(client):
    payload = {"email": "dup@example.com", "password": "pass1234", "full_name": "User"}
    client.post("/api/v1/auth/register", json=payload)
    r = client.post("/api/v1/auth/register", json=payload)
    assert r.status_code == 400
    assert "already registered" in r.json()["detail"]


def test_register_short_password(client):
    r = client.post("/api/v1/auth/register", json={
        "email": "short@example.com", "password": "1234567", "full_name": "User"
    })
    assert r.status_code == 422


def test_login_success(client):
    client.post("/api/v1/auth/register", json={
        "email": "login@example.com", "password": "mypassword", "full_name": "Login User"
    })
    r = client.post("/api/v1/auth/login", json={
        "email": "login@example.com", "password": "mypassword"
    })
    assert r.status_code == 200
    data = r.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_wrong_password(client):
    client.post("/api/v1/auth/register", json={
        "email": "wrong@example.com", "password": "correct123", "full_name": "User"
    })
    r = client.post("/api/v1/auth/login", json={
        "email": "wrong@example.com", "password": "wrongpass"
    })
    assert r.status_code == 401


def test_login_nonexistent_user(client):
    r = client.post("/api/v1/auth/login", json={
        "email": "ghost@example.com", "password": "anypass123"
    })
    assert r.status_code == 401


def test_get_me(client):
    client.post("/api/v1/auth/register", json={
        "email": "me@example.com", "password": "pass1234", "full_name": "Me User"
    })
    login = client.post("/api/v1/auth/login", json={
        "email": "me@example.com", "password": "pass1234"
    })
    token = login.json()["access_token"]
    r = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["email"] == "me@example.com"


def test_get_me_no_token(client):
    r = client.get("/api/v1/auth/me")
    assert r.status_code in (401, 403)


def test_get_me_invalid_token(client):
    r = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer invalidtoken"})
    assert r.status_code == 401
