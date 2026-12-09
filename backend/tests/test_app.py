"""API tests use an isolated SQLite database rather than the configured MySQL server."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.database import get_db
from app.extensions import Base
from app.main import app
from app import models  # noqa: F401

@pytest.fixture()
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    Base.metadata.create_all(engine)
    def override_get_db():
        with TestingSession() as db: yield db
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client: yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()

def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["database"] == "ok"

def test_register_and_login(client):
    register = client.post("/api/auth/register", json={"full_name": "Test Student", "email": "student@example.com", "password": "password123"})
    assert register.status_code == 201
    assert "password_hash" not in register.json()["user"]
    login = client.post("/api/auth/login", json={"email": "student@example.com", "password": "password123"})
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"
