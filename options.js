(function(){
  const $ = (id)=>document.getElementById(id);
  const key = $('key'), model = $('model'), language = $('language'), numLines = $('numLines'), defStyle = $('defaultStyle'), custom = $('customPrompt');
  const saveBtn = $('save'), clearBtn = $('clear'), status = $('status'), revealBtn = $('reveal');
  function setStatus(msg, cls){ if(!status) return; status.className = 'status ' + (cls||''); status.textContent = msg; }
  async function load(){
    try{
      const s = await chrome.storage.sync.get(['OPENAI_API_KEY','OPENAI_MODEL','LANGUAGE','NUM_LINES','DEFAULT_STYLE','CUSTOM_PROMPT']);
      if (key && s.OPENAI_API_KEY) key.value = s.OPENAI_API_KEY;
      if (model && s.OPENAI_MODEL) model.value = s.OPENAI_MODEL;
      if (language && s.LANGUAGE) language.value = s.LANGUAGE;
      if (numLines && s.NUM_LINES) numLines.value = s.NUM_LINES;
      if (defStyle && s.DEFAULT_STYLE) defStyle.value = s.DEFAULT_STYLE;
      if (custom && s.CUSTOM_PROMPT) custom.value = s.CUSTOM_PROMPT;
      setStatus('Paramètres chargés', 'ok'); setTimeout(()=> setStatus('', ''), 1000);
    }catch(e){ setStatus('Erreur: '+e, 'err'); }
  }
  async function save(){
    try{
      await chrome.storage.sync.set({
        OPENAI_API_KEY: key ? key.value.trim() : '',
        OPENAI_MODEL: model && model.value.trim() ? model.value.trim() : 'gpt-4o-mini',
        LANGUAGE: language ? language.value : 'fr',
        NUM_LINES: Math.max(1, Math.min(parseInt(numLines && numLines.value || '1',10) || 1, 5)),
        DEFAULT_STYLE: defStyle ? defStyle.value : 'short',
        CUSTOM_PROMPT: custom ? (custom.value || '') : ''
      });
      setStatus('✅ Enregistré', 'ok'); setTimeout(()=> setStatus('', ''), 1500);
    }catch(e){ setStatus('❌ Échec: '+e, 'err'); }
  }
  async function clearKey(){ try{ await chrome.storage.sync.remove(['OPENAI_API_KEY']); if(key) key.value=''; setStatus('Clé supprimée','warn'); setTimeout(()=> setStatus('', ''), 1000);}catch(e){ setStatus('Erreur: '+e,'err'); } }
  if (revealBtn && key){ revealBtn.addEventListener('click', ()=>{ key.type = key.type==='password'?'text':'password'; revealBtn.textContent = key.type==='password'?'Afficher':'Masquer'; });}
  if (saveBtn) saveBtn.addEventListener('click', save);
  if (clearBtn) clearBtn.addEventListener('click', clearKey);
  document.addEventListener('DOMContentLoaded', load);
  if (document.readyState === 'complete' || document.readyState === 'interactive') load();
})();