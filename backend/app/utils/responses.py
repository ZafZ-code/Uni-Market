"""Consistent JSON response helpers."""

from typing import Any

from flask import jsonify


def success(data: Any = None, status: int = 200):
    return jsonify({"success": True, "data": data}), status


def error(message: str, status: int = 400, code: str = "bad_request"):
    return jsonify({"success": False, "error": {"code": code, "message": message}}), status
