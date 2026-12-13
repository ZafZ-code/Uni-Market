// Code commun : toast, validation, confirmation, alertes, mode aperçu
window.UM = {
  apiBase: 'http://127.0.0.1:8000/api',
  preview: document.body.hasAttribute('data-static'),
  previewActions: [], // chaque page ajoute ici sa simulation (retourne true si gérée)

  get token() {
    return localStorage.getItem('um_access_token');
  },

  get user() {
    try { return JSON.parse(localStorage.getItem('um_user') || 'null'); }
    catch { return null; }
  },

  syncAuthNav() {
    const nav = document.querySelector('.navbar-nav.ms-auto');
    if (!nav) return;
    const user = this.user;
    nav.replaceChildren();
    const addLink = (href, label, className = 'nav-link') => {
      const item = document.createElement('li');
      item.className = 'nav-item';
      const link = document.createElement('a');
      link.className = className;
      link.href = href;
      link.textContent = label;
      item.appendChild(link);
      nav.appendChild(item);
    };

    if (!this.token || !user) {
      addLink('login.html', 'Connexion');
      addLink('register.html', 'Créer un compte', 'btn btn-success');
      return;
    }

    addLink('publier.html', 'Vendre', 'btn btn-success');
    addLink('messages.html', 'Messages');
    addLink('favoris.html', 'Favoris');
    if (user.role === 'admin') {
      addLink('admin.html', 'Administration');
    }
    const item = document.createElement('li');
    item.className = 'nav-item dropdown';
    item.innerHTML = '<a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false"><i class="bi bi-person-circle" aria-hidden="true"></i> <span></span></a>' +
      '<ul class="dropdown-menu dropdown-menu-end"><li><a class="dropdown-item" href="mes-annonces.html">Mes annonces</a></li><li><a class="dropdown-item" href="favoris.html">Mes favoris</a></li><li><a class="dropdown-item" href="profil.html">Mon profil</a></li><li><hr class="dropdown-divider"></li><li><button class="dropdown-item" type="button" data-logout>Déconnexion</button></li></ul>';
    item.querySelector('span').textContent = user.full_name;
    const role = document.createElement('span');
    role.className = `badge ms-1 ${user.role === 'admin' ? 'text-bg-primary' : 'text-bg-light'}`;
    role.textContent = user.role === 'admin' ? 'Admin' : 'Étudiant';
    item.querySelector('.dropdown-toggle').appendChild(role);
    item.querySelector('[data-logout]').addEventListener('click', () => {
      localStorage.removeItem('um_access_token');
      localStorage.removeItem('um_user');
      location.href = 'index.html';
    });
    nav.appendChild(item);
  },

  async refreshCurrentUser() {
    if (!this.token) {
      localStorage.removeItem('um_user');
      this.syncAuthNav();
      return null;
    }
    try {
      const response = await fetch(`${this.apiBase}/auth/me`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });
      if (!response.ok) throw new Error();
      const user = await response.json();
      localStorage.setItem('um_user', JSON.stringify(user));
      this.syncAuthNav();
      return user;
    } catch {
      localStorage.removeItem('um_access_token');
      localStorage.removeItem('um_user');
      this.syncAuthNav();
      return null;
    }
  },

  toast(text) {
    const box = document.createElement('div');
    box.className = 'toast align-items-center text-bg-dark border-0';
    box.setAttribute('role', 'alert');
    box.innerHTML =
      '<div class="d-flex"><div class="toast-body"></div>' +
      '<button type="button" class="btn-close btn-close-white me-2 m-auto" ' +
      'data-bs-dismiss="toast" aria-label="Fermer"></button></div>';
    box.querySelector('.toast-body').textContent = text;
    document.getElementById('toasts').appendChild(box);
    new bootstrap.Toast(box, { delay: 4000 }).show();
    box.addEventListener('hidden.bs.toast', () => box.remove());
  },

  showFieldError(form, name, message) {
    const field = form.elements.namedItem(name);
    if (!field || !('setCustomValidity' in field)) return false;
    const feedback = field.closest('.mb-3')?.querySelector('.invalid-feedback');
    if (feedback) {
      if (!field.dataset.defaultFeedback) field.dataset.defaultFeedback = feedback.textContent;
      feedback.textContent = message;
    }
    field.dataset.serverError = 'true';
    field.setCustomValidity(message);
    field.setAttribute('aria-invalid', 'true');
    form.classList.add('was-validated');
    return true;
  },

  clearFieldError(field) {
    if (!field?.dataset.serverError) return;
    field.setCustomValidity('');
    field.removeAttribute('aria-invalid');
    delete field.dataset.serverError;
    const feedback = field.closest('.mb-3')?.querySelector('.invalid-feedback');
    if (feedback && field.dataset.defaultFeedback) feedback.textContent = field.dataset.defaultFeedback;
  }
};

UM.syncAuthNav();
UM.refreshCurrentUser();

document.querySelectorAll('.needs-validation input, .needs-validation textarea, .needs-validation select').forEach(field => {
  field.addEventListener('input', () => UM.clearFieldError(field));
  field.addEventListener('change', () => UM.clearFieldError(field));
});

// Validation des formulaires
document.querySelectorAll('form.needs-validation').forEach(form => {
  form.addEventListener('submit', event => {
    form.querySelectorAll('[data-match]').forEach(field => {
      const other = document.getElementById(field.dataset.match);
      field.setCustomValidity(field.value !== other.value ? 'Valeurs différentes' : '');
    });
    if (!form.checkValidity()) {
      event.preventDefault();
      event.stopPropagation();
    }
    form.classList.add('was-validated');
  });
});

// Confirmation avant action sensible
document.querySelectorAll('form[data-confirm]').forEach(form => {
  form.addEventListener('submit', event => {
    if (!confirm(form.dataset.confirm)) event.preventDefault();
  });
});

// Fermeture automatique des alertes
document.querySelectorAll('.alert-success, .alert-info').forEach(alert => {
  setTimeout(() => bootstrap.Alert.getOrCreateInstance(alert).close(), 5000);
});

