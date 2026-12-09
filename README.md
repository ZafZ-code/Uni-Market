# Uni-Market

Projet de marché étudiant avec un frontend HTML/CSS/JavaScript et une API FastAPI/MySQL.

Le backend modulaire se trouve dans [backend](backend/README.md). Pour l’installer, créer la base MySQL `uni_market`, configurer `backend/.env` à partir de `backend/.env.example`, appliquer les migrations Alembic puis lancer `python run.py` depuis `backend/`.

La documentation de l’API est exposée sur `/docs` quand le serveur tourne. Le frontend est encore en mode aperçu statique et devra être raccordé aux endpoints pour utiliser les comptes et les annonces persistés.
