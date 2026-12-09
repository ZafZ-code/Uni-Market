// Publication connectée à l'API (5 photos maximum, 2 Mo chacune).
const input = document.getElementById('images');
const preview = document.getElementById('preview');
const categorySelect = document.getElementById('category_id');
const form = document.querySelector('form.needs-validation');
const MAX_FILES = 5;
const MAX_SIZE = 2 * 1024 * 1024;

async function loadCategories() {
  try {
    const response = await fetch(`${UM.apiBase}/categories`);
    if (!response.ok) throw new Error('Chargement des catégories impossible.');
    const categories = await response.json();
    categorySelect.replaceChildren(new Option('Choisir…', ''));
    categories.forEach(category => categorySelect.add(new Option(category.name, category.id)));
    if (!categories.length) UM.toast('Aucune catégorie disponible. Ajoutez-en une dans la base avant de publier.');
  } catch (error) {
    UM.toast(error.message || 'API inaccessible. Vérifiez que le backend est lancé.');
  }
}

input.addEventListener('change', () => {
  preview.replaceChildren();
  const files = Array.from(input.files);
  if (files.length > MAX_FILES || files.some(file => file.size > MAX_SIZE)) {
    UM.toast('5 photos maximum, 2 Mo chacune.');
    input.value = '';
    return;
  }

  files.forEach(file => {
    const img = document.createElement('img');
    img.alt = file.name;
    img.src = URL.createObjectURL(file);
    img.onload = () => URL.revokeObjectURL(img.src);
    preview.appendChild(img);
  });
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.checkValidity()) return;
  if (!UM.token) {
    UM.toast('Connectez-vous avant de publier une annonce.');
    location.href = 'login.html';
    return;
  }

  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const response = await fetch(`${UM.apiBase}/products`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${UM.token}` },
      body: new FormData(form)
    });
    const result = await response.json();
    if (!response.ok) {
      const details = result.error?.details;
      const detailMessage = Array.isArray(details)
        ? details.map(item => `${(item.loc || []).slice(1).join('.')}: ${item.msg}`).join(' · ')
        : '';
      throw new Error(detailMessage || result.error?.message || result.detail || 'Publication impossible.');
    }

    sessionStorage.setItem('um_flash', 'Annonce publiée avec succès.');
    location.href = 'mes-annonces.html?v=api1';
  } catch (error) {
    UM.toast(error.message || 'API inaccessible. Vérifiez que le backend est lancé.');
    submit.disabled = false;
  }
});

loadCategories();
