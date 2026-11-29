/* ==========================================================
   Uni-Market - main.js

   This file adds small behaviours to the pages:
   1. Small message at the bottom right ("Added to favorites")
   2. Favorite hearts
   3. Form checking (required fields, passwords must match)
   4. Show / hide password
   5. "Are you sure?" before deleting
   6. Filters send themselves when you change them
   7. Picture preview when publishing a product
   8. Messaging page (scroll down, Enter to send)
   9. Preview mode (no server yet): forms do not really send
   10. Success messages close by themselves

   Reading tips:
   - "const" creates a name for a value that will not change.
   - "function name() { ... }" is a group of instructions you can call.
   - "document.querySelectorAll('.um-fav')" means:
     "find every element on the page that has the class um-fav".
   ========================================================== */

// Wait until the whole page is loaded before we look for elements
document.addEventListener('DOMContentLoaded', function () {

  // Preview mode = the HTML files are opened without Flask.
  // The <body> tag has the attribute data-static in that case.
  const isPreviewMode = document.body.hasAttribute('data-static');


  /* ------------------------------------------------------
     1. Small message at the bottom right
     Usage: showMessage('Hello');
     ------------------------------------------------------ */
  function showMessage(text) {
    // Build the message box
    const messageBox = document.createElement('div');
    messageBox.className = 'toast align-items-center text-bg-dark border-0';
    messageBox.setAttribute('role', 'alert');
    messageBox.innerHTML =
      '<div class="d-flex">' +
        '<div class="toast-body"></div>' +
        '<button type="button" class="btn-close btn-close-white me-2 m-auto" ' +
        'data-bs-dismiss="toast" aria-label="Close"></button>' +
      '</div>';

    // textContent puts the text in safely (no HTML is executed)
    messageBox.querySelector('.toast-body').textContent = text;

    // Add it to the page and show it for 4 seconds (4000 milliseconds)
    document.getElementById('toasts').appendChild(messageBox);
    const toast = new bootstrap.Toast(messageBox, { delay: 4000 });
    toast.show();

    // When it disappears, remove it from the page
    messageBox.addEventListener('hidden.bs.toast', function () {
      messageBox.remove();
    });
  }


  /* ------------------------------------------------------
     2. Favorite hearts
     Click on a heart: it fills in (favorite) or empties (not favorite).
     - Preview mode: we only change the look.
     - With Flask: we first tell the server, then change the look.
     ------------------------------------------------------ */
  const favoriteButtons = document.querySelectorAll('.um-fav');

  favoriteButtons.forEach(function (heartButton) {
    heartButton.addEventListener('click', async function (event) {
      // Stop the click from also opening the product card behind the heart
      event.preventDefault();
      event.stopPropagation();

      // Block the button while we work (no double clicks)
      heartButton.disabled = true;

      try {
        let isFavorite;

        if (isPreviewMode) {
          // No server: just flip the current state
          isFavorite = !heartButton.classList.contains('active');
        } else {
          // Ask the Flask server to add / remove the favorite
          const response = await fetch(heartButton.dataset.url, {
            method: 'POST',
            headers: { 'X-Requested-With': 'fetch' }
          });
          if (!response.ok) {
            throw new Error('Server error');
          }
          const answer = await response.json();
          isFavorite = answer.favorited;
        }

        // On the "Favorites" page, un-hearting removes the card
        if (heartButton.dataset.remove && !isFavorite) {
          heartButton.closest('.col').remove();
          return;
        }

        // Update the look of the heart
        heartButton.classList.toggle('active', isFavorite);
        heartButton.setAttribute('aria-pressed', isFavorite);
        heartButton.setAttribute(
          'aria-label',
          isFavorite ? 'Remove from favorites' : 'Add to favorites'
        );
        heartButton.querySelector('i').className =
          isFavorite ? 'bi bi-heart-fill' : 'bi bi-heart';

        showMessage(isFavorite ? 'Added to favorites' : 'Removed from favorites');

      } catch (error) {
        showMessage('Action impossible, please try again.');
      } finally {
        // Whatever happened, unlock the button
        heartButton.disabled = false;
      }
    });
  });


  /* ------------------------------------------------------
     3. Form checking
     Forms with the class "needs-validation" are checked
     before they are sent.
     ------------------------------------------------------ */
  const formsToCheck = document.querySelectorAll('form.needs-validation');

  formsToCheck.forEach(function (form) {
    form.addEventListener('submit', function (event) {

      // Fields with data-match must be equal to another field
      // (example: "confirm password" must equal "password")
      const fieldsToMatch = form.querySelectorAll('[data-match]');
      fieldsToMatch.forEach(function (field) {
        const otherField = document.getElementById(field.dataset.match);
        if (field.value !== otherField.value) {
          field.setCustomValidity('The two values are different');
        } else {
          field.setCustomValidity('');
        }
      });

      // If something is wrong, stop the sending
      if (!form.checkValidity()) {
        event.preventDefault();
        event.stopPropagation();
      }

      // Bootstrap then shows the red / green messages
      form.classList.add('was-validated');
    });
  });


  /* ------------------------------------------------------
     4. Show / hide password (the little eye button)
     ------------------------------------------------------ */
  const eyeButtons = document.querySelectorAll('[data-toggle-password]');

  eyeButtons.forEach(function (eyeButton) {
    eyeButton.addEventListener('click', function () {
      const passwordField = document.getElementById(eyeButton.dataset.togglePassword);
      const isHidden = passwordField.type === 'password';

      // Switch between dots and readable text
      passwordField.type = isHidden ? 'text' : 'password';
      eyeButton.querySelector('i').className =
        isHidden ? 'bi bi-eye-slash' : 'bi bi-eye';
      eyeButton.setAttribute(
        'aria-label',
        isHidden ? 'Hide password' : 'Show password'
      );
    });
  });


  /* ------------------------------------------------------
     5. "Are you sure?" before a sensitive action
     The question is written in the HTML: <form data-confirm="...">
     ------------------------------------------------------ */
  const formsToConfirm = document.querySelectorAll('form[data-confirm]');

  formsToConfirm.forEach(function (form) {
    form.addEventListener('submit', function (event) {
      const userSaidYes = confirm(form.dataset.confirm);
      if (!userSaidYes) {
        event.preventDefault();
      }
    });
  });


  /* ------------------------------------------------------
     6. Filters: send the form as soon as a list changes
     ------------------------------------------------------ */
  const filterLists = document.querySelectorAll('form[data-autosubmit] select');

  filterLists.forEach(function (list) {
    list.addEventListener('change', function () {
      list.form.submit();
    });
  });


  /* ------------------------------------------------------
     7. Picture preview (publish page)
     Rules: 5 pictures maximum, 2 MB each.
     ------------------------------------------------------ */
  const pictureInput = document.getElementById('images');
  const previewArea = document.getElementById('preview');

  if (pictureInput && previewArea) {
    pictureInput.addEventListener('change', function () {
      previewArea.innerHTML = '';   // remove the old previews

      const chosenFiles = Array.from(pictureInput.files);
      const twoMegabytes = 2 * 1024 * 1024;

      const tooMany = chosenFiles.length > 5;
      const tooBig = chosenFiles.some(function (file) {
        return file.size > twoMegabytes;
      });

      if (tooMany || tooBig) {
        showMessage('5 pictures maximum, 2 MB each.');
        pictureInput.value = '';   // forget the chosen files
        return;
      }

      // Show a small picture for each chosen file
      chosenFiles.forEach(function (file) {
        const smallPicture = document.createElement('img');
        smallPicture.alt = file.name;
        smallPicture.src = URL.createObjectURL(file);
        // Free the memory once the picture is displayed
        smallPicture.onload = function () {
          URL.revokeObjectURL(smallPicture.src);
        };
        previewArea.appendChild(smallPicture);
      });
    });
  }


  /* ------------------------------------------------------
     8. Messaging page
     - Scroll to the newest message
     - Enter sends the message (Shift+Enter makes a new line)
     ------------------------------------------------------ */
  const chatBox = document.getElementById('chat-box');
  const messageField = document.getElementById('content');

  // Adds a bubble on the right (used in preview mode only)
  function addMyBubble(text) {
    const bubble = document.createElement('div');
    bubble.className = 'um-bubble me';

    const paragraph = document.createElement('p');
    paragraph.className = 'mb-1';
    paragraph.textContent = text;

    const time = document.createElement('span');
    time.className = 'um-time';
    time.textContent = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    bubble.appendChild(paragraph);
    bubble.appendChild(time);
    chatBox.appendChild(bubble);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  if (chatBox && messageField) {
    // Start at the bottom of the conversation
    chatBox.scrollTop = chatBox.scrollHeight;

    messageField.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        messageField.form.requestSubmit();   // same as clicking "Send"
      }
    });
  }


  /* ------------------------------------------------------
     9. Preview mode (no server)
     Forms cannot be sent without Flask, so we simulate:
     - login / register  -> go to the home page
     - messaging         -> the message appears in the chat
     - anything else     -> a small message explains nothing was saved
     ------------------------------------------------------ */
  if (isPreviewMode) {
    const postForms = document.querySelectorAll('form[method="post"]');

    postForms.forEach(function (form) {
      form.addEventListener('submit', function (event) {
        // If the form checking already stopped it, do nothing more
        if (event.defaultPrevented) {
          return;
        }
        event.preventDefault();

        const page = window.location.pathname;

        if (page.includes('login') || page.includes('register')) {
          window.location.href = 'index.html';
        } else if (chatBox && messageField && form.contains(messageField)) {
          const text = messageField.value.trim();
          if (text !== '') {
            addMyBubble(text);
            messageField.value = '';
          }
        } else {
          showMessage('Preview: nothing was saved (no server yet).');
        }
      });
    });
  }


  /* ------------------------------------------------------
     10. Success / info alerts close by themselves after 5 seconds
     ------------------------------------------------------ */
  const goodAlerts = document.querySelectorAll('.alert-success, .alert-info');

  goodAlerts.forEach(function (alertBox) {
    setTimeout(function () {
      bootstrap.Alert.getOrCreateInstance(alertBox).close();
    }, 5000);
  });

});
