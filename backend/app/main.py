"""Uni-Market FastAPI application entry point."""
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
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

def custom_openapi():
    """Keep binary array formats compatible with Swagger UI file pickers."""
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(title=app.title, version=app.version, description=app.description, routes=app.routes)
    request_schema = schema["paths"]["/api/products"]["post"]["requestBody"]["content"]["multipart/form-data"]["schema"]
    if "$ref" in request_schema:
        component_name = request_schema["$ref"].rsplit("/", 1)[-1]
        request_schema = schema["components"]["schemas"][component_name]
    request_schema["properties"]["images"]["items"] = {"type": "string", "format": "binary"}
    app.openapi_schema = schema
    return app.openapi_schema

app.openapi = custom_openapi

@app.get("/api/health", tags=["health"])
def health(db=Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}
