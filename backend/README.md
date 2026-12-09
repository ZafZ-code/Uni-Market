# Uni-Market API

Backend REST en **FastAPI**, **SQLAlchemy** et **MySQL**, organisé en routes, services, repositories, modèles et schémas Pydantic. La recherche de recommandations utilise TF-IDF et la similarité cosinus avec scikit-learn.

## Installation locale (PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Créez la base MySQL `uni_market`, puis renseignez les variables de connexion dans `backend/.env`. Remplacez `TOKEN_SECRET` par une valeur aléatoire privée. N’exposez jamais ce fichier.

## Migrations et démarrage

```powershell
cd backend
alembic -c migrations/alembic.ini revision --autogenerate -m "Create Uni-Market tables"
alembic -c migrations/alembic.ini upgrade head
python run.py
```

L’API écoute sur `http://127.0.0.1:8000`; OpenAPI/Swagger : `/docs`; connexion MySQL : `GET /api/health`. Les catégories initiales doivent être ajoutées via `/api/admin/categories` après création d’un compte administrateur, ou directement par une migration de données.

## Principales routes

- Authentification : `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
- Annonces : `GET/POST /api/products`, `GET /api/products/{id}`, `PATCH /api/products/{id}/status`, `DELETE /api/products/{id}`, `GET /api/products/mine/list`.
- Catégories : `GET /api/categories`; gestion administrateur sous `/api/admin/categories`.
- Favoris : `GET /api/favorites`, `POST /api/products/{id}/favorite`.
- Messagerie : `/api/conversations` et `/api/conversations/{id}/messages`.
- Administration : utilisateurs suspendus, catégories et signalements sous `/api/admin`; signaler une annonce via `POST /api/reports`.
- Recommandations : `GET /api/recommendations?product_id={id}`; token facultatif, résultats par contenu TF-IDF/cosine.

Les routes privées attendent `Authorization: Bearer <access_token>`. Les images d’annonces acceptent jusqu’à cinq fichiers PNG/JPEG/WebP par requête, 2 Mo maximum chacune, servis sous `/static/uploads/`.

Après inscription, créez le premier administrateur avec une commande SQL exécutée sur la base locale :

```sql
UPDATE users SET role = 'admin' WHERE email = 'votre-adresse@enetcom.tn';
```

Ajoutez ensuite les catégories initiales depuis `POST /api/admin/categories` (Livres, Cours, Calculatrices, Informatique et Fournitures). Les migrations Alembic créent le schéma, mais ne modifient pas une ancienne base automatiquement : inspectez les migrations avant application sur une base existante.
