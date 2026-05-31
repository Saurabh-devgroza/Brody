// Brody Auth & Session — shared module for every page
// Provides: login/signup/logout, hashed-password local accounts, per-user
// document autosave, recent-designs tracking, and a topbar user menu.
(function(){
  const STORAGE = {
    USERS:   'brody.users',
    SESSION: 'brody.session'
  };

  // ---------- LOW-LEVEL STORAGE ----------
  function readJSON(key, fallback){
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch(e){ return fallback; }
  }
  function writeJSON(key, value){
    localStorage.setItem(key, JSON.stringify(value));
  }

  // ---------- HASHING (best-effort, demo-grade) ----------
  async function sha256(text){
    const enc = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,'0')).join('');
  }

  // ---------- ACCOUNTS ----------
  function getUsers(){ return readJSON(STORAGE.USERS, {}); }
  function saveUsers(u){ writeJSON(STORAGE.USERS, u); }

  async function signUp(email, name, password){
    email = (email || '').trim().toLowerCase();
    name  = (name  || '').trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
    if(name.length < 2) throw new Error('Please enter your name.');
    if(!password || password.length < 6) throw new Error('Password must be at least 6 characters.');
    const users = getUsers();
    if(users[email]) throw new Error('An account with this email already exists.');
    users[email] = {
      email,
      name,
      passwordHash: await sha256(password + ':' + email),
      createdAt: Date.now(),
      avatar: name.trim().charAt(0).toUpperCase() || '?'
    };
    saveUsers(users);
    setSession({ email, name, loginAt: Date.now() });
    return users[email];
  }

  async function logIn(email, password){
    email = (email || '').trim().toLowerCase();
    const users = getUsers();
    const u = users[email];
    if(!u) throw new Error('No account found with that email.');
    const hash = await sha256(password + ':' + email);
    if(hash !== u.passwordHash) throw new Error('Wrong password — try again.');
    setSession({ email, name: u.name, loginAt: Date.now() });
    return u;
  }

  function logOut(){
    sessionStorage.removeItem('brody.flash');
    localStorage.removeItem(STORAGE.SESSION);
    location.href = 'index.html';
  }

  // Allow exploring without an account
  function continueAsGuest(){
    setSession({ email: 'guest@brody', name: 'Guest', loginAt: Date.now(), guest: true });
  }

  function getSession(){ return readJSON(STORAGE.SESSION, null); }
  function setSession(s){ writeJSON(STORAGE.SESSION, s); }
  function isLoggedIn(){ return !!getSession(); }
  function getUserKey(){
    const s = getSession();
    return s ? (s.email || 'guest@brody') : 'guest@brody';
  }

  // ---------- PER-USER DOCUMENT AUTOSAVE ----------
  // Each editor calls Brody.autosave({ editor, getState, setState, title, thumbnail })
  // and we manage debounced writes, restore on load, and "recent docs" tracking.
  const autosaveTimers = {};

  function docKey(editor, docId){
    return `brody.docs.${getUserKey()}.${editor}.${docId || 'current'}`;
  }
  function recentKey(){ return `brody.recent.${getUserKey()}`; }

  function loadDoc(editor, docId){
    return readJSON(docKey(editor, docId), null);
  }

  function saveDoc(editor, state, opts = {}){
    const docId = opts.docId || 'current';
    const data = { editor, docId, updatedAt: Date.now(), state, title: opts.title || 'Untitled', thumbnail: opts.thumbnail || null };
    writeJSON(docKey(editor, docId), data);
    addRecent({ editor, docId, title: data.title, updatedAt: data.updatedAt, thumbnail: data.thumbnail, link: opts.link || null });
    flashSaved();
    return data;
  }

  function debouncedSave(editor, getState, opts = {}, delay = 800){
    const id = editor + '::' + (opts.docId || 'current');
    clearTimeout(autosaveTimers[id]);
    autosaveTimers[id] = setTimeout(() => {
      try {
        const state = getState();
        if(state == null) return;
        saveDoc(editor, state, opts);
      } catch(e){ console.warn('Autosave failed:', e); }
    }, delay);
  }

  function getRecent(){
    return readJSON(recentKey(), []);
  }
  function addRecent(item){
    let list = getRecent();
    // Dedupe by editor+docId
    list = list.filter(r => !(r.editor === item.editor && r.docId === item.docId));
    list.unshift(item);
    if(list.length > 20) list.length = 20;
    writeJSON(recentKey(), list);
  }
  function clearRecent(){ writeJSON(recentKey(), []); }

  // ---------- AUTOSAVE INDICATOR ----------
  function flashSaved(){
    let el = document.getElementById('brody-saved-flash');
    if(!el){
      el = document.createElement('div');
      el.id = 'brody-saved-flash';
      el.style.cssText = 'position:fixed;bottom:14px;left:14px;background:#10b981;color:#fff;padding:5px 12px;border-radius:14px;font-size:11px;font-weight:600;z-index:300;opacity:0;transition:opacity .25s;font-family:Inter,sans-serif;pointer-events:none;display:flex;align-items:center;gap:5px';
      el.innerHTML = '<span style="font-size:11px">✓</span> Saved to your account';
      document.body.appendChild(el);
    }
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = '0'; }, 1200);
  }

  // ---------- HIGH-LEVEL AUTOSAVE HOOK ----------
  // Sets up automatic save on a poll + visibility change + beforeunload
  function autosave({ editor, getState, onRestore, getTitle, getThumbnail, getLink, intervalMs = 4000 }){
    if(!editor || typeof getState !== 'function') return;

    // Restore on load if there's a snapshot
    if(typeof onRestore === 'function'){
      const saved = loadDoc(editor);
      if(saved && saved.state != null){
        try { onRestore(saved); }
        catch(e){ console.warn('Restore failed:', e); }
      }
    }

    function snapshotNow(){
      try {
        const state = getState();
        if(state == null) return;
        saveDoc(editor, state, {
          title: typeof getTitle === 'function' ? getTitle() : (document.querySelector('.doc-title')?.value || 'Untitled'),
          thumbnail: typeof getThumbnail === 'function' ? getThumbnail() : null,
          link: typeof getLink === 'function' ? getLink() : location.pathname + location.search
        });
      } catch(e){}
    }

    // Periodic snapshot (covers anything we missed)
    setInterval(snapshotNow, intervalMs);
    // On hide / unload
    document.addEventListener('visibilitychange', () => { if(document.hidden) snapshotNow(); });
    window.addEventListener('beforeunload', snapshotNow);

    return { snapshotNow };
  }

  // ---------- TOPBAR USER MENU ----------
  // Renders a chip in any .editor-top or .topbar that contains a `.spacer` element.
  function renderUserChip(){
    const s = getSession();
    // Find a topbar container
    const top = document.querySelector('.editor-top') || document.querySelector('.topbar-actions') || document.querySelector('.topbar-inner');
    if(!top || top.dataset.bodyAuthRendered) return;
    top.dataset.bodyAuthRendered = '1';
    const chip = document.createElement('div');
    chip.id = 'brody-user-chip';
    chip.style.cssText = 'position:relative;margin-left:8px';
    if(s){
      const initial = (s.name || s.email || '?').trim().charAt(0).toUpperCase();
      const display = s.name || s.email;
      chip.innerHTML = `
        <button id="brody-user-btn" style="display:flex;align-items:center;gap:8px;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;border:none;padding:6px 10px 6px 6px;border-radius:30px;cursor:pointer;font-weight:700;font-size:13px;font-family:inherit">
          <span style="width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.25);display:grid;place-items:center;font-weight:800">${escapeHtml(initial)}</span>
          <span style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(display)}</span>
          <span style="opacity:.7">▾</span>
        </button>
        <div id="brody-user-menu" style="position:absolute;top:calc(100% + 6px);right:0;background:#191929;border:1px solid #3a3a5a;border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5);min-width:220px;z-index:80;display:none;padding:6px;font-family:Inter,sans-serif">
          <div style="padding:10px 12px;border-bottom:1px solid #3a3a5a;margin-bottom:4px">
            <div style="color:#fff;font-weight:700;font-size:13px">${escapeHtml(s.name)}</div>
            <div style="color:#a8a8c8;font-size:11px;margin-top:2px">${escapeHtml(s.email)}</div>
            ${s.guest ? '<div style="color:#facc15;font-size:11px;margin-top:4px;font-weight:600">Guest mode · sign up to save across devices</div>' : ''}
          </div>
          <a href="index.html#recent" class="brody-menu-item">🕘 Recent designs</a>
          <a href="index.html" class="brody-menu-item">🏠 Homepage</a>
          ${s.guest
            ? `<a href="login.html" class="brody-menu-item">✨ Create an account</a>`
            : `<button id="brody-export-all" class="brody-menu-item" style="background:none;border:none;width:100%;text-align:left;font:inherit">⬇ Export my data</button>`}
          <div style="height:1px;background:#3a3a5a;margin:4px 0"></div>
          <button id="brody-logout" class="brody-menu-item" style="background:none;border:none;width:100%;text-align:left;font:inherit;color:#f87171">↪ Log out</button>
        </div>
      `;
    } else {
      chip.innerHTML = `<a href="login.html" style="display:inline-flex;align-items:center;gap:6px;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;text-decoration:none;padding:8px 16px;border-radius:30px;font-weight:700;font-size:13px;font-family:Inter,sans-serif">Sign in</a>`;
    }
    // Append into spacer's sibling area
    const spacer = top.querySelector('.spacer');
    if(spacer) spacer.parentNode.appendChild(chip);
    else top.appendChild(chip);

    // Style menu items
    if(!document.getElementById('brody-menu-styles')){
      const st = document.createElement('style');
      st.id = 'brody-menu-styles';
      st.textContent = `
        .brody-menu-item{display:block;padding:9px 12px;border-radius:6px;color:#fff;font-size:13px;font-weight:600;text-decoration:none;cursor:pointer}
        .brody-menu-item:hover{background:#22223a}
      `;
      document.head.appendChild(st);
    }

    // Wire menu interactions
    const btn = document.getElementById('brody-user-btn');
    const menu = document.getElementById('brody-user-menu');
    if(btn){
      btn.addEventListener('click', e => {
        e.stopPropagation();
        menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
      });
      document.addEventListener('click', e => {
        if(!chip.contains(e.target)) menu.style.display = 'none';
      });
    }
    document.getElementById('brody-logout')?.addEventListener('click', () => {
      if(confirm('Log out? Your saved designs will still be here next time.')) logOut();
    });
    document.getElementById('brody-export-all')?.addEventListener('click', exportAllUserData);
  }

  function escapeHtml(s){ return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

  function exportAllUserData(){
    const user = getUserKey();
    const data = { user, exportedAt: new Date().toISOString(), docs: {} };
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if(k && k.startsWith(`brody.docs.${user}.`)){
        data.docs[k] = readJSON(k, null);
      }
    }
    data.recent = getRecent();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'brody-account.json';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  }

  // ---------- BOOTSTRAP ----------
  function onReady(fn){
    if(document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  onReady(() => {
    renderUserChip();
  });

  // ---------- PUBLIC API ----------
  window.Brody = Object.assign(window.Brody || {}, {
    auth: { signUp, logIn, logOut, getSession, isLoggedIn, continueAsGuest, getUserKey, exportAllUserData },
    storage: { loadDoc, saveDoc, debouncedSave, getRecent, clearRecent },
    autosave,
    flashSaved
  });
})();
