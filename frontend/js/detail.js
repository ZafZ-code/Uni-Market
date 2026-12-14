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
const contactLabel = document.querySelector('[data-contact-label]');
const productStatusBadge = document.querySelector('[data-product-status]');
const productStatusControl = document.querySelector('[data-product-status-control]');
const productStatusSelect = document.getElementById('detail-product-status');
const productStatusButton = document.querySelector('[data-save-product-status]');
const productStatusFeedback = document.querySelector('[data-product-status-feedback]');
const reportForm = document.getElementById('report-form');
const reportError = document.getElementById('report-error');
const reportFeedback = document.getElementById('report-feedback');
const reportModal = document.getElementById('reportModal');
let loadedProduct = null;
let isSeller = false;

const productStatusLabels = {
  available: 'Disponible', reserved: 'Réservée', sold: 'Vendue', hidden: 'Masquée'
};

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
    loadedProduct = product;
    const currentUser = UM.token ? await UM.refreshCurrentUser() : null;
    isSeller = currentUser?.id === product.user_id;

    document.title = `${product.title} – Uni-Market`;
    titleNode.textContent = product.title;
    priceNode.textContent = `${Number(product.price).toFixed(2)} DT`;
    sellerNode.textContent = product.seller_name || 'Étudiant';
    dateNode.textContent = product.created_at
      ? new Date(product.created_at).toLocaleDateString('fr-FR')
      : '—';
    descriptionNode.textContent = product.description;
    renderProductStatus(product.status);
    if (isSeller && ['available', 'reserved', 'sold'].includes(product.status)) {
      productStatusControl.classList.remove('d-none');
      productStatusSelect.value = product.status;
    }

    const categoryLink = document.querySelector('.breadcrumb-item:nth-child(2) a');
    categoryLink.textContent = product.category || 'Catégorie';
    categoryLink.href = `index.html?category_id=${encodeURIComponent(product.category_id)}`;

    renderGallery(product);

    contactButton.dataset.productId = String(product.id);
    loadSimilarProducts(product.id);
  } catch (error) {
    showError(error.message || 'Impossible de charger cette annonce.');
  }
}

function renderProductStatus(status) {
  productStatusBadge.textContent = productStatusLabels[status] || status;
  productStatusBadge.className = `badge ${status === 'available' ? 'text-bg-success' : status === 'reserved' ? 'text-bg-warning' : 'text-bg-secondary'}`;
  if (productStatusSelect && ['available', 'reserved', 'sold'].includes(status)) {
    productStatusSelect.value = status;
  }
  if (contactButton && loadedProduct) {
    contactButton.disabled = status === 'sold' || status === 'hidden' || isSeller;
    contactLabel.textContent = isSeller ? 'Votre annonce'
      : status === 'reserved' ? 'Discuter de la réservation'
        : status === 'sold' ? 'Annonce vendue'
          : status === 'hidden' ? 'Annonce masquée' : 'Contacter le vendeur';
  }
}

productStatusButton?.addEventListener('click', async () => {
  if (!loadedProduct || !productStatusSelect) return;
  const nextStatus = productStatusSelect.value;
  productStatusButton.disabled = true;
  productStatusFeedback.textContent = '';
  try {
    const response = await fetch(`${UM.apiBase}/products/${loadedProduct.id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${UM.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message || result.detail || 'Modification du statut impossible.');
    loadedProduct.status = result.status;
    renderProductStatus(result.status);
    productStatusFeedback.classList.remove('text-danger');
    productStatusFeedback.textContent = 'Statut de l’annonce mis à jour.';
  } catch (error) {
    productStatusFeedback.textContent = error.message || 'Modification du statut impossible.';
    productStatusFeedback.classList.add('text-danger');
  } finally {
    productStatusButton.disabled = false;
  }
});

function renderGallery(product) {
  gallery.replaceChildren();
  const paths = (product.images?.length ? product.images : [product.image_path])
    .filter(Boolean);
  if (!paths.length) {
    const empty = document.createElement('div');
    empty.className = 'um-gallery-empty text-muted';
    empty.textContent = 'Aucune image disponible pour cette annonce.';
    gallery.appendChild(empty);
    return;
  }

  let activeIndex = 0;
  const stage = document.createElement('div');
  stage.className = 'um-gallery-stage';
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'Galerie de photos. Utilisez les flèches gauche et droite pour changer de photo.');
  const mainImage = document.createElement('img');
  mainImage.className = 'um-gallery-main';
  mainImage.alt = product.title;
  mainImage.draggable = false;

  const counter = document.createElement('span');
  counter.className = 'um-gallery-count';
  counter.setAttribute('aria-live', 'polite');

  const thumbnails = document.createElement('div');
  thumbnails.className = 'um-gallery-thumbnails';
  thumbnails.setAttribute('role', 'group');
  thumbnails.setAttribute('aria-label', 'Choisir une photo');
  const thumbnailButtons = [];

  const selectImage = index => {
    if (!paths.length) return;
    activeIndex = (index + paths.length) % paths.length;
    const selectedPath = paths[activeIndex];
    mainImage.onerror = () => removeBrokenImage(selectedPath);
    mainImage.src = imageUrl(selectedPath);
    mainImage.alt = `${product.title}, photo ${activeIndex + 1} sur ${paths.length}`;
    counter.textContent = `${activeIndex + 1} / ${paths.length}`;
    thumbnailButtons.forEach((button, buttonIndex) => {
      button.setAttribute('aria-current', String(buttonIndex === activeIndex));
    });
  };

  const removeBrokenImage = path => {
    const failedIndex = paths.indexOf(path);
    if (failedIndex === -1) return;
    paths.splice(failedIndex, 1);
    if (!paths.length) {
      renderGallery({ ...product, images: [], image_path: null });
      return;
    }
    activeIndex = Math.min(activeIndex, paths.length - 1);
    renderGallery({ ...product, images: paths });
  };

  stage.addEventListener('keydown', event => {
    if (paths.length < 2) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectImage(activeIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectImage(activeIndex + 1);
    }
  });
  stage.appendChild(mainImage);
  stage.appendChild(counter);

  if (paths.length > 1) {
    const previous = document.createElement('button');
    previous.type = 'button';
    previous.className = 'um-gallery-nav um-gallery-prev';
    previous.setAttribute('aria-label', 'Photo précédente');
    previous.innerHTML = '<i class="bi bi-chevron-left" aria-hidden="true"></i>';
    previous.addEventListener('click', () => selectImage(activeIndex - 1));

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'um-gallery-nav um-gallery-next';
    next.setAttribute('aria-label', 'Photo suivante');
    next.innerHTML = '<i class="bi bi-chevron-right" aria-hidden="true"></i>';
    next.addEventListener('click', () => selectImage(activeIndex + 1));
    stage.append(previous, next);

    paths.forEach((path, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'um-gallery-thumb';
      button.setAttribute('aria-label', `Afficher la photo ${index + 1}`);
      button.setAttribute('aria-current', 'false');
      const thumbnail = document.createElement('img');
      thumbnail.src = imageUrl(path);
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.addEventListener('error', () => removeBrokenImage(path), { once: true });
      button.appendChild(thumbnail);
      button.addEventListener('click', () => selectImage(index));
      thumbnailButtons.push(button);
      thumbnails.appendChild(button);
    });
  }

  gallery.append(stage);
  if (paths.length > 1) gallery.append(thumbnails);
  selectImage(activeIndex);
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

function showReportError(message, includeLoginLink = false) {
  reportError.replaceChildren(document.createTextNode(message));
  if (includeLoginLink) {
    const loginLink = document.createElement('a');
    loginLink.href = `login.html?next=${encodeURIComponent(location.href)}`;
    loginLink.className = 'alert-link ms-1';
    loginLink.textContent = 'Se connecter';
    reportError.appendChild(loginLink);
  }
  reportError.classList.remove('d-none');
}

reportForm?.addEventListener('submit', async event => {
  event.preventDefault();
  event.stopPropagation();
  reportError.classList.add('d-none');
  reportForm.classList.add('was-validated');
  if (!reportForm.checkValidity()) return;

  if (!UM.token) {
    showReportError('Connectez-vous pour envoyer un signalement.', true);
    return;
  }
  if (!loadedProduct) {
    showReportError('L’annonce n’est pas encore chargée. Réessayez dans un instant.');
    return;
  }

  const submit = reportForm.querySelector('[type="submit"]');
  submit.disabled = true;
  reportError.classList.add('d-none');
  try {
    const response = await fetch(`${UM.apiBase}/reports?product_id=${encodeURIComponent(loadedProduct.id)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${UM.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reportForm.elements.reason.value.trim() })
    });
    const result = await response.json();
    if (!response.ok && response.status === 401) {
      showReportError('Votre session a expiré. Reconnectez-vous pour envoyer ce signalement.', true);
      return;
    }
    if (!response.ok) throw new Error(result.error?.message || result.detail || 'Envoi du signalement impossible.');

    reportForm.reset();
    reportForm.classList.remove('was-validated');
    reportError.classList.add('d-none');
    bootstrap.Modal.getOrCreateInstance(reportModal).hide();
    const success = document.createElement('div');
    success.className = 'alert alert-success mb-0';
    success.textContent = 'Votre signalement a bien été envoyé à l’administration.';
    reportFeedback.replaceChildren(success);
  } catch (error) {
    showReportError(error.message || 'Envoi du signalement impossible.');
  } finally {
    submit.disabled = false;
  }
});
