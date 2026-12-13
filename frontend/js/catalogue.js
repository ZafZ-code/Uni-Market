const grid = document.getElementById('product-grid');
const filters = document.querySelector('.um-filters');
const query = new URLSearchParams(location.search);
const favoriteIds = new Set();
const productsPerPage = 8;

document.querySelectorAll('form[data-autosubmit] select').forEach(select => {
  select.addEventListener('change', () => select.form.requestSubmit());
});

function setValue(name, value) {
  document.querySelectorAll(`[name="${name}"]`).forEach(field => { field.value = value || ''; });
}

function imageUrl(path) {
  if (!path) return '';
  return path.startsWith('http') ? path : `http://127.0.0.1:8000${path}`;
}

function makeCard(product) {
  const column = document.createElement('div');
  column.className = 'col';
  const card = document.createElement('article');
  card.className = 'um-card h-100';
  card.tabIndex = 0;
  card.setAttribute('role', 'link');
  card.setAttribute('aria-label', `Voir l’annonce : ${product.title}`);
  const openProduct = () => { location.href = `detail.html?id=${encodeURIComponent(product.id)}`; };
  card.addEventListener('click', event => {
    if (!event.target.closest('button, a')) openProduct();
  });
  card.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && !event.target.closest('button, a')) {
      event.preventDefault();
      openProduct();
    }
  });
  const media = document.createElement('div');
  media.className = 'um-card-media';
  const photo = document.createElement('img');
  photo.alt = product.title;
  photo.loading = 'lazy';
  photo.src = imageUrl(product.images?.[0] || product.image_path);
  photo.addEventListener('error', () => { photo.hidden = true; }, { once: true });
  media.appendChild(photo);

  if (product.status === 'sold' || product.status === 'reserved') {
    const badge = document.createElement('span');
    badge.className = `um-badge ${product.status === 'sold' ? 'um-badge-sold' : 'um-badge-reserved'}`;
    badge.textContent = product.status === 'sold' ? 'Vendu' : 'Réservé';
    media.appendChild(badge);
  }

  const heart = document.createElement('button');
  heart.type = 'button';
  heart.className = `um-fav${favoriteIds.has(product.id) ? ' active' : ''}`;
  heart.dataset.productId = String(product.id);
  heart.setAttribute('aria-label', favoriteIds.has(product.id) ? 'Retirer des favoris' : 'Ajouter aux favoris');
  heart.setAttribute('aria-pressed', String(favoriteIds.has(product.id)));
  heart.innerHTML = `<i class="bi ${favoriteIds.has(product.id) ? 'bi-heart-fill' : 'bi-heart'}" aria-hidden="true"></i>`;
  heart.addEventListener('click', async () => {
    if (!UM.token) {
      UM.toast('Connectez-vous pour enregistrer des favoris.');
      return;
    }
    heart.disabled = true;
    try {
      const isFavorite = heart.classList.contains('active');
      const response = await fetch(`${UM.apiBase}/favorites/${product.id}`, {
        method: isFavorite ? 'DELETE' : 'POST',
        headers: { Authorization: `Bearer ${UM.token}` }
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || result.detail || 'Action impossible.');
      heart.classList.toggle('active', result.favorited);
      heart.setAttribute('aria-pressed', String(result.favorited));
      heart.setAttribute('aria-label', result.favorited ? 'Retirer des favoris' : 'Ajouter aux favoris');
      heart.querySelector('i').className = `bi ${result.favorited ? 'bi-heart-fill' : 'bi-heart'}`;
      UM.toast(result.favorited ? 'Ajouté aux favoris' : 'Retiré des favoris');
    } catch (error) {
      UM.toast(error.message || 'Action impossible, réessayez.');
    } finally {
      heart.disabled = false;
    }
  });
  media.appendChild(heart);

  const body = document.createElement('div');
  body.className = 'card-body d-flex flex-column';
  const category = document.createElement('span');
  category.className = 'um-cat align-self-start mb-2';
  category.textContent = product.category || 'Autre';
  body.appendChild(category);
  const title = document.createElement('h3');
  title.className = 'h6 mb-2';
  title.textContent = product.title;
  body.appendChild(title);
  const price = document.createElement('span');
  price.className = 'um-price mt-auto';
  price.textContent = `${Number(product.price).toFixed(2)} DT`;
  body.appendChild(price);
  const seller = document.createElement('small');
  seller.className = 'text-muted mt-2';
  seller.textContent = product.seller_name || 'Étudiant';
  body.appendChild(seller);

  card.append(media, body);
  column.appendChild(card);
  return column;
}

async function loadCatalogue() {
  const q = query.get('q') || '';
  const page = Math.max(1, Number.parseInt(query.get('page') || '1', 10) || 1);
  setValue('q', q);
  ['category_id', 'min_price', 'max_price', 'status', 'sort'].forEach(name => {
    const value = query.get(name);
    if (value !== null) setValue(name, value);
  });

  try {
    const [categoriesResponse, favoritesResponse] = await Promise.all([
      fetch(`${UM.apiBase}/categories`),
      UM.token ? fetch(`${UM.apiBase}/favorites`, { headers: { Authorization: `Bearer ${UM.token}` } }) : Promise.resolve(null)
    ]);
    if (categoriesResponse.ok) {
      const categories = await categoriesResponse.json();
      const select = document.getElementById('f-cat');
      const selected = query.get('category_id') || '';
      select.replaceChildren(new Option('Toutes', ''));
      categories.forEach(category => select.add(new Option(category.name, category.id)));
      select.value = selected;
    }
    if (favoritesResponse?.ok) {
      (await favoritesResponse.json()).forEach(product => favoriteIds.add(product.id));
    }
  } catch {
    // The catalogue request below reports the useful connection error.
  }

  const params = new URLSearchParams();
  for (const name of ['q', 'category_id', 'min_price', 'max_price', 'status', 'sort']) {
    const value = filters.elements.namedItem(name)?.value ?? (name === 'q' ? q : '');
    if (value !== '') params.set(name, value);
    else if (name === 'status') params.set(name, '');
  }

  try {
    params.set('page', String(page));
    params.set('per_page', String(productsPerPage));
    const response = await fetch(`${UM.apiBase}/products?${params}`);
    const products = await response.json();
    if (!response.ok) throw new Error(products.error?.message || products.detail || 'Chargement des annonces impossible.');
    grid.replaceChildren();
    renderPagination(page, products.length === productsPerPage);
    if (!products.length) {
      const empty = document.createElement('p');
      empty.className = 'col-12 text-center text-muted py-4';
      empty.textContent = 'Aucune annonce ne correspond à votre recherche.';
      grid.appendChild(empty);
      return;
    }
    products.forEach(product => grid.appendChild(makeCard(product)));
  } catch (error) {
    grid.replaceChildren();
    document.getElementById('product-pagination').replaceChildren();
    const message = document.createElement('p');
    message.className = 'col-12 alert alert-warning';
    message.textContent = error.message || 'Impossible de joindre le backend.';
    grid.appendChild(message);
  }
}

function renderPagination(page, hasNextPage) {
  const nav = document.getElementById('product-pagination');
  nav.replaceChildren();
  if (page === 1 && !hasNextPage) return;

  const list = document.createElement('ul');
  list.className = 'pagination justify-content-center mb-0';
  const addPage = (label, targetPage, { active = false, disabled = false, ariaLabel = '' } = {}) => {
    const item = document.createElement('li');
    item.className = `page-item${active ? ' active' : ''}${disabled ? ' disabled' : ''}`;
    const link = document.createElement('a');
    link.className = 'page-link';
    link.textContent = label;
    if (ariaLabel) link.setAttribute('aria-label', ariaLabel);
    if (disabled) link.setAttribute('aria-disabled', 'true');
    else {
      const nextQuery = new URLSearchParams(location.search);
      nextQuery.set('page', String(targetPage));
      link.href = `${location.pathname}?${nextQuery}`;
      if (active) link.setAttribute('aria-current', 'page');
    }
    item.appendChild(link);
    list.appendChild(item);
  };

  addPage('Précédent', page - 1, { disabled: page === 1, ariaLabel: 'Page précédente' });
  if (page > 1) addPage(String(page - 1), page - 1);
  addPage(String(page), page, { active: true });
  if (hasNextPage) addPage(String(page + 1), page + 1);
  addPage('Suivant', page + 1, { disabled: !hasNextPage, ariaLabel: 'Page suivante' });
  nav.appendChild(list);
}

loadCatalogue();

async function loadRecommendations() {
  const recommendationGrid = document.getElementById('recommendations-grid');
  if (!recommendationGrid) return;
  try {
    const response = await fetch(`${UM.apiBase}/recommendations?limit=4`, {
      headers: UM.token ? { Authorization: `Bearer ${UM.token}` } : {}
    });
    const products = await response.json();
    if (!response.ok) throw new Error(products.error?.message || products.detail || 'Recommandations indisponibles.');
    recommendationGrid.replaceChildren(...products.map(makeCard));
    recommendationGrid.closest('section').hidden = products.length === 0;
  } catch {
    recommendationGrid.closest('section').hidden = true;
  }
}

loadRecommendations();
