async function adminRequest(path, options = {}) {
  if (!UM.token) throw new Error('Authentification requise.');
  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${UM.token}`);
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${UM.apiBase}${path}`, { ...options, headers });
  if (response.status === 204) return null;
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error?.message || payload.detail || 'Action impossible.');
  return payload;
}

async function loadAdmin() {
  const user = await UM.refreshCurrentUser();
  if (!user || user.role !== 'admin') {
    document.querySelector('main').innerHTML = '<div class="container"><div class="alert alert-danger">Accès réservé aux administrateurs.</div></div>';
    return;
  }

  const [stats, users, categories, products, reports] = await Promise.all([
    adminRequest('/admin/stats'),
    adminRequest('/admin/users'),
    adminRequest('/categories'),
    adminRequest('/products?status=&per_page=100'),
    adminRequest('/admin/reports'),
  ]);

  document.getElementById('admin-stats').innerHTML = Object.entries({
    'Utilisateurs': stats.total_users,
    'Administrateurs': stats.total_admins,
    'Étudiants': stats.total_students,
    'Annonces': stats.total_products,
    'Disponibles': stats.available_products,
    'Vendues': stats.sold_products,
    'Masquées': stats.hidden_products,
    'Signalements': stats.pending_reports,
  }).map(([label, value]) => `
    <div class="col-6 col-md-3"><div class="um-panel p-3 h-100"><div class="small text-muted">${label}</div><strong class="h4">${value}</strong></div></div>`).join('');

  const usersBody = document.getElementById('admin-users');
  usersBody.replaceChildren();
  users.forEach(item => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${item.full_name}</td><td>${item.email}</td>
      <td><span class="badge ${item.role === 'admin' ? 'text-bg-primary' : 'text-bg-light'}">${item.role}</span></td>
      <td></td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary" data-role="${item.role === 'admin' ? 'student' : 'admin'}" data-user-id="${item.id}">
          ${item.role === 'admin' ? 'Rétrograder' : 'Promouvoir'}
        </button>
        <button class="btn btn-sm ${item.is_active ? 'btn-outline-danger' : 'btn-outline-success'} ms-1" data-active="${item.is_active ? 'false' : 'true'}" data-user-id="${item.id}">
          ${item.is_active ? 'Suspendre' : 'Réactiver'}
        </button>
      </td>`;
    usersBody.appendChild(row);
  });

  usersBody.addEventListener('click', async event => {
    const button = event.target.closest('button[data-user-id]');
    if (!button) return;
    button.disabled = true;
    try {
      if (button.dataset.role) {
        await adminRequest(`/admin/users/${button.dataset.userId}/role?role=${encodeURIComponent(button.dataset.role)}`, { method: 'PATCH' });
      } else {
        await adminRequest(`/admin/users/${button.dataset.userId}/active?active=${button.dataset.active}`, { method: 'PATCH' });
      }
      UM.toast('Utilisateur mis à jour.');
      loadAdmin();
    } catch (error) {
      UM.toast(error.message);
    } finally {
      button.disabled = false;
    }
  });

  const categoriesList = document.getElementById('admin-categories');
  categoriesList.replaceChildren();
  categories.forEach(category => {
    const item = document.createElement('li');
    item.className = 'list-group-item d-flex justify-content-between align-items-center';
    item.innerHTML = `<span><strong>${category.name}</strong></span><button class="btn btn-sm btn-outline-danger" data-category-id="${category.id}"><i class="bi bi-trash"></i></button>`;
    categoriesList.appendChild(item);
  });

  categoriesList.addEventListener('click', async event => {
    const button = event.target.closest('[data-category-id]');
    if (!button) return;
    if (!confirm('Supprimer cette catégorie ?')) return;
    try {
      await adminRequest(`/admin/categories/${button.dataset.categoryId}`, { method: 'DELETE' });
      UM.toast('Catégorie supprimée.');
      loadAdmin();
    } catch (error) {
      UM.toast(error.message);
    }
  });

  const categoryForm = document.querySelector('#t-cats form');
  categoryForm.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(categoryForm);
    try {
      await adminRequest('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: form.get('name'), description: form.get('description') || null }),
      });
      UM.toast('Catégorie créée.');
      categoryForm.reset();
      loadAdmin();
    } catch (error) {
      UM.toast(error.message);
    }
  });

  const productsBody = document.getElementById('admin-products');
  productsBody.replaceChildren();
  products.forEach(product => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${product.title}</td><td>${product.seller_name || 'Étudiant'}</td><td>${Number(product.price).toFixed(2)} DT</td>
      <td>${product.status}</td>
      <td class="text-end"><button class="btn btn-sm btn-outline-warning" data-product-id="${product.id}" data-status="${product.status === 'hidden' ? 'available' : 'hidden'}">${product.status === 'hidden' ? 'Restaurer' : 'Masquer'}</button></td>`;
    productsBody.appendChild(row);
  });
  productsBody.addEventListener('click', async event => {
    const button = event.target.closest('[data-product-id]');
    if (!button) return;
    try {
      await adminRequest(`/admin/products/${button.dataset.productId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: button.dataset.status }),
      });
      UM.toast('Annonce mise à jour.');
      loadAdmin();
    } catch (error) {
      UM.toast(error.message);
    }
  });

  const reportsList = document.getElementById('admin-reports');
  reportsList.replaceChildren();
  reports.forEach(report => {
    const item = document.createElement('li');
    item.className = 'list-group-item d-flex justify-content-between';
    item.innerHTML = `<span><strong>#${report.id}</strong> ${report.reason}</span><button class="btn btn-sm btn-outline-success" data-report-id="${report.id}">Résoudre</button>`;
    reportsList.appendChild(item);
  });
  reportsList.addEventListener('click', async event => {
    const button = event.target.closest('[data-report-id]');
    if (!button) return;
    await adminRequest(`/admin/reports/${button.dataset.reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved' }),
    });
    UM.toast('Signalement résolu.');
    loadAdmin();
  });
}

loadAdmin();
