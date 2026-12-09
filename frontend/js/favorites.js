// Pages : index.html, detail.html, favoris.html

document.addEventListener('click', async event => {
  const heart = event.target.closest('.um-fav');
  if (!heart) return;
  event.preventDefault();
  event.stopPropagation();
  if (!UM.token) {
      UM.toast('Connectez-vous pour enregistrer des favoris.');
      setTimeout(() => location.href = 'login.html', 500);
      return;
  }

  heart.disabled = true;
  const isFavorite = heart.classList.contains('active');
  try {
      const response = await fetch(`${UM.apiBase}/favorites/${heart.dataset.productId}`, {
        method: isFavorite ? 'DELETE' : 'POST',
        headers: { Authorization: `Bearer ${UM.token}` }
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || result.detail || 'Action impossible.');
      const next = result.favorited;
      if (heart.dataset.remove && !next) {
        heart.closest('.col')?.remove();
      }
      heart.classList.toggle('active', next);
      heart.setAttribute('aria-pressed', String(next));
      heart.setAttribute('aria-label', next ? 'Retirer des favoris' : 'Ajouter aux favoris');
      heart.querySelector('i').className = next ? 'bi bi-heart-fill' : 'bi bi-heart';
      UM.toast(next ? 'Ajouté aux favoris' : 'Retiré des favoris');
  } catch (error) {
      UM.toast(error.message || 'Action impossible, réessayez.');
  } finally {
      heart.disabled = false;
  }
});

async function loadFavoritesPage() {
  const grid = document.querySelector('#favorites-grid');
  if (!grid) return;
  if (!UM.token) {
    grid.innerHTML = '<p class="col-12 text-center"><a href="login.html">Connectez-vous pour voir vos favoris.</a></p>';
    return;
  }
  grid.innerHTML = '<p class="col-12 text-center text-muted">Chargement…</p>';
  try {
    const response = await fetch(`${UM.apiBase}/favorites`, {
      headers: { Authorization: `Bearer ${UM.token}` }
    });
    const products = await response.json();
    if (!response.ok) throw new Error(products.error?.message || 'Chargement impossible.');
    grid.innerHTML = '';
    if (!products.length) {
      grid.innerHTML = '<p class="col-12 text-center text-muted py-4">Aucun favori pour le moment. <a href="index.html">Explorer le catalogue</a></p>';
      return;
    }
    products.forEach(product => {
      const col = document.createElement('div');
      col.className = 'col';
      col.innerHTML = `
        <article class="um-card h-100">
          <div class="um-card-media">
            ${product.images?.[0] || product.image_path ? `<img src="${UM.apiBase.replace('/api', '')}${product.images?.[0] || product.image_path}" alt="">` : ''}
            <button type="button" class="um-fav active" data-product-id="${product.id}" data-remove="true" aria-pressed="true" aria-label="Retirer des favoris">
              <i class="bi bi-heart-fill" aria-hidden="true"></i>
            </button>
          </div>
          <div class="card-body d-flex flex-column">
            <span class="um-cat align-self-start mb-2">${product.category || 'Autre'}</span>
            <h3 class="h6 mb-2">${product.title}</h3>
            <span class="um-price mt-auto">${Number(product.price).toFixed(2)} DT</span>
            <a class="btn btn-outline-primary btn-sm mt-2" href="detail.html?id=${product.id}">Voir l'annonce</a>
          </div>
        </article>`;
      grid.appendChild(col);
    });
  } catch (error) {
    grid.innerHTML = `<p class="col-12 alert alert-danger">${error.message}</p>`;
  }
}

loadFavoritesPage();