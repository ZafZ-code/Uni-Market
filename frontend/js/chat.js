const chatBox = document.getElementById('chat-box');
const messageForm = document.querySelector('[data-chat-form]');
const messageField = document.getElementById('content');
const conversationId = new URLSearchParams(location.search).get('conversation_id');
const statusControl = document.querySelector('[data-chat-status-control]');
const statusSelect = document.getElementById('chat-product-status');
const statusButton = document.querySelector('[data-save-chat-status]');
const statusFeedback = document.querySelector('[data-chat-status-feedback]');
const statusBadge = document.querySelector('[data-chat-product-status]');
let currentUser = null;
let currentConversation = null;

const statusLabels = { available: 'Disponible', reserved: 'Réservée', sold: 'Vendue' };

function renderChatProductStatus(status) {
  statusBadge.textContent = statusLabels[status] || status;
  statusBadge.className = `badge ms-auto ${status === 'available' ? 'text-bg-success' : status === 'reserved' ? 'text-bg-warning' : 'text-bg-secondary'}`;
  if (statusSelect && statusLabels[status]) statusSelect.value = status;
}

function renderMessage(message) {
  const bubble = document.createElement('div');
  bubble.className = `um-bubble ${message.sender_id === currentUser.id ? 'me' : 'them'}`;
  const content = document.createElement('p');
  content.className = 'mb-1';
  content.textContent = message.content;
  const sentAt = document.createElement('span');
  sentAt.className = 'um-time';
  sentAt.textContent = new Date(message.sent_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  bubble.append(content, sentAt);
  chatBox.appendChild(bubble);
}

async function loadChat() {
  if (!UM.token) {
    location.href = 'login.html';
    return;
  }
  if (!conversationId || !/^\d+$/.test(conversationId)) {
    UM.toast('Conversation introuvable.');
    location.href = 'messages.html';
    return;
  }
  currentUser = await UM.refreshCurrentUser();
  if (!currentUser) return;

  try {
    const headers = { Authorization: `Bearer ${UM.token}` };
    const [conversationsResponse, messagesResponse] = await Promise.all([
      fetch(`${UM.apiBase}/conversations`, { headers }),
      fetch(`${UM.apiBase}/conversations/${conversationId}/messages`, { headers })
    ]);
    const conversations = await conversationsResponse.json();
    const messages = await messagesResponse.json();
    if (!conversationsResponse.ok) throw new Error(conversations.detail || 'Chargement impossible.');
    if (!messagesResponse.ok) throw new Error(messages.detail || 'Vous n’avez pas accès à cette conversation.');
    const conversation = conversations.find(row => String(row.id) === String(conversationId));
    if (!conversation) throw new Error('Conversation introuvable.');
    currentConversation = conversation;

    document.querySelector('[data-chat-user]').textContent = conversation.other_user_name;
    const productLink = document.querySelector('[data-chat-product]');
    productLink.textContent = conversation.product_title;
    productLink.href = `detail.html?id=${encodeURIComponent(conversation.product_id)}`;
    renderChatProductStatus(conversation.product_status);
    if (conversation.seller_id === currentUser.id && statusLabels[conversation.product_status]) {
      statusControl.classList.remove('d-none');
      statusSelect.value = conversation.product_status;
    }
    chatBox.replaceChildren();
    messages.forEach(renderMessage);
    chatBox.scrollTop = chatBox.scrollHeight;
  } catch (error) {
    chatBox.replaceChildren();
    const alert = document.createElement('p');
    alert.className = 'alert alert-warning';
    alert.textContent = error.message || 'Impossible de charger les messages.';
    chatBox.appendChild(alert);
  }
}

statusButton?.addEventListener('click', async () => {
  if (!currentConversation || !statusSelect) return;
  statusButton.disabled = true;
  statusFeedback.classList.remove('text-danger');
  statusFeedback.textContent = '';
  try {
    const response = await fetch(`${UM.apiBase}/products/${currentConversation.product_id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${UM.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: statusSelect.value })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message || result.detail || 'Modification du statut impossible.');
    currentConversation.product_status = result.status;
    renderChatProductStatus(result.status);
    statusFeedback.textContent = 'Statut de l’annonce mis à jour.';
  } catch (error) {
    statusFeedback.textContent = error.message || 'Modification du statut impossible.';
    statusFeedback.classList.add('text-danger');
  } finally {
    statusButton.disabled = false;
  }
});

messageField.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    messageForm.requestSubmit();
  }
});

messageForm.addEventListener('submit', async event => {
  event.preventDefault();
  const content = messageField.value.trim();
  if (!content) return;
  const submit = messageForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const response = await fetch(`${UM.apiBase}/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${UM.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message || result.detail || 'Envoi impossible.');
    messageField.value = '';
    renderMessage(result);
    chatBox.scrollTop = chatBox.scrollHeight;
  } catch (error) {
    UM.toast(error.message || 'Envoi impossible.');
  } finally {
    submit.disabled = false;
    messageField.focus();
  }
});

loadChat();
