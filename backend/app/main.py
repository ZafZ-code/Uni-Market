"""Uni-Market FastAPI application entry point."""
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from app.config.settings import settings
from app.database import get_db
from app.errors.handlers import register_error_handlers
from app.models import Category, Conversation, Favorite, Message, Product, ProductImage, Report, User
from app.routes import admin, auth, categories, conversations, favorites, messages, products, recommendations, users

app = FastAPI(title="Uni-Market API", description="API du marché étudiant Uni-Market", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
register_error_handlers(app)
for router in (auth.router, users.router, products.router, categories.router, favorites.router, conversations.router, messages.router, admin.router, recommendations.router):
    app.include_router(router)
app.mount("/static", StaticFiles(directory=str(settings.upload_dir.parent), check_dir=False), name="static")

@app.get("/api/health", tags=["health"])
def health(db=Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}
