# Uni-Market backend

Backend Flask modular construit avec Flask-SQLAlchemy, Flask-Migrate, MySQL et scikit-learn.

## Installation

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

Configurez ensuite les variables MySQL dans `.env`.

## MySQL

Créez la base avec MySQL ou phpMyAdmin:

```sql
CREATE DATABASE uni_market CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

`schema.sql` reste disponible comme référence initiale. Les changements de schéma doivent être gérés avec Flask-Migrate.

## Migrations

```bash
cd backend
export FLASK_APP=run.py
flask db init
flask db migrate -m "Create Uni-Market models"
flask db upgrade
```

## Serveur

```bash
cd backend
python run.py
```

L’API est disponible sur <http://127.0.0.1:5000>. `GET /api/health` vérifie aussi la connexion à la base.
