// Brody Presentations — Canva-class multi-slide editor
(()=>{
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
const NS = 'http://www.w3.org/2000/svg';
const SLIDE_W = 1920, SLIDE_H = 1080;

// ============ THEMES ============
const THEMES = [
  {id:'aurora',    name:'Aurora',    bg:'linear-gradient(135deg,#7c3aed,#ec4899)', ink:'#fff', sub:'#fde68a', accent:'#facc15', font:'Inter'},
  {id:'midnight',  name:'Midnight',  bg:'#0f172a', ink:'#fff', sub:'#94a3b8', accent:'#06b6d4', font:'Inter'},
  {id:'classic',   name:'Classic',   bg:'#ffffff', ink:'#1a1a2e', sub:'#475569', accent:'#7c3aed', font:'Georgia'},
  {id:'sunset',    name:'Sunset',    bg:'linear-gradient(135deg,#fb923c,#ef4444)', ink:'#fff', sub:'#fde68a', accent:'#facc15', font:'Inter'},
  {id:'paper',     name:'Paper',     bg:'#fefce8', ink:'#1a1a2e', sub:'#78350f', accent:'#b91c1c', font:'Playfair Display'},
  {id:'ocean',     name:'Ocean',     bg:'linear-gradient(180deg,#06b6d4,#1e3a8a)', ink:'#fff', sub:'#bae6fd', accent:'#fef3c7', font:'Inter'},
  {id:'forest',    name:'Forest',    bg:'linear-gradient(135deg,#15803d,#064e3b)', ink:'#fff', sub:'#86efac', accent:'#facc15', font:'Inter'},
  {id:'mono',      name:'Mono',      bg:'#fafaff', ink:'#1a1a2e', sub:'#6b7280', accent:'#1a1a2e', font:'Inter'},
  {id:'royal',     name:'Royal',     bg:'#1e1b4b', ink:'#fff', sub:'#c4b5fd', accent:'#facc15', font:'Playfair Display'},
  {id:'gradient1', name:'Bubblegum', bg:'linear-gradient(135deg,#a78bfa,#f9a8d4)', ink:'#1a1a2e', sub:'#831843', accent:'#7c3aed', font:'Poppins'}
];

const FONTS = ['Inter','Roboto','Poppins','Montserrat','Georgia','Playfair Display','Merriweather','Impact','Oswald','Bebas Neue'];

// ============ SLIDE TEMPLATES ============
// Each template is a function returning a list of elements (positioned for 1920x1080 canvas)
const TEMPLATES = {
  'title-cover': (t) => ([
    {type:'text', text:'BRODY', x:120, y:120, fontSize:32, fontWeight:700, fill:t.accent, letterSpacing:8, w:400, h:50},
    {type:'text', text:'Your Big Idea', x:120, y:380, fontSize:140, fontWeight:900, fill:t.ink, w:1680, h:200, fontFamily:t.font},
    {type:'text', text:'A presentation by your team', x:120, y:620, fontSize:36, fontWeight:300, fill:t.sub, italic:true, w:1680, h:60},
    {type:'rect', x:120, y:730, w:140, h:6, fill:t.accent}
  ]),
  'title-center': (t) => ([
    {type:'text', text:'Welcome', x:0, y:430, fontSize:180, fontWeight:900, fill:t.ink, w:1920, h:220, align:'middle', fontFamily:t.font},
    {type:'text', text:'Let\'s build something great', x:0, y:680, fontSize:40, fontWeight:300, fill:t.sub, italic:true, w:1920, h:60, align:'middle'},
    {type:'rect', x:880, y:790, w:160, h:6, fill:t.accent}
  ]),
  'agenda': (t) => ([
    {type:'text', text:'Agenda', x:120, y:120, fontSize:96, fontWeight:800, fill:t.ink, w:1680, h:120, fontFamily:t.font},
    {type:'rect', x:120, y:260, w:120, h:6, fill:t.accent},
    {type:'text', text:'01    Introduction', x:120, y:380, fontSize:48, fontWeight:600, fill:t.ink, w:1680, h:80},
    {type:'text', text:'02    The opportunity', x:120, y:480, fontSize:48, fontWeight:600, fill:t.ink, w:1680, h:80},
    {type:'text', text:'03    Our approach', x:120, y:580, fontSize:48, fontWeight:600, fill:t.ink, w:1680, h:80},
    {type:'text', text:'04    Results & next steps', x:120, y:680, fontSize:48, fontWeight:600, fill:t.ink, w:1680, h:80},
    {type:'text', text:'05    Q&A', x:120, y:780, fontSize:48, fontWeight:600, fill:t.ink, w:1680, h:80}
  ]),
  'bullets': (t) => ([
    {type:'text', text:'Three things to remember', x:120, y:120, fontSize:84, fontWeight:800, fill:t.ink, w:1680, h:120, fontFamily:t.font},
    {type:'rect', x:120, y:260, w:100, h:6, fill:t.accent},
    {type:'text', text:'→  Focus on the outcome, not the deliverable', x:120, y:380, fontSize:42, fontWeight:500, fill:t.sub, w:1680, h:60},
    {type:'text', text:'→  Ship small, ship often', x:120, y:480, fontSize:42, fontWeight:500, fill:t.sub, w:1680, h:60},
    {type:'text', text:'→  Listen more than you talk', x:120, y:580, fontSize:42, fontWeight:500, fill:t.sub, w:1680, h:60}
  ]),
  'quote': (t) => ([
    {type:'text', text:'"', x:120, y:160, fontSize:300, fontWeight:300, fill:t.accent, italic:true, w:200, h:200, fontFamily:'Playfair Display'},
    {type:'text', text:'Design is intelligence\nmade visible.', x:120, y:380, fontSize:96, fontWeight:300, italic:true, fill:t.ink, w:1680, h:320, fontFamily:'Playfair Display'},
    {type:'text', text:'— Alina Wheeler', x:120, y:780, fontSize:36, fontWeight:500, fill:t.sub, w:1680, h:50}
  ]),
  'image-text': (t) => ([
    {type:'rect', x:1100, y:140, w:680, h:800, fill:t.accent, rx:18},
    {type:'text', text:'🖼', x:1100, y:480, fontSize:240, fontWeight:400, fill:'#ffffff', w:680, h:200, align:'middle'},
    {type:'text', text:'A picture says it all', x:120, y:280, fontSize:72, fontWeight:800, fill:t.ink, w:920, h:120, fontFamily:t.font},
    {type:'rect', x:120, y:420, w:100, h:6, fill:t.accent},
    {type:'text', text:'Replace this placeholder with your own image. Tell the story behind the moment in two short paragraphs.', x:120, y:500, fontSize:28, fontWeight:400, fill:t.sub, w:900, h:280}
  ]),
  'two-column': (t) => ([
    {type:'text', text:'Compare two ideas', x:120, y:120, fontSize:72, fontWeight:800, fill:t.ink, w:1680, h:100, fontFamily:t.font},
    {type:'rect', x:120, y:240, w:100, h:6, fill:t.accent},
    {type:'rect', x:120, y:340, w:820, h:560, fill:'rgba(124,58,237,0.1)', rx:16, stroke:t.accent, strokeW:2},
    {type:'text', text:'Option A', x:160, y:380, fontSize:44, fontWeight:800, fill:t.accent, w:780, h:60},
    {type:'text', text:'• Strong upside\n• Lower upfront cost\n• Faster to ship', x:160, y:470, fontSize:30, fontWeight:500, fill:t.ink, w:780, h:380},
    {type:'rect', x:980, y:340, w:820, h:560, fill:'rgba(236,72,153,0.1)', rx:16, stroke:'#ec4899', strokeW:2},
    {type:'text', text:'Option B', x:1020, y:380, fontSize:44, fontWeight:800, fill:'#ec4899', w:780, h:60},
    {type:'text', text:'• Bigger long-term return\n• Bigger risk profile\n• Slower to launch', x:1020, y:470, fontSize:30, fontWeight:500, fill:t.ink, w:780, h:380}
  ]),
  'stats': (t) => ([
    {type:'text', text:'Numbers that move', x:120, y:120, fontSize:72, fontWeight:800, fill:t.ink, w:1680, h:100, fontFamily:t.font},
    {type:'rect', x:120, y:240, w:100, h:6, fill:t.accent},
    {type:'text', text:'+38%', x:120, y:380, fontSize:160, fontWeight:900, fill:t.accent, w:580, h:200, fontFamily:'Impact'},
    {type:'text', text:'Trial-to-paid conversion', x:120, y:600, fontSize:28, fontWeight:500, fill:t.sub, w:580, h:50},
    {type:'text', text:'14', x:700, y:380, fontSize:160, fontWeight:900, fill:t.accent, w:580, h:200, fontFamily:'Impact'},
    {type:'text', text:'Product teams using the system', x:700, y:600, fontSize:28, fontWeight:500, fill:t.sub, w:580, h:50},
    {type:'text', text:'$1.4M', x:1280, y:380, fontSize:160, fontWeight:900, fill:t.accent, w:580, h:200, fontFamily:'Impact'},
    {type:'text', text:'Net new ARR in 6 months', x:1280, y:600, fontSize:28, fontWeight:500, fill:t.sub, w:580, h:50}
  ]),
  'closing': (t) => ([
    {type:'text', text:'Thank you', x:0, y:380, fontSize:240, fontWeight:900, fill:t.ink, w:1920, h:300, align:'middle', fontFamily:t.font},
    {type:'text', text:'Questions?', x:0, y:700, fontSize:60, fontWeight:300, fill:t.sub, italic:true, w:1920, h:80, align:'middle'},
    {type:'rect', x:880, y:830, w:160, h:6, fill:t.accent}
  ]),
  'team': (t) => ([
    {type:'text', text:'Meet the team', x:120, y:120, fontSize:72, fontWeight:800, fill:t.ink, w:1680, h:100, fontFamily:t.font},
    {type:'rect', x:120, y:240, w:100, h:6, fill:t.accent},
    {type:'circle', x:200, y:360, w:200, h:200, fill:t.accent},
    {type:'text', text:'Alex', x:120, y:600, fontSize:36, fontWeight:700, fill:t.ink, w:360, h:50, align:'middle'},
    {type:'text', text:'Founder', x:120, y:660, fontSize:24, fontWeight:400, fill:t.sub, w:360, h:40, align:'middle', italic:true},
    {type:'circle', x:660, y:360, w:200, h:200, fill:t.accent},
    {type:'text', text:'Maya', x:580, y:600, fontSize:36, fontWeight:700, fill:t.ink, w:360, h:50, align:'middle'},
    {type:'text', text:'Designer', x:580, y:660, fontSize:24, fontWeight:400, fill:t.sub, w:360, h:40, align:'middle', italic:true},
    {type:'circle', x:1120, y:360, w:200, h:200, fill:t.accent},
    {type:'text', text:'Jordan', x:1040, y:600, fontSize:36, fontWeight:700, fill:t.ink, w:360, h:50, align:'middle'},
    {type:'text', text:'Engineer', x:1040, y:660, fontSize:24, fontWeight:400, fill:t.sub, w:360, h:40, align:'middle', italic:true},
    {type:'circle', x:1580, y:360, w:200, h:200, fill:t.accent},
    {type:'text', text:'Sam', x:1500, y:600, fontSize:36, fontWeight:700, fill:t.ink, w:360, h:50, align:'middle'},
    {type:'text', text:'Marketing', x:1500, y:660, fontSize:24, fontWeight:400, fill:t.sub, w:360, h:40, align:'middle', italic:true}
  ])
};

const TEMPLATE_ORDER = ['title-cover','title-center','agenda','bullets','quote','image-text','two-column','stats','team','closing'];

// ============ STATE ============
const state = {
  slides: [],
  current: 0,
  theme: 'aurora',
  selectedId: null,
  nextId: 1,
  zoom: null, // null = fit
  history: [],
  hi: -1
};

function newSlide(layout = 'freeform', themeId = state.theme, opts = {}){
  const id = state.nextId++;
  return {
    id,
    layout,
    bg: opts.bg || null,         // null = use theme
    elements: opts.elements || [],
    transition: opts.transition || 'fade',
    transitionMs: 500,
    notes: ''
  };
}

// ============ HISTORY ============
function snapshot(){
  const snap = JSON.stringify({slides: state.slides, theme: state.theme, current: state.current, nextId: state.nextId});
  state.history = state.history.slice(0, state.hi+1);
  state.history.push(snap);
  state.hi = state.history.length - 1;
  if(state.history.length > 50){ state.history.shift(); state.hi--; }
}
function restore(s){
  const d = JSON.parse(s);
  state.slides = d.slides; state.theme = d.theme; state.current = d.current; state.nextId = d.nextId;
  state.selectedId = null;
  renderAll();
}
function undo(){ if(state.hi > 0){ state.hi--; restore(state.history[state.hi]); } }
function redo(){ if(state.hi < state.history.length-1){ state.hi++; restore(state.history[state.hi]); } }

// ============ THEME HELPERS ============
function theme(){ return THEMES.find(t => t.id === state.theme); }
function slideBackground(slide){
  return slide.bg || theme().bg;
}
function applyBgToCanvas(el, bg){
  if(typeof bg === 'string' && bg.startsWith('linear-gradient')) el.style.background = bg;
  else el.style.background = bg || '#ffffff';
}

// ============ ELEMENT HELPERS ============
function addElement(el){
  el.id = state.nextId++;
  el.x ??= 200;
  el.y ??= 400;
  el.rot ??= 0;
  el.opacity ??= 1;
  state.slides[state.current].elements.push(el);
  state.selectedId = el.id;
  snapshot();
  renderStage();
  renderProps();
  renderThumb(state.current);
}

function currentSlide(){ return state.slides[state.current]; }
function currentEl(){
  const s = currentSlide(); if(!s) return null;
  return s.elements.find(e => e.id === state.selectedId);
}

function deleteCurrentEl(){
  const s = currentSlide(); if(!s) return;
  s.elements = s.elements.filter(e => e.id !== state.selectedId);
  state.selectedId = null;
  snapshot();
  renderStage();
  renderProps();
  renderThumb(state.current);
}

function duplicateCurrentEl(){
  const e = currentEl(); if(!e) return;
  const c = JSON.parse(JSON.stringify(e));
  c.id = state.nextId++;
  c.x += 30; c.y += 30;
  currentSlide().elements.push(c);
  state.selectedId = c.id;
  snapshot();
  renderStage();
  renderProps();
  renderThumb(state.current);
}

// ============ RENDER STAGE ============
const stage = $('#slide-canvas');
const svg = $('#slide-svg');

function renderStage(){
  const s = currentSlide(); if(!s) return;
  // Background
  applyBgToCanvas(stage, slideBackground(s));
  svg.innerHTML = '';
  for(const el of s.elements){
    const node = renderElement(el);
    if(node) svg.appendChild(node);
  }
  // Selection handles
  const sel = currentEl();
  if(sel) svg.appendChild(buildHandles(sel));
}

function renderElement(el){
  let node;
  if(el.type === 'text'){
    node = document.createElementNS(NS, 'text');
    node.setAttribute('x', el.x);
    node.setAttribute('y', el.y + (el.fontSize || 40));
    node.setAttribute('fill', el.fill || '#1a1a2e');
    node.setAttribute('font-size', el.fontSize || 40);
    node.setAttribute('font-family', (el.fontFamily || theme().font) + ', sans-serif');
    node.setAttribute('font-weight', el.fontWeight || 600);
    if(el.italic) node.setAttribute('font-style','italic');
    if(el.underline) node.setAttribute('text-decoration','underline');
    if(el.letterSpacing) node.setAttribute('letter-spacing', el.letterSpacing);
    if(el.align === 'middle'){ node.setAttribute('x', el.x + el.w/2); node.setAttribute('text-anchor','middle'); }
    if(el.align === 'end'){ node.setAttribute('x', el.x + el.w); node.setAttribute('text-anchor','end'); }
    // Multi-line via tspan
    const lines = (el.text || '').split('\n');
    if(lines.length > 1){
      node.textContent = '';
      lines.forEach((line, i) => {
        const ts = document.createElementNS(NS, 'tspan');
        ts.setAttribute('x', el.align === 'middle' ? el.x + el.w/2 : (el.align === 'end' ? el.x + el.w : el.x));
        ts.setAttribute('dy', i === 0 ? 0 : (el.fontSize || 40) * 1.15);
        ts.textContent = line;
        node.appendChild(ts);
      });
    } else {
      node.textContent = el.text || 'Text';
    }
  } else if(el.type === 'rect'){
    node = document.createElementNS(NS, 'rect');
    node.setAttribute('x', el.x); node.setAttribute('y', el.y);
    node.setAttribute('width', el.w); node.setAttribute('height', el.h);
    node.setAttribute('fill', el.fill || theme().accent);
    if(el.rx) node.setAttribute('rx', el.rx);
    if(el.stroke){ node.setAttribute('stroke', el.stroke); node.setAttribute('stroke-width', el.strokeW || 2); }
  } else if(el.type === 'circle'){
    node = document.createElementNS(NS, 'ellipse');
    node.setAttribute('cx', el.x + el.w/2); node.setAttribute('cy', el.y + el.h/2);
    node.setAttribute('rx', el.w/2); node.setAttribute('ry', el.h/2);
    node.setAttribute('fill', el.fill || theme().accent);
    if(el.stroke){ node.setAttribute('stroke', el.stroke); node.setAttribute('stroke-width', el.strokeW || 2); }
  } else if(el.type === 'triangle'){
    node = document.createElementNS(NS, 'polygon');
    node.setAttribute('points', `${el.x+el.w/2},${el.y} ${el.x},${el.y+el.h} ${el.x+el.w},${el.y+el.h}`);
    node.setAttribute('fill', el.fill || theme().accent);
  } else if(el.type === 'star'){
    node = document.createElementNS(NS, 'polygon');
    const cx = el.x+el.w/2, cy = el.y+el.h/2, R = el.w/2, r = el.w/4;
    let pts = '';
    for(let i=0;i<10;i++){
      const a = -Math.PI/2 + i*Math.PI/5;
      const rr = i%2===0 ? R : r;
      pts += `${cx+Math.cos(a)*rr},${cy+Math.sin(a)*rr} `;
    }
    node.setAttribute('points', pts.trim());
    node.setAttribute('fill', el.fill || '#facc15');
  } else if(el.type === 'line'){
    node = document.createElementNS(NS, 'line');
    node.setAttribute('x1', el.x); node.setAttribute('y1', el.y + el.h/2);
    node.setAttribute('x2', el.x+el.w); node.setAttribute('y2', el.y + el.h/2);
    node.setAttribute('stroke', el.fill || '#1a1a2e');
    node.setAttribute('stroke-width', el.strokeW || 6);
  } else if(el.type === 'arrow'){
    node = document.createElementNS(NS, 'g');
    const cy = el.y + el.h/2;
    const ln = document.createElementNS(NS, 'line');
    ln.setAttribute('x1', el.x); ln.setAttribute('y1', cy);
    ln.setAttribute('x2', el.x + el.w - 30); ln.setAttribute('y2', cy);
    ln.setAttribute('stroke', el.fill || '#1a1a2e');
    ln.setAttribute('stroke-width', el.strokeW || 6);
    node.appendChild(ln);
    const head = document.createElementNS(NS, 'polygon');
    head.setAttribute('points', `${el.x+el.w},${cy} ${el.x+el.w-40},${cy-24} ${el.x+el.w-40},${cy+24}`);
    head.setAttribute('fill', el.fill || '#1a1a2e');
    node.appendChild(head);
  } else if(el.type === 'image'){
    node = document.createElementNS(NS, 'image');
    node.setAttribute('x', el.x); node.setAttribute('y', el.y);
    node.setAttribute('width', el.w); node.setAttribute('height', el.h);
    node.setAttribute('href', el.src);
    node.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href', el.src);
    node.setAttribute('preserveAspectRatio','xMidYMid slice');
  } else if(el.type === 'emoji'){
    node = document.createElementNS(NS, 'text');
    node.setAttribute('x', el.x + el.w/2);
    node.setAttribute('y', el.y + el.h*0.82);
    node.setAttribute('font-size', el.w * 0.85);
    node.setAttribute('text-anchor','middle');
    node.textContent = el.text;
  } else if(el.type === 'chart'){
    node = buildChart(el);
  }
  if(!node) return null;

  node.setAttribute('data-id', el.id);
  node.style.cursor = 'move';
  node.setAttribute('opacity', el.opacity);
  if(el.rot){
    const cx = el.x + (el.w||0)/2, cy = el.y + (el.h||0)/2;
    node.setAttribute('transform', `rotate(${el.rot} ${cx} ${cy})`);
  }
  attachElementEvents(node, el);
  return node;
}

function buildChart(el){
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('transform', `translate(${el.x},${el.y})`);
  const w = el.w || 600, h = el.h || 400;
  const data = el.data || [40, 70, 55, 90, 65, 80];
  const labels = el.labels || ['Jan','Feb','Mar','Apr','May','Jun'];
  const palette = el.palette || [theme().accent, '#ec4899', '#06b6d4', '#facc15', '#10b981', '#3b82f6'];
  const padding = 40;
  const innerW = w - padding*2, innerH = h - padding*2;
  const max = Math.max(...data) * 1.1;
  if(el.chartType === 'bar'){
    const bw = innerW / data.length * 0.7;
    const gap = innerW / data.length * 0.3 / 2;
    data.forEach((v,i) => {
      const bh = (v/max) * innerH;
      const rect = document.createElementNS(NS,'rect');
      rect.setAttribute('x', padding + i*(innerW/data.length) + gap);
      rect.setAttribute('y', padding + innerH - bh);
      rect.setAttribute('width', bw);
      rect.setAttribute('height', bh);
      rect.setAttribute('fill', palette[i % palette.length]);
      rect.setAttribute('rx', 4);
      g.appendChild(rect);
      const lbl = document.createElementNS(NS,'text');
      lbl.setAttribute('x', padding + i*(innerW/data.length) + innerW/data.length/2);
      lbl.setAttribute('y', padding + innerH + 28);
      lbl.setAttribute('text-anchor','middle');
      lbl.setAttribute('font-size', 16); lbl.setAttribute('fill', theme().ink);
      lbl.textContent = labels[i] || '';
      g.appendChild(lbl);
    });
  } else if(el.chartType === 'line' || el.chartType === 'area'){
    const stepX = innerW / (data.length - 1);
    let path = '';
    data.forEach((v,i) => {
      const px = padding + i*stepX;
      const py = padding + innerH - (v/max)*innerH;
      path += (i === 0 ? 'M' : 'L') + px + ',' + py + ' ';
    });
    if(el.chartType === 'area'){
      const areaPath = path + `L${padding + (data.length-1)*stepX},${padding+innerH} L${padding},${padding+innerH} Z`;
      const ar = document.createElementNS(NS,'path');
      ar.setAttribute('d', areaPath);
      ar.setAttribute('fill', palette[0]); ar.setAttribute('opacity', 0.25);
      g.appendChild(ar);
    }
    const line = document.createElementNS(NS,'path');
    line.setAttribute('d', path);
    line.setAttribute('stroke', palette[0]);
    line.setAttribute('stroke-width', 4);
    line.setAttribute('fill','none');
    g.appendChild(line);
    data.forEach((v,i) => {
      const px = padding + i*stepX;
      const py = padding + innerH - (v/max)*innerH;
      const c = document.createElementNS(NS,'circle');
      c.setAttribute('cx',px); c.setAttribute('cy',py); c.setAttribute('r',6); c.setAttribute('fill', palette[0]);
      g.appendChild(c);
    });
  } else if(el.chartType === 'pie' || el.chartType === 'donut'){
    const cx = w/2, cy = h/2;
    const r = Math.min(innerW,innerH)/2;
    const innerR = el.chartType === 'donut' ? r*0.55 : 0;
    const total = data.reduce((a,b)=>a+b,0);
    let acc = 0;
    data.forEach((v,i) => {
      const a0 = (acc/total) * Math.PI*2 - Math.PI/2;
      acc += v;
      const a1 = (acc/total) * Math.PI*2 - Math.PI/2;
      const large = (a1 - a0) > Math.PI ? 1 : 0;
      const x0 = cx + Math.cos(a0)*r, y0 = cy + Math.sin(a0)*r;
      const x1 = cx + Math.cos(a1)*r, y1 = cy + Math.sin(a1)*r;
      const ix0 = cx + Math.cos(a0)*innerR, iy0 = cy + Math.sin(a0)*innerR;
      const ix1 = cx + Math.cos(a1)*innerR, iy1 = cy + Math.sin(a1)*innerR;
      const path = el.chartType === 'donut'
        ? `M${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} L${ix1},${iy1} A${innerR},${innerR} 0 ${large} 0 ${ix0},${iy0} Z`
        : `M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z`;
      const p = document.createElementNS(NS,'path');
      p.setAttribute('d', path);
      p.setAttribute('fill', palette[i % palette.length]);
      g.appendChild(p);
    });
  }
  return g;
}

function buildHandles(el){
  const g = document.createElementNS(NS, 'g');
  const w = el.w || 200, h = el.h || ((el.fontSize||40)*1.3);
  if(el.rot){
    const cx = el.x + w/2, cy = el.y + h/2;
    g.setAttribute('transform', `rotate(${el.rot} ${cx} ${cy})`);
  }
  // Bounding box
  const box = document.createElementNS(NS, 'rect');
  box.setAttribute('x', el.x); box.setAttribute('y', el.y);
  box.setAttribute('width', w); box.setAttribute('height', h);
  box.setAttribute('fill','none'); box.setAttribute('stroke','#facc15');
  box.setAttribute('stroke-width', 3); box.setAttribute('stroke-dasharray','8 5');
  box.style.pointerEvents = 'none';
  g.appendChild(box);
  // Corner resize handles
  const corners = [
    {x:el.x, y:el.y, d:'nw'},
    {x:el.x+w, y:el.y, d:'ne'},
    {x:el.x, y:el.y+h, d:'sw'},
    {x:el.x+w, y:el.y+h, d:'se'}
  ];
  for(const c of corners){
    const sq = document.createElementNS(NS, 'rect');
    sq.setAttribute('x', c.x-12); sq.setAttribute('y', c.y-12);
    sq.setAttribute('width', 24); sq.setAttribute('height', 24);
    sq.setAttribute('class','handle');
    sq.style.cursor = (c.d === 'nw' || c.d === 'se') ? 'nwse-resize' : 'nesw-resize';
    attachResizeHandle(sq, el, c.d);
    g.appendChild(sq);
  }
  // Rotation handle
  const rh = document.createElementNS(NS, 'circle');
  rh.setAttribute('cx', el.x + w/2); rh.setAttribute('cy', el.y - 50);
  rh.setAttribute('r', 14);
  rh.setAttribute('class','rot-handle');
  attachRotateHandle(rh, el);
  const ln = document.createElementNS(NS, 'line');
  ln.setAttribute('x1', el.x + w/2); ln.setAttribute('y1', el.y);
  ln.setAttribute('x2', el.x + w/2); ln.setAttribute('y2', el.y - 36);
  ln.setAttribute('stroke','#facc15'); ln.setAttribute('stroke-width', 3);
  ln.style.pointerEvents = 'none';
  g.appendChild(ln);
  g.appendChild(rh);
  return g;
}

function svgPoint(e){
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

function attachElementEvents(node, el){
  node.addEventListener('mousedown', e => {
    e.stopPropagation();
    state.selectedId = el.id;
    renderStage(); renderProps();
    const start = svgPoint(e);
    const ox = el.x, oy = el.y;
    let moved = false;
    const move = ev => {
      const p = svgPoint(ev);
      el.x = ox + (p.x - start.x);
      el.y = oy + (p.y - start.y);
      moved = true;
      renderStage();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      if(moved){ snapshot(); renderThumb(state.current); }
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
  node.addEventListener('dblclick', e => {
    if(el.type === 'text'){ e.stopPropagation(); beginTextEdit(el); }
  });
}

function attachResizeHandle(node, el, dir){
  node.addEventListener('mousedown', e => {
    e.stopPropagation();
    const start = svgPoint(e);
    const ox = el.x, oy = el.y, ow = el.w, oh = el.h, ofs = el.fontSize;
    const move = ev => {
      const p = svgPoint(ev);
      const dx = p.x - start.x, dy = p.y - start.y;
      if(dir === 'se'){ el.w = Math.max(30, ow+dx); el.h = Math.max(30, oh+dy); }
      if(dir === 'sw'){ el.x = ox+dx; el.w = Math.max(30, ow-dx); el.h = Math.max(30, oh+dy); }
      if(dir === 'ne'){ el.y = oy+dy; el.w = Math.max(30, ow+dx); el.h = Math.max(30, oh-dy); }
      if(dir === 'nw'){ el.x = ox+dx; el.y = oy+dy; el.w = Math.max(30, ow-dx); el.h = Math.max(30, oh-dy); }
      if(el.type === 'text' && ofs) el.fontSize = Math.max(10, ofs * (el.h / oh));
      renderStage();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      snapshot(); renderThumb(state.current);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
}

function attachRotateHandle(node, el){
  node.addEventListener('mousedown', e => {
    e.stopPropagation();
    const w = el.w || 200, h = el.h || 100;
    const cx = el.x + w/2, cy = el.y + h/2;
    const move = ev => {
      const p = svgPoint(ev);
      const a = Math.atan2(p.y - cy, p.x - cx) * 180/Math.PI + 90;
      el.rot = Math.round(a);
      renderStage();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      snapshot(); renderThumb(state.current);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
}

svg.addEventListener('mousedown', e => {
  if(e.target === svg){
    state.selectedId = null;
    renderStage();
    renderProps();
  }
});

// ============ INLINE TEXT EDITOR ============
function beginTextEdit(el){
  document.querySelectorAll('.text-edit-overlay').forEach(n => n.remove());
  const node = svg.querySelector(`[data-id="${el.id}"]`);
  if(node) node.style.visibility = 'hidden';
  const editor = document.createElement('div');
  editor.className = 'text-edit-overlay';
  editor.contentEditable = 'true';
  editor.spellcheck = false;
  editor.textContent = el.text || '';
  // The svg viewBox is 1920x1080 but the slide-canvas is CSS-sized.
  // Compute the scale between viewBox and screen pixels.
  const r = stage.getBoundingClientRect();
  const sx = r.width / SLIDE_W;
  const sy = r.height / SLIDE_H;
  Object.assign(editor.style, {
    position: 'absolute',
    left:   (el.x * sx) + 'px',
    top:    (el.y * sy) + 'px',
    minWidth: Math.max(60, (el.w || 400) * sx) + 'px',
    fontSize: ((el.fontSize || 40) * sy) + 'px',
    fontFamily: (el.fontFamily || theme().font) + ', sans-serif',
    fontWeight: el.fontWeight || 600,
    fontStyle: el.italic ? 'italic' : 'normal',
    color: el.fill || '#1a1a2e',
    textAlign: el.align === 'middle' ? 'center' : (el.align === 'end' ? 'right' : 'left'),
    lineHeight: '1.15',
    padding: '2px 4px',
    background: 'transparent',
    border: '2px dashed #facc15',
    borderRadius: '4px',
    outline: 'none',
    caretColor: '#facc15',
    whiteSpace: 'pre-wrap',
    zIndex: 50
  });
  stage.appendChild(editor);
  requestAnimationFrame(() => {
    editor.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    sel.removeAllRanges(); sel.addRange(range);
  });
  let committed = false;
  const commit = () => {
    if(committed) return;
    committed = true;
    el.text = editor.innerText.replace(/\n+$/, '') || 'Text';
    snapshot();
    if(node) node.style.visibility = '';
    editor.remove();
    renderStage();
    renderThumb(state.current);
  };
  editor.addEventListener('blur', commit);
  editor.addEventListener('keydown', e => {
    e.stopPropagation();
    if(e.key === 'Escape'){ committed = true; if(node) node.style.visibility = ''; editor.remove(); renderStage(); }
    if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); editor.blur(); }
  });
  editor.addEventListener('mousedown', e => e.stopPropagation());
  editor.addEventListener('click',     e => e.stopPropagation());
  editor.addEventListener('dblclick',  e => e.stopPropagation());
}

// ============ ZOOM / FIT ============
function applyZoom(){
  const r = $('#pp-stage').getBoundingClientRect();
  const padW = r.width - 60;
  const padH = r.height - 80;
  const fit = Math.min(padW / SLIDE_W, padH / SLIDE_H);
  const z = state.zoom == null ? fit : state.zoom * fit;
  const w = SLIDE_W * z, h = SLIDE_H * z;
  stage.style.width = w + 'px';
  stage.style.height = h + 'px';
  $('#zoom-display').textContent = state.zoom == null ? 'Fit' : Math.round(state.zoom*100)+'%';
}
$('#zoom-in').addEventListener('click', () => { state.zoom = (state.zoom||1) * 1.15; applyZoom(); });
$('#zoom-out').addEventListener('click', () => { state.zoom = Math.max(0.2, (state.zoom||1) / 1.15); applyZoom(); });
$('#zoom-fit').addEventListener('click', () => { state.zoom = null; applyZoom(); });
window.addEventListener('resize', applyZoom);

// ============ THUMBNAILS ============
function renderThumbList(){
  const wrap = $('#slide-list-inner');
  wrap.innerHTML = '';
  state.slides.forEach((s, i) => {
    wrap.appendChild(buildThumb(s, i));
  });
}
function buildThumb(s, i){
  const t = document.createElement('div');
  t.className = 'slide-thumb' + (i === state.current ? ' active' : '');
  t.dataset.index = i;
  t.draggable = true;
  applyBgToCanvas(t, slideBackground(s));
  // Mini preview (just shows title text element if any)
  const titleEl = s.elements.find(e => e.type === 'text' && (e.fontSize || 0) >= 60) || s.elements.find(e => e.type === 'text');
  const sub = s.elements.find(e => e.type === 'text' && e !== titleEl);
  const preview = document.createElement('div');
  preview.className = 'preview-content';
  preview.style.color = theme().ink;
  if(titleEl) preview.innerHTML = `<div style="font-weight:800;margin-bottom:2px;font-size:5.5px">${escapeHtml((titleEl.text||'').slice(0,40))}</div>`;
  if(sub) preview.innerHTML += `<div style="opacity:.7;font-size:4.5px">${escapeHtml((sub.text||'').slice(0,40))}</div>`;
  t.appendChild(preview);
  const num = document.createElement('div'); num.className = 'num'; num.textContent = (i+1); t.appendChild(num);
  const actions = document.createElement('div'); actions.className = 'actions';
  const del = document.createElement('button'); del.textContent = '✕'; del.title = 'Delete';
  del.addEventListener('click', e => { e.stopPropagation(); if(state.slides.length > 1){ state.slides.splice(i, 1); if(state.current >= state.slides.length) state.current = state.slides.length - 1; snapshot(); renderAll(); } });
  actions.appendChild(del);
  t.appendChild(actions);
  t.addEventListener('click', () => { if(state.current !== i){ state.current = i; state.selectedId = null; renderAll(); } });
  // Drag to reorder
  t.addEventListener('dragstart', e => { t.classList.add('dragging'); e.dataTransfer.setData('text/plain', i); });
  t.addEventListener('dragend', () => t.classList.remove('dragging'));
  t.addEventListener('dragover', e => { e.preventDefault(); t.classList.add('drag-over'); });
  t.addEventListener('dragleave', () => t.classList.remove('drag-over'));
  t.addEventListener('drop', e => {
    e.preventDefault();
    t.classList.remove('drag-over');
    const from = parseInt(e.dataTransfer.getData('text/plain'));
    const to = i;
    if(from === to) return;
    const slide = state.slides.splice(from, 1)[0];
    state.slides.splice(to, 0, slide);
    if(state.current === from) state.current = to;
    else if(state.current > from && state.current <= to) state.current--;
    else if(state.current < from && state.current >= to) state.current++;
    snapshot();
    renderAll();
  });
  return t;
}
function renderThumb(i){
  // Update just the i-th thumbnail
  renderThumbList();
}

// ============ PROPERTIES PANEL ============
function renderProps(){
  const el = currentEl();
  const def = $('#default-right');
  const er  = $('#element-right');
  if(!el){
    def.style.display = '';
    er.style.display = 'none';
    // Sync background color picker
    const bg = currentSlide()?.bg;
    if(typeof bg === 'string' && bg.startsWith('#')){
      $('#slide-bg-color').value = bg;
    }
    return;
  }
  def.style.display = 'none';
  er.style.display = '';
  let html = `<h4 style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">${el.type.toUpperCase()}</h4>`;
  html += `<div class="prop-row"><label>X</label><input type="number" data-p="x" value="${Math.round(el.x)}"></div>`;
  html += `<div class="prop-row"><label>Y</label><input type="number" data-p="y" value="${Math.round(el.y)}"></div>`;
  if(el.w != null){
    html += `<div class="prop-row"><label>W</label><input type="number" data-p="w" value="${Math.round(el.w)}"></div>`;
    html += `<div class="prop-row"><label>H</label><input type="number" data-p="h" value="${Math.round(el.h)}"></div>`;
  }
  html += `<div class="prop-row"><label>Rotate</label><input type="range" min="-180" max="180" data-p="rot" value="${el.rot||0}"><span style="color:var(--muted);font-size:11px;min-width:30px;text-align:right">${el.rot||0}°</span></div>`;
  html += `<div class="prop-row"><label>Opacity</label><input type="range" min="0" max="1" step="0.05" data-p="opacity" value="${el.opacity}"></div>`;

  if(el.type === 'text'){
    html += `<div class="prop-row"><label>Text</label><textarea data-p="text" style="min-height:60px">${escapeHtml(el.text||'')}</textarea></div>`;
    html += `<div class="prop-row"><label>Font</label><select data-p="fontFamily">${FONTS.map(f=>`<option ${el.fontFamily===f?'selected':''}>${f}</option>`).join('')}</select></div>`;
    html += `<div class="prop-row"><label>Size</label><input type="number" data-p="fontSize" value="${el.fontSize||40}"></div>`;
    html += `<div class="prop-row"><label>Weight</label><select data-p="fontWeight">${[300,400,500,600,700,800,900].map(w=>`<option ${(el.fontWeight||600)==w?'selected':''}>${w}</option>`).join('')}</select></div>`;
    html += `<div class="prop-row"><label>Color</label><input type="color" data-p="fill" value="${el.fill||'#1a1a2e'}"></div>`;
    html += `<div class="prop-row"><label>Align</label><select data-p="align">
      <option value="start" ${el.align==='start'||!el.align?'selected':''}>Left</option>
      <option value="middle" ${el.align==='middle'?'selected':''}>Center</option>
      <option value="end" ${el.align==='end'?'selected':''}>Right</option>
    </select></div>`;
    html += `<div class="prop-row"><label>Style</label>
      <button class="btn-block" data-tog="italic" style="background:${el.italic?'#7c3aed':'#22223a'};padding:6px;color:#fff;border-radius:6px;border:none;cursor:pointer">𝐼</button>
      <button class="btn-block" data-tog="underline" style="background:${el.underline?'#7c3aed':'#22223a'};padding:6px;color:#fff;border-radius:6px;border:none;cursor:pointer">U̲</button>
    </div>`;
    html += `<div class="prop-row"><label>Spacing</label><input type="number" data-p="letterSpacing" value="${el.letterSpacing||0}"></div>`;
  } else if(['rect','circle','triangle','star','line','arrow'].includes(el.type)){
    html += `<div class="prop-row"><label>Fill</label><input type="color" data-p="fill" value="${el.fill||'#7c3aed'}"></div>`;
    html += `<div class="prop-row"><label>Stroke</label><input type="color" data-p="stroke" value="${el.stroke||'#000000'}"></div>`;
    html += `<div class="prop-row"><label>Stroke W</label><input type="number" data-p="strokeW" value="${el.strokeW||0}"></div>`;
    if(el.type === 'rect') html += `<div class="prop-row"><label>Corner</label><input type="number" data-p="rx" value="${el.rx||0}"></div>`;
  }

  html += `<div style="display:flex;gap:5px;margin-top:10px">
    <button class="btn-block" id="el-front" style="flex:1;background:#22223a;color:#fff;padding:7px;border-radius:6px;border:none;cursor:pointer;font-size:12px">⤴ Front</button>
    <button class="btn-block" id="el-back"  style="flex:1;background:#22223a;color:#fff;padding:7px;border-radius:6px;border:none;cursor:pointer;font-size:12px">⤵ Back</button>
  </div>
  <div style="display:flex;gap:5px;margin-top:5px">
    <button class="btn-block" id="el-dup"  style="flex:1;background:#22223a;color:#fff;padding:7px;border-radius:6px;border:none;cursor:pointer;font-size:12px">📋 Dup</button>
    <button class="btn-block" id="el-del"  style="flex:1;background:#22223a;color:#f87171;padding:7px;border-radius:6px;border:none;cursor:pointer;font-size:12px">🗑 Delete</button>
  </div>`;
  er.innerHTML = html;
  er.querySelectorAll('[data-p]').forEach(input => {
    input.addEventListener('input', () => {
      const k = input.dataset.p;
      let v = input.value;
      if(input.type === 'number' || input.type === 'range') v = parseFloat(v);
      el[k] = v;
      renderStage();
      renderThumb(state.current);
    });
    input.addEventListener('change', () => snapshot());
  });
  er.querySelectorAll('[data-tog]').forEach(b => {
    b.addEventListener('click', () => { el[b.dataset.tog] = !el[b.dataset.tog]; snapshot(); renderStage(); renderProps(); });
  });
  er.querySelector('#el-front')?.addEventListener('click', () => {
    const s = currentSlide(); const i = s.elements.indexOf(el);
    if(i >= 0){ s.elements.splice(i,1); s.elements.push(el); snapshot(); renderStage(); }
  });
  er.querySelector('#el-back')?.addEventListener('click', () => {
    const s = currentSlide(); const i = s.elements.indexOf(el);
    if(i >= 0){ s.elements.splice(i,1); s.elements.unshift(el); snapshot(); renderStage(); }
  });
  er.querySelector('#el-dup')?.addEventListener('click', duplicateCurrentEl);
  er.querySelector('#el-del')?.addEventListener('click', deleteCurrentEl);
}

// ============ TEMPLATE / THEME PANELS ============
function renderTemplatesPanel(){
  const wrap = $('#tpl-grid');
  wrap.innerHTML = '';
  TEMPLATE_ORDER.forEach(id => {
    const t = document.createElement('div');
    t.className = 'tpl-card';
    const themeObj = theme();
    applyBgToCanvas(t, themeObj.bg);
    t.textContent = id.replace(/-/g,' ');
    t.style.color = themeObj.ink;
    t.addEventListener('click', () => {
      // Replace current slide's elements with this template
      const s = currentSlide();
      s.elements = TEMPLATES[id](themeObj).map(e => ({ ...e, id: state.nextId++ }));
      snapshot();
      renderStage();
      renderThumb(state.current);
    });
    wrap.appendChild(t);
  });
}
function renderThemes(){
  const wrap = $('#theme-grid');
  wrap.innerHTML = '';
  THEMES.forEach(t => {
    const c = document.createElement('div');
    c.className = 'theme-card' + (t.id === state.theme ? ' active' : '');
    applyBgToCanvas(c, t.bg);
    c.style.color = t.ink;
    c.textContent = t.name;
    c.addEventListener('click', () => {
      state.theme = t.id;
      // Re-recolor existing elements that use theme tokens? Keep it simple: just re-render.
      snapshot();
      renderAll();
    });
    wrap.appendChild(c);
  });
  const fontWrap = $('#font-list');
  fontWrap.innerHTML = '';
  FONTS.forEach(f => {
    const b = document.createElement('button');
    b.className = 'btn-block';
    b.style.fontFamily = f + ', sans-serif';
    b.textContent = f;
    b.addEventListener('click', () => {
      // Replace all text elements' fontFamily on this slide
      currentSlide().elements.filter(e => e.type === 'text').forEach(e => e.fontFamily = f);
      snapshot();
      renderStage();
    });
    fontWrap.appendChild(b);
  });
}

// ============ ELEMENTS / TEXT / SHAPES ============
function renderShapesGrid(){
  const SHAPES = [
    {l:'▭', a:()=>addElement({type:'rect', w:300, h:200, fill:theme().accent, rx:8})},
    {l:'▢', a:()=>addElement({type:'rect', w:300, h:200, fill:'#10b981', rx:40})},
    {l:'○', a:()=>addElement({type:'circle', w:280, h:280, fill:'#ec4899'})},
    {l:'△', a:()=>addElement({type:'triangle', w:280, h:280, fill:'#06b6d4'})},
    {l:'★', a:()=>addElement({type:'star', w:280, h:280, fill:'#facc15'})},
    {l:'━', a:()=>addElement({type:'line', w:400, h:6, fill:'#1a1a2e', strokeW:6})},
    {l:'→', a:()=>addElement({type:'arrow', w:400, h:40, fill:theme().accent, strokeW:6})},
    {l:'◆', a:()=>addElement({type:'rect', w:280, h:280, fill:'#7c3aed', rx:0, rot:45})},
    {l:'▬', a:()=>addElement({type:'rect', w:400, h:80, fill:'#ef4444', rx:40})}
  ];
  const wrap = $('#shape-grid');
  wrap.innerHTML = '';
  SHAPES.forEach(s => {
    const t = document.createElement('div');
    t.className = 'element-tile';
    t.textContent = s.l;
    t.addEventListener('click', s.a);
    wrap.appendChild(t);
  });
  const ICONS = ['⭐','❤️','💡','🚀','🎯','🔥','⚡','✨','💎','🏆','🎁','📌','📊','🎨','🎬','📷','🌟','☀️','🌙','📈'];
  const iw = $('#icon-grid');
  iw.innerHTML = '';
  ICONS.forEach(em => {
    const t = document.createElement('div');
    t.className = 'element-tile';
    t.textContent = em;
    t.addEventListener('click', () => addElement({type:'emoji', text:em, w:160, h:160}));
    iw.appendChild(t);
  });
}

// Text quick-adds
$('#text-add').addEventListener('click', () => addElement({type:'text', text:'Type your text', w:600, h:80, fontSize:48, fontWeight:600, fill:theme().ink}));
$('#text-h1').addEventListener('click', () => addElement({type:'text', text:'Heading', w:1200, h:160, fontSize:120, fontWeight:900, fill:theme().ink, fontFamily:theme().font}));
$('#text-h2').addEventListener('click', () => addElement({type:'text', text:'Subheading', w:1200, h:100, fontSize:60, fontWeight:700, fill:theme().sub}));
$('#text-body').addEventListener('click', () => addElement({type:'text', text:'Body text. Click to edit.', w:1200, h:60, fontSize:32, fontWeight:400, fill:theme().sub}));
$('#text-bullet').addEventListener('click', () => addElement({type:'text', text:'• First point\n• Second point\n• Third point', w:1200, h:240, fontSize:36, fontWeight:500, fill:theme().ink}));

// ============ UPLOADS ============
$('#pp-upload').addEventListener('change', e => {
  for(const f of e.target.files){
    const r = new FileReader();
    r.onload = ev => {
      const dataUrl = ev.target.result;
      // Add to uploads grid
      const grid = $('#uploads-grid');
      const tile = document.createElement('div');
      tile.className = 'element-tile';
      tile.style.background = `url(${dataUrl}) center/cover`;
      tile.addEventListener('click', () => {
        const img = new Image();
        img.onload = () => {
          const max = 800;
          const k = Math.min(max/img.width, max/img.height, 1);
          addElement({type:'image', src:dataUrl, w:img.width*k, h:img.height*k});
        };
        img.src = dataUrl;
      });
      grid.appendChild(tile);
    };
    r.readAsDataURL(f);
  }
  e.target.value = '';
});

// ============ BACKGROUND ============
function renderBackgroundPanel(){
  const solids = ['#ffffff','#fafaff','#fde68a','#fda4af','#a78bfa','#7c3aed','#1a1a2e','#0f172a','#fb7185','#facc15','#10b981','#06b6d4','#3b82f6','#ec4899'];
  const wrap = $('#bg-solid-grid');
  wrap.innerHTML = '';
  solids.forEach(c => {
    const sw = document.createElement('div');
    sw.className = 'color-sw';
    sw.style.background = c;
    sw.addEventListener('click', () => { currentSlide().bg = c; snapshot(); renderStage(); renderThumb(state.current); });
    wrap.appendChild(sw);
  });
  const grads = [
    'linear-gradient(135deg,#7c3aed,#ec4899)','linear-gradient(135deg,#06b6d4,#3b82f6)',
    'linear-gradient(135deg,#f59e0b,#ef4444)','linear-gradient(135deg,#10b981,#06b6d4)',
    'linear-gradient(135deg,#facc15,#fb7185)','linear-gradient(135deg,#1a1a2e,#7c3aed)',
    'linear-gradient(180deg,#fda4af,#a78bfa)','linear-gradient(135deg,#fde68a,#fda4af)',
    'linear-gradient(45deg,#22d3ee,#a3e635)'
  ];
  const gw = $('#bg-grad-grid');
  gw.innerHTML = '';
  grads.forEach(g => {
    const t = document.createElement('div');
    t.className = 'element-tile';
    t.style.background = g;
    t.style.fontSize = '0';
    t.addEventListener('click', () => { currentSlide().bg = g; snapshot(); renderStage(); renderThumb(state.current); });
    gw.appendChild(t);
  });
}
$('#bg-color-picker').addEventListener('input', e => {
  currentSlide().bg = e.target.value; renderStage(); renderThumb(state.current);
});
$('#bg-color-picker').addEventListener('change', () => snapshot());
$('#bg-apply-all').addEventListener('click', () => {
  const bg = currentSlide().bg;
  state.slides.forEach(s => s.bg = bg);
  snapshot();
  renderThumbList();
});

// ============ TRANSITIONS ============
const TRANSITIONS = ['none','fade','slide','wipe','zoom','blur','flip','dissolve'];
function renderTransitionGrid(){
  const wrap = $('#trans-grid');
  wrap.innerHTML = '';
  TRANSITIONS.forEach(t => {
    const tile = document.createElement('div');
    tile.className = 'transition-tile' + (currentSlide()?.transition === t ? ' active' : '');
    tile.dataset.t = t;
    tile.textContent = t;
    tile.addEventListener('click', () => {
      currentSlide().transition = t;
      $$('.transition-tile').forEach(x => x.classList.remove('active'));
      tile.classList.add('active');
      snapshot();
    });
    wrap.appendChild(tile);
  });
}
$('#trans-duration').addEventListener('input', e => {
  $('#trans-duration-val').textContent = e.target.value;
  if(currentSlide()) currentSlide().transitionMs = parseInt(e.target.value);
});
$('#trans-apply-all').addEventListener('click', () => {
  const t = currentSlide().transition;
  const ms = currentSlide().transitionMs;
  state.slides.forEach(s => { s.transition = t; s.transitionMs = ms; });
  snapshot();
});

// ============ CHARTS ============
$$('[data-chart]').forEach(b => {
  b.addEventListener('click', () => {
    addElement({type:'chart', chartType:b.dataset.chart, w:1200, h:600, x:360, y:240, data:[40,70,55,90,65,80], labels:['Jan','Feb','Mar','Apr','May','Jun']});
  });
});

// ============ TABS ============
$$('.pp-icon-btn').forEach(b => {
  b.addEventListener('click', () => {
    $$('.pp-icon-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const tab = b.dataset.tab;
    $$('.panel-pane').forEach(p => p.style.display = p.dataset.pane === tab ? 'flex' : 'none');
  });
});

// ============ SLIDE OPERATIONS ============
$('#add-slide-btn').addEventListener('click', () => {
  state.slides.push(newSlide());
  state.current = state.slides.length - 1;
  state.selectedId = null;
  snapshot();
  renderAll();
});
$('#duplicate-slide').addEventListener('click', () => {
  const copy = JSON.parse(JSON.stringify(currentSlide()));
  copy.id = state.nextId++;
  copy.elements.forEach(e => e.id = state.nextId++);
  state.slides.splice(state.current+1, 0, copy);
  state.current++;
  snapshot();
  renderAll();
});
$('#delete-slide').addEventListener('click', () => {
  if(state.slides.length <= 1) return alert('Cannot delete the only slide.');
  state.slides.splice(state.current, 1);
  if(state.current >= state.slides.length) state.current = state.slides.length - 1;
  snapshot();
  renderAll();
});
$('#slide-layout').addEventListener('change', e => {
  // Apply a layout template that preserves the bg
  const layout = e.target.value;
  if(layout === 'freeform') return;
  const mapping = {
    title: 'title-center', bullets: 'bullets', quote: 'quote',
    image: 'image-text', twocol: 'two-column', closing: 'closing'
  };
  const tplId = mapping[layout];
  if(!tplId) return;
  const themeObj = theme();
  const bg = currentSlide().bg;
  currentSlide().elements = TEMPLATES[tplId](themeObj).map(el => ({ ...el, id: state.nextId++ }));
  currentSlide().bg = bg;
  snapshot();
  renderStage();
  renderThumb(state.current);
});
$('#slide-bg-color').addEventListener('input', e => {
  currentSlide().bg = e.target.value; renderStage(); renderThumb(state.current);
});
$('#slide-bg-color').addEventListener('change', () => snapshot());
$('#speaker-notes').addEventListener('input', e => {
  if(currentSlide()) currentSlide().notes = e.target.value;
});

// ============ PRESENT MODE ============
let presentIdx = 0;
function enterPresent(){
  presentIdx = state.current;
  renderPresentSlide();
  $('#present-mode').classList.add('show');
  document.documentElement.requestFullscreen?.().catch(() => {});
}
function exitPresent(){
  $('#present-mode').classList.remove('show');
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
}
function renderPresentSlide(){
  const s = state.slides[presentIdx];
  const target = $('#present-slide');
  applyBgToCanvas(target, slideBackground(s));
  // Build an inline SVG snapshot
  const html = `<svg xmlns="${NS}" viewBox="0 0 ${SLIDE_W} ${SLIDE_H}" style="width:100%;height:100%">${buildExportElements(s)}</svg>`;
  target.innerHTML = html;
  $('#present-counter').textContent = (presentIdx+1) + ' / ' + state.slides.length;
  // Apply transition
  const trans = s.transition || 'fade';
  const ms = s.transitionMs || 500;
  const anims = {
    fade:    [{opacity:0},{opacity:1}],
    slide:   [{transform:'translateX(100%)'},{transform:'translateX(0)'}],
    wipe:    [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],
    zoom:    [{transform:'scale(0.7)',opacity:0},{transform:'scale(1)',opacity:1}],
    blur:    [{filter:'blur(20px)',opacity:0},{filter:'blur(0)',opacity:1}],
    flip:    [{transform:'rotateY(90deg)',opacity:0},{transform:'rotateY(0)',opacity:1}],
    dissolve:[{opacity:0,filter:'brightness(2)'},{opacity:1,filter:'brightness(1)'}]
  };
  if(trans !== 'none' && anims[trans]){
    target.animate(anims[trans], {duration: ms, easing:'ease-out'});
  }
}
function presentNext(){ if(presentIdx < state.slides.length-1){ presentIdx++; renderPresentSlide(); } }
function presentPrev(){ if(presentIdx > 0){ presentIdx--; renderPresentSlide(); } }
$('#btn-present').addEventListener('click', enterPresent);
$('#p-next').addEventListener('click', presentNext);
$('#p-prev').addEventListener('click', presentPrev);
$('#p-first').addEventListener('click', () => { presentIdx = 0; renderPresentSlide(); });
$('#p-last').addEventListener('click', () => { presentIdx = state.slides.length-1; renderPresentSlide(); });
$('#p-exit').addEventListener('click', exitPresent);
$('#p-fullscreen').addEventListener('click', () => {
  if(document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
});

window.addEventListener('keydown', e => {
  if($('#present-mode').classList.contains('show')){
    if(e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown'){ presentNext(); e.preventDefault(); }
    if(e.key === 'ArrowLeft' || e.key === 'PageUp'){ presentPrev(); e.preventDefault(); }
    if(e.key === 'Escape'){ exitPresent(); e.preventDefault(); }
    if(e.key === 'Home'){ presentIdx = 0; renderPresentSlide(); e.preventDefault(); }
    if(e.key === 'End'){ presentIdx = state.slides.length-1; renderPresentSlide(); e.preventDefault(); }
    return;
  }
  if(['INPUT','TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable) return;
  if(e.key === 'F5'){ enterPresent(); e.preventDefault(); return; }
  if((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey){ undo(); e.preventDefault(); return; }
  if((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))){ redo(); e.preventDefault(); return; }
  const el = currentEl();
  if(el){
    if(e.key === 'Delete'){ deleteCurrentEl(); e.preventDefault(); return; }
    if(e.key === 'Backspace' && el.type !== 'text'){ deleteCurrentEl(); e.preventDefault(); return; }
    if(e.key === 'Backspace' && el.type === 'text'){ beginTextEdit(el); e.preventDefault(); return; }
    if(e.key === 'Enter' && el.type === 'text'){ beginTextEdit(el); e.preventDefault(); return; }
    if((e.ctrlKey || e.metaKey) && e.key === 'd'){ duplicateCurrentEl(); e.preventDefault(); return; }
    const d = e.shiftKey ? 20 : 4;
    if(e.key === 'ArrowLeft'){ el.x -= d; renderStage(); e.preventDefault(); }
    if(e.key === 'ArrowRight'){ el.x += d; renderStage(); e.preventDefault(); }
    if(e.key === 'ArrowUp'){ el.y -= d; renderStage(); e.preventDefault(); }
    if(e.key === 'ArrowDown'){ el.y += d; renderStage(); e.preventDefault(); }
  } else {
    // No selection: arrows go between slides
    if(e.key === 'ArrowRight' || e.key === 'PageDown'){
      if(state.current < state.slides.length-1){ state.current++; renderAll(); e.preventDefault(); }
    }
    if(e.key === 'ArrowLeft' || e.key === 'PageUp'){
      if(state.current > 0){ state.current--; renderAll(); e.preventDefault(); }
    }
  }
});

// ============ EXPORT ============
$('#btn-export').addEventListener('click', () => {
  showDialog(`<h3 style="margin-bottom:14px">Export presentation</h3>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button class="btn-block primary" data-fmt="pdf">📄 PDF — Print-ready</button>
      <button class="btn-block" data-fmt="html">🌐 HTML — Standalone slideshow with arrow keys</button>
      <button class="btn-block" data-fmt="png-all">🖼️ All slides as PNGs (zipped not — just downloads each)</button>
      <button class="btn-block" data-fmt="png-current">🖼️ Current slide as PNG</button>
      <button class="btn-block" data-fmt="json">💾 Brody file (.json)</button>
    </div>`, dlg => {
    dlg.querySelectorAll('[data-fmt]').forEach(b => b.addEventListener('click', () => { exportDeck(b.dataset.fmt); closeDialog(); }));
  });
});

async function exportDeck(fmt){
  if(fmt === 'json'){
    const data = JSON.stringify({slides: state.slides, theme: state.theme}, null, 2);
    downloadFile('presentation.brody.json', data, 'application/json');
    return;
  }
  if(fmt === 'png-current'){
    const blob = await slideToPng(state.current);
    if(blob){
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `slide-${state.current+1}.png`;
      document.body.appendChild(a); a.click(); a.remove();
    }
    return;
  }
  if(fmt === 'png-all'){
    for(let i = 0; i < state.slides.length; i++){
      const blob = await slideToPng(i);
      if(blob){
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `slide-${i+1}.png`;
        document.body.appendChild(a); a.click(); a.remove();
        await new Promise(r => setTimeout(r, 200));
      }
    }
    return;
  }
  if(fmt === 'html'){
    const html = buildHtmlPresentation();
    downloadFile(($('#doc-title').value || 'presentation') + '.html', html, 'text/html');
    return;
  }
  if(fmt === 'pdf'){
    // Open a print-friendly window with all slides; user prints to PDF.
    const html = buildPrintableHtml();
    const w = window.open('', '_blank');
    if(!w){ alert('Pop-up blocked. Allow pop-ups and try again.'); return; }
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 500);
  }
}

async function slideToPng(idx){
  const s = state.slides[idx];
  const bg = slideBackground(s);
  const elementsXml = buildExportElements(s);
  const bgXml = (typeof bg === 'string' && bg.startsWith('linear-gradient'))
    ? buildGradientBg(bg)
    : `<rect width="${SLIDE_W}" height="${SLIDE_H}" fill="${bg || '#ffffff'}"/>`;
  const xml = `<svg xmlns="${NS}" xmlns:xlink="http://www.w3.org/1999/xlink" width="${SLIDE_W}" height="${SLIDE_H}" viewBox="0 0 ${SLIDE_W} ${SLIDE_H}">${bgXml}${elementsXml}</svg>`;
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = SLIDE_W; c.height = SLIDE_H;
      c.getContext('2d').drawImage(img, 0, 0);
      c.toBlob(resolve, 'image/png');
    };
    img.onerror = () => resolve(null);
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(xml)));
  });
}

function buildGradientBg(css){
  // Parse a simple "linear-gradient(angle, c1, c2)" form
  const inside = css.replace(/^linear-gradient\(/,'').replace(/\)$/,'');
  const parts = []; let depth = 0, buf = '';
  for(const ch of inside){
    if(ch === '(') depth++; if(ch === ')') depth--;
    if(ch === ',' && depth === 0){ parts.push(buf.trim()); buf=''; } else buf += ch;
  }
  if(buf.trim()) parts.push(buf.trim());
  let angle = 180;
  if(/^-?\d+(\.\d+)?deg$/i.test(parts[0])){ angle = parseFloat(parts[0]); parts.shift(); }
  const colors = parts.map(p => p.split(/\s+/)[0]);
  const rad = (angle - 90) * Math.PI / 180;
  const x2 = (0.5 + Math.cos(rad)*0.5).toFixed(3);
  const y2 = (0.5 + Math.sin(rad)*0.5).toFixed(3);
  const x1 = (0.5 - Math.cos(rad)*0.5).toFixed(3);
  const y1 = (0.5 - Math.sin(rad)*0.5).toFixed(3);
  const stops = colors.map((c,i)=>`<stop offset="${(i/(colors.length-1||1))*100}%" stop-color="${c}"/>`).join('');
  return `<defs><linearGradient id="bggrad" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient></defs><rect width="${SLIDE_W}" height="${SLIDE_H}" fill="url(#bggrad)"/>`;
}

function buildExportElements(slide){
  // Reuse renderer but serialise to XML
  const tmpSvg = document.createElementNS(NS, 'svg');
  for(const el of slide.elements){
    const n = renderElement(el);
    if(n){
      // Strip cursor/handles
      n.style.cursor = '';
      tmpSvg.appendChild(n);
    }
  }
  return new XMLSerializer().serializeToString(tmpSvg).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
}

function buildHtmlPresentation(){
  const title = $('#doc-title').value || 'Presentation';
  const slidesHtml = state.slides.map((s,i) => {
    const bg = slideBackground(s);
    const isGrad = typeof bg === 'string' && bg.startsWith('linear-gradient');
    const style = isGrad ? `background:${bg}` : `background:${bg||'#ffffff'}`;
    return `<section class="slide" data-i="${i}" style="${style}"><svg xmlns="${NS}" viewBox="0 0 ${SLIDE_W} ${SLIDE_H}" preserveAspectRatio="xMidYMid meet">${buildExportElements(s)}</svg></section>`;
  }).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#000;font-family:Inter,sans-serif;overflow:hidden}
.slide{position:absolute;inset:0;display:none;align-items:center;justify-content:center}
.slide.active{display:flex}
.slide svg{width:100vw;height:100vh;max-width:100vw;max-height:100vh}
.controls{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.5);padding:8px;border-radius:10px;display:flex;gap:6px;opacity:0.4;transition:opacity .2s;z-index:10}
.controls:hover{opacity:1}
.controls button{background:transparent;border:none;color:#fff;padding:6px 10px;font:inherit;cursor:pointer;border-radius:6px}
.controls button:hover{background:rgba(255,255,255,.15)}
.counter{position:fixed;top:14px;right:20px;color:rgba(255,255,255,.5);font-family:monospace;font-size:13px;z-index:10}
</style></head><body>
${slidesHtml}
<div class="counter" id="ct"></div>
<div class="controls">
<button id="b-prev">←</button>
<button id="b-next">→</button>
<button id="b-fs">⛶</button>
</div>
<script>
const slides=document.querySelectorAll('.slide');let i=0;
function go(n){slides[i].classList.remove('active');i=Math.max(0,Math.min(slides.length-1,n));slides[i].classList.add('active');document.getElementById('ct').textContent=(i+1)+' / '+slides.length;}
go(0);
document.addEventListener('keydown',e=>{
if(e.key==='ArrowRight'||e.key===' '||e.key==='PageDown')go(i+1);
if(e.key==='ArrowLeft'||e.key==='PageUp')go(i-1);
if(e.key==='Home')go(0);
if(e.key==='End')go(slides.length-1);
if(e.key==='Escape'&&document.fullscreenElement)document.exitFullscreen();
});
document.getElementById('b-next').onclick=()=>go(i+1);
document.getElementById('b-prev').onclick=()=>go(i-1);
document.getElementById('b-fs').onclick=()=>document.documentElement.requestFullscreen();
<\/script></body></html>`;
}

function buildPrintableHtml(){
  const slidesHtml = state.slides.map((s) => {
    const bg = slideBackground(s);
    const isGrad = typeof bg === 'string' && bg.startsWith('linear-gradient');
    const style = isGrad ? `background:${bg}` : `background:${bg||'#ffffff'}`;
    return `<section class="page" style="${style}"><svg xmlns="${NS}" viewBox="0 0 ${SLIDE_W} ${SLIDE_H}" preserveAspectRatio="xMidYMid meet">${buildExportElements(s)}</svg></section>`;
  }).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Presentation</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#fff;font-family:Inter,sans-serif}
.page{width:100vw;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;page-break-after:always;overflow:hidden}
.page svg{width:100%;height:100%}
@media print{
  @page{size:landscape;margin:0}
  .page{width:100%;height:100vh;page-break-after:always}
}
</style></head><body>${slidesHtml}</body></html>`;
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

// ============ UTILS ============
function escapeHtml(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);

// ============ INIT ============
function renderAll(){
  renderTemplatesPanel();
  renderThemes();
  renderBackgroundPanel();
  renderTransitionGrid();
  renderThumbList();
  renderStage();
  renderProps();
  $('#speaker-notes').value = currentSlide()?.notes || '';
  applyZoom();
}

renderShapesGrid();

// Seed initial deck with a polished starter
state.slides = [
  newSlide('freeform', state.theme, { elements: TEMPLATES['title-cover'](theme()).map(e => ({...e, id: state.nextId++})) }),
  newSlide('freeform', state.theme, { elements: TEMPLATES['agenda'](theme()).map(e => ({...e, id: state.nextId++})) }),
  newSlide('freeform', state.theme, { elements: TEMPLATES['bullets'](theme()).map(e => ({...e, id: state.nextId++})) }),
  newSlide('freeform', state.theme, { elements: TEMPLATES['stats'](theme()).map(e => ({...e, id: state.nextId++})) }),
  newSlide('freeform', state.theme, { elements: TEMPLATES['closing'](theme()).map(e => ({...e, id: state.nextId++})) })
];
state.current = 0;
snapshot();
renderAll();

// ============ AUTOSAVE / RESTORE ============
if(window.Brody && window.Brody.autosave){
  Brody.autosave({
    editor: 'presentation',
    getState: () => ({
      slides: state.slides,
      current: state.current,
      theme: state.theme,
      nextId: state.nextId
    }),
    onRestore: (saved) => {
      if(!saved || !saved.state) return;
      const s = saved.state;
      if(!Array.isArray(s.slides) || s.slides.length === 0) return;
      state.slides = s.slides;
      state.current = Math.min(s.current || 0, s.slides.length - 1);
      state.theme = s.theme || state.theme;
      state.nextId = s.nextId || 1;
      state.selectedId = null;
      renderAll();
      if(saved.title) $('#doc-title').value = saved.title;
    },
    getTitle: () => $('#doc-title').value || 'My presentation'
  });
}

})();
