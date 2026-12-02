# Uni-Market backend

Backend API built with FastAPI and SQLite.

## Setup (Windows PowerShell)

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API runs at <http://127.0.0.1:8000>. Interactive API documentation is available at <http://127.0.0.1:8000/docs>.

Use `GET /api/health` to check the API and its SQLite connection. The database file is created at `backend/data/uni_market.db` the first time the application starts.
