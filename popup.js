(async function(){
  const sel = document.getElementById('defaultStyle');
  const useGpt = document.getElementById('useGpt');
  const apiState = document.getElementById('apiState');
  const openOptions = document.getElementById('openOptions');
  const save = document.getElementById('save');
  const testBtn = document.getElementById('testGpt');
  const testContext = document.getElementById('testContext');
  const testStatus = document.getElementById('testStatus');
  const testOutput = document.getElementById('testOutput');
  const language = document.getElementById('language');
  const numLines = document.getElementById('numLines');
  const customPrompt = document.getElementById('customPrompt');
  const errorBox = document.getElementById('errorBox');
  const diagnoseBtn = document.getElementById('diagnose');

  const store = await chrome.storage.sync.get(['DEFAULT_STYLE','USE_GPT','OPENAI_API_KEY','OPENAI_MODEL','LANGUAGE','NUM_LINES','CUSTOM_PROMPT']);
  if (store.DEFAULT_STYLE) sel.value = store.DEFAULT_STYLE;
  useGpt.checked = store.USE_GPT !== false; // default true
  language.value = store.LANGUAGE || 'fr';
  numLines.value = parseInt(store.NUM_LINES || '1', 10);
  customPrompt.value = store.CUSTOM_PROMPT || '';
  apiState.textContent = store.OPENAI_API_KEY ? '✅ Clé API détectée' : '⚠️ Aucune clé API — mode local';

  function showError(msg){
    console.error(msg);
    errorBox.textContent = (typeof msg === 'string' ? msg : (msg && msg.message ? msg.message : JSON.stringify(msg)));
    errorBox.style.display = 'block';
  }
  function clearError(){ errorBox.style.display = 'none'; errorBox.textContent = ''; }

  openOptions.addEventListener('click', () => chrome.runtime.openOptionsPage());

  async function saveConfig() {
    await chrome.storage.sync.set({
      DEFAULT_STYLE: sel.value,
      USE_GPT: useGpt.checked,
      LANGUAGE: language.value,
      NUM_LINES: Math.max(1, Math.min(parseInt(numLines.value||'1',10) || 1, 5)),
      CUSTOM_PROMPT: customPrompt.value || ''
    });
  }

  save.addEventListener('click', async () => {
    await saveConfig();
    testStatus.textContent = '✅ Configuration enregistrée';
    setTimeout(()=> testStatus.textContent = '', 1500);
  });

  function uiBusy(b){
    [testBtn, save, openOptions, diagnoseBtn].forEach(el => el.disabled = b);
    testStatus.textContent = b ? 'Génération en cours…' : '';
  }

  async function testGenerate() {
    clearError();
    testOutput.style.display = 'none';
    testOutput.textContent = '';
    if (!useGpt.checked) { showError('GPT est désactivé dans le menu.'); return; }
    const conf = await chrome.storage.sync.get(['OPENAI_API_KEY','OPENAI_MODEL']);
    const key = conf.OPENAI_API_KEY;
    if (!key) { showError('Aucune clé API trouvée. Ouvre les options pour l’ajouter.'); return; }
    const model = conf.OPENAI_MODEL || 'gpt-4o-mini';
    const context = (testContext.value || '').trim() || 'Annonce de recrutement pour un poste de développeur front-end.';
    const styleMap = {
      short: 'Écris une réponse TRÈS courte (1 phrase, 15-25 mots), chaleureuse et naturelle.',
      engaging: 'Écris une réponse engageante (1-2 phrases) qui invite à poursuivre la discussion.',
      professional: 'Écris une réponse professionnelle (1-2 phrases), claire et polie.'
    };
    const lang = language.value || 'fr';
    const lines = Math.max(1, Math.min(parseInt(numLines.value||'1',10) || 1, 5));
    const extra = (customPrompt.value && customPrompt.value.trim()) ? `\nConsignes personnalisées: ${customPrompt.value.trim()}` : '';
    const sys = `Tu écris des réponses LinkedIn concises, professionnelles et amicales en ${lang}.`;
    const user = `Contexte:\n${context}\nStyle: ${styleMap[sel.value]}\nLangue: ${lang}\nContraintes: ${lines} ligne(s) maximum, pas de hashtags, pas d'auto-promo.${extra}`;

    try {
      uiBusy(true);
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
        body: JSON.stringify({
          model,
          temperature: 0.5,
          messages: [{ role: 'system', content: sys }, { role: 'user', content: user }]
        })
      });
      if (!resp.ok) {
        const t = await resp.text();
        showError(`API ${resp.status}: ${t}`);
        return;
      }
      const data = await resp.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      testOutput.textContent = text || '(aucun texte généré)';
      testOutput.style.display = 'block';
      testStatus.textContent = '✅ Génération réussie';
    } catch (e) {
      showError(e);
    } finally {
      uiBusy(false);
    }
  }

  async function diagnose(){
    clearError();
    try {
      uiBusy(true);
      const { OPENAI_API_KEY } = await chrome.storage.sync.get(['OPENAI_API_KEY']);
      if (!OPENAI_API_KEY) { showError('Aucune clé API enregistrée.'); return; }
      const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${OPENAI_API_KEY}` }});
      if (!r.ok) {
        const tx = await r.text();
        showError(`Diagnostic — API ${r.status}: ${tx}`);
        return;
      }
      testStatus.textContent = '✅ Diagnostic OK (clé valide)';
      setTimeout(()=> testStatus.textContent = '', 1500);
    } catch(err){
      showError(err);
    } finally {
      uiBusy(false);
    }
  }

  testBtn.addEventListener('click', testGenerate);
  diagnoseBtn.addEventListener('click', diagnose);
})();