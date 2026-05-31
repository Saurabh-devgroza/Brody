// Brody Photo Editor — Canva-class layered editor
(()=>{
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
const NS = 'http://www.w3.org/2000/svg';

// ============ STATE ============
const state = {
  image: null,             // HTMLImageElement (base photo)
  imageSrc: null,          // data URL
  imageRotation: 0,        // 0/90/180/270
  imageFlipH: false,
  imageFlipV: false,
  paperW: 800,
  paperH: 600,
  adj: {
    brightness:100, contrast:100, saturate:100, 'hue-rotate':0,
    warmth:0, tint:0, sharpness:0, blur:0, sepia:0, grayscale:0, invert:0
  },
  effects: new Set(),      // 'vignette', 'duotone-purple', etc.
  layers: [],              // overlay layers (text, sticker, shape)
  nextId: 1,
  selectedId: null,
  history: [],
  hi: -1
};

const canvas = $('#pe-canvas');
const ctx = canvas.getContext('2d');
const svg = $('#pe-svg');
const paper = $('#pe-paper');

// ============ HISTORY ============
function snapshot(){
  const s = JSON.stringify({
    imageSrc: state.imageSrc,
    imageRotation: state.imageRotation,
    imageFlipH: state.imageFlipH,
    imageFlipV: state.imageFlipV,
    paperW: state.paperW, paperH: state.paperH,
    adj: state.adj,
    effects: [...state.effects],
    layers: state.layers
  });
  state.history = state.history.slice(0, state.hi+1);
  state.history.push(s);
  state.hi = state.history.length - 1;
  if(state.history.length > 40){ state.history.shift(); state.hi--; }
}
function restore(snap){
  const s = JSON.parse(snap);
  state.imageRotation = s.imageRotation; state.imageFlipH = s.imageFlipH; state.imageFlipV = s.imageFlipV;
  state.paperW = s.paperW; state.paperH = s.paperH;
  state.adj = s.adj;
  state.effects = new Set(s.effects);
  state.layers = s.layers;
  setPaperSize(state.paperW, state.paperH);
  if(s.imageSrc && s.imageSrc !== state.imageSrc){
    loadImage(s.imageSrc, false);
  } else {
    drawImage(); renderLayers(); renderProps();
  }
}
function undo(){ if(state.hi > 0){ state.hi--; restore(state.history[state.hi]); } }
function redo(){ if(state.hi < state.history.length-1){ state.hi++; restore(state.history[state.hi]); } }

// ============ PAPER & CANVAS ============
function setPaperSize(w, h){
  state.paperW = w; state.paperH = h;
  paper.style.width = w + 'px';
  paper.style.height = h + 'px';
  canvas.width = w; canvas.height = h;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
}

// ============ LOAD IMAGE ============
function loadImage(src, takeSnapshot=true){
  const img = new Image();
  img.onload = () => {
    state.image = img;
    state.imageSrc = src;
    // Auto-fit paper to image aspect (max 1200 on the longest side)
    const max = 1200;
    const ratio = img.width / img.height;
    let w, h;
    if(img.width >= img.height){ w = Math.min(max, img.width); h = Math.round(w / ratio); }
    else { h = Math.min(max, img.height); w = Math.round(h * ratio); }
    setPaperSize(w, h);
    state.imageRotation = 0; state.imageFlipH = state.imageFlipV = false;
    $('#pe-empty').style.display = 'none';
    drawImage();
    if(takeSnapshot) snapshot();
    fitView();
  };
  img.onerror = () => alert('Could not load that image.');
  img.src = src;
}

function fitView(){
  // Scale paper down if it's bigger than the viewport
  const wrap = $('#pe-canvas-wrap');
  const aw = wrap.clientWidth - 60;
  const ah = wrap.clientHeight - 60;
  const k = Math.min(aw / state.paperW, ah / state.paperH, 1);
  paper.style.transform = `scale(${k})`;
}

// ============ DRAW THE IMAGE WITH ADJUSTMENTS + EFFECTS ============
function drawImage(){
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if(!state.image){
    ctx.fillStyle = '#11111d';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    return;
  }

  // Build CSS filter string from adjustments
  const a = state.adj;
  const filter = [
    `brightness(${a.brightness}%)`,
    `contrast(${a.contrast}%)`,
    `saturate(${a.saturate}%)`,
    `hue-rotate(${a['hue-rotate']}deg)`,
    `blur(${a.blur}px)`,
    `sepia(${a.sepia}%)`,
    `grayscale(${a.grayscale}%)`,
    `invert(${a.invert}%)`
  ].join(' ');
  ctx.filter = filter;

  // Compute rotated/flipped placement
  const rot = state.imageRotation;
  const w = (rot % 180 === 0) ? state.image.width  : state.image.height;
  const h = (rot % 180 === 0) ? state.image.height : state.image.width;
  // Cover-fit the image into the paper
  const scale = Math.max(canvas.width / w, canvas.height / h);
  const drawW = w * scale, drawH = h * scale;
  const x = (canvas.width - drawW) / 2;
  const y = (canvas.height - drawH) / 2;

  ctx.translate(canvas.width/2, canvas.height/2);
  ctx.rotate(rot * Math.PI / 180);
  ctx.scale(state.imageFlipH ? -1 : 1, state.imageFlipV ? -1 : 1);
  ctx.drawImage(state.image,
    -state.image.width*scale/2, -state.image.height*scale/2,
    state.image.width*scale, state.image.height*scale);
  ctx.restore();

  // Warmth & tint (color overlay)
  if(a.warmth !== 0 || a.tint !== 0){
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    // Warm = orange, Cool = blue
    if(a.warmth > 0)      ctx.fillStyle = `rgba(255,165,80,${Math.abs(a.warmth)/100})`;
    else if(a.warmth < 0) ctx.fillStyle = `rgba(80,150,255,${Math.abs(a.warmth)/100})`;
    if(a.warmth !== 0) ctx.fillRect(0,0,canvas.width,canvas.height);
    if(a.tint > 0)      ctx.fillStyle = `rgba(220,80,200,${Math.abs(a.tint)/100})`;
    else if(a.tint < 0) ctx.fillStyle = `rgba(120,220,120,${Math.abs(a.tint)/100})`;
    if(a.tint !== 0) ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.restore();
  }

  // Sharpness — basic high-pass effect via globalCompositeOperation
  // For simplicity, only apply when > 0 by overlaying a sharpened pass
  if(a.sharpness > 0){
    try {
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const out = sharpenImageData(img, a.sharpness/100);
      ctx.putImageData(out, 0, 0);
    } catch(e){ /* ignore CORS */ }
  }

  // Effects layered on top
  for(const fx of state.effects){
    applyEffect(fx);
  }
}

function applyEffect(fx){
  ctx.save();
  if(fx === 'vignette'){
    const grad = ctx.createRadialGradient(
      canvas.width/2, canvas.height/2, Math.min(canvas.width,canvas.height)*0.3,
      canvas.width/2, canvas.height/2, Math.max(canvas.width,canvas.height)*0.75
    );
    grad.addColorStop(0,'rgba(0,0,0,0)');
    grad.addColorStop(1,'rgba(0,0,0,0.65)');
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,canvas.width,canvas.height);
  } else if(fx === 'gradient-overlay'){
    const g = ctx.createLinearGradient(0,0,canvas.width,canvas.height);
    g.addColorStop(0,'rgba(124,58,237,0.45)');
    g.addColorStop(1,'rgba(236,72,153,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0,0,canvas.width,canvas.height);
  } else if(fx === 'dark-fade'){
    const g = ctx.createLinearGradient(0,0,0,canvas.height);
    g.addColorStop(0,'rgba(0,0,0,0)');
    g.addColorStop(1,'rgba(0,0,0,0.7)');
    ctx.fillStyle = g;
    ctx.fillRect(0,0,canvas.width,canvas.height);
  } else if(fx === 'light-leak'){
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(canvas.width*0.85, canvas.height*0.15, 50, canvas.width*0.85, canvas.height*0.15, canvas.width*0.6);
    g.addColorStop(0,'rgba(255,200,100,0.65)');
    g.addColorStop(1,'rgba(255,200,100,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0,0,canvas.width,canvas.height);
  } else if(fx.startsWith('duotone-')){
    const palettes = {
      'duotone-purple': ['#1a1a2e','#a855f7'],
      'duotone-cyan':   ['#0f172a','#06b6d4'],
      'duotone-sunset': ['#7c2d12','#fb923c']
    };
    const [dark, bright] = palettes[fx] || ['#000','#fff'];
    try{
      const img = ctx.getImageData(0,0,canvas.width,canvas.height);
      const d = img.data;
      const c1 = hexToRgb(dark), c2 = hexToRgb(bright);
      for(let i=0;i<d.length;i+=4){
        const lum = (d[i]*0.3 + d[i+1]*0.59 + d[i+2]*0.11) / 255;
        d[i]   = c1.r + (c2.r - c1.r) * lum;
        d[i+1] = c1.g + (c2.g - c1.g) * lum;
        d[i+2] = c1.b + (c2.b - c1.b) * lum;
      }
      ctx.putImageData(img,0,0);
    } catch(e){}
  } else if(fx === 'film-grain'){
    try{
      const img = ctx.getImageData(0,0,canvas.width,canvas.height);
      const d = img.data;
      for(let i=0;i<d.length;i+=4){
        const n = (Math.random() - 0.5) * 40;
        d[i]   = Math.max(0,Math.min(255,d[i]+n));
        d[i+1] = Math.max(0,Math.min(255,d[i+1]+n));
        d[i+2] = Math.max(0,Math.min(255,d[i+2]+n));
      }
      ctx.putImageData(img,0,0);
    } catch(e){}
  }
  ctx.restore();
}

function hexToRgb(h){ const n = parseInt(h.slice(1),16); return {r:(n>>16)&255, g:(n>>8)&255, b:n&255}; }

function sharpenImageData(src, amount){
  const w = src.width, h = src.height;
  const out = new ImageData(w, h);
  const k = [0,-1,0,-1,5,-1,0,-1,0];
  for(let y=1;y<h-1;y++){
    for(let x=1;x<w-1;x++){
      for(let c=0;c<3;c++){
        let v = 0;
        for(let j=0;j<3;j++) for(let i=0;i<3;i++){
          const idx = ((y+j-1)*w + (x+i-1))*4 + c;
          v += src.data[idx] * k[j*3+i];
        }
        const orig = src.data[(y*w+x)*4 + c];
        out.data[(y*w+x)*4+c] = Math.max(0, Math.min(255, orig + (v - orig) * amount));
      }
      out.data[(y*w+x)*4+3] = src.data[(y*w+x)*4+3];
    }
  }
  return out;
}

// ============ LAYERS (text, sticker, shape) ============
function addLayer(layer){
  layer.id = state.nextId++;
  layer.x ??= state.paperW / 2 - 100;
  layer.y ??= state.paperH / 2 - 30;
  layer.rot ??= 0;
  layer.opacity ??= 1;
  state.layers.push(layer);
  state.selectedId = layer.id;
  snapshot();
  renderLayers();
  renderProps();
}

function getLayer(id){ return state.layers.find(l => l.id === id); }
function currentLayer(){ return getLayer(state.selectedId); }

function deleteLayer(id){
  state.layers = state.layers.filter(l => l.id !== id);
  if(state.selectedId === id) state.selectedId = null;
  snapshot();
  renderLayers();
  renderProps();
}

function renderLayers(){
  svg.innerHTML = '';
  for(const l of state.layers){
    const el = buildLayer(l);
    if(el) svg.appendChild(el);
  }
  // Render selection handles
  const sel = currentLayer();
  if(sel) svg.appendChild(buildHandles(sel));
  renderLayerList();
}

function buildLayer(l){
  let el;
  if(l.type === 'text'){
    el = document.createElementNS(NS,'text');
    el.setAttribute('x', l.x);
    el.setAttribute('y', l.y + (l.fontSize || 40));
    el.setAttribute('fill', l.fill || '#fff');
    el.setAttribute('font-size', l.fontSize || 40);
    el.setAttribute('font-family', (l.fontFamily || 'Inter') + ', sans-serif');
    el.setAttribute('font-weight', l.fontWeight || 700);
    if(l.italic) el.setAttribute('font-style','italic');
    if(l.underline) el.setAttribute('text-decoration','underline');
    if(l.letterSpacing) el.setAttribute('letter-spacing', l.letterSpacing);
    if(l.stroke){ el.setAttribute('stroke', l.stroke); el.setAttribute('stroke-width', l.strokeW||1); el.setAttribute('paint-order','stroke'); }
    if(l.shadow){ el.setAttribute('filter','drop-shadow(2px 2px 6px rgba(0,0,0,0.6))'); }
    el.textContent = l.text || 'Text';
  } else if(l.type === 'sticker' || l.type === 'emoji'){
    el = document.createElementNS(NS,'text');
    el.setAttribute('x', l.x + (l.w||100)/2);
    el.setAttribute('y', l.y + (l.h||100)*0.8);
    el.setAttribute('font-size', (l.w || 100) * 0.85);
    el.setAttribute('text-anchor','middle');
    el.textContent = l.emoji;
  } else if(l.type === 'shape'){
    if(l.shape === 'rect'){
      el = document.createElementNS(NS,'rect');
      el.setAttribute('x', l.x); el.setAttribute('y', l.y);
      el.setAttribute('width', l.w); el.setAttribute('height', l.h);
      if(l.rx) el.setAttribute('rx', l.rx);
      el.setAttribute('fill', l.fill || '#7c3aed');
    } else if(l.shape === 'circle'){
      el = document.createElementNS(NS,'ellipse');
      el.setAttribute('cx', l.x + l.w/2); el.setAttribute('cy', l.y + l.h/2);
      el.setAttribute('rx', l.w/2); el.setAttribute('ry', l.h/2);
      el.setAttribute('fill', l.fill || '#ec4899');
    } else if(l.shape === 'triangle'){
      el = document.createElementNS(NS,'polygon');
      el.setAttribute('points', `${l.x+l.w/2},${l.y} ${l.x},${l.y+l.h} ${l.x+l.w},${l.y+l.h}`);
      el.setAttribute('fill', l.fill || '#06b6d4');
    } else if(l.shape === 'star'){
      el = document.createElementNS(NS,'polygon');
      const cx = l.x+l.w/2, cy = l.y+l.h/2, R = l.w/2, r = l.w/4;
      let pts = '';
      for(let i=0;i<10;i++){
        const a = -Math.PI/2 + i*Math.PI/5;
        const rr = i%2===0 ? R : r;
        pts += `${cx+Math.cos(a)*rr},${cy+Math.sin(a)*rr} `;
      }
      el.setAttribute('points', pts.trim());
      el.setAttribute('fill', l.fill || '#facc15');
    } else if(l.shape === 'line'){
      el = document.createElementNS(NS,'rect');
      el.setAttribute('x', l.x); el.setAttribute('y', l.y);
      el.setAttribute('width', l.w); el.setAttribute('height', 4);
      el.setAttribute('fill', l.fill || '#fff');
    }
  }
  if(!el) return null;

  el.setAttribute('data-id', l.id);
  el.style.cursor = 'move';
  el.style.opacity = l.opacity;
  if(l.rot){
    const cx = l.x + (l.w||100)/2, cy = l.y + (l.h||50)/2;
    el.setAttribute('transform', `rotate(${l.rot} ${cx} ${cy})`);
  }
  attachLayerEvents(el, l);
  return el;
}

function buildHandles(l){
  const g = document.createElementNS(NS,'g');
  const w = l.w || (l.type === 'text' ? estimateTextWidth(l) : 100);
  const h = l.h || (l.type === 'text' ? (l.fontSize || 40) * 1.2 : 50);
  if(l.rot){
    const cx = l.x + w/2, cy = l.y + h/2;
    g.setAttribute('transform', `rotate(${l.rot} ${cx} ${cy})`);
  }
  // Bounding box
  const box = document.createElementNS(NS,'rect');
  box.setAttribute('x', l.x); box.setAttribute('y', l.y);
  box.setAttribute('width', w); box.setAttribute('height', h);
  box.setAttribute('fill','none'); box.setAttribute('stroke','#facc15');
  box.setAttribute('stroke-width','2'); box.setAttribute('stroke-dasharray','5 3');
  box.style.pointerEvents = 'none';
  g.appendChild(box);
  // Corner handles
  const corners = [
    {x:l.x, y:l.y, d:'nw'},
    {x:l.x+w, y:l.y, d:'ne'},
    {x:l.x, y:l.y+h, d:'sw'},
    {x:l.x+w, y:l.y+h, d:'se'}
  ];
  for(const c of corners){
    const sq = document.createElementNS(NS,'rect');
    sq.setAttribute('x', c.x-7); sq.setAttribute('y', c.y-7);
    sq.setAttribute('width', 14); sq.setAttribute('height', 14);
    sq.setAttribute('fill','#facc15'); sq.setAttribute('stroke','#1a1a2e'); sq.setAttribute('stroke-width','2');
    sq.style.cursor = (c.d === 'nw' || c.d === 'se') ? 'nwse-resize' : 'nesw-resize';
    attachResizeHandle(sq, l, c.d);
    g.appendChild(sq);
  }
  // Rotation handle
  const rh = document.createElementNS(NS,'circle');
  rh.setAttribute('cx', l.x + w/2); rh.setAttribute('cy', l.y - 25);
  rh.setAttribute('r', 8); rh.setAttribute('fill','#7c3aed');
  rh.setAttribute('stroke','#fff'); rh.setAttribute('stroke-width','2');
  rh.style.cursor = 'grab';
  attachRotateHandle(rh, l);
  const lineToRot = document.createElementNS(NS,'line');
  lineToRot.setAttribute('x1', l.x + w/2); lineToRot.setAttribute('y1', l.y);
  lineToRot.setAttribute('x2', l.x + w/2); lineToRot.setAttribute('y2', l.y - 17);
  lineToRot.setAttribute('stroke','#facc15'); lineToRot.setAttribute('stroke-width',2);
  lineToRot.style.pointerEvents = 'none';
  g.appendChild(lineToRot);
  g.appendChild(rh);
  return g;
}

function estimateTextWidth(l){
  // Quick approximation: 0.55 * fontSize per char
  return Math.max(80, (l.text || '').length * (l.fontSize || 40) * 0.55);
}

function svgPoint(e){
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

function attachLayerEvents(el, l){
  el.addEventListener('mousedown', e => {
    e.stopPropagation();
    state.selectedId = l.id;
    renderLayers();
    renderProps();
    const start = svgPoint(e);
    const ox = l.x, oy = l.y;
    let moved = false;
    const move = ev => {
      const p = svgPoint(ev);
      l.x = ox + (p.x - start.x);
      l.y = oy + (p.y - start.y);
      moved = true;
      renderLayers();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      if(moved) snapshot();
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
  el.addEventListener('dblclick', e => {
    if(l.type === 'text'){
      e.stopPropagation();
      beginTextEdit(l);
    }
  });
}

function attachResizeHandle(el, l, dir){
  el.addEventListener('mousedown', e => {
    e.stopPropagation();
    const start = svgPoint(e);
    const ox = l.x, oy = l.y;
    const ow = l.w || estimateTextWidth(l);
    const oh = l.h || (l.fontSize || 40) * 1.2;
    const ofs = l.fontSize || 40;
    const move = ev => {
      const p = svgPoint(ev);
      const dx = p.x - start.x, dy = p.y - start.y;
      let nw = ow, nh = oh, nx = ox, ny = oy;
      if(dir === 'se'){ nw = Math.max(20, ow + dx); nh = Math.max(20, oh + dy); }
      if(dir === 'sw'){ nx = ox + dx; nw = Math.max(20, ow - dx); nh = Math.max(20, oh + dy); }
      if(dir === 'ne'){ ny = oy + dy; nw = Math.max(20, ow + dx); nh = Math.max(20, oh - dy); }
      if(dir === 'nw'){ nx = ox + dx; ny = oy + dy; nw = Math.max(20, ow - dx); nh = Math.max(20, oh - dy); }
      l.x = nx; l.y = ny;
      if(l.type === 'text'){
        // Scale font size proportionally to height change
        l.fontSize = Math.max(8, ofs * (nh / oh));
      } else {
        l.w = nw; l.h = nh;
      }
      renderLayers();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      snapshot();
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
}

function attachRotateHandle(el, l){
  el.addEventListener('mousedown', e => {
    e.stopPropagation();
    const w = l.w || estimateTextWidth(l);
    const h = l.h || (l.fontSize || 40) * 1.2;
    const cx = l.x + w/2, cy = l.y + h/2;
    const move = ev => {
      const p = svgPoint(ev);
      const angle = Math.atan2(p.y - cy, p.x - cx) * 180/Math.PI + 90;
      l.rot = Math.round(angle);
      renderLayers();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      snapshot();
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
}

// Deselect when clicking empty canvas
svg.addEventListener('mousedown', e => {
  if(e.target === svg){
    state.selectedId = null;
    renderLayers();
    renderProps();
  }
});

// ============ INLINE TEXT EDITOR ============
function beginTextEdit(l){
  document.querySelectorAll('.text-edit-overlay').forEach(n => n.remove());
  const editor = document.createElement('div');
  editor.className = 'text-edit-overlay';
  editor.contentEditable = 'true';
  editor.spellcheck = false;
  editor.textContent = l.text || '';
  Object.assign(editor.style, {
    position: 'absolute', zIndex: 100,
    left:  l.x + 'px',
    top:   l.y + 'px',
    minWidth: Math.max(60, estimateTextWidth(l)) + 'px',
    fontSize: (l.fontSize || 40) + 'px',
    fontFamily: (l.fontFamily || 'Inter') + ', sans-serif',
    fontWeight: l.fontWeight || 700,
    fontStyle: l.italic ? 'italic' : 'normal',
    color: l.fill || '#fff',
    lineHeight: '1.1',
    padding: '2px 4px',
    background: 'transparent',
    border: '2px dashed #facc15',
    borderRadius: '4px',
    outline: 'none',
    caretColor: '#facc15',
    whiteSpace: 'pre-wrap'
  });
  paper.appendChild(editor);
  requestAnimationFrame(() => {
    editor.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    sel.removeAllRanges(); sel.addRange(range);
  });
  // Hide the underlying SVG text
  const svgNode = svg.querySelector(`[data-id="${l.id}"]`);
  if(svgNode) svgNode.style.visibility = 'hidden';
  let committed = false;
  const commit = () => {
    if(committed) return;
    committed = true;
    l.text = editor.innerText.replace(/\n+$/,'') || 'Text';
    snapshot();
    if(svgNode) svgNode.style.visibility = '';
    editor.remove();
    renderLayers();
  };
  editor.addEventListener('blur', commit);
  editor.addEventListener('keydown', e => {
    e.stopPropagation();
    if(e.key === 'Escape'){ committed = true; if(svgNode) svgNode.style.visibility = ''; editor.remove(); renderLayers(); }
    if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); editor.blur(); }
  });
  editor.addEventListener('mousedown', e => e.stopPropagation());
  editor.addEventListener('click', e => e.stopPropagation());
}

// ============ PROPERTIES PANEL ============
function renderProps(){
  const l = currentLayer();
  if(!l){ $('#no-selection').style.display=''; $('#selected-props').style.display='none'; return; }
  $('#no-selection').style.display='none';
  $('#selected-props').style.display='';
  let html = `<h4 style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">${l.type.toUpperCase()}</h4>`;
  html += `<div class="adj-row"><label>Opacity <span>${Math.round(l.opacity*100)}%</span></label><input type="range" min="0" max="1" step="0.05" data-p="opacity" value="${l.opacity}"></div>`;
  html += `<div class="adj-row"><label>Rotate <span>${l.rot||0}°</span></label><input type="range" min="-180" max="180" data-p="rot" value="${l.rot||0}"></div>`;

  if(l.type === 'text'){
    html += `<div class="adj-row"><label>Text</label><textarea data-p="text" style="width:100%;min-height:50px;background:#22223a;border:1px solid var(--line);border-radius:6px;padding:6px;color:#fff;font:inherit;font-size:13px">${(l.text||'').replace(/</g,'&lt;')}</textarea></div>`;
    html += `<div class="adj-row"><label>Font</label><select data-p="fontFamily" style="width:100%;background:#22223a;border:1px solid var(--line);border-radius:6px;padding:6px;color:#fff">${['Inter','Roboto','Poppins','Montserrat','Oswald','Bebas Neue','Anton','Impact','Georgia','Playfair Display','Merriweather','Times New Roman','Courier New','Comic Sans MS','Pacifico','Dancing Script','Great Vibes','Lobster','Permanent Marker'].map(f=>`<option ${l.fontFamily===f?'selected':''}>${f}</option>`).join('')}</select></div>`;
    html += `<div class="adj-row"><label>Size <span>${l.fontSize||40}px</span></label><input type="range" min="8" max="200" data-p="fontSize" value="${l.fontSize||40}"></div>`;
    html += `<div class="adj-row"><label>Weight</label><select data-p="fontWeight" style="width:100%;background:#22223a;border:1px solid var(--line);border-radius:6px;padding:6px;color:#fff">${[300,400,500,600,700,800,900].map(w=>`<option ${(l.fontWeight||700)==w?'selected':''}>${w}</option>`).join('')}</select></div>`;
    html += `<div class="adj-row"><label>Color</label><input type="color" data-p="fill" value="${l.fill||'#ffffff'}" style="width:100%;height:32px;border-radius:6px;border:1px solid var(--line)"></div>`;
    html += `<div class="adj-row"><label>Spacing <span>${l.letterSpacing||0}</span></label><input type="range" min="-5" max="20" data-p="letterSpacing" value="${l.letterSpacing||0}"></div>`;
    html += `<div class="adj-row"><label>Style</label>
      <div style="display:flex;gap:4px">
        <button class="btn-block" data-toggle="italic" style="background:${l.italic?'#7c3aed':'#22223a'};text-align:center;padding:6px"><i>𝐼</i></button>
        <button class="btn-block" data-toggle="underline" style="background:${l.underline?'#7c3aed':'#22223a'};text-align:center;padding:6px"><u>U</u></button>
        <button class="btn-block" data-toggle="shadow" style="background:${l.shadow?'#7c3aed':'#22223a'};text-align:center;padding:6px">⌬</button>
      </div></div>`;
    html += `<div class="adj-row"><label>Stroke</label><input type="color" data-p="stroke" value="${l.stroke||'#000000'}" style="width:100%;height:28px;border-radius:6px"></div>`;
    html += `<div class="adj-row"><label>Stroke width <span>${l.strokeW||0}</span></label><input type="range" min="0" max="10" data-p="strokeW" value="${l.strokeW||0}"></div>`;
  } else if(l.type === 'shape'){
    html += `<div class="adj-row"><label>Fill</label><input type="color" data-p="fill" value="${l.fill||'#7c3aed'}" style="width:100%;height:32px;border-radius:6px"></div>`;
    html += `<div class="adj-row"><label>Width <span>${Math.round(l.w)}</span></label><input type="range" min="20" max="${state.paperW}" data-p="w" value="${l.w}"></div>`;
    html += `<div class="adj-row"><label>Height <span>${Math.round(l.h)}</span></label><input type="range" min="20" max="${state.paperH}" data-p="h" value="${l.h}"></div>`;
    if(l.shape === 'rect'){
      html += `<div class="adj-row"><label>Corner <span>${l.rx||0}</span></label><input type="range" min="0" max="100" data-p="rx" value="${l.rx||0}"></div>`;
    }
  } else if(l.type === 'sticker' || l.type === 'emoji'){
    html += `<div class="adj-row"><label>Size <span>${Math.round(l.w)}</span></label><input type="range" min="30" max="600" data-p="w" value="${l.w}"></div>`;
    html += `<script>document.querySelectorAll('[data-p="w"]').forEach(s=>s.addEventListener('input',()=>{}));<\/script>`;
  }
  html += `<div style="display:flex;gap:6px;margin-top:8px">
    <button class="btn-block" id="prop-front" style="background:#22223a;padding:8px;justify-content:center">⤴ Front</button>
    <button class="btn-block" id="prop-back" style="background:#22223a;padding:8px;justify-content:center">⤵ Back</button>
    <button class="btn-block" id="prop-dup" style="background:#22223a;padding:8px;justify-content:center">📋</button>
    <button class="btn-block" id="prop-del" style="background:#22223a;padding:8px;justify-content:center;color:#f87171">🗑</button>
  </div>`;
  $('#selected-props').innerHTML = html;

  // Wire up controls
  $('#selected-props').querySelectorAll('[data-p]').forEach(input => {
    input.addEventListener('input', () => {
      const k = input.dataset.p;
      let v = input.value;
      if(input.type === 'range' || input.type === 'number') v = parseFloat(v);
      l[k] = v;
      // Keep height in sync with fontSize for text
      if(l.type === 'text' && k === 'fontSize') l.h = v * 1.2;
      renderLayers();
      renderProps();
    });
    input.addEventListener('change', () => snapshot());
  });
  $('#selected-props').querySelectorAll('[data-toggle]').forEach(b => {
    b.addEventListener('click', () => {
      l[b.dataset.toggle] = !l[b.dataset.toggle];
      snapshot(); renderLayers(); renderProps();
    });
  });
  $('#prop-front')?.addEventListener('click', () => {
    const i = state.layers.indexOf(l);
    if(i >= 0){ state.layers.splice(i,1); state.layers.push(l); snapshot(); renderLayers(); }
  });
  $('#prop-back')?.addEventListener('click', () => {
    const i = state.layers.indexOf(l);
    if(i >= 0){ state.layers.splice(i,1); state.layers.unshift(l); snapshot(); renderLayers(); }
  });
  $('#prop-dup')?.addEventListener('click', () => {
    const copy = JSON.parse(JSON.stringify(l));
    copy.id = state.nextId++;
    copy.x += 20; copy.y += 20;
    state.layers.push(copy);
    state.selectedId = copy.id;
    snapshot(); renderLayers(); renderProps();
  });
  $('#prop-del')?.addEventListener('click', () => deleteLayer(l.id));
}

function renderLayerList(){
  const wrap = $('#layer-list');
  if(!wrap) return;
  if(state.layers.length === 0){
    wrap.innerHTML = '<div class="muted" style="font-size:12px;padding:14px;text-align:center">No overlays yet — add text, stickers, or shapes.</div>';
    return;
  }
  wrap.innerHTML = state.layers.slice().reverse().map(l => {
    const icon = {text:'T', sticker:'⭐', emoji:'⭐', shape:'◆'}[l.type] || '?';
    const label = l.type === 'text' ? (l.text||'').slice(0,18) : (l.emoji || l.shape || l.type);
    return `<div class="layer-pill ${l.id===state.selectedId?'active':''}" data-id="${l.id}"><span class="ic">${icon}</span><span>${escapeHtml(label)}</span><span class="del" data-del="${l.id}">✕</span></div>`;
  }).join('');
  wrap.querySelectorAll('[data-id]').forEach(el => {
    el.addEventListener('click', e => {
      if(e.target.dataset.del) return;
      state.selectedId = parseInt(el.dataset.id);
      renderLayers(); renderProps();
    });
  });
  wrap.querySelectorAll('[data-del]').forEach(el => {
    el.addEventListener('click', e => {
      e.stopPropagation();
      deleteLayer(parseInt(el.dataset.del));
    });
  });
}

function escapeHtml(s){return String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}

// ============ TABS ============
$$('.side-btn').forEach(b => {
  b.addEventListener('click', () => {
    $$('.side-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const tab = b.dataset.tab;
    $$('.panel-pane').forEach(p => p.style.display = p.dataset.pane === tab ? '' : 'none');
  });
});

// ============ FILE UPLOAD ============
$('#pe-upload').addEventListener('change', e => {
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ev => loadImage(ev.target.result);
  r.readAsDataURL(f);
  e.target.value = '';
});
$('#pe-empty').addEventListener('click', () => $('#pe-upload').click());

// Drag-drop
const dropZone = $('#pe-canvas-wrap');
['dragover','dragenter'].forEach(ev => dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.style.outline = '2px dashed #facc15'; }));
['dragleave','drop'].forEach(ev => dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.style.outline = ''; }));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  const f = e.dataTransfer.files[0];
  if(f && f.type.startsWith('image/')){
    const r = new FileReader();
    r.onload = ev => loadImage(ev.target.result);
    r.readAsDataURL(f);
  }
});

// ============ SAMPLE / STOCK ============
$('#pe-sample').addEventListener('click', () => {
  loadImage(buildSampleImage());
});
$('#pe-stock-photos').addEventListener('click', () => {
  const seeds = ['1018','1015','1025','1043','1056','1062','110','1074','113','119','127','164'];
  const grid = seeds.map(s => `<div class="tpl-tile" data-src="https://picsum.photos/seed/${s}/1200/900" style="background-image:url(https://picsum.photos/seed/${s}/200/250)">Stock</div>`).join('');
  showDialog(`<h3 style="margin-bottom:14px">Pick a stock photo</h3><div class="tpl-grid">${grid}</div>`, dlg => {
    dlg.querySelectorAll('[data-src]').forEach(b => {
      b.addEventListener('click', () => {
        loadStockPhoto(b.dataset.src);
        closeDialog();
      });
    });
  });
});

function loadStockPhoto(url){
  fetch(url, {mode:'cors'})
    .then(r => r.blob())
    .then(blob => {
      const reader = new FileReader();
      reader.onload = () => loadImage(reader.result);
      reader.readAsDataURL(blob);
    })
    .catch(() => loadImage(url));
}

function buildSampleImage(){
  const palettes = [['#fb923c','#ef4444','#a855f7'],['#06b6d4','#3b82f6','#1e3a8a'],['#65a30d','#15803d','#064e3b']];
  const p = palettes[Math.floor(Math.random()*palettes.length)];
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 800;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0,0,1200,800);
  g.addColorStop(0,p[0]); g.addColorStop(0.5,p[1]); g.addColorStop(1,p[2]);
  x.fillStyle = g; x.fillRect(0,0,1200,800);
  // mountain silhouette
  x.fillStyle = 'rgba(0,0,0,0.45)';
  x.beginPath();
  x.moveTo(0,800);
  for(let i=0;i<=1200;i+=40) x.lineTo(i, 500 + Math.sin(i*0.011)*70 + Math.random()*30);
  x.lineTo(1200,800); x.closePath(); x.fill();
  // sun
  x.fillStyle = 'rgba(255,255,255,0.92)';
  x.beginPath(); x.arc(900,220,90,0,Math.PI*2); x.fill();
  return c.toDataURL();
}

// ============ QUICK ACTIONS ============
$('#pe-rotate-cw').addEventListener('click', () => { state.imageRotation = (state.imageRotation + 90) % 360; drawImage(); snapshot(); });
$('#pe-rotate-ccw').addEventListener('click', () => { state.imageRotation = (state.imageRotation + 270) % 360; drawImage(); snapshot(); });
$('#pe-flip-h').addEventListener('click', () => { state.imageFlipH = !state.imageFlipH; drawImage(); snapshot(); });
$('#pe-flip-v').addEventListener('click', () => { state.imageFlipV = !state.imageFlipV; drawImage(); snapshot(); });
$('#pe-enhance').addEventListener('click', () => {
  state.adj.brightness = 108; state.adj.contrast = 115; state.adj.saturate = 125; state.adj.sharpness = 30;
  syncAdjSliders(); drawImage(); snapshot();
});
$('#pe-bgrm').addEventListener('click', () => {
  if(!state.image) return alert('Upload an image first.');
  try {
    const img = ctx.getImageData(0,0,canvas.width,canvas.height);
    const d = img.data;
    const r0 = d[0], g0 = d[1], b0 = d[2];
    for(let i=0;i<d.length;i+=4){
      const dr = d[i]-r0, dg = d[i+1]-g0, db = d[i+2]-b0;
      if(dr*dr+dg*dg+db*db < 3500) d[i+3] = 0;
    }
    ctx.putImageData(img,0,0);
    showInfo('Background removed (edge-color heuristic). Use Undo to revert.');
    snapshot();
  } catch(e){ alert('Could not process image (likely cross-origin restriction).'); }
});

// ============ ADJUSTMENTS ============
$$('[data-adj]').forEach(s => {
  s.addEventListener('input', () => {
    const k = s.dataset.adj;
    state.adj[k] = parseFloat(s.value);
    const unit = (k === 'brightness' || k === 'contrast' || k === 'saturate' || k === 'sepia' || k === 'grayscale' || k === 'invert') ? '%' : (k === 'hue-rotate' ? '°' : (k === 'blur' ? 'px' : ''));
    document.getElementById('v-'+k).textContent = s.value + unit;
    drawImage();
  });
  s.addEventListener('change', () => snapshot());
});
function syncAdjSliders(){
  $$('[data-adj]').forEach(s => {
    s.value = state.adj[s.dataset.adj];
    s.dispatchEvent(new Event('input'));
  });
}
$('#adj-reset').addEventListener('click', () => {
  state.adj = {brightness:100,contrast:100,saturate:100,'hue-rotate':0,warmth:0,tint:0,sharpness:0,blur:0,sepia:0,grayscale:0,invert:0};
  syncAdjSliders(); drawImage(); snapshot();
});

// ============ FILTERS ============
const FILTERS = [
  {n:'Original', adj:{brightness:100,contrast:100,saturate:100,'hue-rotate':0,warmth:0,tint:0,sharpness:0,blur:0,sepia:0,grayscale:0,invert:0}},
  {n:'Vivid',    adj:{brightness:105,contrast:120,saturate:150,'hue-rotate':0,warmth:0,tint:0,sharpness:20,blur:0,sepia:0,grayscale:0,invert:0}},
  {n:'Mono',     adj:{brightness:100,contrast:115,saturate:0,'hue-rotate':0,warmth:0,tint:0,sharpness:0,blur:0,sepia:0,grayscale:100,invert:0}},
  {n:'Sepia',    adj:{brightness:100,contrast:100,saturate:100,'hue-rotate':0,warmth:10,tint:0,sharpness:0,blur:0,sepia:80,grayscale:0,invert:0}},
  {n:'Cool',     adj:{brightness:100,contrast:105,saturate:120,'hue-rotate':-15,warmth:-30,tint:0,sharpness:0,blur:0,sepia:0,grayscale:0,invert:0}},
  {n:'Warm',     adj:{brightness:105,contrast:100,saturate:115,'hue-rotate':10,warmth:30,tint:0,sharpness:0,blur:0,sepia:20,grayscale:0,invert:0}},
  {n:'Fade',     adj:{brightness:115,contrast:75,saturate:80,'hue-rotate':0,warmth:0,tint:0,sharpness:0,blur:0,sepia:10,grayscale:0,invert:0}},
  {n:'Pop',      adj:{brightness:108,contrast:135,saturate:160,'hue-rotate':0,warmth:5,tint:0,sharpness:30,blur:0,sepia:0,grayscale:0,invert:0}},
  {n:'Noir',     adj:{brightness:90,contrast:150,saturate:0,'hue-rotate':0,warmth:0,tint:0,sharpness:20,blur:0,sepia:0,grayscale:100,invert:0}},
  {n:'Dream',    adj:{brightness:115,contrast:88,saturate:130,'hue-rotate':10,warmth:5,tint:5,sharpness:0,blur:1.5,sepia:5,grayscale:0,invert:0}},
  {n:'Cyber',    adj:{brightness:100,contrast:120,saturate:160,'hue-rotate':180,warmth:0,tint:0,sharpness:0,blur:0,sepia:0,grayscale:0,invert:0}},
  {n:'Vintage',  adj:{brightness:95,contrast:90,saturate:65,'hue-rotate':15,warmth:25,tint:-5,sharpness:0,blur:0,sepia:45,grayscale:0,invert:0}},
  {n:'Drama',    adj:{brightness:90,contrast:160,saturate:90,'hue-rotate':0,warmth:0,tint:0,sharpness:25,blur:0,sepia:0,grayscale:0,invert:0}},
  {n:'Pastel',   adj:{brightness:115,contrast:80,saturate:90,'hue-rotate':5,warmth:10,tint:10,sharpness:0,blur:0,sepia:5,grayscale:0,invert:0}}
];
function renderFilters(){
  const grid = $('#filter-grid');
  grid.innerHTML = '';
  FILTERS.forEach((f,i) => {
    const t = document.createElement('div');
    t.className = 'filter-thumb';
    const a = f.adj;
    t.style.filter = `brightness(${a.brightness}%) contrast(${a.contrast}%) saturate(${a.saturate}%) hue-rotate(${a['hue-rotate']}deg) sepia(${a.sepia}%) grayscale(${a.grayscale}%)`;
    t.textContent = f.n;
    t.addEventListener('click', () => {
      grid.querySelectorAll('.filter-thumb').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      Object.assign(state.adj, f.adj);
      syncAdjSliders();
      drawImage();
      snapshot();
    });
    grid.appendChild(t);
  });
}
renderFilters();

// ============ EFFECTS ============
$$('[data-effect]').forEach(b => {
  b.addEventListener('click', () => {
    const fx = b.dataset.effect;
    if(fx === 'clear-effects'){ state.effects.clear(); }
    else if(state.effects.has(fx)) state.effects.delete(fx);
    else state.effects.add(fx);
    drawImage();
    snapshot();
  });
});

// ============ TEXT TOOLS ============
$('#text-add').addEventListener('click', () => addLayer({type:'text', text:'Edit me', fontSize:48, fontWeight:700, fill:'#ffffff', shadow:true}));
$('#text-heading').addEventListener('click', () => addLayer({type:'text', text:'YOUR HEADING', fontSize:80, fontWeight:900, fill:'#ffffff', shadow:true, fontFamily:'Impact'}));
$('#text-sub').addEventListener('click', () => addLayer({type:'text', text:'Subheading', fontSize:42, fontWeight:600, fill:'#ffffff', shadow:true}));
$('#text-body').addEventListener('click', () => addLayer({type:'text', text:'Body text. Click to edit.', fontSize:24, fontWeight:400, fill:'#ffffff', shadow:true}));
$('#text-quote').addEventListener('click', () => addLayer({type:'text', text:'"A good quote"', fontSize:54, fontWeight:300, italic:true, fontFamily:'Playfair Display', fill:'#ffffff', shadow:true}));
$('#text-tag').addEventListener('click', () => addLayer({type:'text', text:'NEW DROP', fontSize:36, fontWeight:800, letterSpacing:6, fill:'#facc15', shadow:true}));

// ============ STICKERS ============
const STICKERS = ['⭐','❤️','✨','🔥','💎','🎉','🎂','🎁','💫','☀️','🌙','⚡','🌈','🌹','🌸','🌴','🍕','☕','🎵','📷','🎬','🏆','💯','✅','❤️‍🔥','🥇','🏅','💌','📌','🍒','🧁','🍩','🍔','🌟','🎨','🎯','🚀','🛸','🌊','🏔️','🌅','🦋'];
function renderStickers(){
  const grid = $('#sticker-grid');
  grid.innerHTML = '';
  STICKERS.forEach(em => {
    const t = document.createElement('div');
    t.className = 'sticker-tile';
    t.textContent = em;
    t.addEventListener('click', () => addLayer({type:'sticker', emoji:em, w:120, h:120}));
    grid.appendChild(t);
  });
}
renderStickers();

// ============ SHAPES ============
const SHAPES_LIST = [
  {label:'▭', shape:'rect', fill:'#7c3aed'},
  {label:'▢', shape:'rect', fill:'#10b981', rx:24},
  {label:'○', shape:'circle', fill:'#ec4899'},
  {label:'△', shape:'triangle', fill:'#06b6d4'},
  {label:'★', shape:'star', fill:'#facc15'},
  {label:'━', shape:'line', fill:'#ffffff'}
];
let currentShapeColor = '#7c3aed';
function renderShapes(){
  const grid = $('#shape-grid');
  grid.innerHTML = '';
  SHAPES_LIST.forEach(s => {
    const t = document.createElement('div');
    t.className = 'shape-tile';
    t.textContent = s.label;
    t.style.color = s.fill;
    t.addEventListener('click', () => addLayer({type:'shape', shape:s.shape, w:200, h:200, rx:s.rx||0, fill:currentShapeColor}));
    grid.appendChild(t);
  });
  const colorRow = $('#shape-colors');
  colorRow.innerHTML = '';
  ['#7c3aed','#ec4899','#06b6d4','#facc15','#10b981','#ef4444','#1a1a2e','#ffffff','#f59e0b','#3b82f6','#8b5cf6','#fb7185','#22d3ee','#a3e635'].forEach((c,i) => {
    const sw = document.createElement('div');
    sw.className = 'sw' + (i===0?' active':'');
    sw.style.background = c;
    sw.addEventListener('click', () => {
      currentShapeColor = c;
      colorRow.querySelectorAll('.sw').forEach(x => x.classList.remove('active'));
      sw.classList.add('active');
    });
    colorRow.appendChild(sw);
  });
}
renderShapes();

// ============ CROP ============
let cropActive = false;
let cropRect = null;
let cropRatio = null;
$('#crop-start').addEventListener('click', () => {
  if(!state.image) return alert('Upload an image first.');
  startCrop();
});
$$('[data-ratio]').forEach(b => {
  b.addEventListener('click', () => {
    const r = b.dataset.ratio;
    cropRatio = (r === 'free') ? null : parseFloat(r);
    if(cropActive) updateCropFromRatio();
    else startCrop();
  });
});
function startCrop(){
  cropActive = true;
  const overlay = document.createElement('div');
  overlay.id = 'crop-overlay';
  overlay.className = 'crop-overlay';
  // Initialise crop rect to inner 80% of paper
  const cw = state.paperW * 0.8, ch = state.paperH * 0.8;
  cropRect = { x: (state.paperW-cw)/2, y: (state.paperH-ch)/2, w: cw, h: ch };
  if(cropRatio) applyRatio();
  updateCropEl();
  overlay.innerHTML = `
    <div class="crop-handle nw" data-d="nw"></div>
    <div class="crop-handle ne" data-d="ne"></div>
    <div class="crop-handle sw" data-d="sw"></div>
    <div class="crop-handle se" data-d="se"></div>
    <div class="crop-bar">
      <button id="crop-cancel">Cancel</button>
      <button id="crop-apply" class="primary">✓ Apply</button>
    </div>
  `;
  paper.appendChild(overlay);
  function paperRel(e){
    const r = paper.getBoundingClientRect();
    const scale = r.width / state.paperW;
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  }
  // Drag the box
  overlay.addEventListener('mousedown', e => {
    if(e.target.classList.contains('crop-handle')) return;
    if(e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    const start = paperRel(e);
    const orig = {...cropRect};
    const move = ev => {
      const p = paperRel(ev);
      cropRect.x = Math.max(0, Math.min(state.paperW - cropRect.w, orig.x + (p.x - start.x)));
      cropRect.y = Math.max(0, Math.min(state.paperH - cropRect.h, orig.y + (p.y - start.y)));
      updateCropEl();
    };
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
  // Resize handles
  overlay.querySelectorAll('.crop-handle').forEach(h => {
    h.addEventListener('mousedown', e => {
      e.stopPropagation();
      const dir = h.dataset.d;
      const start = paperRel(e);
      const orig = {...cropRect};
      const move = ev => {
        const p = paperRel(ev);
        const dx = p.x - start.x, dy = p.y - start.y;
        let nx = orig.x, ny = orig.y, nw = orig.w, nh = orig.h;
        if(dir === 'se'){ nw = Math.max(30, orig.w + dx); nh = Math.max(30, orig.h + dy); }
        if(dir === 'sw'){ nx = orig.x + dx; nw = Math.max(30, orig.w - dx); nh = Math.max(30, orig.h + dy); }
        if(dir === 'ne'){ ny = orig.y + dy; nw = Math.max(30, orig.w + dx); nh = Math.max(30, orig.h - dy); }
        if(dir === 'nw'){ nx = orig.x + dx; ny = orig.y + dy; nw = Math.max(30, orig.w - dx); nh = Math.max(30, orig.h - dy); }
        cropRect.x = Math.max(0, nx); cropRect.y = Math.max(0, ny);
        cropRect.w = Math.min(state.paperW - cropRect.x, nw);
        cropRect.h = Math.min(state.paperH - cropRect.y, nh);
        if(cropRatio) applyRatio();
        updateCropEl();
      };
      const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });
  });
  $('#crop-cancel').addEventListener('click', endCrop);
  $('#crop-apply').addEventListener('click', applyCrop);
}
function applyRatio(){
  if(!cropRatio) return;
  cropRect.h = cropRect.w / cropRatio;
  if(cropRect.y + cropRect.h > state.paperH){
    cropRect.h = state.paperH - cropRect.y;
    cropRect.w = cropRect.h * cropRatio;
  }
}
function updateCropFromRatio(){
  if(!cropRatio || !cropRect) return;
  applyRatio();
  updateCropEl();
}
function updateCropEl(){
  const el = $('#crop-overlay');
  if(!el) return;
  el.style.left = cropRect.x + 'px';
  el.style.top  = cropRect.y + 'px';
  el.style.width  = cropRect.w + 'px';
  el.style.height = cropRect.h + 'px';
}
function endCrop(){
  cropActive = false;
  $('#crop-overlay')?.remove();
}
function applyCrop(){
  if(!cropRect) return endCrop();
  // Crop the rendered canvas content (image + filters + effects)
  const tmp = document.createElement('canvas');
  tmp.width = cropRect.w;
  tmp.height = cropRect.h;
  tmp.getContext('2d').drawImage(canvas, cropRect.x, cropRect.y, cropRect.w, cropRect.h, 0, 0, cropRect.w, cropRect.h);
  // Adjust overlay layer positions
  for(const l of state.layers){
    l.x -= cropRect.x; l.y -= cropRect.y;
  }
  // Replace image with the cropped result
  loadImageFromCanvas(tmp);
  endCrop();
}
function loadImageFromCanvas(c){
  const src = c.toDataURL('image/png');
  const img = new Image();
  img.onload = () => {
    state.image = img;
    state.imageSrc = src;
    setPaperSize(img.width, img.height);
    state.imageRotation = 0; state.imageFlipH = state.imageFlipV = false;
    // Reset filter adjustments since they're now baked-in
    state.adj = {brightness:100,contrast:100,saturate:100,'hue-rotate':0,warmth:0,tint:0,sharpness:0,blur:0,sepia:0,grayscale:0,invert:0};
    state.effects = new Set();
    syncAdjSliders();
    drawImage();
    renderLayers();
    snapshot();
    fitView();
  };
  img.src = src;
}

// ============ TEMPLATES ============
const PHOTO_TEMPLATES = [
  {name:'Quote', layers:[
    {type:'text', text:'"Live the moment."', x:60, y:200, fontSize:72, fontWeight:300, italic:true, fontFamily:'Playfair Display', fill:'#fff', shadow:true},
    {type:'text', text:'— Anonymous', x:60, y:340, fontSize:24, fontWeight:500, fill:'#facc15', letterSpacing:3, shadow:true}
  ]},
  {name:'Sale', layers:[
    {type:'shape', shape:'rect', x:40, y:40, w:200, h:60, rx:30, fill:'#ec4899'},
    {type:'text', text:'★ NEW DROP', x:60, y:50, fontSize:28, fontWeight:800, fill:'#fff'},
    {type:'text', text:'50% OFF', x:60, y:260, fontSize:140, fontWeight:900, fontFamily:'Impact', fill:'#facc15', shadow:true},
    {type:'text', text:'TODAY ONLY', x:60, y:440, fontSize:36, fontWeight:700, letterSpacing:8, fill:'#fff', shadow:true}
  ]},
  {name:'Travel', layers:[
    {type:'text', text:'WANDERLUST', x:60, y:60, fontSize:36, fontWeight:300, letterSpacing:14, fill:'#fff', shadow:true},
    {type:'text', text:'Bali', x:60, y:240, fontSize:200, fontWeight:300, italic:true, fontFamily:'Playfair Display', fill:'#fff', shadow:true},
    {type:'text', text:'2026', x:60, y:480, fontSize:60, fontWeight:900, fontFamily:'Impact', fill:'#facc15', shadow:true}
  ]},
  {name:'Story', layers:[
    {type:'shape', shape:'rect', x:0, y:0, w:state.paperW, h:state.paperH, fill:'#000000'},
    {type:'shape', shape:'rect', x:60, y:60, w:160, h:160, rx:80, fill:'#facc15'},
    {type:'text', text:'@brody', x:240, y:120, fontSize:32, fontWeight:700, fill:'#fff'},
    {type:'text', text:'Just shipped! 🚀', x:60, y:280, fontSize:42, fontWeight:600, fill:'#fff'}
  ]},
  {name:'Frame', layers:[
    {type:'shape', shape:'rect', x:30, y:30, w:state.paperW-60, h:state.paperH-60, fill:'transparent', rx:0}
  ]},
  {name:'Caption', layers:[
    {type:'shape', shape:'rect', x:0, y:state.paperH-160, w:state.paperW, h:160, fill:'#000000'},
    {type:'text', text:'A beautiful day.', x:40, y:state.paperH-120, fontSize:42, fontWeight:600, fill:'#fff'}
  ]}
];
function renderTemplates(){
  const grid = $('#tpl-grid');
  grid.innerHTML = '';
  PHOTO_TEMPLATES.forEach((tpl,i) => {
    const t = document.createElement('div');
    t.className = 'tpl-tile';
    t.style.background = `linear-gradient(135deg,#fb923c,#a855f7)`;
    t.textContent = tpl.name;
    t.addEventListener('click', () => {
      if(state.layers.length && !confirm('Apply template? This adds the template layers on top of your current ones.')) return;
      // Position based on current paper size
      for(const l of tpl.layers){
        const copy = JSON.parse(JSON.stringify(l));
        if(copy.w === state.paperW) copy.w = state.paperW;
        if(copy.h === state.paperH) copy.h = state.paperH;
        if(copy.y === state.paperH-160) copy.y = state.paperH - 160;
        addLayer(copy);
      }
    });
    grid.appendChild(t);
  });
}
renderTemplates();

// ============ TOP-BAR ACTIONS ============
$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);
$('#btn-reset').addEventListener('click', () => {
  if(!confirm('Reset everything — adjustments, effects, and overlays?')) return;
  state.adj = {brightness:100,contrast:100,saturate:100,'hue-rotate':0,warmth:0,tint:0,sharpness:0,blur:0,sepia:0,grayscale:0,invert:0};
  state.effects.clear();
  state.layers = [];
  state.selectedId = null;
  state.imageRotation = 0; state.imageFlipH = state.imageFlipV = false;
  syncAdjSliders();
  drawImage(); renderLayers(); renderProps();
  snapshot();
});

$('#btn-download').addEventListener('click', () => {
  if(!state.image){ alert('Upload an image first.'); return; }
  showDialog(`<h3 style="margin-bottom:14px">Download</h3>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button class="btn-block" data-fmt="png">PNG — Lossless, supports transparency</button>
      <button class="btn-block" data-fmt="jpg">JPG — Smaller file (95% quality)</button>
      <button class="btn-block" data-fmt="jpg-high">JPG — Max quality (100%)</button>
      <button class="btn-block" data-fmt="webp">WebP — Modern, small</button>
    </div>`, dlg => {
    dlg.querySelectorAll('[data-fmt]').forEach(b => {
      b.addEventListener('click', () => { doExport(b.dataset.fmt); closeDialog(); });
    });
  });
});

function doExport(fmt){
  // Flatten the image canvas + svg overlays onto a single canvas
  const out = document.createElement('canvas');
  out.width = state.paperW; out.height = state.paperH;
  const oc = out.getContext('2d');
  if(fmt !== 'png'){ oc.fillStyle = '#ffffff'; oc.fillRect(0,0,out.width,out.height); }
  oc.drawImage(canvas, 0, 0);
  // Render SVG overlays
  const svgClone = svg.cloneNode(true);
  svgClone.querySelectorAll('rect[stroke-dasharray]').forEach(n=>n.remove());
  svgClone.querySelectorAll('g').forEach(g => { if(!g.querySelector('[data-id]')) g.remove(); });
  svgClone.setAttribute('xmlns','http://www.w3.org/2000/svg');
  svgClone.setAttribute('width', state.paperW);
  svgClone.setAttribute('height', state.paperH);
  const xml = new XMLSerializer().serializeToString(svgClone);
  const img = new Image();
  img.onload = () => {
    oc.drawImage(img, 0, 0, state.paperW, state.paperH);
    const mime = fmt === 'png' ? 'image/png' : fmt === 'webp' ? 'image/webp' : 'image/jpeg';
    const quality = fmt === 'jpg-high' ? 1.0 : 0.95;
    out.toBlob(b => {
      if(!b){ alert('Export failed.'); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      const ext = fmt === 'png' ? 'png' : fmt === 'webp' ? 'webp' : 'jpg';
      a.download = ($('#doc-title').value || 'brody-photo') + '.' + ext;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
    }, mime, quality);
  };
  img.onerror = () => alert('Export failed while rendering overlays.');
  img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(xml)));
}

// ============ DIALOG ============
function showDialog(html, after){
  const back = document.createElement('div');
  back.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:200;display:grid;place-items:center';
  back.innerHTML = `<div style="background:#191929;border:1px solid var(--line);border-radius:14px;padding:22px;width:420px;max-width:90vw;max-height:80vh;overflow:auto">${html}</div>`;
  document.body.appendChild(back);
  back.addEventListener('click', e => { if(e.target === back) closeDialog(); });
  if(after) after(back);
}
function closeDialog(){ document.querySelector('[style*="rgba(0,0,0,.6)"]')?.remove(); }

function showInfo(msg){
  const t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#11111d;border:1px solid var(--brand);color:#fff;padding:12px 18px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.5);z-index:200;font-size:13px;font-weight:600';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), 2500);
}

// ============ KEYBOARD ============
window.addEventListener('keydown', e => {
  if(['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
  if(e.target.isContentEditable) return;
  const l = currentLayer();
  if((e.ctrlKey||e.metaKey) && e.key==='z' && !e.shiftKey){ undo(); e.preventDefault(); }
  if((e.ctrlKey||e.metaKey) && (e.key==='y' || (e.shiftKey && e.key==='Z'))){ redo(); e.preventDefault(); }
  if(l){
    if(e.key === 'Delete'){ deleteLayer(l.id); e.preventDefault(); }
    if(e.key === 'Backspace' && l.type !== 'text'){ deleteLayer(l.id); e.preventDefault(); }
    if(e.key === 'Backspace' && l.type === 'text'){ beginTextEdit(l); e.preventDefault(); }
    if(e.key === 'Enter' && l.type === 'text'){ beginTextEdit(l); e.preventDefault(); }
    const d = e.shiftKey ? 10 : 1;
    if(e.key === 'ArrowLeft'){ l.x -= d; renderLayers(); e.preventDefault(); }
    if(e.key === 'ArrowRight'){ l.x += d; renderLayers(); e.preventDefault(); }
    if(e.key === 'ArrowUp'){ l.y -= d; renderLayers(); e.preventDefault(); }
    if(e.key === 'ArrowDown'){ l.y += d; renderLayers(); e.preventDefault(); }
  }
});

window.addEventListener('resize', fitView);

// Initial state
snapshot();
renderProps();
renderLayerList();
fitView();

// ============ AUTOSAVE / RESTORE ============
if(window.Brody && window.Brody.autosave){
  Brody.autosave({
    editor: 'photo-editor',
    getState: () => ({
      imageSrc: state.imageSrc,
      imageRotation: state.imageRotation,
      imageFlipH: state.imageFlipH,
      imageFlipV: state.imageFlipV,
      paperW: state.paperW, paperH: state.paperH,
      adj: state.adj,
      effects: [...state.effects],
      layers: state.layers,
      nextId: state.nextId
    }),
    onRestore: (saved) => {
      if(!saved || !saved.state) return;
      const s = saved.state;
      state.imageRotation = s.imageRotation || 0;
      state.imageFlipH = !!s.imageFlipH;
      state.imageFlipV = !!s.imageFlipV;
      state.adj = s.adj || state.adj;
      state.effects = new Set(s.effects || []);
      state.layers = s.layers || [];
      state.nextId = s.nextId || 1;
      setPaperSize(s.paperW || 800, s.paperH || 600);
      syncAdjSliders();
      if(s.imageSrc){
        loadImage(s.imageSrc, false);
      } else {
        renderLayers();
      }
      if(saved.title) $('#doc-title').value = saved.title;
      showInfo('Restored your last session');
    },
    getTitle: () => $('#doc-title').value || 'My photo'
  });
}

})();
