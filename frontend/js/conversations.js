const conversationList = document.getElementById('conversation-list');

function addConversationText(parent, tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  parent.appendChild(node);
  return node;
}

async function loadConversations() {
  if (!UM.token) {
    location.href = 'login.html';
    return;
  }
  try {
    const response = await fetch(`${UM.apiBase}/conversations`, {
      headers: { Authorization: `Bearer ${UM.token}` }
    });
    const rows = await response.json();
    if (!response.ok) throw new Error(rows.error?.message || rows.detail || 'Chargement des conversations impossible.');
    conversationList.replaceChildren();
    if (!rows.length) {
      addConversationText(conversationList, 'li', 'Aucune conversation. Ouvrez une annonce et contactez son vendeur.', 'list-group-item text-muted p-3');
      return;
    }
    rows.forEach(conversation => {
      const item = document.createElement('li');
      item.className = 'list-group-item p-0';
      const link = document.createElement('a');
      link.className = 'd-flex align-items-center gap-3 p-3 text-decoration-none text-reset um-conv';
      link.href = `chat.html?conversation_id=${encodeURIComponent(conversation.id)}`;
      const avatar = addConversationText(link, 'span', (conversation.other_user_name || '?').slice(0, 1).toUpperCase(), 'um-avatar');
      avatar.setAttribute('aria-hidden', 'true');
      const info = document.createElement('span');
      info.className = 'flex-grow-1 min-w-0';
      addConversationText(info, 'span', `${conversation.other_user_name} · ${conversation.product_title}`, 'd-block fw-semibold text-truncate');
      addConversationText(info, 'span', conversation.last_message, 'd-block small text-muted text-truncate');
      link.appendChild(info);
      const date = conversation.last_message_at ? new Date(conversation.last_message_at).toLocaleDateString('fr-FR') : '';
      addConversationText(link, 'span', date, 'small text-muted');
      item.appendChild(link);
      conversationList.appendChild(item);
    });
  } catch (error) {
    conversationList.replaceChildren();
    addConversationText(conversationList, 'li', error.message || 'Impossible de charger les conversations.', 'list-group-item text-danger p-3');
  }
}

loadConversations();
