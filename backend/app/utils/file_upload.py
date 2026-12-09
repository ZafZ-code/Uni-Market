"""Secure image upload helpers."""

import os
import uuid

from flask import current_app
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename


def allowed_image(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in current_app.config["ALLOWED_IMAGE_EXTENSIONS"]


def save_image(file: FileStorage) -> str:
    if not file or not allowed_image(file.filename):
        raise ValueError("Unsupported or missing image")
    filename = secure_filename(file.filename)
    extension = filename.rsplit(".", 1)[1].lower()
    generated = f"{uuid.uuid4().hex}.{extension}"
    destination = os.path.join(current_app.config["UPLOAD_FOLDER"], generated)
    file.save(destination)
    return f"static/uploads/{generated}"
