(function() {
  const BUTTON_CLASS = "lrh-suggest-btn";
  const TOOLBAR_CLASS = "lrh-toolbar";
  const ATTACHED_ATTR = "data-lrh-attached";

  function debounce(fn, delay = 200) {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  }

  function findEditors(root = document) {
    return Array.from(root.querySelectorAll('div[contenteditable="true"][role="textbox"]'))
      .filter(ed => ed.isConnected && !ed.closest('[aria-hidden="true"]'));
  }

  function findFormContainer(editor) {
    return editor.closest('[data-commentary-form], .comments-comment-box, form, .comments-comment-box__form') || editor.parentElement;
  }

  function extractContext(editor) {
    const article = editor.closest('article, .feed-shared-update-v2, .comments-comments-list, .feed-shared-update');
    let contextText = '';
    if (article) {
      const postTextNode = article.querySelector('[data-test-id="post-content"], span[dir="ltr"], p, .break-words');
      if (postTextNode) contextText = (postTextNode.innerText || '').trim();
      const replyingTo = editor.closest('[data-parent-comment-id], [data-comment-id]');
      if (replyingTo && !contextText) {
        const cTextNode = replyingTo.querySelector('span[dir="ltr"], p, .comments-comment-item__main-content');
        if (cTextNode) contextText = (cTextNode.innerText || '').trim();
      }
    }
    return contextText.slice(0, 1000);
  }

  function generateSuggestion(context) {
    const c = (context || '').toLowerCase();
    const isQuestion = /\?/.test(c);
    const isCongrats = /(bravo|félicitations|congrats)/.test(c);
    const isThanks = /(merci|thanks)/.test(c);
    const isHiring = /(recrut|hiring|poste|offre|job)/.test(c);

    if (isCongrats) return "Bravo — très inspirant ! Curieux d'en savoir plus sur les prochaines étapes.";
    if (isHiring) return "Merci pour le partage ! Le poste a l'air intéressant. Quelles sont les principales missions ?";
    if (isThanks) return "Merci pour ces infos utiles ! J'ajoute le post à mes favoris pour y revenir.";
    if (isQuestion) return "Bonne question. De mon côté, cela dépend du contexte et des objectifs. Voici mon approche : ... Qu'en pensez-vous ?";
    return "Super point. J'ajouterais : ... Merci pour le partage !";
  }

  function insertSuggestion(editor, text) {
    if (!editor) return;
    editor.focus();
    const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    editor.innerHTML = safe;
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function attachToolbar(editor) {
    if (!editor || editor.getAttribute(ATTACHED_ATTR) === '1') return;
    const container = findFormContainer(editor);
    if (!container) return;
    const toolbar = document.createElement('div');
    toolbar.className = TOOLBAR_CLASS;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = BUTTON_CLASS;
    btn.textContent = 'Proposer une réponse';
    btn.addEventListener('click', async () => {
      try {
        const context = extractContext(editor);
        const suggestion = generateSuggestion(context);
        insertSuggestion(editor, suggestion);
      } catch (e) {
        console.error('LRH: erreur de génération', e);
      }
    });
    toolbar.appendChild(btn);
    container.appendChild(toolbar);
    editor.setAttribute(ATTACHED_ATTR, '1');
  }

  function scan() { findEditors().forEach(attachToolbar); }
  const observer = new MutationObserver(debounce(() => scan(), 200));
  observer.observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();