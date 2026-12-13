# Uni-Market

**Uni-Market** is a student-to-student marketplace for the ENET'Com campus. Students can publish and discover second-hand items such as books, course materials, calculators, computer equipment, and school supplies.

This repository contains the web application, its REST API, and project screenshots. The backend was changed from Flask to FastAPI so the project would use the technologies studied during the semester. The change also gave the team typed request validation and interactive API documentation.

# Context 
Course **TP Dynamic Web** : First semester Web Project

# Work done by
Abderahmen Abdelmoula | [GitHub](https://github.com/ZafZ-code) | [LinkedIn](https://www.linkedin.com/in/abderahmen-abdelmoula-826256201/)

Mohamed Yessine Boudawara | [GitHub](https://github.com/boudawarayassin) | [LinkedIn](https://www.linkedin.com/in/yassine-boudawara/)

## Screenshots

Screenshots are stored in the [`screenshot/`](screenshot/) directory.

### Home page and product browsing

![Uni-Market home page](screenshot/acceuil.png)

![Product details](screenshot/article.png)

### Account and listing management

![Create an account](screenshot/creation_compte.png)

![My listings](screenshot/mes_annonces.png)

### Other screenshots

| Screen | File |
| --- | --- |
| Sign in | [`screenshot/connexion.png`](screenshot/connexion.png) |
| Publish a listing | [`screenshot/publier.png`](screenshot/publier.png) |
| Edit a listing | [`screenshot/modification_annonces.png`](screenshot/modification_annonces.png) |
| Edit profile | [`screenshot/modification_profil.png`](screenshot/modification_profil.png) |
| Favorites | [`screenshot/favoris.png`](screenshot/favoris.png) |
| Conversation | [`screenshot/conversation.png`](screenshot/conversation.png) |
| Admin: users | [`screenshot/administration_utilisateur.png`](screenshot/administration_utilisateur.png) |
| Admin: categories | [`screenshot/administration_categories.png`](screenshot/administration_categories.png) |
| Admin: listings | [`screenshot/administration_annance.png`](screenshot/administration_annance.png) |

## Features

- Student registration, sign-in, and profile editing, including changing the password.
- Create, edit, browse, and delete listings, with up to five photos per listing.
- Search and filter by category, price, and listing status; sort by date or price.
- Listing statuses: available, reserved, and sold. A reserved listing can be returned to available if the buyer cancels.
- Favorites and product detail pages with an individual photo gallery.
- Buyer-seller conversations and in-app reporting of listings.
- Admin tools for managing users, categories, listings, and reports.
- Basic content-based product recommendations using TF-IDF and cosine similarity.

The chat is not real-time; refresh the conversation to load new messages.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript, Bootstrap 5, Bootstrap Icons |
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Database and ORM | MySQL, SQLAlchemy, PyMySQL |
| Schema migrations | Alembic |
| Authentication | Bearer access tokens, password hashing with PBKDF2 |
| Recommendations | scikit-learn, TF-IDF, cosine similarity |

The frontend is a static multi-page site. It calls the FastAPI backend over HTTP and uses the browser's local storage for the signed-in session.

## Run the project locally

### Requirements

- Python 3.11 or newer.
- MySQL running locally or reachable from your computer.
- A terminal and a browser.

### 1. Create the database

Create a database named `uni_market` in MySQL:

```sql
CREATE DATABASE uni_market CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Install the backend

From the repository root, create and activate a virtual environment, then install the Python dependencies:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

On Windows PowerShell, use:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

### 3. Configure the backend

Create a file named `backend/.env` and set the connection details for your MySQL instance. For example:

```dotenv
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=uni_market
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
TOKEN_SECRET=replace-this-with-a-long-random-secret
TOKEN_EXPIRY_SECONDS=604800
CORS_ORIGINS=http://127.0.0.1:5500,http://localhost:5500
```

Use your own MySQL username and password. Keep `.env` private and do not publish real credentials.

### 4. Create the tables and apply migrations

The repository's current Alembic revisions update the product status schema; they are not a complete initial database schema. Create the tables from the SQLAlchemy models first, from the `backend` directory with the virtual environment active:

```bash
python -c "import app.models; from app.extensions import Base; from app.database import engine; Base.metadata.create_all(engine)"
PYTHONPATH=. ./.venv/bin/alembic -c migrations/alembic.ini upgrade head
```

On Windows PowerShell, the corresponding commands are:

```powershell
python -c "import app.models; from app.extensions import Base; from app.database import engine; Base.metadata.create_all(engine)"
$env:PYTHONPATH = "."
alembic -c migrations/alembic.ini upgrade head
```

### 5. Start the API

From the `backend` directory:

```bash
python run.py
```

The API runs at `http://127.0.0.1:8000`. Interactive API documentation is available at [`http://127.0.0.1:8000/docs`](http://127.0.0.1:8000/docs), and the database health endpoint is [`http://127.0.0.1:8000/api/health`](http://127.0.0.1:8000/api/health).

### 6. Start the frontend

Open a second terminal at the repository root and serve the `frontend` directory:

```bash
python3 -m http.server 5500 --directory frontend
```

On Windows, use `py -m http.server 5500 --directory frontend`. Open [`http://127.0.0.1:5500/html/index.html`](http://127.0.0.1:5500/html/index.html) in a browser. The frontend must be served over HTTP so its API requests and page navigation work correctly.

### 7. Add initial categories and an admin account

Register an account through the site. Promote that account to admin in the `uni_market` database:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```

Sign in again, open the Administration page, and create the initial categories (for example: Books, Courses, Calculators, IT Equipment, and Supplies).

## Project decisions and challenges

### Flask to FastAPI

The backend was moved from Flask to FastAPI to align the implementation with the framework and API development concepts studied during the semester. The migration required reconnecting the frontend to the new API, organizing routes and services, defining request schemas, and checking that authentication, uploads, and database operations still worked together.

### Main implementation challenges

- Connecting a static JavaScript frontend to an authenticated REST API while handling CORS and session tokens.
- Designing the relational data model for users, listings, categories, photos, favorites, conversations, and reports.
- Supporting multiple uploaded photos and managing listing status transitions, including returning a reserved item to sale.
- Validating user input and keeping the listing and profile interfaces consistent with backend responses.
- Building the admin workflows and recommendation baseline within the semester project schedule.

## Limitations and future work

- **SMS two-factor authentication is not implemented.** It would require an SMS provider, phone-number verification, one-time-code delivery and expiry, and additional security and error-handling work.
- **A recommendation chatbot is not implemented.** The project includes basic content-based recommendations, but a useful conversational recommender for this marketplace would need more time, domain-specific data, careful fine-tuning, and evaluation against the students' actual requirements. This additional work did not fit the project schedule.
- Chat messages do not update in real time; users refresh the conversation to see new replies.
- The recommendation feature is a similarity-based baseline and does not understand conversational context or user intent as a domain-tuned assistant would.

## Backend API documentation

The backend-specific notes and endpoint overview are in [`backend/README.md`](backend/README.md). When the server is running, FastAPI's interactive documentation is at `/docs`.

**⭐ If you like this project, don't forget to give this repo a star!**