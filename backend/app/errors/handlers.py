"""Register centralized Flask HTTP error handlers."""

from flask import Flask

from app.utils.responses import error


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(404)
    def not_found(_exc):
        return error("Resource not found", 404, "not_found")

    @app.errorhandler(413)
    def payload_too_large(_exc):
        return error("Uploaded file is too large", 413, "payload_too_large")

    @app.errorhandler(500)
    def server_error(_exc):
        return error("Internal server error", 500, "internal_error")
