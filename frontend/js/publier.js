// Page : publier.html (5 photos max, 2 Mo chacune)

const input = document.getElementById('images');
const preview = document.getElementById('preview');
const MAX_FILES = 5;
const MAX_SIZE = 2 * 1024 * 1024;

input.addEventListener('change', () => {
  preview.innerHTML = '';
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