window.UM_API = {
  baseUrl: window.UNIMARKET_API_URL || 'http://127.0.0.1:8000',
  tokenKey: 'unimarket_access_token',

  getToken() {
    return localStorage.getItem(this.tokenKey);
  },

  setToken(token) {
    if (token) localStorage.setItem(this.tokenKey, token);
  },

  clearToken() {
    localStorage.removeItem(this.tokenKey);
  },

  async request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const token = this.getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
      credentials: 'omit',
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch (_error) {
      payload = null;
    }

    if (!response.ok) {
      const message = payload?.error?.message || payload?.detail || 'Une erreur est survenue.';
      const error = new Error(Array.isArray(message) ? message.join(', ') : message);
      error.status = response.status;
      error.payload = payload;
      throw error;
    }
    return payload;
  },
};
