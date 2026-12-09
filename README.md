# Uni-Market

Projet de marché étudiant avec un frontend HTML/CSS/JavaScript et une API FastAPI/MySQL.

Le backend modulaire se trouve dans [backend](backend/README.md). Pour l’installer, créer la base MySQL `uni_market`, configurer `backend/.env` à partir de `backend/.env.example`, appliquer les migrations Alembic puis lancer `python run.py` depuis `backend/`.

La documentation de l’API est exposée sur `/docs` quand le serveur tourne. Les formulaires d’inscription, de connexion et de publication utilisent l’API et conservent la session dans le navigateur. La page « Mes annonces » lit les annonces de l’utilisateur depuis la base ; les autres pages restent en aperçu statique.
