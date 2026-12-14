const adminUsersBody = document.getElementById('admin-users');
const adminCategoriesList = document.getElementById('admin-categories');
const adminProductsBody = document.getElementById('admin-products');
const adminReportsList = document.getElementById('admin-reports');
const adminCategoryForm = document.querySelector('#t-cats form');
let currentAdmin = null;
let editingCategoryId = null;
let adminCategories = [];

async function adminRequest(path, options = {}) {
  if (!UM.token) throw new Error('Connectez-vous avec un compte administrateur.');
  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${UM.token}`);
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${UM.apiBase}${path}`, { ...options, headers });
  if (response.status === 204) return null;
  const payload = await response.json();
  if (!response.ok) {
    const details = payload.error?.details;
    const message = Array.isArray(details)
      ? details.map(item => `${(item.loc || []).slice(1).join('.')}: ${item.msg}`).join(' · ')
      : '';
    throw new Error(message || payload.error?.message || payload.detail || 'Action impossible.');
  }
  return payload;
}

function addCell(row, text) {
  const cell = document.createElement('td');
  cell.textContent = text ?? '';
  row.appendChild(cell);
  return cell;
}

function makeButton(label, className, attributes = {}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  Object.entries(attributes).forEach(([key, value]) => button.dataset[key] = String(value));
  return button;
}

function renderStats(stats) {
  const values = [
    ['Utilisateurs', stats.total_users], ['Administrateurs', stats.total_admins],
    ['Étudiants', stats.total_students], ['Annonces', stats.total_products],
    ['Disponibles', stats.available_products], ['Réservées', stats.reserved_products], ['Vendues', stats.sold_products],
    ['Masquées', stats.hidden_products], ['Signalements en attente', stats.pending_reports]
  ];
  const container = document.getElementById('admin-stats');
  container.replaceChildren();
  values.forEach(([label, value]) => {
    const column = document.createElement('div');
    column.className = 'col-6 col-md-3';
    const panel = document.createElement('div');
    panel.className = 'um-panel p-3 h-100';
    addCellLike(panel, label, 'div', 'small text-muted');
    addCellLike(panel, value, 'strong', 'h4');
    column.appendChild(panel);
    container.appendChild(column);
  });
}

function addCellLike(parent, text, tag, className) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  parent.appendChild(element);
}

function renderUsers(users) {
  adminUsersBody.replaceChildren();
  users.forEach(user => {
    const row = document.createElement('tr');
    addCell(row, user.full_name);
    addCell(row, user.email);
    const roleCell = addCell(row, '');
    const roleBadge = document.createElement('span');
    roleBadge.className = `badge ${user.role === 'admin' ? 'text-bg-primary' : 'text-bg-light'}`;
    roleBadge.textContent = user.role === 'admin' ? 'Administrateur' : 'Étudiant';
    roleCell.appendChild(roleBadge);
    addCell(row, user.created_at ? new Date(user.created_at).toLocaleDateString('fr-FR') : '');
    const actions = addCell(row, '');
    actions.className = 'text-end';

    const isSelf = user.id === currentAdmin.id;
    const roleButton = makeButton(user.role === 'admin' ? 'Rétrograder' : 'Promouvoir', 'btn btn-sm btn-outline-primary', {
      userId: user.id, userRole: user.role === 'admin' ? 'student' : 'admin'
    });
    roleButton.disabled = isSelf;
    roleButton.title = isSelf ? 'Vous ne pouvez pas modifier votre propre rôle.' : '';
    actions.appendChild(roleButton);

    const activeButton = makeButton(user.is_active ? 'Suspendre' : 'Réactiver', `btn btn-sm ${user.is_active ? 'btn-outline-danger' : 'btn-outline-success'} ms-1`, {
      userId: user.id, userActive: String(!user.is_active)
    });
    activeButton.disabled = isSelf;
    activeButton.title = isSelf ? 'Vous ne pouvez pas suspendre votre propre compte.' : '';
    actions.appendChild(activeButton);
    adminUsersBody.appendChild(row);
  });
  document.getElementById('admin-users-count').textContent = String(users.length);
}

function renderCategories(categories) {
  adminCategories = categories;
  adminCategoriesList.replaceChildren();
  categories.forEach(category => {
    const item = document.createElement('li');
    item.className = 'list-group-item d-flex justify-content-between align-items-center';
    const label = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = category.name;
    label.appendChild(name);
    if (category.description) {
      const description = document.createElement('span');
      description.className = 'text-muted small ms-2';
      description.textContent = category.description;
      label.appendChild(description);
    }
    item.appendChild(label);
    const actions = document.createElement('div');
    actions.className = 'd-flex gap-2';
    actions.appendChild(makeButton('Modifier', 'btn btn-sm btn-outline-primary', { editCategoryId: category.id }));
    actions.appendChild(makeButton('Supprimer', 'btn btn-sm btn-outline-danger', { categoryId: category.id }));
    item.appendChild(actions);
    adminCategoriesList.appendChild(item);
  });
  document.getElementById('admin-categories-count').textContent = String(categories.length);
}

function renderProducts(products) {
  adminProductsBody.replaceChildren();
  products.forEach(product => {
    const row = document.createElement('tr');
    addCell(row, product.title);
    addCell(row, product.seller_name || 'Étudiant');
    addCell(row, `${Number(product.price).toFixed(2)} DT`);
    addCell(row, product.status);
    const actions = addCell(row, '');
    actions.className = 'text-end';
    const nextStatus = product.status === 'hidden' ? 'available' : 'hidden';
    actions.appendChild(makeButton(product.status === 'hidden' ? 'Restaurer' : 'Masquer', 'btn btn-sm btn-outline-warning', {
      productId: product.id, productStatus: nextStatus
    }));
    adminProductsBody.appendChild(row);
  });
}

function renderReports(reports) {
  adminReportsList.replaceChildren();
  document.getElementById('admin-reports-count').textContent = String(reports.length);
  if (!reports.length) {
    const empty = document.createElement('li');
    empty.className = 'list-group-item text-muted';
    empty.textContent = 'Aucun signalement pour le moment.';
    adminReportsList.appendChild(empty);
    return;
  }

  reports.forEach(report => {
    const item = document.createElement('li');
    item.className = 'list-group-item d-flex flex-column flex-md-row justify-content-between align-items-md-start gap-3';
    const text = document.createElement('div');
    const title = document.createElement('strong');
    title.className = 'd-block';
    title.textContent = report.product_title || `Annonce #${report.product_id}`;
    const meta = document.createElement('small');
    meta.className = 'd-block text-muted mb-1';
    const reportedAt = report.created_at ? new Date(report.created_at).toLocaleString('fr-FR') : '';
    meta.textContent = `Signalé par ${report.reporter_name || `utilisateur #${report.reporter_id}`}${report.reporter_email ? ` (${report.reporter_email})` : ''}${reportedAt ? ` · ${reportedAt}` : ''}`;
    const reason = document.createElement('p');
    reason.className = 'mb-0';
    reason.textContent = report.reason;
    text.append(title, meta, reason);
    item.appendChild(text);
    if (report.status === 'pending') {
      item.appendChild(makeButton('Résoudre', 'btn btn-sm btn-outline-success', { reportId: report.id }));
    } else {
      const badge = document.createElement('span');
      badge.className = 'badge text-bg-secondary';
      badge.textContent = report.status === 'resolved' ? 'Résolu' : 'Ignoré';
      item.appendChild(badge);
    }
    adminReportsList.appendChild(item);
  });
}

async function loadAdmin() {
  try {
    currentAdmin = await UM.refreshCurrentUser();
    if (!currentAdmin || currentAdmin.role !== 'admin') {
      const message = document.createElement('div');
      message.className = 'container alert alert-danger';
      message.textContent = 'Cette page est réservée aux administrateurs. Connectez-vous avec un compte administrateur.';
      document.querySelector('main').replaceChildren(message);
      return;
    }

    const [stats, users, categories, products, reports] = await Promise.all([
      adminRequest('/admin/stats'), adminRequest('/admin/users'), adminRequest('/categories'),
      adminRequest('/products?status=&per_page=100'), adminRequest('/admin/reports')
    ]);
    renderStats(stats);
    renderUsers(users);
    renderCategories(categories);
    renderProducts(products);
    renderReports(reports);
  } catch (error) {
    UM.toast(error.message || 'Impossible de charger le panneau administrateur.');
  }
}

adminUsersBody.addEventListener('click', async event => {
  const button = event.target.closest('button[data-user-id]');
  if (!button) return;
  button.disabled = true;
  try {
    if (button.dataset.userRole) {
      await adminRequest(`/admin/users/${button.dataset.userId}/role?role=${encodeURIComponent(button.dataset.userRole)}`, { method: 'PATCH' });
    } else {
      await adminRequest(`/admin/users/${button.dataset.userId}/active?active=${button.dataset.userActive}`, { method: 'PATCH' });
    }
    UM.toast('Compte mis à jour.');
    await loadAdmin();
  } catch (error) {
    UM.toast(error.message);
    button.disabled = false;
  }
});

adminCategoriesList.addEventListener('click', async event => {
  const editButton = event.target.closest('button[data-edit-category-id]');
  if (editButton) {
    const category = adminCategories.find(item => String(item.id) === editButton.dataset.editCategoryId);
    if (!category) return;
    editingCategoryId = category.id;
    adminCategoryForm.elements.name.value = category.name;
    adminCategoryForm.elements.description.value = category.description || '';
    adminCategoryForm.querySelector('[type="submit"]').textContent = 'Enregistrer';
    document.getElementById('cat-cancel-wrap').classList.remove('d-none');
    adminCategoryForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    adminCategoryForm.elements.name.focus();
    return;
  }
  const button = event.target.closest('button[data-category-id]');
  if (!button || !confirm('Supprimer cette catégorie ?')) return;
  button.disabled = true;
  try {
    await adminRequest(`/admin/categories/${button.dataset.categoryId}`, { method: 'DELETE' });
    UM.toast('Catégorie supprimée.');
    await loadAdmin();
  } catch (error) {
    UM.toast(error.message);
    button.disabled = false;
  }
});

function resetCategoryForm() {
  editingCategoryId = null;
  adminCategoryForm.reset();
  adminCategoryForm.classList.remove('was-validated');
  adminCategoryForm.querySelector('[type="submit"]').textContent = 'Ajouter';
  document.getElementById('cat-cancel-wrap').classList.add('d-none');
}

document.getElementById('cat-cancel').addEventListener('click', resetCategoryForm);

adminCategoryForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!adminCategoryForm.checkValidity()) return;
  const submit = adminCategoryForm.querySelector('[type="submit"]');
  submit.disabled = true;
  const values = new FormData(adminCategoryForm);
  try {
    const isEditing = editingCategoryId !== null;
    await adminRequest(isEditing ? `/admin/categories/${editingCategoryId}` : '/admin/categories', {
      method: isEditing ? 'PATCH' : 'POST',
      body: JSON.stringify({ name: values.get('name'), description: values.get('description') || null })
    });
    UM.toast(isEditing ? 'Catégorie modifiée.' : 'Catégorie créée.');
    resetCategoryForm();
    await loadAdmin();
  } catch (error) {
    UM.toast(error.message);
  } finally {
    submit.disabled = false;
  }
});

adminProductsBody.addEventListener('click', async event => {
  const button = event.target.closest('button[data-product-id]');
  if (!button) return;
  button.disabled = true;
  try {
    await adminRequest(`/admin/products/${button.dataset.productId}/status`, {
      method: 'PATCH', body: JSON.stringify({ status: button.dataset.productStatus })
    });
    UM.toast('Annonce mise à jour.');
    await loadAdmin();
  } catch (error) {
    UM.toast(error.message);
    button.disabled = false;
  }
});

adminReportsList.addEventListener('click', async event => {
  const button = event.target.closest('button[data-report-id]');
  if (!button) return;
  button.disabled = true;
  try {
    await adminRequest(`/admin/reports/${button.dataset.reportId}`, {
      method: 'PATCH', body: JSON.stringify({ status: 'resolved' })
    });
    UM.toast('Signalement résolu.');
    await loadAdmin();
  } catch (error) {
    UM.toast(error.message);
    button.disabled = false;
  }
});

document.getElementById('refresh-admin-reports').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const [reports, stats] = await Promise.all([
      adminRequest('/admin/reports'), adminRequest('/admin/stats')
    ]);
    renderReports(reports);
    renderStats(stats);
  } catch (error) {
    UM.toast(error.message || 'Impossible d’actualiser les signalements.');
  } finally {
    button.disabled = false;
  }
});

loadAdmin();
