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
from app.models.category import Category
from app.models.product import Product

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


def test_favorite_workflow(client):
    register = client.post("/api/auth/register", json={
        "full_name": "Favorite Student",
        "email": "favorite@example.com",
        "password": "password123",
    })
    token = register.json()["access_token"]
    session = next(app.dependency_overrides[get_db]())
    category = Category(name="Favoris", description="Test")
    session.add(category)
    session.flush()
    product = Product(
        user_id=register.json()["user"]["id"],
        category_id=category.id,
        title="Livre favori",
        description="Une description suffisamment longue pour le test.",
        price="12.50",
        status="available",
    )
    session.add(product)
    session.commit()
    product_id = product.id
    session.close()

    headers = {"Authorization": f"Bearer {token}"}
    added = client.post(f"/api/favorites/{product_id}", headers=headers)
    assert added.status_code == 201
    duplicate = client.post(f"/api/favorites/{product_id}", headers=headers)
    assert duplicate.status_code == 201
    listing = client.get("/api/favorites", headers=headers)
    assert listing.status_code == 200
    assert any(item["id"] == product_id for item in listing.json())
    removed = client.delete(f"/api/favorites/{product_id}", headers=headers)
    assert removed.status_code == 200
    assert removed.json()["favorited"] is False


def test_admin_authorization(client):
    student = client.post("/api/auth/register", json={
        "full_name": "Student",
        "email": "student-admin@example.com",
        "password": "password123",
    })
    response = client.get(
        "/api/admin/stats",
        headers={"Authorization": f"Bearer {student.json()['access_token']}"},
    )
    assert response.status_code == 403

    unauthenticated = client.get("/api/admin/stats")
    assert unauthenticated.status_code == 401
