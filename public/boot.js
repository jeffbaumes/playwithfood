/* Starts the app. The rules shared with the server (shared.js) load as a module; the food catalog comes from the server (or the last copy
   that was saved, if there is no connection); then the classic scripts that draw and run the app load in order. */
import * as Rules from '/shared.js';
window.Rules = Rules;

const KEY = 'pwf-catalog';
async function catalog() {
  try {
    const res = await fetch('/api/catalog', { credentials: 'same-origin' });
    if (res.ok) {
      const cat = await res.json();
      try { localStorage.setItem(KEY, JSON.stringify(cat)); } catch (e) { /* storage full or off: the next visit just asks again */ }
      return cat;
    }
  } catch (e) { /* offline */ }
  try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; }
}
const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Couldn’t load ' + src)); document.head.append(s); });

window.__CATALOG__ = await catalog();
const note = document.getElementById('loading');
if (!window.__CATALOG__) {
  if (note) note.textContent = 'Couldn’t load the foods. Check your connection and refresh.';
} else {
  try { await load('/sprites.js'); await load('/app.js'); }
  catch (e) { if (note) note.textContent = 'Couldn’t start. Check your connection and refresh.'; }
}
