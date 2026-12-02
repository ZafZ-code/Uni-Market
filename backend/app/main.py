from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db


app = FastAPI(
    title="Uni-Market API",
    description="API du marché étudiant Uni-Market.",
    version="0.1.0",
)


@app.get("/api/health", tags=["health"])
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    """Check that the API is running and can reach its SQLite database."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}
