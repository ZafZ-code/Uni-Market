"""Uni-Market Flask application package."""

import os
from pathlib import Path

from flask import Flask

from app.config.settings import Config
from app.extensions import db, migrate


def create_app(test_config: dict | None = None) -> Flask:
    """Create and configure the Flask application."""
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(Config)

    if test_config:
        app.config.update(test_config)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    db.init_app(app)
    migrate.init_app(app, db)

    # Import models so Flask-Migrate can discover every table.
    from app import models  # noqa: F401
    from app.errors.handlers import register_error_handlers

    register_error_handlers(app)

    from app.routes.auth import auth_bp
    from app.routes.users import users_bp
    from app.routes.products import products_bp
    from app.routes.categories import categories_bp
    from app.routes.favorites import favorites_bp
    from app.routes.conversations import conversations_bp
    from app.routes.messages import messages_bp
    from app.routes.admin import admin_bp
    from app.routes.recommendations import recommendations_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(products_bp)
    app.register_blueprint(categories_bp)
    app.register_blueprint(favorites_bp)
    app.register_blueprint(conversations_bp)
    app.register_blueprint(messages_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(recommendations_bp)

    @app.get("/api/health")
    def health():
        from sqlalchemy import text

        db.session.execute(text("SELECT 1"))
        return {"status": "ok", "database": "ok"}

    return app
