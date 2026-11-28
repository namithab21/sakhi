import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.database import Base, get_db

TEST_DB_URL = "sqlite:///./test_sakhi.db"
engine_test = create_engine(
    TEST_DB_URL,
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine_test)


@pytest.fixture(scope="function", autouse=False)
def db():
    Base.metadata.create_all(bind=engine_test)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine_test)


@pytest.fixture(scope="function")
def client(db):
    from main import app

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def registered_user(client):
    r = client.post("/api/v1/auth/register", json={
        "email": "test@sakhi.com",
        "password": "securepass123",
        "full_name": "Test User",
    })
    assert r.status_code == 201
    return r.json()


@pytest.fixture()
def auth_headers(client, registered_user):
    r = client.post("/api/v1/auth/login", json={
        "email": "test@sakhi.com",
        "password": "securepass123",
    })
    token = r.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def business(client, auth_headers):
    r = client.post("/api/v1/businesses/", json={
        "name": "Test Papad Co",
        "business_type": "food",
        "preferred_language": "en",
    }, headers=auth_headers)
    assert r.status_code == 201
    return r.json()
