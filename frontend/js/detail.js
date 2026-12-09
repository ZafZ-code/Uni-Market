const params = new URLSearchParams(location.search);
const productId = params.get('id');
const detailContainer = document.querySelector('main .container.mt-3');
const titleNode = document.querySelector('.um-panel h1');
const priceNode = document.querySelector('.um-panel .um-price');
const sellerNode = document.querySelector('.um-panel dd');
const dateNode = document.querySelectorAll('.um-panel dd')[1];
const descriptionNode = document.querySelector('.um-desc');
const gallery = document.querySelector('.um-gallery');
const contactButton = document.querySelector('[data-contact-seller]');

function imageUrl(path) {
  if (!path) return '';
  return path.startsWith('http') ? path : `http://127.0.0.1:8000${path}`;
}

function showError(message) {
  const alert = document.createElement('p');
  alert.className = 'alert alert-warning';
  alert.setAttribute('role', 'alert');
  alert.textContent = message;
  detailContainer?.prepend(alert);
}

async function loadProduct() {
  if (!productId || !/^\d+$/.test(productId)) {
    showError('Lien invalide : identifiant d’annonce manquant.');
    return;
  }

  try {
    const response = await fetch(`${UM.apiBase}/products/${encodeURIComponent(productId)}`);
    const product = await response.json();
    if (!response.ok) throw new Error(product.error?.message || product.detail || 'Annonce introuvable.');

    document.title = `${product.title} – Uni-Market`;
    titleNode.textContent = product.title;
    priceNode.textContent = `${Number(product.price).toFixed(2)} DT`;
    sellerNode.textContent = product.seller_name || 'Étudiant';
    dateNode.textContent = product.created_at
      ? new Date(product.created_at).toLocaleDateString('fr-FR')
      : '—';
    descriptionNode.textContent = product.description;

    const categoryLink = document.querySelector('.breadcrumb-item:nth-child(2) a');
    categoryLink.textContent = product.category || 'Catégorie';
    categoryLink.href = `index.html?category_id=${encodeURIComponent(product.category_id)}`;

    gallery.replaceChildren();
    const images = product.images?.length ? product.images : [product.image_path].filter(Boolean);
    if (!images.length) {
      const placeholder = document.createElement('div');
      placeholder.className = 'um-panel p-5 text-center text-muted';
      placeholder.textContent = 'Aucune image disponible pour cette annonce.';
      gallery.appendChild(placeholder);
    }
    images.forEach(path => {
      const image = document.createElement('img');
      image.src = imageUrl(path);
      image.alt = product.title;
      image.className = 'img-fluid rounded mb-3';
      image.addEventListener('error', () => image.remove(), { once: true });
      gallery.appendChild(image);
    });

    contactButton.dataset.productId = String(product.id);
    if (product.status !== 'available' || UM.user?.id === product.user_id) {
      contactButton.disabled = true;
      contactButton.textContent = product.status === 'sold' ? 'Annonce vendue' : 'Votre annonce';
    }
    loadSimilarProducts(product.id);
  } catch (error) {
    showError(error.message || 'Impossible de charger cette annonce.');
  }
}

async function loadSimilarProducts(id) {
  const grid = document.querySelector('.mt-5 > .row');
  if (!grid) return;
  try {
    const response = await fetch(`${UM.apiBase}/recommendations?product_id=${encodeURIComponent(id)}&limit=4`);
    const products = await response.json();
    if (!response.ok) throw new Error(products.detail || 'Suggestions indisponibles');
    grid.replaceChildren();
    products.forEach(product => {
      const col = document.createElement('div');
      col.className = 'col';
      const link = document.createElement('a');
      link.href = `detail.html?id=${encodeURIComponent(product.id)}`;
      link.className = 'um-panel p-3 h-100 d-block text-decoration-none text-reset';
      const name = document.createElement('strong');
      name.className = 'd-block mb-2';
      name.textContent = product.title;
      const category = document.createElement('span');
      category.className = 'small text-muted d-block';
      category.textContent = product.category || 'Autre';
      const price = document.createElement('span');
      price.className = 'um-price d-block mt-2';
      price.textContent = `${Number(product.price).toFixed(2)} DT`;
      link.append(name, category, price);
      col.appendChild(link);
      grid.appendChild(col);
    });
    if (!products.length) grid.parentElement.hidden = true;
  } catch {
    grid.parentElement.hidden = true;
  }
}

contactButton?.addEventListener('click', async () => {
  if (!UM.token) {
    location.href = `login.html?next=${encodeURIComponent(location.href)}`;
    return;
  }
  contactButton.disabled = true;
  try {
    const response = await fetch(`${UM.apiBase}/conversations?product_id=${encodeURIComponent(productId)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${UM.token}` }
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message || result.detail || 'Impossible de contacter le vendeur.');
    location.href = `chat.html?conversation_id=${encodeURIComponent(result.id)}`;
  } catch (error) {
    UM.toast(error.message || 'Impossible de contacter le vendeur.');
    contactButton.disabled = false;
  }
});

loadProduct();
