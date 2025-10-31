(function() {
  const TOOLBAR_CLASS = "al-toolbar";
  const BTN_CLASS = "al-btn";
  const BTN_DEFAULT_CLASS = "al-btn-default";
  const ATTACHED_ATTR = "data-al-attached";
  const LOADING_CLASS = "al-loading";

  const STYLES = [
    { key: "short", label: "Courte" },
    { key: "engaging", label: "Engageante" },
    { key: "professional", label: "Professionnelle" }
  ];

  let DEFAULT_STYLE = "short";
  (async function loadPrefs() {
    try {
      const { DEFAULT_STYLE: saved } = await chrome.storage.sync.get(["DEFAULT_STYLE"]);
      if (saved && ["short","engaging","professional"].includes(saved)) DEFAULT_STYLE = saved;
    } catch(e) {}
  })();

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
    return contextText.slice(0, 1500);
  }

  async function localSuggestion(context, styleKey) {
    const { LANGUAGE, NUM_LINES } = await chrome.storage.sync.get(['LANGUAGE','NUM_LINES']);
    const lang = (LANGUAGE || 'fr').toLowerCase();
    const maxLines = Math.max(1, Math.min(parseInt(NUM_LINES||'1',10) || 1, 5));
    const c = (context || '').toLowerCase();
    const isQuestion = /\?/.test(c);
    const isCongrats = /(bravo|félicitations|congrats)/.test(c);
    const isThanks = /(merci|thanks)/.test(c);
    const isHiring = /(recrut|hiring|poste|offre|job)/.test(c);

    
    function translateSentence(s){
      if(lang.startsWith('en')) return s.replace('Bravo — très inspirant !','Great job — very inspiring!')
                                        .replace("Merci pour le partage ! Le poste a l'air intéressant.", 'Thanks for sharing! The role looks interesting.')
                                        .replace('Merci pour ces infos utiles !','Thanks for these helpful insights!')
                                        .replace('Bonne question — cela dépend du contexte.','Good question — it depends on the context.')
                                        .replace('Super point','Great point')
                                        .replace("J'aimerais connaître votre avis sur…","I'd love to know your thoughts on…")
                                        .replace('Voici mon retour en bref : …','Here is my quick take: …');
      if(lang.startsWith('es')) return s.replace('Bravo — très inspirant !','¡Bravo, muy inspirador!')
                                        .replace("Merci pour le partage ! Le poste a l'air intéressant.", '¡Gracias por compartir! El puesto se ve interesante.')
                                        .replace('Merci pour ces infos utiles !','¡Gracias por la información útil!')
                                        .replace('Bonne question — cela dépend du contexte.','Buena pregunta — depende del contexto.')
                                        .replace('Super point','Buen punto')
                                        .replace("J'aimerais connaître votre avis sur…","Me gustaría conocer su opinión…")
                                        .replace('Voici mon retour en bref : …','Aquí va mi punto en breve: …');
      return s;
    }
    
    let base = "";
    if (isCongrats) base = "Bravo — très inspirant !";
    else if (isHiring) base = "Merci pour le partage ! Le poste a l'air intéressant.";
    else if (isThanks) base = "Merci pour ces infos utiles !";
    else if (isQuestion) base = "Bonne question — cela dépend du contexte.";
    else base = "Super point";

    if (styleKey === "short") base = base + " 👍";
    else if (styleKey === "engaging") base = base + " J'aimerais connaître votre avis sur…";
    else base = base + " Voici mon retour en bref : …";
    base = translateSentence(base);
    if (maxLines <= 1) return base.replace(/\n+/g,' ');
    const parts = base.split(/([.!?])\s+/).reduce((acc, cur, idx, arr)=>{ if(idx%2===0){ const p = cur + (arr[idx+1]||''); acc.push(p.trim()); } return acc; },[]).filter(Boolean).slice(0, maxLines);
    return parts.join('\n');
  }

  function setLoading(toolbar, isLoading) {
    if (!toolbar) return;
    toolbar.classList.toggle(LOADING_CLASS, isLoading);
    toolbar.querySelectorAll("button").forEach(b => b.disabled = isLoading);
  }

  async function fetchFromGPT(context, styleKey) {
    try {
      const { OPENAI_API_KEY, OPENAI_MODEL, USE_GPT, LANGUAGE, NUM_LINES, CUSTOM_PROMPT } = await chrome.storage.sync.get(["OPENAI_API_KEY", "OPENAI_MODEL", "USE_GPT", "LANGUAGE", "NUM_LINES", "CUSTOM_PROMPT"]);
      if (!OPENAI_API_KEY || USE_GPT === false) return null;
      const lang = (LANGUAGE || "fr").toLowerCase();
      const lines = Math.max(1, Math.min(parseInt(NUM_LINES||"1",10) || 1, 5));
      const styleMap = {
        short: "Écris une réponse TRÈS courte (1 phrase, 15-25 mots), chaleureuse et naturelle.",
        engaging: "Écris une réponse engageante (1-2 phrases) qui invite à poursuivre la discussion.",
        professional: "Écris une réponse professionnelle (1-2 phrases), claire et polie."
      };
      const sys = `Tu écris des réponses LinkedIn concises, professionnelles et amicales en ${"${lang}"}.`;
      const user = `Contexte:\n${context}\nStyle: ${styleMap[styleKey]}\nLangue: ${"${lang}"}\nContraintes: ${"${lines}"} ligne(s) maximum, pas de hashtags, pas d\'auto-promo.`;
      const model = OPENAI_MODEL || "gpt-4o-mini";

      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${OPENAI_API_KEY}` },
        body: JSON.stringify({ model, temperature: 0.5, messages: [{ role: "system", content: sys }, { role: "user", content: user }] })
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      return data?.choices?.[0]?.message?.content?.trim() || null;
    } catch(e) { return null; }
  }

  function insertSuggestion(editor, text) {
    if (!editor || !text) return;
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

  function createToolbar(editor) {
    const container = findFormContainer(editor);
    if (!container) return;
    const toolbar = document.createElement("div");
    toolbar.className = TOOLBAR_CLASS;
    STYLES.forEach(({key,label}) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = BTN_CLASS; btn.textContent = label;
      if (key === DEFAULT_STYLE) btn.classList.add(BTN_DEFAULT_CLASS);
      btn.addEventListener("click", async () => {
        const context = extractContext(editor);
        setLoading(toolbar, true);
        let suggestion = await fetchFromGPT(context, key);
        if (!suggestion) suggestion = await localSuggestion(context, key);
        insertSuggestion(editor, suggestion);
        setLoading(toolbar, false);
      });
      toolbar.appendChild(btn);
    });
    container.appendChild(toolbar);
    editor.setAttribute(ATTACHED_ATTR, "1");
  }

  function scan() {
    findEditors().forEach(ed => { if (!ed.getAttribute(ATTACHED_ATTR)) createToolbar(ed); });
  }

  document.addEventListener("keydown", async (ev) => {
    if (ev.ctrlKey && ev.shiftKey && (ev.key === "L" || ev.key === "l")) {
      const editor = document.activeElement;
      if (!editor || editor.getAttribute("contenteditable") !== "true") return;
      ev.preventDefault();
      const toolbar = editor.closest('[data-commentary-form], .comments-comment-box, form, .comments-comment-box__form')?.querySelector("."+TOOLBAR_CLASS);
      setLoading(toolbar, true);
      const context = extractContext(editor);
      let suggestion = await fetchFromGPT(context, DEFAULT_STYLE);
      if (!suggestion) suggestion = await localSuggestion(context, DEFAULT_STYLE);
      insertSuggestion(editor, suggestion);
      setLoading(toolbar, false);
    }
  }, true);

  const observer = new MutationObserver(debounce(() => scan(), 200));
  observer.observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();