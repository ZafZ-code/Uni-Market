# Uni-Market backend

Backend API built with FastAPI, SQLAlchemy, and MySQL. The MySQL server can be the MariaDB server bundled with XAMPP or a standalone MySQL Server. phpMyAdmin and MySQL Workbench are database clients; they can inspect the same database when they connect to the same server, port, and credentials.

## 1. Start a MySQL-compatible server

Start **MySQL** in XAMPP, or start your standalone MySQL Server service. Do not start two servers on the same port. If phpMyAdmin and MySQL Workbench should show the same data, configure both clients to connect to the same running server.

## 2. Create the database and tables

In phpMyAdmin or MySQL Workbench, open the SQL editor, run the contents of `schema.sql`, and confirm that the `uni_market` database and its tables were created.

## 3. Configure FastAPI

From the repository root, create the Python environment and install the dependencies:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` with the host, port, database name, MySQL username, and password used by your server. XAMPP commonly uses `root` with an empty password locally; a standalone MySQL Server usually has the password you configured during installation. Keep `.env` private and do not commit it.

## 4. Run the API

From the `backend` directory, with the virtual environment active:

```powershell
uvicorn app.main:app --reload
```

The API runs at <http://127.0.0.1:8000>. Interactive API documentation is at <http://127.0.0.1:8000/docs>. `GET /api/health` checks the API-to-MySQL connection.

The SQL schema is managed with `schema.sql` for now. The API currently has only a health endpoint; listing, account, favorite, and messaging routes will be added next.
