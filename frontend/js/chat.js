// Page : chat.html

const chatBox = document.getElementById('chat-box');
const field = document.getElementById('content');

chatBox.scrollTop = chatBox.scrollHeight;

// Entrée envoie, Maj+Entrée = nouvelle ligne
field.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    field.form.requestSubmit();
  }
});

function addMyBubble(text) {
  const bubble = document.createElement('div');
  bubble.className = 'um-bubble me';

  const p = document.createElement('p');
  p.className = 'mb-1';
  p.textContent = text;

  const time = document.createElement('span');
  time.className = 'um-time';
  time.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  bubble.append(p, time);
  chatBox.appendChild(bubble);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// Aperçu : le message apparaît localement
UM.previewActions.push(form => {
  if (!form.contains(field)) return false;
  const text = field.value.trim();
  if (text) addMyBubble(text);
  field.value = '';
  return true;
});