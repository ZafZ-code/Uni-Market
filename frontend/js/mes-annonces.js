const list = document.querySelector('.list-group');
const editForm = document.getElementById('product-edit-form');
const editModal = new bootstrap.Modal(document.getElementById('product-edit-modal'));
const editCategory = document.getElementById('edit-category');
const editImages = document.getElementById('edit-images');
const currentImages = document.getElementById('edit-current-images');
let categories = [];

function apiError(payload, fallback) {
  const details = payload.error?.details;
  const detailMessage = Array.isArray(details)
    ? details.map(item => `${(item.loc || []).slice(1).join('.')}: ${item.msg}`).join(' · ')
    : '';
  return detailMessage || payload.error?.message || payload.detail || fallback;
}

function openProductEditor(product) {
  editForm.reset();
  editForm.classList.remove('was-validated');
  editForm.elements.title.value = product.title;
  editForm.elements.description.value = product.description;
  editForm.elements.price.value = product.price;
  editCategory.replaceChildren(new Option('Choisir…', ''));
  categories.forEach(category => editCategory.add(new Option(category.name, category.id)));
  editCategory.value = String(product.category_id);
  currentImages.replaceChildren();
  (product.images?.length ? product.images : [product.image_path]).filter(Boolean).forEach(path => {
    const image = document.createElement('img');
    image.src = path.startsWith('http') ? path : `http://127.0.0.1:8000${path}`;
    image.alt = 'Photo actuelle de l’annonce';
    currentImages.appendChild(image);
  });
  editForm.dataset.productId = String(product.id);
  editModal.show();
}

function addText(parent, tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  parent.appendChild(element);
  return element;
}

async function loadMyProducts() {
  const flash = sessionStorage.getItem('um_flash');
  if (flash) {
    sessionStorage.removeItem('um_flash');
    const alert = document.createElement('div');
    alert.className = 'alert alert-success';
    alert.textContent = flash;
    list.before(alert);
  }

  if (!UM.token) {
    UM.toast('Connectez-vous pour voir vos annonces.');
    location.href = 'login.html';
    return;
  }

  try {
    const headers = { Authorization: `Bearer ${UM.token}` };
    const [response, categoryResponse] = await Promise.all([
      fetch(`${UM.apiBase}/products/mine/list`, { headers }),
      fetch(`${UM.apiBase}/categories`)
    ]);
    const result = await response.json();
    if (!response.ok) throw new Error(apiError(result, 'Chargement impossible.'));
    if (!categoryResponse.ok) throw new Error('Chargement des catégories impossible.');
    categories = await categoryResponse.json();
    list.replaceChildren();

    if (!result.length) {
      addText(list, 'li', 'Vous n’avez pas encore publié d’annonce.', 'list-group-item text-muted');
      return;
    }

    result.forEach(product => {
      const item = document.createElement('li');
      item.className = 'list-group-item d-flex justify-content-between align-items-center gap-3';
      const details = document.createElement('div');
      addText(details, 'strong', product.title, 'd-block');
      addText(details, 'span', `${product.category || 'Sans catégorie'} · ${Number(product.price).toFixed(2)} DT`, 'small text-muted');
      item.appendChild(details);
      const actions = document.createElement('div');
      actions.className = 'd-flex align-items-center gap-2';
      const statusLabels = { available: 'Disponible', reserved: 'Réservé', sold: 'Vendu', hidden: 'Masqué' };
      const status = statusLabels[product.status] || 'Inconnu';
      addText(actions, 'span', status, `badge ${product.status === 'available' ? 'text-bg-success' : product.status === 'reserved' ? 'text-bg-warning' : 'text-bg-secondary'}`);
      const view = document.createElement('a');
      view.href = `detail.html?id=${encodeURIComponent(product.id)}`;
      view.className = 'btn btn-sm btn-outline-primary';
      view.textContent = 'Voir';
      actions.appendChild(view);
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn btn-sm btn-outline-primary';
      edit.textContent = 'Modifier';
      edit.addEventListener('click', () => openProductEditor(product));
      actions.appendChild(edit);
      if (product.status === 'available' || product.status === 'reserved' || product.status === 'sold') {
        const statusButton = document.createElement('button');
        statusButton.type = 'button';
        statusButton.className = 'btn btn-sm btn-outline-success';
        statusButton.textContent = product.status === 'available' ? 'Marquer vendu' : 'Remettre en vente';
        statusButton.addEventListener('click', async () => {
          statusButton.disabled = true;
          try {
            const updated = await fetch(`${UM.apiBase}/products/${product.id}/status`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${UM.token}` },
              body: JSON.stringify({ status: product.status === 'available' ? 'sold' : 'available' })
            });
            const payload = updated.status === 204 ? null : await updated.json();
            if (!updated.ok) throw new Error(apiError(payload || {}, 'Mise à jour impossible.'));
            UM.toast('Statut de l’annonce mis à jour.');
            await loadMyProducts();
          } catch (error) {
            UM.toast(error.message || 'Mise à jour impossible.');
            statusButton.disabled = false;
          }
        });
        actions.appendChild(statusButton);
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn btn-sm btn-outline-danger';
      remove.textContent = 'Supprimer';
      remove.addEventListener('click', async () => {
        if (!confirm(`Supprimer définitivement « ${product.title} » ?`)) return;
        remove.disabled = true;
        try {
          const deleted = await fetch(`${UM.apiBase}/products/${product.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${UM.token}` }
          });
          if (!deleted.ok) {
            const error = await deleted.json();
            throw new Error(error.error?.message || error.detail || 'Suppression impossible.');
          }
          item.remove();
          UM.toast('Annonce supprimée.');
          if (!list.children.length) addText(list, 'li', 'Vous n’avez pas encore publié d’annonce.', 'list-group-item text-muted');
        } catch (error) {
          UM.toast(error.message || 'Suppression impossible.');
          remove.disabled = false;
        }
      });
      actions.appendChild(remove);
      item.appendChild(actions);
      list.appendChild(item);
    });
  } catch (error) {
    UM.toast(error.message || 'API inaccessible. Vérifiez que le backend est lancé.');
  }
}

editImages.addEventListener('change', () => {
  const files = Array.from(editImages.files);
  if (files.length > 5 || files.some(file => file.size > 2 * 1024 * 1024)) {
    UM.toast('5 photos maximum, 2 Mo chacune.');
    editImages.value = '';
  }
});

editForm.addEventListener('submit', async event => {
  event.preventDefault();
  editForm.classList.add('was-validated');
  if (!editForm.checkValidity()) return;
  const files = Array.from(editImages.files);
  if (files.length > 5 || files.some(file => file.size > 2 * 1024 * 1024)) {
    UM.toast('5 photos maximum, 2 Mo chacune.');
    return;
  }
  const submit = editForm.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const formData = new FormData(editForm);
    if (!files.length) formData.delete('images');
    const response = await fetch(`${UM.apiBase}/products/${editForm.dataset.productId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${UM.token}` },
      body: formData
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(apiError(payload, 'Modification impossible.'));
    editModal.hide();
    UM.toast('Annonce modifiée.');
    await loadMyProducts();
  } catch (error) {
    UM.toast(error.message || 'Modification impossible.');
  } finally {
    submit.disabled = false;
  }
});

loadMyProducts();
