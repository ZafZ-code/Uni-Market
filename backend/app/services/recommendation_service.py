"""Content based recommendations using TF-IDF and cosine similarity."""
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload
from app.models.favorite import Favorite
from app.models.product import Product

def recommend(db: Session, product_id: int | None, user_id: int | None, limit: int = 8):
    stmt = select(Product).options(joinedload(Product.category), joinedload(Product.seller), joinedload(Product.images)).where(Product.status == "available")
    products = db.scalars(stmt).unique().all()
    if len(products) < 2: return []
    source = next((p for p in products if product_id and p.id == product_id), None)
    favorite_ids = set(db.scalars(select(Favorite.product_id).where(Favorite.user_id == user_id)).all()) if user_id else set()
    if source is None and favorite_ids:
        source = next((p for p in products if p.id in favorite_ids), None)
    corpus = [f"{p.title} {p.description} {p.category.name if p.category else ''}" for p in products]
    matrix = TfidfVectorizer(stop_words=None, max_features=5000).fit_transform(corpus)
    if source:
        source_index = next(i for i, p in enumerate(products) if p.id == source.id)
        scores = cosine_similarity(matrix[source_index], matrix).ravel()
        ranked = sorted(enumerate(scores), key=lambda pair: pair[1], reverse=True)
    else:
        profile = matrix[[i for i, p in enumerate(products) if p.id in favorite_ids]].mean(axis=0) if favorite_ids else matrix.mean(axis=0)
        scores = cosine_similarity(profile, matrix).ravel()
        ranked = sorted(enumerate(scores), key=lambda pair: pair[1], reverse=True)
    return [products[i] for i, score in ranked if score > 0 and products[i].id != (source.id if source else None) and products[i].id not in favorite_ids][:limit]
