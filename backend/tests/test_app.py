"""Smoke tests for Flask application configuration."""

import pytest

from app import create_app
from app.extensions import db


@pytest.fixture()
def app():
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "SECRET_KEY": "test-secret",
    })
    with app.app_context():
        db.create_all()
    yield app


@pytest.fixture()
def client(app):
    return app.test_client()


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.get_json()["database"] == "ok"


def test_register_login_logout(client):
    register = client.post("/api/auth/register", json={
        "full_name": "Test Student",
        "email": "student@example.com",
        "password": "password123",
    })
    assert register.status_code == 201
    assert "password_hash" not in register.get_json()["data"]

    assert client.post("/api/auth/logout").status_code == 200
    login = client.post("/api/auth/login", json={
        "email": "student@example.com",
        "password": "password123",
    })
    assert login.status_code == 200
