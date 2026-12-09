# Uni-Market

Projet de marché étudiant avec un frontend HTML/CSS/JavaScript et une API FastAPI/MySQL.

Le backend modulaire se trouve dans [backend](backend/README.md). Pour l’installer, créer la base MySQL `uni_market`, configurer `backend/.env` à partir de `backend/.env.example`, appliquer les migrations Alembic puis lancer `python run.py` depuis `backend/`.

La documentation de l’API est exposée sur `/docs` quand le serveur tourne. L’inscription, la connexion, la publication, le catalogue d’accueil (recherche et filtres), les cœurs de favoris du catalogue et la page « Mes annonces » utilisent l’API. Les autres pages restent en aperçu statique.
