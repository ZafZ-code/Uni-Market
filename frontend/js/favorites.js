function favoriteImageUrl(path) {
  if (!path) return '';
  return path.startsWith('http') ? path : `http://127.0.0.1:8000${path}`;
}

document.addEventListener('click', async event => {
  const heart = event.target.closest('.um-fav[data-product-id]');
  if (!heart) return;
  event.preventDefault();
  event.stopPropagation();
  if (!UM.token) {
    UM.toast('Connectez-vous pour enregistrer des favoris.');
    setTimeout(() => location.href = 'login.html', 500);
    return;
  }

  heart.disabled = true;
  try {
    const isFavorite = heart.classList.contains('active');
    const response = await fetch(`${UM.apiBase}/favorites/${heart.dataset.productId}`, {
      method: isFavorite ? 'DELETE' : 'POST',
      headers: { Authorization: `Bearer ${UM.token}` }
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message || result.detail || 'Action impossible.');
    if (heart.dataset.remove && !result.favorited) heart.closest('.col')?.remove();
    heart.classList.toggle('active', result.favorited);
    heart.setAttribute('aria-pressed', String(result.favorited));
    heart.setAttribute('aria-label', result.favorited ? 'Retirer des favoris' : 'Ajouter aux favoris');
    heart.querySelector('i').className = result.favorited ? 'bi bi-heart-fill' : 'bi bi-heart';
    UM.toast(result.favorited ? 'Ajouté aux favoris' : 'Retiré des favoris');
  } catch (error) {
    UM.toast(error.message || 'Action impossible, réessayez.');
  } finally {
    heart.disabled = false;
  }
});

function buildFavoriteCard(product) {
  const column = document.createElement('div');
  column.className = 'col';
  const article = document.createElement('article');
  article.className = 'um-card h-100';
  const media = document.createElement('div');
  media.className = 'um-card-media';
  const imagePath = product.images?.[0] || product.image_path;
  if (imagePath) {
    const image = document.createElement('img');
    image.src = favoriteImageUrl(imagePath);
    image.alt = product.title;
    image.loading = 'lazy';
    image.addEventListener('error', () => image.hidden = true, { once: true });
    media.appendChild(image);
  }
  const heart = document.createElement('button');
  heart.type = 'button';
  heart.className = 'um-fav active';
  heart.dataset.productId = String(product.id);
  heart.dataset.remove = 'true';
  heart.setAttribute('aria-pressed', 'true');
  heart.setAttribute('aria-label', 'Retirer des favoris');
  heart.innerHTML = '<i class="bi bi-heart-fill" aria-hidden="true"></i>';
  media.appendChild(heart);

  const body = document.createElement('div');
  body.className = 'card-body d-flex flex-column';
  const category = document.createElement('span');
  category.className = 'um-cat align-self-start mb-2';
  category.textContent = product.category || 'Autre';
  const title = document.createElement('h2');
  title.className = 'h6 mb-2';
  title.textContent = product.title;
  const price = document.createElement('span');
  price.className = 'um-price mt-auto';
  price.textContent = `${Number(product.price).toFixed(2)} DT`;
  const link = document.createElement('a');
  link.className = 'btn btn-outline-primary btn-sm mt-2';
  link.href = `detail.html?id=${encodeURIComponent(product.id)}`;
  link.textContent = 'Voir l’annonce';
  body.append(category, title, price, link);
  article.append(media, body);
  column.appendChild(article);
  return column;
}

async function loadFavoritesPage() {
  const grid = document.querySelector('#favorites-grid');
  if (!grid) return;
  if (!UM.token) {
    const message = document.createElement('p');
    message.className = 'col-12 text-center';
    const link = document.createElement('a');
    link.href = 'login.html';
    link.textContent = 'Connectez-vous pour voir vos favoris.';
    message.appendChild(link);
    grid.replaceChildren(message);
    return;
  }

  const loading = document.createElement('p');
  loading.className = 'col-12 text-center text-muted';
  loading.textContent = 'Chargement…';
  grid.replaceChildren(loading);
  try {
    const response = await fetch(`${UM.apiBase}/favorites`, { headers: { Authorization: `Bearer ${UM.token}` } });
    const products = await response.json();
    if (!response.ok) throw new Error(products.error?.message || products.detail || 'Chargement impossible.');
    grid.replaceChildren();
    if (!products.length) {
      const empty = document.createElement('p');
      empty.className = 'col-12 text-center text-muted py-4';
      empty.textContent = 'Aucun favori pour le moment. Explorez le catalogue pour en ajouter.';
      grid.appendChild(empty);
      return;
    }
    products.forEach(product => grid.appendChild(buildFavoriteCard(product)));
  } catch (error) {
    const message = document.createElement('p');
    message.className = 'col-12 alert alert-danger';
    message.textContent = error.message || 'Impossible de charger les favoris.';
    grid.replaceChildren(message);
  }
}

loadFavoritesPage();
