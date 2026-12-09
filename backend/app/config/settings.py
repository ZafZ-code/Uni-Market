"""Environment based application settings."""
import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import URL

BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

class Settings:
    mysql_host = os.getenv("MYSQL_HOST", "127.0.0.1")
    mysql_port = int(os.getenv("MYSQL_PORT", "3306"))
    mysql_database = os.getenv("MYSQL_DATABASE", "uni_market")
    mysql_user = os.getenv("MYSQL_USER", "root")
    mysql_password = os.getenv("MYSQL_PASSWORD", "")
    token_secret = os.getenv("TOKEN_SECRET", "change-this-development-secret")
    token_expiry_seconds = int(os.getenv("TOKEN_EXPIRY_SECONDS", "604800"))
    cors_origins = [x.strip() for x in os.getenv("CORS_ORIGINS", "http://127.0.0.1:5500,http://localhost:5500").split(",") if x.strip()]
    upload_dir = Path(os.getenv("UPLOAD_DIR", str(BACKEND_DIR / "app" / "static" / "uploads")))
    max_upload_bytes = int(os.getenv("MAX_UPLOAD_SIZE", str(2 * 1024 * 1024)))
    allowed_image_extensions = {"png", "jpg", "jpeg", "webp"}

    @property
    def database_url(self) -> URL:
        return URL.create("mysql+pymysql", username=self.mysql_user, password=self.mysql_password,
                        host=self.mysql_host, port=self.mysql_port, database=self.mysql_database,
                        query={"charset": "utf8mb4"})

settings = Settings()
