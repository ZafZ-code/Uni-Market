"""Validated local image upload handling."""
import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile
from app.config.settings import settings

async def save_image(upload: UploadFile) -> str:
    suffix = Path(upload.filename or "").suffix.lower().lstrip(".")
    if suffix not in settings.allowed_image_extensions: raise HTTPException(422, "Format image non pris en charge")
    content = await upload.read(settings.max_upload_bytes + 1)
    if not content or len(content) > settings.max_upload_bytes: raise HTTPException(413, "Image vide ou trop volumineuse")
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.{suffix}"
    (settings.upload_dir / filename).write_bytes(content)
    return f"/static/uploads/{filename}"
