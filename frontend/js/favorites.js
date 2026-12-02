// Pages : index.html, detail.html, favoris.html

document.querySelectorAll('.um-fav').forEach(heart => {
  heart.addEventListener('click', async event => {
    event.preventDefault();
    event.stopPropagation();
    heart.disabled = true;

    try {
      let isFavorite;
      if (UM.preview) {
        isFavorite = !heart.classList.contains('active');
      } else {
        const response = await fetch(heart.dataset.url, {
          method: 'POST',
          headers: { 'X-Requested-With': 'fetch' }
        });
        if (!response.ok) throw new Error('Erreur serveur');
        isFavorite = (await response.json()).favorited;
      }

      // Page favoris : retirer le cœur supprime la carte
      if (heart.dataset.remove && !isFavorite) {
        heart.closest('.col').remove();
        return;
      }

      heart.classList.toggle('active', isFavorite);
      heart.setAttribute('aria-pressed', isFavorite);
      heart.setAttribute('aria-label', isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris');
      heart.querySelector('i').className = isFavorite ? 'bi bi-heart-fill' : 'bi bi-heart';
      UM.toast(isFavorite ? 'Ajouté aux favoris' : 'Retiré des favoris');
    } catch {
      UM.toast('Action impossible, réessayez.');
    } finally {
      heart.disabled = false;
    }
  });
});