const list = document.querySelector('.list-group');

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
    const response = await fetch(`${UM.apiBase}/products/mine/list`, {
      headers: { Authorization: `Bearer ${UM.token}` }
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message || result.detail || 'Chargement impossible.');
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
      const status = product.status === 'available' ? 'Disponible' : product.status === 'sold' ? 'Vendu' : 'Masqué';
      addText(item, 'span', status, `badge ${product.status === 'available' ? 'text-bg-success' : 'text-bg-secondary'}`);
      list.appendChild(item);
    });
  } catch (error) {
    UM.toast(error.message || 'API inaccessible. Vérifiez que le backend est lancé.');
  }
}

loadMyProducts();
