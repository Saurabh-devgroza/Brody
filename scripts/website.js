// Brody Websites — Canva-class one-page site builder
(()=>{
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);

// ============ THEMES ============
const THEMES = [
  {id:'aurora',   name:'Aurora',   primary:'#7c3aed', accent:'#ec4899', bg:'#ffffff', ink:'#1a1a2e',  sub:'#475569',  invertBg:'linear-gradient(135deg,#7c3aed,#ec4899)', invertInk:'#ffffff'},
  {id:'midnight', name:'Midnight', primary:'#facc15', accent:'#06b6d4', bg:'#0f172a', ink:'#ffffff',  sub:'#cbd5e1',  invertBg:'#0f172a',                                  invertInk:'#facc15'},
  {id:'ocean',    name:'Ocean',    primary:'#06b6d4', accent:'#3b82f6', bg:'#ffffff', ink:'#0c4a6e',  sub:'#475569',  invertBg:'linear-gradient(180deg,#06b6d4,#1e3a8a)',  invertInk:'#ffffff'},
  {id:'paper',    name:'Paper',    primary:'#b91c1c', accent:'#facc15', bg:'#fefce8', ink:'#1a1a2e',  sub:'#78350f',  invertBg:'#1a1a2e',                                  invertInk:'#facc15'},
  {id:'mint',     name:'Mint',     primary:'#10b981', accent:'#06b6d4', bg:'#ecfdf5', ink:'#064e3b',  sub:'#065f46',  invertBg:'linear-gradient(135deg,#10b981,#06b6d4)',  invertInk:'#ffffff'},
  {id:'sunset',   name:'Sunset',   primary:'#f59e0b', accent:'#ef4444', bg:'#fff7ed', ink:'#1a1a2e',  sub:'#9a3412',  invertBg:'linear-gradient(135deg,#f59e0b,#ef4444)',  invertInk:'#ffffff'},
  {id:'mono',     name:'Mono',     primary:'#1a1a2e', accent:'#7c3aed', bg:'#fafaff', ink:'#1a1a2e',  sub:'#475569',  invertBg:'#1a1a2e',                                  invertInk:'#ffffff'},
  {id:'rose',     name:'Rose',     primary:'#e11d48', accent:'#fb7185', bg:'#fff1f2', ink:'#1a1a2e',  sub:'#9f1239',  invertBg:'linear-gradient(135deg,#e11d48,#fb7185)',  invertInk:'#ffffff'}
];

const FONTS = [
  {n:'Inter (Modern)',    family:'Inter'},
  {n:'Poppins (Friendly)', family:'Poppins'},
  {n:'Playfair (Editorial)', family:'Playfair Display'},
  {n:'Georgia (Classic)', family:'Georgia'},
  {n:'Roboto (Clean)',    family:'Roboto'},
  {n:'Merriweather (Pro)', family:'Merriweather'},
  {n:'Montserrat (Bold)', family:'Montserrat'},
  {n:'Oswald (Strong)',   family:'Oswald'}
];

// ============ SECTION CATALOG ============
const SECTION_CATALOG = [
  {kind:'nav',          name:'Navbar',       ic:'☰'},
  {kind:'hero',         name:'Hero',         ic:'🦸'},
  {kind:'about',        name:'About',        ic:'ℹ️'},
  {kind:'features',     name:'Features',     ic:'⭐'},
  {kind:'gallery',      name:'Gallery',      ic:'🖼'},
  {kind:'testimonials', name:'Testimonials', ic:'💬'},
  {kind:'pricing',      name:'Pricing',      ic:'💰'},
  {kind:'cta',          name:'Call to action', ic:'📣'},
  {kind:'contact',      name:'Contact form', ic:'✉️'},
  {kind:'footer',       name:'Footer',       ic:'⬇'}
];

function defaultSection(kind){
  switch(kind){
    case 'nav': return {kind, logo:'Brody', links:[{label:'Home',href:'#'},{label:'About',href:'#about'},{label:'Pricing',href:'#pricing'},{label:'Contact',href:'#contact'}], invert:false};
    case 'hero': return {kind, title:'Build it beautiful', sub:'Launch your one-page site in minutes. No code, no compromises.', cta:'Get started', ctaHref:'#', invert:true, image:''};
    case 'about': return {kind, title:'About us', body:'We craft tools that help creative teams ship great work fast. Our products combine the polish of a studio with the speed of a startup — so you can do your best work and get back to your life.', invert:false};
    case 'features': return {kind, title:'Why people love it', items:[
      {ic:'⚡', h:'Lightning fast',  p:'Optimised pages that load in under 1 second.'},
      {ic:'🎨', h:'Pixel perfect',   p:'Templates designed by award-winning studios.'},
      {ic:'🌐', h:'Free hosting',    p:'Publish to a custom subdomain instantly.'}
    ], invert:false};
    case 'gallery': return {kind, title:'Gallery', images:[
      'https://picsum.photos/seed/g1/600/600',
      'https://picsum.photos/seed/g2/600/600',
      'https://picsum.photos/seed/g3/600/600',
      'https://picsum.photos/seed/g4/600/600',
      'https://picsum.photos/seed/g5/600/600',
      'https://picsum.photos/seed/g6/600/600'
    ], invert:false};
    case 'testimonials': return {kind, title:'What our customers say', items:[
      {quote:'"The fastest builder I have ever used. Pages look beautiful out of the box."', name:'Sarah Chen', role:'Marketing Lead'},
      {quote:'"Finally a tool I can hand to my non-technical team without worry."', name:'Marcus Reyes', role:'Founder'},
      {quote:'"Saves me 10 hours per launch. Easy decision."', name:'Yuki Tanaka', role:'Product Manager'}
    ], invert:true};
    case 'pricing': return {kind, title:'Simple pricing', plans:[
      {name:'Starter',  price:'$0',  per:'forever',   features:['1 site','Brody subdomain','Basic templates'], cta:'Get started', featured:false},
      {name:'Pro',      price:'$12', per:'per month', features:['Unlimited sites','Custom domain','Premium templates','Analytics'], cta:'Try Pro free', featured:true},
      {name:'Team',     price:'$32', per:'per month', features:['Everything in Pro','Brand kit','Team workspace','Priority support'], cta:'Contact sales', featured:false}
    ], invert:false};
    case 'cta': return {kind, title:'Ready to launch?', sub:'Get your site online today — your first 14 days are on us.', cta:'Start free trial', ctaHref:'#', invert:true};
    case 'contact': return {kind, title:'Get in touch', email:'hello@brody.com', invert:false};
    case 'footer': return {kind, text:`© ${new Date().getFullYear()} Brody Sites · All rights reserved`, links:[{label:'Privacy',href:'#'},{label:'Terms',href:'#'},{label:'Contact',href:'#'}]};
  }
  return {kind};
}

// ============ STATE ============
const state = {
  pages: [{ name: 'Home', slug: 'index', sections: [
    defaultSection('nav'),
    defaultSection('hero'),
    defaultSection('features'),
    defaultSection('testimonials'),
    defaultSection('pricing'),
    defaultSection('cta'),
    defaultSection('footer')
  ]}],
  currentPage: 0,
  selectedSectionIndex: null,
  themeId: 'aurora',
  primary: null,   // override theme
  accent: null,
  fontFamily: 'Inter',
  viewport: 'desktop',
  siteTitle: 'My Brody Site',
  siteDomain: 'my-site',
  siteMeta: 'Built with Brody — beautiful one-page websites that publish in seconds.',
  siteFavicon: '✨',
  gaId: '',
  history: [],
  hi: -1
};

function theme(){
  const t = THEMES.find(x => x.id === state.themeId);
  // Allow primary/accent overrides
  return {
    ...t,
    primary: state.primary || t.primary,
    accent: state.accent || t.accent
  };
}
function currentPage(){ return state.pages[state.currentPage]; }
function currentSection(){
  if(state.selectedSectionIndex == null) return null;
  return currentPage().sections[state.selectedSectionIndex];
}

// ============ HISTORY ============
function snapshot(){
  const s = JSON.stringify({pages:state.pages, currentPage:state.currentPage, themeId:state.themeId, primary:state.primary, accent:state.accent, fontFamily:state.fontFamily, siteTitle:state.siteTitle, siteDomain:state.siteDomain, siteMeta:state.siteMeta, siteFavicon:state.siteFavicon, gaId:state.gaId});
  state.history = state.history.slice(0, state.hi+1);
  state.history.push(s);
  state.hi = state.history.length - 1;
  if(state.history.length > 40){ state.history.shift(); state.hi--; }
}
function restore(snap){
  const d = JSON.parse(snap);
  Object.assign(state, d);
  state.selectedSectionIndex = null;
  renderAll();
}
function undo(){ if(state.hi > 0){ state.hi--; restore(state.history[state.hi]); } }
function redo(){ if(state.hi < state.history.length-1){ state.hi++; restore(state.history[state.hi]); } }

// ============ RENDER FRAME ============
function renderFrame(){
  const frame = $('#frame');
  frame.className = 'frame ' + state.viewport;
  const t = theme();
  // Default body styles
  frame.style.background = t.bg;
  frame.style.color = t.ink;
  frame.style.fontFamily = state.fontFamily + ', sans-serif';

  const sectionsHtml = currentPage().sections.map((sec, i) => renderSection(sec, i, t)).join('');
  frame.innerHTML = sectionsHtml;

  // Wire selection
  frame.querySelectorAll('.ws-section').forEach(el => {
    el.addEventListener('click', e => {
      const tag = e.target.tagName;
      if(tag === 'A') e.preventDefault();
      // If user clicked a per-section tool, don't reselect
      if(e.target.closest('.section-tools')) return;
      const idx = parseInt(el.dataset.idx);
      state.selectedSectionIndex = idx;
      renderProps();
      renderSectionsList();
      // mark active
      frame.querySelectorAll('.ws-section').forEach(s => s.classList.remove('selected'));
      el.classList.add('selected');
    });
  });
  // Wire per-section tools
  frame.querySelectorAll('.section-tools button').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const idx = parseInt(btn.closest('.ws-section').dataset.idx);
      const action = btn.dataset.action;
      if(action === 'up'){
        if(idx > 0){ const a = currentPage().sections; [a[idx-1], a[idx]] = [a[idx], a[idx-1]]; state.selectedSectionIndex = idx-1; snapshot(); renderAll(); }
      } else if(action === 'down'){
        if(idx < currentPage().sections.length-1){ const a = currentPage().sections; [a[idx+1], a[idx]] = [a[idx], a[idx+1]]; state.selectedSectionIndex = idx+1; snapshot(); renderAll(); }
      } else if(action === 'dup'){
        const copy = JSON.parse(JSON.stringify(currentPage().sections[idx]));
        currentPage().sections.splice(idx+1, 0, copy);
        state.selectedSectionIndex = idx+1;
        snapshot();
        renderAll();
      } else if(action === 'del'){
        currentPage().sections.splice(idx, 1);
        state.selectedSectionIndex = null;
        snapshot();
        renderAll();
      }
    });
  });
  // Re-apply selection visual
  if(state.selectedSectionIndex != null){
    const el = frame.querySelector(`.ws-section[data-idx="${state.selectedSectionIndex}"]`);
    if(el) el.classList.add('selected');
  }
}

function renderSection(sec, idx, t){
  const tools = `<div class="section-tools">
    <button data-action="up" title="Move up">↑</button>
    <button data-action="down" title="Move down">↓</button>
    <button data-action="dup" title="Duplicate">📋</button>
    <button data-action="del" title="Delete">✕</button>
  </div>`;
  // Per-section colors: invert applies the dark/accent background
  const useInvert = sec.invert === true;
  const sectionBg = useInvert ? t.invertBg : t.bg;
  const sectionInk = useInvert ? t.invertInk : t.ink;
  const subInk = useInvert ? 'rgba(255,255,255,.85)' : t.sub;
  const baseStyle = `background:${sectionBg};color:${sectionInk}`;

  const accent = t.accent;
  const primary = t.primary;

  if(sec.kind === 'nav'){
    return `<div class="ws-section nav" data-idx="${idx}" style="${baseStyle}">${tools}
      <div class="logo" style="color:${sectionInk}">${escapeHtml(sec.logo)}</div>
      <div class="links">${sec.links.map(l => `<a style="color:${sectionInk}">${escapeHtml(l.label)}</a>`).join('')}</div>
    </div>`;
  }
  if(sec.kind === 'hero'){
    const bg = sec.image ? `background:url(${sec.image}) center/cover, ${sectionBg};color:#fff` : baseStyle;
    return `<div class="ws-section hero" data-idx="${idx}" style="${bg}">${tools}
      <h1>${escapeHtml(sec.title)}</h1>
      <p style="color:${useInvert||sec.image?'rgba(255,255,255,.9)':subInk}">${escapeHtml(sec.sub)}</p>
      <button style="background:${accent};color:#fff">${escapeHtml(sec.cta)}</button>
    </div>`;
  }
  if(sec.kind === 'about'){
    return `<div class="ws-section about" data-idx="${idx}" style="${baseStyle}">${tools}
      <h2>${escapeHtml(sec.title)}</h2>
      <p style="color:${subInk}">${escapeHtml(sec.body)}</p>
    </div>`;
  }
  if(sec.kind === 'features'){
    return `<div class="ws-section features" data-idx="${idx}" style="${baseStyle}">${tools}
      <h2>${escapeHtml(sec.title)}</h2>
      <div class="grid">${sec.items.map(it => `
        <div class="card">
          <div class="ic">${escapeHtml(it.ic)}</div>
          <h3>${escapeHtml(it.h)}</h3>
          <p style="color:${subInk}">${escapeHtml(it.p)}</p>
        </div>`).join('')}</div>
    </div>`;
  }
  if(sec.kind === 'gallery'){
    return `<div class="ws-section gallery" data-idx="${idx}" style="${baseStyle}">${tools}
      <h2>${escapeHtml(sec.title)}</h2>
      <div class="imgs">${sec.images.map(src => `<div style="background-image:url(${src})"></div>`).join('')}</div>
    </div>`;
  }
  if(sec.kind === 'testimonials'){
    return `<div class="ws-section testimonials" data-idx="${idx}" style="${baseStyle}">${tools}
      <h2>${escapeHtml(sec.title)}</h2>
      <div class="grid">${sec.items.map((it,i) => `
        <div class="quote">
          <div>${escapeHtml(it.quote)}</div>
          <div class="author">
            <div class="avatar" style="background:${[accent,primary,'#facc15'][i%3]};color:#fff">${escapeHtml((it.name||'?').charAt(0))}</div>
            <div>
              <div class="name">${escapeHtml(it.name)}</div>
              <div class="role" style="opacity:.65">${escapeHtml(it.role)}</div>
            </div>
          </div>
        </div>`).join('')}</div>
    </div>`;
  }
  if(sec.kind === 'pricing'){
    return `<div class="ws-section pricing" data-idx="${idx}" style="${baseStyle}">${tools}
      <h2>${escapeHtml(sec.title)}</h2>
      <div class="grid">${sec.plans.map((p,i) => `
        <div class="plan${p.featured?' featured':''}" style="${p.featured?`background:${accent};color:#fff`:''}">
          <h3>${escapeHtml(p.name)}</h3>
          <div class="price">${escapeHtml(p.price)}</div>
          <div class="per" style="${p.featured?'opacity:.85':''}">${escapeHtml(p.per)}</div>
          <ul>${p.features.map(f => `<li>✓ ${escapeHtml(f)}</li>`).join('')}</ul>
          <button style="background:${p.featured?'#ffffff':accent};color:${p.featured?accent:'#ffffff'}">${escapeHtml(p.cta)}</button>
        </div>`).join('')}</div>
    </div>`;
  }
  if(sec.kind === 'cta'){
    return `<div class="ws-section cta" data-idx="${idx}" style="${baseStyle}">${tools}
      <h2>${escapeHtml(sec.title)}</h2>
      <p style="color:${useInvert?'rgba(255,255,255,.9)':subInk}">${escapeHtml(sec.sub)}</p>
      <button style="background:${accent};color:#fff">${escapeHtml(sec.cta)} →</button>
    </div>`;
  }
  if(sec.kind === 'contact'){
    return `<div class="ws-section contact" data-idx="${idx}" style="${baseStyle}">${tools}
      <h2>${escapeHtml(sec.title)}</h2>
      <form onsubmit="event.preventDefault()">
        <input type="text" placeholder="Your name">
        <input type="email" placeholder="Your email">
        <textarea placeholder="Your message"></textarea>
        <button type="submit" style="background:${accent};color:#fff">Send message</button>
      </form>
    </div>`;
  }
  if(sec.kind === 'footer'){
    return `<div class="ws-section footer" data-idx="${idx}" style="background:${t.invertBg};color:${t.invertInk}">${tools}
      <div class="links">${sec.links.map(l => `<a style="color:${t.invertInk};opacity:.8">${escapeHtml(l.label)}</a>`).join('')}</div>
      <div>${escapeHtml(sec.text)}</div>
    </div>`;
  }
  return '';
}

// ============ SECTIONS LIST (left sidebar) ============
function renderSectionsList(){
  const wrap = $('#section-list');
  wrap.innerHTML = '';
  currentPage().sections.forEach((sec, i) => {
    const catalog = SECTION_CATALOG.find(c => c.kind === sec.kind) || {ic:'•', name:sec.kind};
    const card = document.createElement('div');
    card.className = 'section-card' + (i === state.selectedSectionIndex ? ' active' : '');
    card.draggable = true;
    card.dataset.idx = i;
    card.innerHTML = `<span class="grip">⋮⋮</span><span style="font-size:16px">${catalog.ic}</span><span>${catalog.name}</span><span class="del">✕</span>`;
    card.addEventListener('click', e => {
      if(e.target.classList.contains('del')){
        e.stopPropagation();
        currentPage().sections.splice(i, 1);
        if(state.selectedSectionIndex === i) state.selectedSectionIndex = null;
        snapshot(); renderAll();
        return;
      }
      state.selectedSectionIndex = i;
      renderAll();
      // Scroll the preview to the section
      const el = $('#frame').querySelector(`.ws-section[data-idx="${i}"]`);
      if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
    });
    // Drag to reorder
    card.addEventListener('dragstart', e => { card.classList.add('dragging'); e.dataTransfer.setData('text/plain', i); });
    card.addEventListener('dragend',   () => card.classList.remove('dragging'));
    card.addEventListener('dragover',  e => { e.preventDefault(); card.classList.add('drag-over'); });
    card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
    card.addEventListener('drop', e => {
      e.preventDefault();
      card.classList.remove('drag-over');
      const from = parseInt(e.dataTransfer.getData('text/plain'));
      const to = i;
      if(from === to) return;
      const arr = currentPage().sections;
      const sec = arr.splice(from, 1)[0];
      arr.splice(to, 0, sec);
      // Keep selection
      if(state.selectedSectionIndex === from) state.selectedSectionIndex = to;
      else if(state.selectedSectionIndex != null){
        if(from < state.selectedSectionIndex && to >= state.selectedSectionIndex) state.selectedSectionIndex--;
        else if(from > state.selectedSectionIndex && to <= state.selectedSectionIndex) state.selectedSectionIndex++;
      }
      snapshot();
      renderAll();
    });
    wrap.appendChild(card);
  });
}

// ============ ADD PANEL ============
function renderAddPanel(){
  const wrap = $('#add-grid');
  wrap.innerHTML = '';
  SECTION_CATALOG.forEach(c => {
    const t = document.createElement('div');
    t.className = 'add-tile';
    t.innerHTML = `<span class="ic">${c.ic}</span>${c.name}`;
    t.addEventListener('click', () => {
      const sec = defaultSection(c.kind);
      // Insert before footer if footer exists; otherwise at end
      const arr = currentPage().sections;
      const footerIdx = arr.findIndex(s => s.kind === 'footer');
      const insertAt = footerIdx >= 0 && c.kind !== 'footer' ? footerIdx : arr.length;
      arr.splice(insertAt, 0, sec);
      state.selectedSectionIndex = insertAt;
      snapshot();
      renderAll();
      // Switch the sidebar to Sections so the user sees the new card
      $$('.ws-side-tabs button[data-side]').forEach(b => b.classList.remove('active'));
      const sideBtn = document.querySelector('.ws-side:not(.right) [data-side="sections"]');
      sideBtn?.classList.add('active');
      $$('.ws-side:not(.right) .ws-body').forEach(b => b.style.display = b.dataset.pane === 'sections' ? '' : 'none');
    });
    wrap.appendChild(t);
  });
}

// ============ PROPERTIES PANEL ============
function renderProps(){
  const sec = currentSection();
  if(!sec){ $('#props-default').style.display=''; $('#props-editor').style.display='none'; return; }
  $('#props-default').style.display='none'; $('#props-editor').style.display='';
  let html = `<h4 style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">${sec.kind.toUpperCase()}</h4>`;
  html += `<div class="prop-row"><label>Style</label>
    <label style="display:flex;align-items:center;gap:6px;flex:1;color:#fff;font-size:13px">
      <input type="checkbox" id="sec-invert" ${sec.invert?'checked':''}> Dark / accented
    </label></div>`;

  if(sec.kind === 'nav'){
    html += `<div class="prop-row"><label>Logo</label><input type="text" id="p-logo" value="${escapeHtml(sec.logo)}"></div>`;
    html += `<h4 style="font-size:11px;color:var(--muted);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.4px">Links</h4>`;
    sec.links.forEach((l,i) => {
      html += `<div class="entry-card">
        <button class="del" data-link-del="${i}">✕</button>
        <div class="prop-row"><label>Label</label><input type="text" data-link-label="${i}" value="${escapeHtml(l.label)}"></div>
        <div class="prop-row"><label>Href</label><input type="text" data-link-href="${i}" value="${escapeHtml(l.href)}"></div>
      </div>`;
    });
    html += `<button class="add-row-btn" id="add-link">+ Add link</button>`;
  } else if(sec.kind === 'hero'){
    html += `<div class="prop-row"><label>Title</label><input type="text" id="p-title" value="${escapeHtml(sec.title)}"></div>`;
    html += `<div class="prop-row"><label>Subtitle</label><textarea id="p-sub">${escapeHtml(sec.sub)}</textarea></div>`;
    html += `<div class="prop-row"><label>Button</label><input type="text" id="p-cta" value="${escapeHtml(sec.cta)}"></div>`;
    html += `<div class="prop-row"><label>Link</label><input type="text" id="p-ctaHref" value="${escapeHtml(sec.ctaHref||'')}"></div>`;
    html += `<div class="prop-row"><label>Bg image</label>
      <input type="text" id="p-image" value="${escapeHtml(sec.image||'')}" placeholder="URL or upload">
      <button id="hero-upload" style="background:#22223a;color:#fff;border:none;padding:6px 10px;border-radius:6px;cursor:pointer">📁</button></div>`;
  } else if(sec.kind === 'about'){
    html += `<div class="prop-row"><label>Title</label><input type="text" id="p-title" value="${escapeHtml(sec.title)}"></div>`;
    html += `<div class="prop-row"><label>Body</label><textarea id="p-body" style="min-height:140px">${escapeHtml(sec.body)}</textarea></div>`;
  } else if(sec.kind === 'features'){
    html += `<div class="prop-row"><label>Title</label><input type="text" id="p-title" value="${escapeHtml(sec.title)}"></div>`;
    html += `<h4 style="font-size:11px;color:var(--muted);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.4px">Features</h4>`;
    sec.items.forEach((it,i) => {
      html += `<div class="entry-card">
        <button class="del" data-item-del="${i}">✕</button>
        <div class="prop-row"><label>Icon</label><input type="text" data-item-ic="${i}" value="${escapeHtml(it.ic)}"></div>
        <div class="prop-row"><label>Title</label><input type="text" data-item-h="${i}" value="${escapeHtml(it.h)}"></div>
        <div class="prop-row"><label>Body</label><textarea data-item-p="${i}">${escapeHtml(it.p)}</textarea></div>
      </div>`;
    });
    html += `<button class="add-row-btn" id="add-feature">+ Add feature</button>`;
  } else if(sec.kind === 'gallery'){
    html += `<div class="prop-row"><label>Title</label><input type="text" id="p-title" value="${escapeHtml(sec.title)}"></div>`;
    html += `<h4 style="font-size:11px;color:var(--muted);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.4px">Images</h4>`;
    sec.images.forEach((src,i) => {
      html += `<div class="entry-card" style="display:flex;align-items:center;gap:8px">
        <div style="width:42px;height:42px;border-radius:6px;background:url(${src}) center/cover;flex-shrink:0"></div>
        <input type="text" data-img-src="${i}" value="${escapeHtml(src)}" style="flex:1;background:#11111d;border:1px solid var(--line);border-radius:6px;padding:6px;color:#fff;font-size:11px">
        <button class="del" data-img-upload="${i}" style="position:static;background:#22223a;color:#fff;width:auto;height:auto;padding:6px 8px;border-radius:6px">📁</button>
        <button class="del" data-img-del="${i}">✕</button>
      </div>`;
    });
    html += `<button class="add-row-btn" id="add-img">+ Add image</button>`;
  } else if(sec.kind === 'testimonials'){
    html += `<div class="prop-row"><label>Title</label><input type="text" id="p-title" value="${escapeHtml(sec.title)}"></div>`;
    html += `<h4 style="font-size:11px;color:var(--muted);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.4px">Quotes</h4>`;
    sec.items.forEach((it,i) => {
      html += `<div class="entry-card">
        <button class="del" data-quote-del="${i}">✕</button>
        <div class="prop-row"><label>Quote</label><textarea data-quote="${i}">${escapeHtml(it.quote)}</textarea></div>
        <div class="prop-row"><label>Name</label><input type="text" data-quote-name="${i}" value="${escapeHtml(it.name)}"></div>
        <div class="prop-row"><label>Role</label><input type="text" data-quote-role="${i}" value="${escapeHtml(it.role)}"></div>
      </div>`;
    });
    html += `<button class="add-row-btn" id="add-quote">+ Add testimonial</button>`;
  } else if(sec.kind === 'pricing'){
    html += `<div class="prop-row"><label>Title</label><input type="text" id="p-title" value="${escapeHtml(sec.title)}"></div>`;
    html += `<h4 style="font-size:11px;color:var(--muted);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.4px">Plans</h4>`;
    sec.plans.forEach((p,i) => {
      html += `<div class="entry-card">
        <button class="del" data-plan-del="${i}">✕</button>
        <div class="prop-row"><label>Name</label><input type="text" data-plan-name="${i}" value="${escapeHtml(p.name)}"></div>
        <div class="prop-row"><label>Price</label><input type="text" data-plan-price="${i}" value="${escapeHtml(p.price)}"></div>
        <div class="prop-row"><label>Per</label><input type="text" data-plan-per="${i}" value="${escapeHtml(p.per)}"></div>
        <div class="prop-row"><label>Features</label><textarea data-plan-feats="${i}">${escapeHtml(p.features.join('\n'))}</textarea></div>
        <div class="prop-row"><label>Button</label><input type="text" data-plan-cta="${i}" value="${escapeHtml(p.cta)}"></div>
        <div class="prop-row"><label>Featured</label><input type="checkbox" data-plan-feat="${i}" ${p.featured?'checked':''}></div>
      </div>`;
    });
    html += `<button class="add-row-btn" id="add-plan">+ Add plan</button>`;
  } else if(sec.kind === 'cta'){
    html += `<div class="prop-row"><label>Title</label><input type="text" id="p-title" value="${escapeHtml(sec.title)}"></div>`;
    html += `<div class="prop-row"><label>Subtitle</label><textarea id="p-sub">${escapeHtml(sec.sub)}</textarea></div>`;
    html += `<div class="prop-row"><label>Button</label><input type="text" id="p-cta" value="${escapeHtml(sec.cta)}"></div>`;
    html += `<div class="prop-row"><label>Link</label><input type="text" id="p-ctaHref" value="${escapeHtml(sec.ctaHref||'')}"></div>`;
  } else if(sec.kind === 'contact'){
    html += `<div class="prop-row"><label>Title</label><input type="text" id="p-title" value="${escapeHtml(sec.title)}"></div>`;
    html += `<div class="prop-row"><label>Email</label><input type="email" id="p-email" value="${escapeHtml(sec.email||'')}"></div>`;
    html += `<p class="muted" style="font-size:11px;margin-top:8px">Submissions in the previewed page are inert. After publishing, link the form to a service like Formspree or your own API.</p>`;
  } else if(sec.kind === 'footer'){
    html += `<div class="prop-row"><label>Text</label><input type="text" id="p-text" value="${escapeHtml(sec.text)}"></div>`;
    html += `<h4 style="font-size:11px;color:var(--muted);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.4px">Links</h4>`;
    sec.links.forEach((l,i) => {
      html += `<div class="entry-card">
        <button class="del" data-foot-del="${i}">✕</button>
        <div class="prop-row"><label>Label</label><input type="text" data-foot-label="${i}" value="${escapeHtml(l.label)}"></div>
        <div class="prop-row"><label>Href</label><input type="text" data-foot-href="${i}" value="${escapeHtml(l.href)}"></div>
      </div>`;
    });
    html += `<button class="add-row-btn" id="add-foot">+ Add link</button>`;
  }

  $('#props-editor').innerHTML = html;
  wireProps(sec);
}

function wireProps(sec){
  const er = $('#props-editor');
  const inv = er.querySelector('#sec-invert');
  if(inv) inv.addEventListener('change', () => { sec.invert = inv.checked; snapshot(); renderFrame(); });
  // Generic single-text fields
  const simple = (id, key, render = true) => {
    const el = er.querySelector('#'+id); if(!el) return;
    el.addEventListener('input', () => { sec[key] = el.value; if(render) renderFrame(); });
    el.addEventListener('change', () => snapshot());
  };
  simple('p-title','title');
  simple('p-sub','sub');
  simple('p-body','body');
  simple('p-cta','cta');
  simple('p-ctaHref','ctaHref');
  simple('p-image','image');
  simple('p-logo','logo');
  simple('p-text','text');
  simple('p-email','email');

  // Hero image upload
  er.querySelector('#hero-upload')?.addEventListener('click', () => {
    pickImage(dataUrl => { sec.image = dataUrl; renderProps(); renderFrame(); snapshot(); });
  });

  // Nav links
  er.querySelectorAll('[data-link-label]').forEach(input => {
    input.addEventListener('input', () => { sec.links[+input.dataset.linkLabel].label = input.value; renderFrame(); });
    input.addEventListener('change', () => snapshot());
  });
  er.querySelectorAll('[data-link-href]').forEach(input => {
    input.addEventListener('input', () => { sec.links[+input.dataset.linkHref].href = input.value; });
    input.addEventListener('change', () => snapshot());
  });
  er.querySelectorAll('[data-link-del]').forEach(btn => {
    btn.addEventListener('click', () => { sec.links.splice(+btn.dataset.linkDel, 1); snapshot(); renderProps(); renderFrame(); });
  });
  er.querySelector('#add-link')?.addEventListener('click', () => {
    sec.links.push({label:'New link', href:'#'}); snapshot(); renderProps(); renderFrame();
  });

  // Features items
  er.querySelectorAll('[data-item-ic]').forEach(input => input.addEventListener('input', () => { sec.items[+input.dataset.itemIc].ic = input.value; renderFrame(); }));
  er.querySelectorAll('[data-item-h]').forEach(input => input.addEventListener('input', () => { sec.items[+input.dataset.itemH].h = input.value; renderFrame(); }));
  er.querySelectorAll('[data-item-p]').forEach(input => input.addEventListener('input', () => { sec.items[+input.dataset.itemP].p = input.value; renderFrame(); }));
  er.querySelectorAll('[data-item-del]').forEach(btn => btn.addEventListener('click', () => { sec.items.splice(+btn.dataset.itemDel,1); snapshot(); renderProps(); renderFrame(); }));
  er.querySelector('#add-feature')?.addEventListener('click', () => { sec.items.push({ic:'✨', h:'New feature', p:'Describe what makes it great.'}); snapshot(); renderProps(); renderFrame(); });

  // Gallery images
  er.querySelectorAll('[data-img-src]').forEach(input => input.addEventListener('input', () => { sec.images[+input.dataset.imgSrc] = input.value; renderFrame(); }));
  er.querySelectorAll('[data-img-del]').forEach(btn => btn.addEventListener('click', () => { sec.images.splice(+btn.dataset.imgDel,1); snapshot(); renderProps(); renderFrame(); }));
  er.querySelectorAll('[data-img-upload]').forEach(btn => btn.addEventListener('click', () => {
    const i = +btn.dataset.imgUpload;
    pickImage(dataUrl => { sec.images[i] = dataUrl; snapshot(); renderProps(); renderFrame(); });
  }));
  er.querySelector('#add-img')?.addEventListener('click', () => {
    const seed = Math.random().toString(36).slice(2,8);
    sec.images.push(`https://picsum.photos/seed/${seed}/600/600`);
    snapshot(); renderProps(); renderFrame();
  });

  // Testimonials
  er.querySelectorAll('[data-quote]').forEach(t => t.addEventListener('input', () => { sec.items[+t.dataset.quote].quote = t.value; renderFrame(); }));
  er.querySelectorAll('[data-quote-name]').forEach(t => t.addEventListener('input', () => { sec.items[+t.dataset.quoteName].name = t.value; renderFrame(); }));
  er.querySelectorAll('[data-quote-role]').forEach(t => t.addEventListener('input', () => { sec.items[+t.dataset.quoteRole].role = t.value; renderFrame(); }));
  er.querySelectorAll('[data-quote-del]').forEach(b => b.addEventListener('click', () => { sec.items.splice(+b.dataset.quoteDel,1); snapshot(); renderProps(); renderFrame(); }));
  er.querySelector('#add-quote')?.addEventListener('click', () => { sec.items.push({quote:'"A new testimonial."', name:'Customer', role:'Title'}); snapshot(); renderProps(); renderFrame(); });

  // Pricing plans
  er.querySelectorAll('[data-plan-name]').forEach(t => t.addEventListener('input', () => { sec.plans[+t.dataset.planName].name = t.value; renderFrame(); }));
  er.querySelectorAll('[data-plan-price]').forEach(t => t.addEventListener('input', () => { sec.plans[+t.dataset.planPrice].price = t.value; renderFrame(); }));
  er.querySelectorAll('[data-plan-per]').forEach(t => t.addEventListener('input', () => { sec.plans[+t.dataset.planPer].per = t.value; renderFrame(); }));
  er.querySelectorAll('[data-plan-feats]').forEach(t => t.addEventListener('input', () => { sec.plans[+t.dataset.planFeats].features = t.value.split('\n').filter(Boolean); renderFrame(); }));
  er.querySelectorAll('[data-plan-cta]').forEach(t => t.addEventListener('input', () => { sec.plans[+t.dataset.planCta].cta = t.value; renderFrame(); }));
  er.querySelectorAll('[data-plan-feat]').forEach(t => t.addEventListener('change', () => {
    // Only one featured at a time
    sec.plans.forEach((p, j) => p.featured = false);
    sec.plans[+t.dataset.planFeat].featured = t.checked;
    snapshot(); renderProps(); renderFrame();
  }));
  er.querySelectorAll('[data-plan-del]').forEach(b => b.addEventListener('click', () => { sec.plans.splice(+b.dataset.planDel,1); snapshot(); renderProps(); renderFrame(); }));
  er.querySelector('#add-plan')?.addEventListener('click', () => { sec.plans.push({name:'New plan', price:'$0', per:'per month', features:['Feature one','Feature two'], cta:'Choose plan', featured:false}); snapshot(); renderProps(); renderFrame(); });

  // Footer links
  er.querySelectorAll('[data-foot-label]').forEach(input => input.addEventListener('input', () => { sec.links[+input.dataset.footLabel].label = input.value; renderFrame(); }));
  er.querySelectorAll('[data-foot-href]').forEach(input => input.addEventListener('input', () => { sec.links[+input.dataset.footHref].href = input.value; }));
  er.querySelectorAll('[data-foot-del]').forEach(btn => btn.addEventListener('click', () => { sec.links.splice(+btn.dataset.footDel,1); snapshot(); renderProps(); renderFrame(); }));
  er.querySelector('#add-foot')?.addEventListener('click', () => { sec.links.push({label:'New', href:'#'}); snapshot(); renderProps(); renderFrame(); });
}

function pickImage(callback){
  const input = $('#image-upload');
  const handler = () => {
    const f = input.files[0];
    if(f){
      const r = new FileReader();
      r.onload = ev => callback(ev.target.result);
      r.readAsDataURL(f);
    }
    input.removeEventListener('change', handler);
    input.value = '';
  };
  input.addEventListener('change', handler);
  input.click();
}

// ============ DESIGN PANEL ============
function renderDesignPanel(){
  const wrap = $('#theme-grid');
  wrap.innerHTML = '';
  THEMES.forEach(t => {
    const tile = document.createElement('div');
    tile.className = 'theme-tile' + (t.id === state.themeId ? ' active' : '');
    tile.style.background = t.invertBg;
    tile.innerHTML = `<div class="lbl">${t.name}</div>`;
    tile.addEventListener('click', () => {
      state.themeId = t.id;
      state.primary = null;
      state.accent = null;
      snapshot();
      renderAll();
    });
    wrap.appendChild(tile);
  });
  const fl = $('#font-list');
  fl.innerHTML = '';
  FONTS.forEach(f => {
    const c = document.createElement('div');
    c.className = 'font-card' + (f.family === state.fontFamily ? ' active' : '');
    c.style.fontFamily = f.family + ', sans-serif';
    c.textContent = f.n;
    c.addEventListener('click', () => {
      state.fontFamily = f.family;
      snapshot();
      renderAll();
    });
    fl.appendChild(c);
  });
  const t = theme();
  $('#primary-color').value = t.primary;
  $('#accent-color').value = t.accent;
}
$('#primary-color').addEventListener('input', e => { state.primary = e.target.value; renderFrame(); });
$('#primary-color').addEventListener('change', () => snapshot());
$('#accent-color').addEventListener('input', e => { state.accent = e.target.value; renderFrame(); });
$('#accent-color').addEventListener('change', () => snapshot());

// ============ SETTINGS PANEL ============
$('#site-title').addEventListener('input', e => { state.siteTitle = e.target.value; });
$('#site-domain').addEventListener('input', e => { state.siteDomain = e.target.value; });
$('#site-meta').addEventListener('input', e => { state.siteMeta = e.target.value; });
$('#site-favicon').addEventListener('input', e => { state.siteFavicon = e.target.value; });
$('#ga-id').addEventListener('input', e => { state.gaId = e.target.value; });

// ============ TABS ============
$$('.ws-side-tabs').forEach(tabs => {
  tabs.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const parent = tabs.parentElement;
      parent.querySelectorAll('.ws-body').forEach(b => b.style.display = b.dataset.pane === btn.dataset.side ? '' : 'none');
    });
  });
});

// ============ VIEWPORT ============
['mobile','tablet','desktop'].forEach(v => {
  $('#vp-' + v).addEventListener('click', () => {
    state.viewport = v;
    $$('.ws-toolbar button').forEach(b => b.classList.remove('active'));
    $('#vp-' + v).classList.add('active');
    renderFrame();
  });
});

// ============ PAGES ============
function renderPageTabs(){
  const wrap = $('#page-tabs');
  wrap.innerHTML = '';
  state.pages.forEach((p, i) => {
    const tab = document.createElement('div');
    tab.className = 'page-tab' + (i === state.currentPage ? ' active' : '');
    tab.innerHTML = `<span>${escapeHtml(p.name)}</span>${state.pages.length > 1 ? `<span class="x" data-del="${i}">✕</span>` : ''}`;
    tab.addEventListener('click', e => {
      if(e.target.classList.contains('x')){
        e.stopPropagation();
        if(confirm(`Delete page "${p.name}"?`)){
          state.pages.splice(i, 1);
          if(state.currentPage >= state.pages.length) state.currentPage = state.pages.length - 1;
          state.selectedSectionIndex = null;
          snapshot();
          renderAll();
        }
        return;
      }
      // Double-click to rename
      if(e.detail === 2 && i === state.currentPage){
        const n = prompt('Rename page:', p.name);
        if(n){ p.name = n; p.slug = n.toLowerCase().replace(/[^a-z0-9]+/g,'-'); snapshot(); renderAll(); }
        return;
      }
      state.currentPage = i;
      state.selectedSectionIndex = null;
      renderAll();
    });
    wrap.appendChild(tab);
  });
}
$('#add-page').addEventListener('click', () => {
  const name = prompt('Page name:', 'New page');
  if(!name) return;
  state.pages.push({
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),
    sections: [defaultSection('nav'), defaultSection('hero'), defaultSection('footer')]
  });
  state.currentPage = state.pages.length - 1;
  state.selectedSectionIndex = null;
  snapshot();
  renderAll();
});

// ============ PREVIEW & PUBLISH ============
$('#btn-preview').addEventListener('click', () => {
  const html = buildSiteHtml(state.currentPage);
  const w = window.open('', '_blank');
  if(!w){ alert('Pop-up blocked. Allow pop-ups to preview.'); return; }
  w.document.write(html);
  w.document.close();
});

$('#btn-publish').addEventListener('click', () => {
  showDialog(`<h3 style="margin-bottom:14px">🚀 Publish your site</h3>
    <p class="muted" style="font-size:13px;margin-bottom:14px">Your site will be available at:</p>
    <div style="background:#22223a;padding:10px 14px;border-radius:8px;font-family:monospace;color:#facc15;margin-bottom:14px">${escapeHtml(state.siteDomain)}.brody.app</div>
    <p class="muted" style="font-size:12px;margin-bottom:14px">In this preview, "publish" downloads a standalone HTML you can host anywhere.</p>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button class="add-row-btn" id="pub-html" style="background:linear-gradient(135deg,var(--brand),var(--brand-2));border:none;color:#fff;padding:14px">⬇ Download HTML</button>
      <button class="add-row-btn" id="pub-preview">👁 Preview in new tab</button>
      <button class="add-row-btn" id="pub-cancel">Cancel</button>
    </div>`, dlg => {
    dlg.querySelector('#pub-html').addEventListener('click', () => {
      const html = buildSiteHtml(state.currentPage);
      downloadFile((state.siteDomain || 'site') + '.html', html, 'text/html');
      closeDialog();
    });
    dlg.querySelector('#pub-preview').addEventListener('click', () => {
      const w = window.open('', '_blank');
      w.document.write(buildSiteHtml(state.currentPage));
      w.document.close();
      closeDialog();
    });
    dlg.querySelector('#pub-cancel').addEventListener('click', closeDialog);
  });
});

$('#export-zip').addEventListener('click', () => {
  // Just export current page; for multi-page, user can save the .json
  const html = buildSiteHtml(state.currentPage);
  downloadFile((state.siteDomain || 'site') + '.html', html, 'text/html');
});
$('#export-json').addEventListener('click', () => {
  const data = JSON.stringify({
    pages: state.pages, themeId: state.themeId, primary: state.primary, accent: state.accent,
    fontFamily: state.fontFamily, siteTitle: state.siteTitle, siteDomain: state.siteDomain,
    siteMeta: state.siteMeta, siteFavicon: state.siteFavicon, gaId: state.gaId
  }, null, 2);
  downloadFile('site.brody.json', data, 'application/json');
});
$('#import-json').addEventListener('click', () => $('#import-input').click());
$('#import-input').addEventListener('change', e => {
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const d = JSON.parse(ev.target.result);
      Object.assign(state, d);
      state.currentPage = 0;
      state.selectedSectionIndex = null;
      snapshot();
      renderAll();
      $('#site-title').value = state.siteTitle || '';
      $('#site-domain').value = state.siteDomain || '';
      $('#site-meta').value = state.siteMeta || '';
      $('#site-favicon').value = state.siteFavicon || '';
      $('#ga-id').value = state.gaId || '';
    } catch(err){ alert('Could not parse file.'); }
  };
  r.readAsText(f);
  e.target.value = '';
});

function buildSiteHtml(pageIdx){
  const t = theme();
  const page = state.pages[pageIdx];
  const sectionsHtml = page.sections.map((s, i) => renderSection(s, i, t)).join('');
  const styles = `
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'${state.fontFamily}', system-ui, sans-serif;line-height:1.5;background:${t.bg};color:${t.ink}}
    a{color:inherit;text-decoration:none}
    button{font:inherit}
    .ws-section{position:relative;cursor:auto}
    .ws-section .section-tools{display:none}
    .ws-section.hero{padding:100px 40px;text-align:center}
    .ws-section.hero h1{font-size:56px;font-weight:900;margin-bottom:14px;letter-spacing:-1px}
    .ws-section.hero p{font-size:19px;opacity:.92;max-width:680px;margin:0 auto 24px}
    .ws-section.hero button{padding:14px 32px;border-radius:30px;font-weight:800;border:none;font-size:16px;cursor:pointer;transition:transform .15s}
    .ws-section.hero button:hover{transform:translateY(-2px)}
    .ws-section.nav{padding:18px 40px;display:flex;align-items:center;justify-content:space-between}
    .ws-section.nav .logo{font-weight:800;font-size:22px}
    .ws-section.nav .links{display:flex;gap:24px;font-size:14px;font-weight:600}
    .ws-section.nav .links a{cursor:pointer;transition:opacity .15s}
    .ws-section.nav .links a:hover{opacity:.7}
    .ws-section.about{padding:80px 40px;text-align:center}
    .ws-section.about h2{font-size:42px;font-weight:800;margin-bottom:18px}
    .ws-section.about p{font-size:18px;line-height:1.7;max-width:760px;margin:0 auto}
    .ws-section.features{padding:80px 40px}
    .ws-section.features h2{font-size:42px;text-align:center;margin-bottom:50px;font-weight:800}
    .ws-section.features .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;max-width:1080px;margin:0 auto}
    .ws-section.features .card{background:rgba(255,255,255,.08);padding:30px;border-radius:14px;backdrop-filter:blur(20px);transition:transform .15s}
    .ws-section.features .card:hover{transform:translateY(-4px)}
    .ws-section.features .card .ic{font-size:40px;margin-bottom:12px}
    .ws-section.features .card h3{font-size:18px;font-weight:700;margin-bottom:6px}
    .ws-section.features .card p{font-size:14px;opacity:0.85}
    .ws-section.gallery{padding:80px 40px}
    .ws-section.gallery h2{font-size:42px;text-align:center;margin-bottom:40px;font-weight:800}
    .ws-section.gallery .imgs{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;max-width:1080px;margin:0 auto}
    .ws-section.gallery .imgs > div{aspect-ratio:1;border-radius:10px;background-size:cover;background-position:center;transition:transform .25s}
    .ws-section.gallery .imgs > div:hover{transform:scale(1.03)}
    .ws-section.testimonials{padding:80px 40px}
    .ws-section.testimonials h2{font-size:42px;text-align:center;margin-bottom:40px;font-weight:800}
    .ws-section.testimonials .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;max-width:1080px;margin:0 auto}
    .ws-section.testimonials .quote{background:rgba(255,255,255,.08);padding:26px;border-radius:14px;font-size:14px;line-height:1.6}
    .ws-section.testimonials .author{display:flex;align-items:center;gap:10px;margin-top:14px}
    .ws-section.testimonials .avatar{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px}
    .ws-section.testimonials .name{font-weight:700;font-size:13px}
    .ws-section.testimonials .role{font-size:11px;opacity:0.7}
    .ws-section.pricing{padding:80px 40px}
    .ws-section.pricing h2{font-size:42px;text-align:center;margin-bottom:50px;font-weight:800}
    .ws-section.pricing .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;max-width:1080px;margin:0 auto;align-items:center}
    .ws-section.pricing .plan{background:rgba(255,255,255,.08);padding:28px;border-radius:14px;text-align:center}
    .ws-section.pricing .plan.featured{transform:scale(1.06);box-shadow:0 14px 40px rgba(0,0,0,.25)}
    .ws-section.pricing .plan h3{font-size:20px;font-weight:700;margin-bottom:6px}
    .ws-section.pricing .plan .price{font-size:48px;font-weight:900;margin-bottom:6px}
    .ws-section.pricing .plan .per{opacity:0.7;font-size:14px;margin-bottom:18px}
    .ws-section.pricing .plan ul{list-style:none;padding:0;margin-bottom:20px;font-size:14px}
    .ws-section.pricing .plan ul li{padding:6px 0}
    .ws-section.pricing .plan button{width:100%;padding:12px;border-radius:8px;border:none;cursor:pointer;font-weight:700;transition:transform .15s}
    .ws-section.pricing .plan button:hover{transform:translateY(-2px)}
    .ws-section.contact{padding:80px 40px}
    .ws-section.contact h2{font-size:42px;text-align:center;margin-bottom:30px;font-weight:800}
    .ws-section.contact form{max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:12px}
    .ws-section.contact input, .ws-section.contact textarea{padding:14px 16px;border-radius:8px;border:1px solid rgba(0,0,0,.15);background:rgba(255,255,255,.5);color:inherit;font:inherit;outline:none}
    .ws-section.contact textarea{min-height:120px;resize:vertical}
    .ws-section.contact button{padding:14px;border-radius:8px;border:none;cursor:pointer;font-weight:800;font-size:16px}
    .ws-section.cta{padding:80px 40px;text-align:center}
    .ws-section.cta h2{font-size:42px;font-weight:800;margin-bottom:12px}
    .ws-section.cta p{font-size:18px;opacity:0.9;margin-bottom:24px;max-width:600px;margin:0 auto 24px}
    .ws-section.cta button{padding:14px 32px;border-radius:30px;border:none;font-weight:800;font-size:16px;cursor:pointer}
    .ws-section.footer{padding:40px;text-align:center;font-size:13px;opacity:0.7}
    .ws-section.footer .links{margin-bottom:14px;display:flex;gap:16px;justify-content:center;font-size:13px}
    @media (max-width:768px){
      .ws-section.features .grid, .ws-section.testimonials .grid, .ws-section.pricing .grid{grid-template-columns:1fr}
      .ws-section.gallery .imgs{grid-template-columns:1fr 1fr}
      .ws-section.hero h1{font-size:36px}
      .ws-section.about h2, .ws-section.features h2, .ws-section.gallery h2, .ws-section.testimonials h2, .ws-section.pricing h2, .ws-section.contact h2, .ws-section.cta h2{font-size:30px}
      .ws-section.nav .links{display:none}
    }
  `;
  const favicon = state.siteFavicon
    ? (state.siteFavicon.startsWith('http')
        ? `<link rel="icon" href="${escapeHtml(state.siteFavicon)}">`
        : `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ctext y='52' font-size='52'%3E${encodeURIComponent(state.siteFavicon)}%3C/text%3E%3C/svg%3E">`)
    : '';
  const ga = state.gaId
    ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${escapeHtml(state.gaId)}"><\/script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${escapeHtml(state.gaId)}');<\/script>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(state.siteTitle)} · ${escapeHtml(page.name)}</title>
<meta name="description" content="${escapeHtml(state.siteMeta)}">
${favicon}
<style>${styles}</style>
${ga}
</head>
<body>
${sectionsHtml}
</body>
</html>`;
}

function downloadFile(name, content, mime){
  const blob = new Blob([content], {type:mime});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 100);
}

// ============ DIALOG ============
function showDialog(html, after){
  const back = document.createElement('div');
  back.className = 'dlg-backdrop';
  back.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:200;display:grid;place-items:center';
  back.innerHTML = `<div style="background:#191929;border:1px solid var(--line);border-radius:14px;padding:22px;width:420px;max-width:90vw">${html}</div>`;
  document.body.appendChild(back);
  back.addEventListener('click', e => { if(e.target === back) closeDialog(); });
  if(after) after(back);
}
function closeDialog(){ document.querySelector('.dlg-backdrop')?.remove(); }

function escapeHtml(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

// ============ TOP BAR ============
$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);
$('#doc-title').addEventListener('input', e => { state.siteTitle = e.target.value; });

// ============ KEYBOARD ============
window.addEventListener('keydown', e => {
  if(['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
  if(e.target.isContentEditable) return;
  if((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey){ undo(); e.preventDefault(); }
  if((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))){ redo(); e.preventDefault(); }
  if(e.key === 'Delete' && state.selectedSectionIndex != null){
    currentPage().sections.splice(state.selectedSectionIndex, 1);
    state.selectedSectionIndex = null;
    snapshot();
    renderAll();
  }
});

// ============ INIT ============
function renderAll(){
  renderPageTabs();
  renderSectionsList();
  renderAddPanel();
  renderDesignPanel();
  renderFrame();
  renderProps();
}

snapshot();
renderAll();

// ============ AUTOSAVE / RESTORE ============
if(window.Brody && window.Brody.autosave){
  Brody.autosave({
    editor: 'website',
    getState: () => ({
      pages: state.pages,
      currentPage: state.currentPage,
      themeId: state.themeId,
      primary: state.primary,
      accent: state.accent,
      fontFamily: state.fontFamily,
      siteTitle: state.siteTitle,
      siteDomain: state.siteDomain,
      siteMeta: state.siteMeta,
      siteFavicon: state.siteFavicon,
      gaId: state.gaId
    }),
    onRestore: (saved) => {
      if(!saved || !saved.state) return;
      const s = saved.state;
      if(!Array.isArray(s.pages) || s.pages.length === 0) return;
      Object.assign(state, s);
      state.currentPage = Math.min(s.currentPage || 0, s.pages.length - 1);
      state.selectedSectionIndex = null;
      $('#site-title').value = state.siteTitle || 'My Brody Site';
      $('#site-domain').value = state.siteDomain || 'my-site';
      $('#site-meta').value = state.siteMeta || '';
      $('#site-favicon').value = state.siteFavicon || '✨';
      $('#ga-id').value = state.gaId || '';
      $('#doc-title').value = saved.title || state.siteTitle || 'My website';
      renderAll();
    },
    getTitle: () => $('#doc-title').value || state.siteTitle || 'My website'
  });
}

})();
