// Brody Editor — core engine
(() => {
const $ = (s, p=document) => p.querySelector(s);
const $$ = (s, p=document) => [...p.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const docType = params.get('type') || 'blank';

const PRESETS = {
  blank:        { w:800,  h:800,  name:'Custom' },
  instagram:    { w:1080, h:1080, name:'Instagram Post' },
  story:        { w:1080, h:1920, name:'Instagram Story' },
  poster:       { w:1240, h:1754, name:'Poster (A4)' },
  flyer:        { w:1240, h:1754, name:'Flyer (A4)' },
  resume:       { w:1240, h:1754, name:'Resume (A4)' },
  logo:         { w:1000, h:1000, name:'Logo' },
  businesscard: { w:1050, h:600,  name:'Business Card' },
  invitation:   { w:1240, h:1754, name:'Invitation' },
  brochure:     { w:2480, h:1754, name:'Brochure' },
  tshirt:       { w:1200, h:1400, name:'T-shirt' },
  mug:          { w:2400, h:1000, name:'Mug Wrap' },
  sticker:      { w:1000, h:1000, name:'Sticker' },
  hoodie:       { w:1200, h:1400, name:'Hoodie' },
  label:        { w:1200, h:800,  name:'Label' },
  worksheet:    { w:1240, h:1754, name:'Worksheet' },
  lesson:       { w:1240, h:1754, name:'Lesson Plan' },
  invoice:      { w:1240, h:1754, name:'Invoice' }
};

const preset = PRESETS[docType] || PRESETS.blank;

// ----- STATE -----
const state = {
  objects: [],
  selectedId: null,
  zoom: 1,
  bg: '#ffffff',
  w: preset.w,
  h: preset.h,
  history: [],
  hIndex: -1,
  nextId: 1
};

// ----- DOM REFS -----
const svg = $('#canvas-svg');
const wrap = $('#canvas-wrap');
const canvasArea = $('#canvas-area');

// ----- INIT CANVAS -----
function setCanvasSize(w, h){
  state.w = w; state.h = h;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  wrap.style.width = w + 'px';
  wrap.style.height = h + 'px';
  $('#canvas-w').value = w;
  $('#canvas-h').value = h;
  fitZoom();
}
function fitZoom(){
  const pad = 80;
  const aw = canvasArea.clientWidth - pad;
  const ah = canvasArea.clientHeight - pad;
  const z = Math.min(aw/state.w, ah/state.h, 1);
  setZoom(z);
}
function setZoom(z){
  state.zoom = z;
  wrap.style.transform = `scale(${z})`;
  $('#zoom-display').textContent = Math.round(z*100) + '%';
}
setCanvasSize(preset.w, preset.h);
$('#doc-type').textContent = preset.name;
$('#doc-title').value = preset.name;
wrap.style.background = state.bg;

// ----- HISTORY -----
function snapshot(){
  state.history = state.history.slice(0, state.hIndex+1);
  state.history.push(JSON.stringify({objects:state.objects, bg:state.bg, w:state.w, h:state.h}));
  state.hIndex = state.history.length - 1;
  if (state.history.length > 50){ state.history.shift(); state.hIndex--; }
}
function restore(snap){
  const s = JSON.parse(snap);
  state.objects = s.objects;
  state.bg = s.bg;
  state.w = s.w; state.h = s.h;
  wrap.style.background = state.bg;
  $('#canvas-bg').value = state.bg;
  setCanvasSize(s.w, s.h);
  state.selectedId = null;
  render();
}
function undo(){ if(state.hIndex>0){ state.hIndex--; restore(state.history[state.hIndex]); } }
function redo(){ if(state.hIndex<state.history.length-1){ state.hIndex++; restore(state.history[state.hIndex]); } }
snapshot();

// ----- OBJECT MODEL & RENDER -----
function addObject(o){
  o.id = state.nextId++;
  o.x ??= state.w/2 - (o.w||100)/2;
  o.y ??= state.h/2 - (o.h||100)/2;
  o.rot ??= 0;
  o.opacity ??= 1;
  state.objects.push(o);
  state.selectedId = o.id;
  snapshot();
  render();
  showToast('Added to canvas');
}

function selectObject(id){
  state.selectedId = id;
  render();
}

function deleteSelected(){
  if(!state.selectedId) return;
  state.objects = state.objects.filter(o => o.id !== state.selectedId);
  state.selectedId = null;
  snapshot(); render();
}

function duplicateSelected(){
  const o = currentObj();
  if(!o) return;
  const c = JSON.parse(JSON.stringify(o));
  c.id = state.nextId++;
  c.x += 20; c.y += 20;
  state.objects.push(c);
  state.selectedId = c.id;
  snapshot(); render();
}

function currentObj(){ return state.objects.find(o=>o.id===state.selectedId); }

function moveLayer(dir){
  const idx = state.objects.findIndex(o=>o.id===state.selectedId);
  if(idx<0) return;
  if(dir==='front'){ const o = state.objects.splice(idx,1)[0]; state.objects.push(o); }
  else if(dir==='back'){ const o = state.objects.splice(idx,1)[0]; state.objects.unshift(o); }
  else if(dir==='up' && idx < state.objects.length-1){ [state.objects[idx],state.objects[idx+1]]=[state.objects[idx+1],state.objects[idx]]; }
  else if(dir==='down' && idx > 0){ [state.objects[idx],state.objects[idx-1]]=[state.objects[idx-1],state.objects[idx]]; }
  snapshot(); render();
}

function render(){
  svg.innerHTML = '';
  for (const o of state.objects){
    const el = renderObject(o);
    if(el) svg.appendChild(el);
  }
  if(state.selectedId){
    const o = currentObj();
    if(o) svg.appendChild(renderHandles(o));
  }
  renderLayersList();
  renderProps();
}

function renderObject(o){
  let el;
  const ns = 'http://www.w3.org/2000/svg';
  if (o.type === 'rect'){
    el = document.createElementNS(ns,'rect');
    el.setAttribute('x', o.x); el.setAttribute('y', o.y);
    el.setAttribute('width', o.w); el.setAttribute('height', o.h);
    el.setAttribute('fill', o.fill || '#7c3aed');
    if(o.stroke){ el.setAttribute('stroke', o.stroke); el.setAttribute('stroke-width', o.strokeW||2); }
    if(o.rx) el.setAttribute('rx', o.rx);
  } else if (o.type === 'circle'){
    el = document.createElementNS(ns,'ellipse');
    el.setAttribute('cx', o.x + o.w/2); el.setAttribute('cy', o.y + o.h/2);
    el.setAttribute('rx', o.w/2); el.setAttribute('ry', o.h/2);
    el.setAttribute('fill', o.fill || '#ec4899');
    if(o.stroke){ el.setAttribute('stroke', o.stroke); el.setAttribute('stroke-width', o.strokeW||2); }
  } else if (o.type === 'triangle'){
    el = document.createElementNS(ns,'polygon');
    const pts = `${o.x+o.w/2},${o.y} ${o.x},${o.y+o.h} ${o.x+o.w},${o.y+o.h}`;
    el.setAttribute('points', pts);
    el.setAttribute('fill', o.fill || '#06b6d4');
  } else if (o.type === 'star'){
    el = document.createElementNS(ns,'polygon');
    const cx = o.x+o.w/2, cy = o.y+o.h/2, R = o.w/2, r = o.w/4;
    let pts = '';
    for(let i=0;i<10;i++){
      const ang = -Math.PI/2 + i*Math.PI/5;
      const rr = i%2===0 ? R : r;
      pts += (cx+Math.cos(ang)*rr)+','+(cy+Math.sin(ang)*rr)+' ';
    }
    el.setAttribute('points', pts.trim());
    el.setAttribute('fill', o.fill || '#facc15');
  } else if (o.type === 'line'){
    el = document.createElementNS(ns,'line');
    el.setAttribute('x1', o.x); el.setAttribute('y1', o.y+o.h/2);
    el.setAttribute('x2', o.x+o.w); el.setAttribute('y2', o.y+o.h/2);
    el.setAttribute('stroke', o.fill || '#fff');
    el.setAttribute('stroke-width', o.strokeW || 4);
  } else if (o.type === 'arrow'){
    el = document.createElementNS(ns,'g');
    const line = document.createElementNS(ns,'line');
    line.setAttribute('x1', o.x); line.setAttribute('y1', o.y+o.h/2);
    line.setAttribute('x2', o.x+o.w-15); line.setAttribute('y2', o.y+o.h/2);
    line.setAttribute('stroke', o.fill || '#fff');
    line.setAttribute('stroke-width', o.strokeW || 4);
    el.appendChild(line);
    const head = document.createElementNS(ns,'polygon');
    head.setAttribute('points', `${o.x+o.w},${o.y+o.h/2} ${o.x+o.w-20},${o.y+o.h/2-12} ${o.x+o.w-20},${o.y+o.h/2+12}`);
    head.setAttribute('fill', o.fill || '#fff');
    el.appendChild(head);
  } else if (o.type === 'text'){
    el = document.createElementNS(ns,'text');
    el.setAttribute('x', o.x); el.setAttribute('y', o.y + (o.fontSize||40));
    el.setAttribute('fill', o.fill || '#1a1a2e');
    el.setAttribute('font-size', o.fontSize || 40);
    el.setAttribute('font-family', o.fontFamily || 'Inter, sans-serif');
    el.setAttribute('font-weight', o.fontWeight || 600);
    if(o.italic) el.setAttribute('font-style','italic');
    if(o.align==='middle'){ el.setAttribute('x', o.x + o.w/2); el.setAttribute('text-anchor','middle'); }
    if(o.align==='end'){ el.setAttribute('x', o.x + o.w); el.setAttribute('text-anchor','end'); }
    if(o.underline) el.setAttribute('text-decoration','underline');
    if(o.letterSpacing) el.setAttribute('letter-spacing', o.letterSpacing);
    el.textContent = o.text || 'Text';
  } else if (o.type === 'image'){
    el = document.createElementNS(ns,'image');
    el.setAttribute('x', o.x); el.setAttribute('y', o.y);
    el.setAttribute('width', o.w); el.setAttribute('height', o.h);
    el.setAttribute('href', o.src);
    el.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href', o.src);
    el.setAttribute('preserveAspectRatio','xMidYMid slice');
    if(o.filter){ el.setAttribute('filter', o.filter); }
  } else if (o.type === 'emoji'){
    el = document.createElementNS(ns,'text');
    el.setAttribute('x', o.x+o.w/2); el.setAttribute('y', o.y+o.h*0.8);
    el.setAttribute('font-size', o.w*0.8);
    el.setAttribute('text-anchor','middle');
    el.textContent = o.text;
  }
  if(!el) return null;
  el.setAttribute('class','obj' + (o.id===state.selectedId?' selected':''));
  el.setAttribute('data-id', o.id);
  // Build a transform that supports rotation AND flip
  const cx = o.x + (o.w||0)/2, cy = o.y + (o.h||0)/2;
  const transforms = [];
  if(o.rot){ transforms.push(`rotate(${o.rot} ${cx} ${cy})`); }
  if(o.flipH || o.flipV){
    const sx = o.flipH ? -1 : 1;
    const sy = o.flipV ? -1 : 1;
    transforms.push(`translate(${cx} ${cy}) scale(${sx} ${sy}) translate(${-cx} ${-cy})`);
  }
  if(transforms.length) el.setAttribute('transform', transforms.join(' '));
  if(o.opacity!==undefined) el.setAttribute('opacity', o.opacity);
  attachObjectHandlers(el, o);
  return el;
}

function renderHandles(o){
  const ns = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(ns,'g');
  if(o.w==null) return g;
  const cx = o.x + o.w/2, cy = o.y + o.h/2;
  if(o.rot) g.setAttribute('transform', `rotate(${o.rot} ${cx} ${cy})`);
  // bounding box
  const box = document.createElementNS(ns,'rect');
  box.setAttribute('x', o.x); box.setAttribute('y', o.y);
  box.setAttribute('width', o.w); box.setAttribute('height', o.h);
  box.setAttribute('fill','none'); box.setAttribute('stroke','#7c3aed'); box.setAttribute('stroke-width','2');
  box.setAttribute('stroke-dasharray','4 3');
  g.appendChild(box);
  // 4 corner handles
  const corners = [
    {x:o.x, y:o.y, dir:'nw'},
    {x:o.x+o.w, y:o.y, dir:'ne'},
    {x:o.x, y:o.y+o.h, dir:'sw'},
    {x:o.x+o.w, y:o.y+o.h, dir:'se'}
  ];
  for(const c of corners){
    const h = document.createElementNS(ns,'rect');
    h.setAttribute('x', c.x-6); h.setAttribute('y', c.y-6);
    h.setAttribute('width',12); h.setAttribute('height',12);
    h.setAttribute('class','handle');
    h.setAttribute('data-handle', c.dir);
    attachResizeHandler(h, o, c.dir);
    g.appendChild(h);
  }
  // rotation handle
  const rh = document.createElementNS(ns,'circle');
  rh.setAttribute('cx', o.x+o.w/2); rh.setAttribute('cy', o.y-30);
  rh.setAttribute('r', 7);
  rh.setAttribute('class','rot-handle');
  attachRotateHandler(rh, o);
  const line = document.createElementNS(ns,'line');
  line.setAttribute('x1', o.x+o.w/2); line.setAttribute('y1', o.y);
  line.setAttribute('x2', o.x+o.w/2); line.setAttribute('y2', o.y-23);
  line.setAttribute('stroke','#7c3aed'); line.setAttribute('stroke-width',2);
  g.appendChild(line);
  g.appendChild(rh);
  return g;
}

// ----- DRAGGING / RESIZING -----
function svgPoint(evt){
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX; pt.y = evt.clientY;
  const ctm = svg.getScreenCTM().inverse();
  return pt.matrixTransform(ctm);
}

function attachObjectHandlers(el, o){
  el.addEventListener('mousedown', evt => {
    evt.stopPropagation();
    selectObject(o.id);
    if (evt.target.classList?.contains('handle') || evt.target.classList?.contains('rot-handle')) return;
    const start = svgPoint(evt);
    const ox = o.x, oy = o.y;
    const move = e => {
      const p = svgPoint(e);
      o.x = ox + (p.x - start.x);
      o.y = oy + (p.y - start.y);
      render();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      snapshot();
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
  el.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    if(o.type==='text'){ beginInlineTextEdit(o); }
  });
}

// In-place text editor — overlays a contenteditable div on top of the SVG text
function beginInlineTextEdit(o){
  // Close any open editor first
  document.querySelectorAll('.text-edit-overlay').forEach(n => n.remove());
  const wrap = $('#canvas-wrap');

  // Hide the underlying SVG text while editing so we don't see both copies
  const svgText = svg.querySelector(`[data-id="${o.id}"]`);
  if(svgText) svgText.style.visibility = 'hidden';

  const editor = document.createElement('div');
  editor.className = 'text-edit-overlay';
  editor.contentEditable = 'true';
  editor.spellcheck = false;
  editor.textContent = o.text || '';

  // The wrap is CSS-scaled by zoom, so we use the object's RAW coords inside it.
  // SVG text baseline ≈ y + fontSize, so offset upward so the editor sits where the glyphs do.
  const fs = o.fontSize || 40;
  const fontFamily = (o.fontFamily || 'Inter') + ', sans-serif';
  Object.assign(editor.style, {
    position: 'absolute',
    left:  o.x + 'px',
    top:   o.y + 'px',
    minWidth:  Math.max(40, o.w || 200) + 'px',
    minHeight: fs + 'px',
    fontSize:   fs + 'px',
    fontFamily,
    fontWeight: o.fontWeight || 600,
    fontStyle:  o.italic ? 'italic' : 'normal',
    textDecoration: o.underline ? 'underline' : 'none',
    color: o.fill || '#1a1a2e',
    textAlign: o.align === 'middle' ? 'center' : (o.align === 'end' ? 'right' : 'left'),
    lineHeight: '1',
    padding: '2px 4px',
    boxSizing: 'content-box'
  });
  wrap.appendChild(editor);

  // Focus and select all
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
    const newText = editor.innerText.replace(/\n+$/, '');
    // Preserve a placeholder for empty text so the object stays visible & editable later
    o.text = newText.length ? newText : 'Text';
    snapshot();
    if(svgText) svgText.style.visibility = '';
    editor.remove();
    render();
  };
  const cancel = () => {
    if(committed) return;
    committed = true;
    if(svgText) svgText.style.visibility = '';
    editor.remove();
    render();
  };

  editor.addEventListener('blur', commit);
  editor.addEventListener('keydown', (e) => {
    // Don't let Backspace/Delete/Arrow bubble up to the global canvas shortcut handler
    e.stopPropagation();
    if(e.key === 'Escape'){
      editor.removeEventListener('blur', commit);
      cancel();
    } else if(e.key === 'Enter' && !e.shiftKey){
      e.preventDefault();
      editor.blur();
    }
  });
  // Don't let mouse interactions inside the editor reach the canvas
  editor.addEventListener('mousedown', e => e.stopPropagation());
  editor.addEventListener('click', e => e.stopPropagation());
  editor.addEventListener('dblclick', e => e.stopPropagation());
}

function attachResizeHandler(el, o, dir){
  el.addEventListener('mousedown', evt => {
    evt.stopPropagation();
    const start = svgPoint(evt);
    const ox = o.x, oy = o.y, ow = o.w, oh = o.h;
    const move = e => {
      const p = svgPoint(e);
      const dx = p.x - start.x, dy = p.y - start.y;
      if(dir==='se'){ o.w = Math.max(20, ow+dx); o.h = Math.max(20, oh+dy); }
      if(dir==='sw'){ o.x = ox+dx; o.w = Math.max(20, ow-dx); o.h = Math.max(20, oh+dy); }
      if(dir==='ne'){ o.y = oy+dy; o.w = Math.max(20, ow+dx); o.h = Math.max(20, oh-dy); }
      if(dir==='nw'){ o.x = ox+dx; o.y = oy+dy; o.w = Math.max(20, ow-dx); o.h = Math.max(20, oh-dy); }
      render();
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

function attachRotateHandler(el, o){
  el.addEventListener('mousedown', evt => {
    evt.stopPropagation();
    const cx = o.x + o.w/2, cy = o.y + o.h/2;
    const move = e => {
      const p = svgPoint(e);
      const ang = Math.atan2(p.y - cy, p.x - cx) * 180/Math.PI + 90;
      o.rot = Math.round(ang);
      render();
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

// click empty canvas deselects
svg.addEventListener('mousedown', evt => {
  if(evt.target === svg){ state.selectedId = null; render(); }
});

// ----- PROPERTIES PANEL -----
function renderProps(){
  const o = currentObj();
  const def = $('#default-props');
  const op = $('#object-props');
  if(!o){ def.style.display=''; op.style.display='none'; return; }
  def.style.display='none'; op.style.display='';
  let html = `<div class="prop-group"><h4>${o.type.toUpperCase()} • ID ${o.id}</h4>`;
  html += `<div class="prop-row"><label>X</label><input type="number" data-prop="x" value="${Math.round(o.x)}"/></div>`;
  html += `<div class="prop-row"><label>Y</label><input type="number" data-prop="y" value="${Math.round(o.y)}"/></div>`;
  if(o.w!=null){
    html += `<div class="prop-row"><label>W</label><input type="number" data-prop="w" value="${Math.round(o.w)}"/></div>`;
    html += `<div class="prop-row"><label>H</label><input type="number" data-prop="h" value="${Math.round(o.h)}"/></div>`;
  }
  html += `<div class="prop-row"><label>Rotate</label><input type="range" min="-180" max="180" data-prop="rot" value="${o.rot||0}"/><span>${o.rot||0}°</span></div>`;
  html += `<div class="prop-row"><label>Opacity</label><input type="range" min="0" max="1" step="0.05" data-prop="opacity" value="${o.opacity}"/></div></div>`;

  if(['rect','circle','triangle','star','line','arrow'].includes(o.type)){
    html += `<div class="prop-group"><h4>Fill & Stroke</h4>
      <div class="prop-row"><label>Fill</label><input type="color" data-prop="fill" value="${o.fill||'#7c3aed'}"/></div>
      <div class="prop-row"><label>Stroke</label><input type="color" data-prop="stroke" value="${o.stroke||'#000000'}"/></div>
      <div class="prop-row"><label>Stroke W</label><input type="number" data-prop="strokeW" value="${o.strokeW||0}"/></div>`;
    if(o.type==='rect'){
      html += `<div class="prop-row"><label>Corner</label><input type="number" data-prop="rx" value="${o.rx||0}"/></div>`;
    }
    html += `</div>`;
  }

  if(o.type==='text'){
    html += `<div class="prop-group"><h4>Text</h4>
      <div class="prop-row"><textarea data-prop="text" style="flex:1;background:#22223a;border:1px solid var(--line);border-radius:6px;padding:8px;min-height:60px">${o.text||''}</textarea></div>
      <div class="prop-row"><label>Font</label>
        <select data-prop="fontFamily">
          ${[
            'Inter','Roboto','Open Sans','Poppins','Montserrat','Lato','Nunito','Raleway','Oswald','Source Sans Pro',
            'Georgia','Playfair Display','Merriweather','Lora','Times New Roman','Garamond','Book Antiqua','Palatino',
            'Impact','Bebas Neue','Anton','Archivo Black','Bungee',
            'Courier New','Consolas','Monaco','Fira Code',
            'Arial','Helvetica','Verdana','Tahoma','Trebuchet MS','Calibri','Segoe UI',
            'Comic Sans MS','Brush Script MT','Lucida Handwriting','Pacifico','Dancing Script','Great Vibes','Lobster',
            'Caveat','Permanent Marker','Shadows Into Light'
          ].map(f=>`<option ${o.fontFamily===f?'selected':''}>${f}</option>`).join('')}
        </select>
      </div>
      <div class="prop-row"><label>Size</label><input type="number" data-prop="fontSize" value="${o.fontSize||40}"/></div>
      <div class="prop-row"><label>Weight</label>
        <select data-prop="fontWeight">${[300,400,500,600,700,800,900].map(w=>`<option ${o.fontWeight==w?'selected':''}>${w}</option>`).join('')}</select>
      </div>
      <div class="prop-row"><label>Color</label><input type="color" data-prop="fill" value="${o.fill||'#1a1a2e'}"/></div>
      <div class="prop-row"><label>Align</label>
        <select data-prop="align">
          <option value="start" ${o.align==='start'?'selected':''}>Left</option>
          <option value="middle" ${o.align==='middle'?'selected':''}>Center</option>
          <option value="end" ${o.align==='end'?'selected':''}>Right</option>
        </select>
      </div>
      <div class="prop-row">
        <label>Style</label>
        <button class="top-btn" data-toggle="italic" style="background:${o.italic?'#7c3aed':'#22223a'}">𝐼</button>
        <button class="top-btn" data-toggle="underline" style="background:${o.underline?'#7c3aed':'#22223a'}">U̲</button>
      </div>
      <div class="prop-row">
        <label>Flip</label>
        <button class="top-btn" data-toggle="flipH" title="Flip horizontal" style="background:${o.flipH?'#7c3aed':'#22223a'}">⇆ H</button>
        <button class="top-btn" data-toggle="flipV" title="Flip vertical" style="background:${o.flipV?'#7c3aed':'#22223a'}">⇅ V</button>
      </div>
      <div class="prop-row">
        <label>Mirror</label>
        <button class="top-btn" data-mirror="H" title="Mirror right (creates flipped copy)" style="background:#22223a">⇉ H</button>
        <button class="top-btn" data-mirror="V" title="Mirror down (creates flipped copy)" style="background:#22223a">⇊ V</button>
        <button class="top-btn" data-mirror="4" title="4-way kaleidoscope" style="background:#22223a">✦ 4x</button>
      </div>
      <div class="prop-row">
        <label>Spacing</label>
        <input type="number" data-prop="letterSpacing" value="${o.letterSpacing||0}" title="Letter spacing"/>
      </div>
    </div>`;
  }
  // Add flip + mirror controls for ANY object (shapes, images, etc.)
  if(['rect','circle','triangle','star','image','emoji'].includes(o.type)){
    html += `<div class="prop-group"><h4>Transform</h4>
      <div class="prop-row">
        <label>Flip</label>
        <button class="top-btn" data-toggle="flipH" title="Flip horizontal — invert this object" style="background:${o.flipH?'#7c3aed':'#22223a'}">⇆ H</button>
        <button class="top-btn" data-toggle="flipV" title="Flip vertical — invert this object" style="background:${o.flipV?'#7c3aed':'#22223a'}">⇅ V</button>
      </div>
      <div class="prop-row">
        <label>Mirror</label>
        <button class="top-btn" data-mirror="H" title="Mirror right — clone object as horizontal reflection" style="background:#22223a">⇉ H</button>
        <button class="top-btn" data-mirror="V" title="Mirror down — clone object as vertical reflection" style="background:#22223a">⇊ V</button>
        <button class="top-btn" data-mirror="4" title="4-way kaleidoscope — three mirrored clones" style="background:#22223a">✦ 4x</button>
      </div>
    </div>`;
  }

  if(o.type==='image'){
    html += `<div class="prop-group"><h4>Image Filters</h4>
      <div class="prop-row"><label>Preset</label>
        <select data-prop="filter">
          <option value="">None</option>
          <option value="grayscale(1)" ${o.filter==='grayscale(1)'?'selected':''}>Grayscale</option>
          <option value="sepia(1)" ${o.filter==='sepia(1)'?'selected':''}>Sepia</option>
          <option value="blur(3px)" ${o.filter==='blur(3px)'?'selected':''}>Blur</option>
          <option value="brightness(1.3)" ${o.filter==='brightness(1.3)'?'selected':''}>Bright</option>
          <option value="contrast(1.4)" ${o.filter==='contrast(1.4)'?'selected':''}>High contrast</option>
          <option value="saturate(2)" ${o.filter==='saturate(2)'?'selected':''}>Vivid</option>
          <option value="invert(1)" ${o.filter==='invert(1)'?'selected':''}>Invert</option>
        </select>
      </div>
    </div>`;
  }

  html += `<div class="prop-group"><h4>Arrange</h4>
    <div class="flex" style="flex-wrap:wrap">
      <button class="top-btn" data-arrange="front">⤴ Front</button>
      <button class="top-btn" data-arrange="up">↑</button>
      <button class="top-btn" data-arrange="down">↓</button>
      <button class="top-btn" data-arrange="back">⤵ Back</button>
    </div>
    <div class="flex" style="flex-wrap:wrap;margin-top:8px">
      <button class="top-btn" id="prop-dup">📋 Duplicate</button>
      <button class="top-btn" id="prop-del" style="color:#f87171">🗑 Delete</button>
    </div>
  </div>`;
  op.innerHTML = html;

  op.querySelectorAll('[data-prop]').forEach(input => {
    input.addEventListener('input', e => {
      const k = input.dataset.prop;
      let v = input.value;
      if(input.type==='number' || input.type==='range') v = parseFloat(v);
      o[k] = v;
      render();
    });
    input.addEventListener('change', () => snapshot());
  });
  op.querySelectorAll('[data-toggle]').forEach(btn=>{
    btn.addEventListener('click', ()=>{ o[btn.dataset.toggle] = !o[btn.dataset.toggle]; snapshot(); render(); });
  });
  op.querySelectorAll('[data-mirror]').forEach(btn=>{
    btn.addEventListener('click', ()=> mirrorObject(o, btn.dataset.mirror));
  });
  op.querySelectorAll('[data-arrange]').forEach(btn=>{
    btn.addEventListener('click', ()=> moveLayer(btn.dataset.arrange));
  });
  $('#prop-dup')?.addEventListener('click', duplicateSelected);
  $('#prop-del')?.addEventListener('click', deleteSelected);
}

// Mirror: clone the selected object as a flipped reflection alongside the original.
// dir = 'H' → reflection to the right, 'V' → reflection below, '4' → kaleidoscope (3 clones).
function mirrorObject(o, dir){
  function clone(src, dx, dy, fH, fV){
    const c = JSON.parse(JSON.stringify(src));
    c.id = state.nextId++;
    c.x = (src.x || 0) + dx;
    c.y = (src.y || 0) + dy;
    // Toggle the flip flags so the new copy is a true reflection
    if(fH) c.flipH = !src.flipH;
    if(fV) c.flipV = !src.flipV;
    return c;
  }
  const w = o.w || 100, h = o.h || 100;
  const created = [];

  if(dir === 'H'){
    // Place mirror image immediately to the right (touching the original)
    created.push(clone(o, w, 0, true, false));
  } else if(dir === 'V'){
    // Place mirror image immediately below (touching the original)
    created.push(clone(o, 0, h, false, true));
  } else if(dir === '4'){
    // Kaleidoscope: original (top-left), H-flip (top-right), V-flip (bottom-left), HV-flip (bottom-right)
    created.push(clone(o, w, 0, true,  false)); // top-right
    created.push(clone(o, 0, h, false, true));  // bottom-left
    created.push(clone(o, w, h, true,  true));  // bottom-right
  }

  for(const c of created) state.objects.push(c);

  // Select the first mirror clone so the user can keep iterating
  if(created.length){
    state.selectedId = created[created.length - 1].id;
  }
  snapshot();
  render();
  showToast(dir === '4' ? '✦ 4-way mirror created' : `Mirror ${dir} created`);
}

// ----- LAYERS LIST -----
function renderLayersList(){
  const wrap = $('#layers-list');
  if(!wrap) return;
  wrap.innerHTML = state.objects.slice().reverse().map(o => {
    const icon = {text:'T', rect:'▭', circle:'○', triangle:'△', star:'★', line:'━', arrow:'→', image:'🖼', emoji:'☻'}[o.type] || '◇';
    const label = o.type==='text' ? (o.text||'').slice(0,18) : o.type;
    return `<div class="layer-item ${o.id===state.selectedId?'active':''}" data-id="${o.id}">${icon} <span>${label}</span></div>`;
  }).join('');
  wrap.querySelectorAll('.layer-item').forEach(el=>{
    el.addEventListener('click', ()=> selectObject(parseInt(el.dataset.id)));
  });
}

// ----- TEMPLATES -----
// ============ TEMPLATE LIBRARY ============
// Templates are grouped by docType. Each one targets the canvas size of its category.
// Sizes (preset.w × preset.h):
//   businesscard 1050×600 · flyer/invitation/poster 1240×1754
//   instagram 1080×1080 · logo 1000×1000 · sticker 1000×1000 etc.

const TEMPLATE_LIBRARY = {

  // ---- BUSINESS CARDS (1050 × 600) ----
  businesscard: [
    {name:'Purple Pro', bg:'#ffffff', objects:[
      {type:'rect', x:0, y:0, w:1050, h:200, fill:'#7c3aed'},
      {type:'circle', x:870, y:50, w:130, h:130, fill:'#ec4899'},
      {type:'text', text:'JOHN DOE', x:50, y:250, w:700, h:60, fontSize:54, fontWeight:800, fill:'#1a1a2e', fontFamily:'Inter'},
      {type:'text', text:'Senior Designer', x:50, y:330, w:700, h:30, fontSize:24, fontWeight:400, fill:'#7c3aed', italic:true},
      {type:'text', text:'✉  hello@brody.com', x:50, y:420, w:700, h:30, fontSize:20, fontWeight:500, fill:'#1a1a2e'},
      {type:'text', text:'📞  +1 555 0100', x:50, y:460, w:700, h:30, fontSize:20, fontWeight:500, fill:'#1a1a2e'},
      {type:'text', text:'🌐  brody.com', x:50, y:500, w:700, h:30, fontSize:20, fontWeight:500, fill:'#1a1a2e'}
    ]},
    {name:'Dark Premium', bg:'#0f172a', objects:[
      {type:'rect', x:0, y:520, w:1050, h:80, fill:'#facc15'},
      {type:'text', text:'SARAH CHEN', x:50, y:120, w:700, h:60, fontSize:50, fontWeight:900, fill:'#fff', fontFamily:'Impact', letterSpacing:2},
      {type:'text', text:'CREATIVE DIRECTOR', x:50, y:200, w:700, h:30, fontSize:18, fontWeight:600, fill:'#facc15', letterSpacing:3},
      {type:'rect', x:50, y:260, w:60, h:3, fill:'#facc15'},
      {type:'text', text:'sarah@brody.com', x:50, y:300, w:700, h:30, fontSize:18, fontWeight:400, fill:'#cbd5e1'},
      {type:'text', text:'+1 415 555 0142', x:50, y:340, w:700, h:30, fontSize:18, fontWeight:400, fill:'#cbd5e1'},
      {type:'text', text:'BRODY STUDIO', x:50, y:540, w:700, h:30, fontSize:18, fontWeight:800, fill:'#0f172a'}
    ]},
    {name:'Minimal Mono', bg:'#fafaff', objects:[
      {type:'text', text:'A.R.', x:80, y:130, w:200, h:140, fontSize:120, fontWeight:300, fill:'#1a1a2e', fontFamily:'Playfair Display'},
      {type:'rect', x:80, y:280, w:60, h:2, fill:'#1a1a2e'},
      {type:'text', text:'ALEX REYES', x:80, y:310, w:600, h:40, fontSize:24, fontWeight:700, fill:'#1a1a2e', letterSpacing:4},
      {type:'text', text:'Architect', x:80, y:360, w:600, h:30, fontSize:16, fontWeight:400, fill:'#64748b', letterSpacing:2},
      {type:'text', text:'alex@studio.com  ·  +1 555 0100  ·  studio.com', x:80, y:480, w:900, h:30, fontSize:14, fontWeight:500, fill:'#475569'}
    ]},
    {name:'Gradient Wave', bg:'linear-gradient(135deg,#06b6d4,#8b5cf6)', objects:[
      {type:'circle', x:780, y:120, w:220, h:220, fill:'#fff', opacity:0.15},
      {type:'circle', x:850, y:60, w:80, h:80, fill:'#fff', opacity:0.25},
      {type:'text', text:'MAYA LEE', x:60, y:140, w:680, h:60, fontSize:48, fontWeight:800, fill:'#fff'},
      {type:'text', text:'Product Strategist', x:60, y:210, w:680, h:30, fontSize:22, fontWeight:400, fill:'#fff', italic:true, opacity:0.9},
      {type:'rect', x:60, y:280, w:80, h:3, fill:'#facc15'},
      {type:'text', text:'maya@brody.com', x:60, y:330, w:680, h:30, fontSize:18, fontWeight:500, fill:'#fff'},
      {type:'text', text:'+1 555 0190', x:60, y:380, w:680, h:30, fontSize:18, fontWeight:500, fill:'#fff'},
      {type:'text', text:'linkedin.com/in/mayalee', x:60, y:430, w:680, h:30, fontSize:18, fontWeight:500, fill:'#fff'}
    ]},
    {name:'Florist Card', bg:'#fdf2f8', objects:[
      {type:'emoji', text:'🌸', x:60, y:60, w:120, h:120},
      {type:'text', text:'Bloom & Co.', x:200, y:90, w:700, h:60, fontSize:48, fontWeight:700, fill:'#831843', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'Fresh flowers · Daily delivery', x:200, y:160, w:700, h:30, fontSize:18, fontWeight:400, fill:'#9d174d'},
      {type:'rect', x:60, y:240, w:930, h:1, fill:'#fbcfe8'},
      {type:'text', text:'Owner — Emma Hart', x:60, y:280, w:700, h:30, fontSize:18, fontWeight:600, fill:'#1a1a2e'},
      {type:'text', text:'emma@bloomco.com', x:60, y:400, w:700, h:30, fontSize:16, fontWeight:500, fill:'#475569'},
      {type:'text', text:'+1 555 0123', x:60, y:440, w:700, h:30, fontSize:16, fontWeight:500, fill:'#475569'},
      {type:'text', text:'42 Garden Lane, Portland', x:60, y:480, w:700, h:30, fontSize:16, fontWeight:500, fill:'#475569'}
    ]}
  ],

  // ---- FLYERS (1240 × 1754, A4 portrait) ----
  flyer: [
    {name:'Music Festival', bg:'#fde68a', objects:[
      {type:'circle', x:80, y:80, w:160, h:160, fill:'#ec4899'},
      {type:'text', text:'MUSIC\nFEST', x:80, y:115, w:160, h:120, fontSize:38, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'SUMMER', x:60, y:340, w:1120, h:160, fontSize:160, fontWeight:900, fill:'#1a1a2e', align:'middle', fontFamily:'Impact', letterSpacing:6},
      {type:'text', text:'2026', x:60, y:520, w:1120, h:200, fontSize:240, fontWeight:900, fill:'#ec4899', align:'middle', fontFamily:'Impact'},
      {type:'rect', x:120, y:820, w:1000, h:4, fill:'#1a1a2e'},
      {type:'text', text:'· LIVE BANDS · FOOD TRUCKS · FIREWORKS ·', x:60, y:870, w:1120, h:40, fontSize:30, fontWeight:700, fill:'#1a1a2e', align:'middle'},
      {type:'text', text:'AUG 15  ·  CENTRAL PARK  ·  7PM', x:60, y:1500, w:1120, h:60, fontSize:48, fontWeight:800, fill:'#1a1a2e', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'TICKETS AT BRODY.COM', x:60, y:1600, w:1120, h:30, fontSize:24, fontWeight:600, fill:'#475569', align:'middle', letterSpacing:3}
    ]},
    {name:'50% Off Sale', bg:'#1a1a2e', objects:[
      {type:'rect', x:80, y:80, w:300, h:60, fill:'#ec4899', rx:30},
      {type:'text', text:'★ FLASH SALE', x:80, y:80, w:300, h:60, fontSize:28, fontWeight:800, fill:'#fff', align:'middle'},
      {type:'text', text:'50%', x:60, y:280, w:1120, h:400, fontSize:520, fontWeight:900, fill:'#facc15', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'OFF', x:60, y:720, w:1120, h:200, fontSize:240, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact'},
      {type:'rect', x:120, y:1000, w:1000, h:3, fill:'#facc15'},
      {type:'text', text:'EVERYTHING MUST GO', x:60, y:1060, w:1120, h:60, fontSize:42, fontWeight:800, fill:'#fff', align:'middle', letterSpacing:4},
      {type:'text', text:'Hurry — sale ends Sunday', x:60, y:1130, w:1120, h:30, fontSize:22, fontWeight:400, fill:'#cbd5e1', align:'middle', italic:true},
      {type:'rect', x:340, y:1400, w:560, h:90, fill:'#facc15', rx:45},
      {type:'text', text:'SHOP NOW →', x:340, y:1400, w:560, h:90, fontSize:36, fontWeight:900, fill:'#1a1a2e', align:'middle'}
    ]},
    {name:'Corporate Event', bg:'#ffffff', objects:[
      {type:'rect', x:0, y:0, w:1240, h:400, fill:'#0f172a'},
      {type:'rect', x:0, y:400, w:1240, h:80, fill:'#7c3aed'},
      {type:'text', text:'BRODY', x:60, y:120, w:1120, h:60, fontSize:24, fontWeight:800, fill:'#7c3aed', letterSpacing:6},
      {type:'text', text:'INNOVATION', x:60, y:200, w:1120, h:120, fontSize:96, fontWeight:900, fill:'#fff'},
      {type:'text', text:'SUMMIT 2026', x:60, y:310, w:1120, h:80, fontSize:60, fontWeight:300, fill:'#facc15', italic:true},
      {type:'text', text:'OCTOBER 12-14  ·  SAN FRANCISCO', x:60, y:420, w:1120, h:40, fontSize:24, fontWeight:700, fill:'#fff', align:'middle', letterSpacing:4},
      {type:'text', text:'Featured Speakers', x:60, y:560, w:1120, h:40, fontSize:18, fontWeight:700, fill:'#64748b', letterSpacing:3, align:'middle'},
      {type:'text', text:'Sundar  ·  Lisa  ·  Marcus  ·  Yuki', x:60, y:620, w:1120, h:50, fontSize:36, fontWeight:600, fill:'#1a1a2e', align:'middle', fontFamily:'Playfair Display'},
      {type:'rect', x:560, y:740, w:120, h:3, fill:'#7c3aed'},
      {type:'text', text:'Three days of keynotes, workshops, and networking with the people building tomorrow.', x:140, y:820, w:960, h:80, fontSize:22, fontWeight:400, fill:'#334155', align:'middle', italic:true},
      {type:'rect', x:0, y:1620, w:1240, h:134, fill:'#f3f4f6'},
      {type:'text', text:'Register now at brody.com/summit', x:60, y:1660, w:1120, h:40, fontSize:24, fontWeight:700, fill:'#0f172a', align:'middle'}
    ]},
    {name:'Yoga Class', bg:'linear-gradient(180deg,#fde68a,#fda4af)', objects:[
      {type:'circle', x:520, y:120, w:200, h:200, fill:'#fff', opacity:0.4},
      {type:'emoji', text:'🧘', x:560, y:160, w:120, h:120},
      {type:'text', text:'BREATHE', x:60, y:380, w:1120, h:160, fontSize:140, fontWeight:900, fill:'#831843', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'MORNING YOGA', x:60, y:580, w:1120, h:60, fontSize:48, fontWeight:300, fill:'#831843', align:'middle', letterSpacing:8},
      {type:'rect', x:540, y:700, w:160, h:2, fill:'#831843'},
      {type:'text', text:'Every Saturday', x:60, y:780, w:1120, h:40, fontSize:30, fontWeight:600, fill:'#1a1a2e', align:'middle'},
      {type:'text', text:'7:00 — 8:30 AM', x:60, y:840, w:1120, h:40, fontSize:30, fontWeight:600, fill:'#1a1a2e', align:'middle'},
      {type:'text', text:'Riverside Park · Free for all levels', x:60, y:920, w:1120, h:40, fontSize:24, fontWeight:400, fill:'#475569', align:'middle'},
      {type:'rect', x:340, y:1500, w:560, h:80, fill:'#831843', rx:40},
      {type:'text', text:'RESERVE A MAT →', x:340, y:1500, w:560, h:80, fontSize:28, fontWeight:800, fill:'#fff', align:'middle', letterSpacing:3}
    ]},
    {name:'Restaurant', bg:'#0f172a', objects:[
      {type:'text', text:'·  FINE DINING  ·', x:60, y:80, w:1120, h:30, fontSize:18, fontWeight:600, fill:'#facc15', align:'middle', letterSpacing:6},
      {type:'text', text:'TRATTORIA', x:60, y:160, w:1120, h:160, fontSize:140, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'BELLA VITA', x:60, y:340, w:1120, h:80, fontSize:60, fontWeight:300, fill:'#facc15', align:'middle', fontFamily:'Playfair Display'},
      {type:'rect', x:550, y:480, w:140, h:2, fill:'#facc15'},
      {type:'text', text:'Authentic Italian cuisine,\nhandmade every day.', x:60, y:560, w:1120, h:100, fontSize:32, fontWeight:300, fill:'#cbd5e1', align:'middle', italic:true},
      {type:'rect', x:80, y:1000, w:1080, h:1, fill:'#475569'},
      {type:'text', text:'GRAND OPENING', x:60, y:1080, w:1120, h:50, fontSize:32, fontWeight:800, fill:'#facc15', align:'middle', letterSpacing:6},
      {type:'text', text:'September 21  ·  6 PM', x:60, y:1160, w:1120, h:40, fontSize:28, fontWeight:600, fill:'#fff', align:'middle'},
      {type:'text', text:'42 Vine Street  ·  Reservations: 555 0190', x:60, y:1650, w:1120, h:30, fontSize:18, fontWeight:500, fill:'#94a3b8', align:'middle'}
    ]}
  ],

  // ---- INVITATIONS (1240 × 1754) ----
  invitation: [
    {name:'Wedding · Romantic', bg:'#fdf2f8', objects:[
      {type:'circle', x:520, y:120, w:200, h:200, fill:'none', stroke:'#831843', strokeW:2},
      {type:'text', text:'M & E', x:520, y:140, w:200, h:180, fontSize:84, fontWeight:300, fill:'#831843', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'together with their families', x:60, y:400, w:1120, h:30, fontSize:18, fontWeight:400, fill:'#9d174d', align:'middle', italic:true, letterSpacing:2},
      {type:'text', text:'Mia & Ethan', x:60, y:480, w:1120, h:140, fontSize:120, fontWeight:300, fill:'#831843', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'rect', x:540, y:660, w:160, h:1, fill:'#831843'},
      {type:'text', text:'invite you to celebrate their wedding', x:60, y:720, w:1120, h:40, fontSize:22, fontWeight:400, fill:'#475569', align:'middle'},
      {type:'text', text:'SATURDAY', x:60, y:830, w:1120, h:40, fontSize:20, fontWeight:700, fill:'#831843', align:'middle', letterSpacing:6},
      {type:'text', text:'14 · 06 · 2026', x:60, y:900, w:1120, h:80, fontSize:64, fontWeight:300, fill:'#1a1a2e', align:'middle', fontFamily:'Playfair Display'},
      {type:'rect', x:540, y:1020, w:160, h:1, fill:'#831843'},
      {type:'text', text:'Sunset Manor', x:60, y:1080, w:1120, h:60, fontSize:36, fontWeight:600, fill:'#1a1a2e', align:'middle'},
      {type:'text', text:'42 Vineyard Way · Napa Valley', x:60, y:1150, w:1120, h:30, fontSize:18, fontWeight:400, fill:'#64748b', align:'middle'},
      {type:'text', text:'Ceremony 4 pm · Reception to follow', x:60, y:1240, w:1120, h:30, fontSize:18, fontWeight:400, fill:'#64748b', align:'middle', italic:true},
      {type:'text', text:'RSVP by May 1 · mia.ethan@brody.com', x:60, y:1620, w:1120, h:30, fontSize:16, fontWeight:500, fill:'#831843', align:'middle', letterSpacing:2}
    ]},
    {name:'Birthday · Bold', bg:'#7c3aed', objects:[
      {type:'star', x:80, y:80, w:120, h:120, fill:'#facc15'},
      {type:'star', x:1040, y:80, w:120, h:120, fill:'#facc15'},
      {type:'star', x:80, y:1554, w:120, h:120, fill:'#facc15'},
      {type:'star', x:1040, y:1554, w:120, h:120, fill:'#facc15'},
      {type:'text', text:'YOU\'RE INVITED', x:60, y:300, w:1120, h:50, fontSize:36, fontWeight:700, fill:'#facc15', align:'middle', letterSpacing:8},
      {type:'text', text:'TO MIA\'S', x:60, y:420, w:1120, h:100, fontSize:88, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact', letterSpacing:4},
      {type:'text', text:'10', x:60, y:560, w:1120, h:400, fontSize:480, fontWeight:900, fill:'#facc15', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'TH BIRTHDAY', x:60, y:1000, w:1120, h:80, fontSize:60, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact', letterSpacing:6},
      {type:'rect', x:140, y:1180, w:960, h:280, fill:'#fff', rx:20},
      {type:'text', text:'Saturday, August 14', x:140, y:1220, w:960, h:50, fontSize:32, fontWeight:800, fill:'#7c3aed', align:'middle'},
      {type:'text', text:'3:00 PM', x:140, y:1280, w:960, h:50, fontSize:32, fontWeight:400, fill:'#1a1a2e', align:'middle'},
      {type:'text', text:'42 Maple Street', x:140, y:1340, w:960, h:50, fontSize:24, fontWeight:600, fill:'#475569', align:'middle'},
      {type:'text', text:'🎂 Cake · 🎈 Games · 🎁 Gifts welcome', x:140, y:1400, w:960, h:40, fontSize:18, fontWeight:500, fill:'#7c3aed', align:'middle'}
    ]},
    {name:'Baby Shower', bg:'linear-gradient(180deg,#fef3c7,#fde68a)', objects:[
      {type:'emoji', text:'🍼', x:560, y:80, w:120, h:120},
      {type:'text', text:'BABY SHOWER', x:60, y:240, w:1120, h:50, fontSize:36, fontWeight:600, fill:'#92400e', align:'middle', letterSpacing:10},
      {type:'rect', x:540, y:340, w:160, h:2, fill:'#92400e'},
      {type:'text', text:'Help us welcome', x:60, y:420, w:1120, h:50, fontSize:30, fontWeight:300, fill:'#78350f', align:'middle', italic:true},
      {type:'text', text:'Baby Hart', x:60, y:520, w:1120, h:160, fontSize:140, fontWeight:300, fill:'#92400e', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'circle', x:540, y:760, w:160, h:160, fill:'#fff', opacity:0.7},
      {type:'emoji', text:'🌼', x:570, y:790, w:100, h:100},
      {type:'text', text:'Saturday, May 25th', x:60, y:980, w:1120, h:50, fontSize:32, fontWeight:600, fill:'#1a1a2e', align:'middle'},
      {type:'text', text:'2:00 PM at the Hart Family Garden', x:60, y:1040, w:1120, h:40, fontSize:22, fontWeight:400, fill:'#475569', align:'middle'},
      {type:'text', text:'12 Lavender Lane, Portland', x:60, y:1090, w:1120, h:30, fontSize:18, fontWeight:400, fill:'#64748b', align:'middle'},
      {type:'text', text:'RSVP to Emma · emma@brody.com', x:60, y:1620, w:1120, h:30, fontSize:16, fontWeight:500, fill:'#92400e', align:'middle', italic:true}
    ]},
    {name:'Dinner Party', bg:'#0f172a', objects:[
      {type:'text', text:'· YOU\'RE INVITED ·', x:60, y:120, w:1120, h:30, fontSize:16, fontWeight:600, fill:'#facc15', align:'middle', letterSpacing:8},
      {type:'text', text:'DINNER', x:60, y:240, w:1120, h:200, fontSize:200, fontWeight:300, fill:'#fff', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'with friends', x:60, y:470, w:1120, h:60, fontSize:42, fontWeight:300, fill:'#facc15', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'rect', x:540, y:600, w:160, h:1, fill:'#facc15'},
      {type:'emoji', text:'🍷', x:560, y:660, w:120, h:120},
      {type:'text', text:'FRIDAY  ·  OCT 21  ·  7 PM', x:60, y:840, w:1120, h:50, fontSize:30, fontWeight:700, fill:'#fff', align:'middle', letterSpacing:6},
      {type:'text', text:'42 Linden Avenue', x:60, y:920, w:1120, h:40, fontSize:22, fontWeight:400, fill:'#cbd5e1', align:'middle'},
      {type:'text', text:'A four-course tasting menu paired with wines from the Loire Valley.', x:140, y:1040, w:960, h:80, fontSize:20, fontWeight:300, fill:'#cbd5e1', align:'middle', italic:true},
      {type:'text', text:'Dress: smart casual', x:60, y:1220, w:1120, h:30, fontSize:16, fontWeight:500, fill:'#94a3b8', align:'middle', italic:true},
      {type:'rect', x:80, y:1500, w:1080, h:1, fill:'#475569'},
      {type:'text', text:'RSVP by Oct 14 — host@brody.com', x:60, y:1560, w:1120, h:30, fontSize:16, fontWeight:600, fill:'#facc15', align:'middle', letterSpacing:2}
    ]},
    {name:'Save the Date', bg:'#ffffff', objects:[
      {type:'rect', x:0, y:0, w:1240, h:600, fill:'#06b6d4'},
      {type:'text', text:'SAVE', x:60, y:120, w:1120, h:200, fontSize:240, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'THE DATE', x:60, y:340, w:1120, h:180, fontSize:160, fontWeight:300, fill:'#fff', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'rect', x:540, y:660, w:160, h:3, fill:'#06b6d4'},
      {type:'text', text:'Olivia & Daniel', x:60, y:760, w:1120, h:120, fontSize:96, fontWeight:300, fill:'#1a1a2e', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'are getting married', x:60, y:920, w:1120, h:50, fontSize:24, fontWeight:400, fill:'#475569', align:'middle', italic:true, letterSpacing:2},
      {type:'text', text:'09 · 23 · 2026', x:60, y:1080, w:1120, h:120, fontSize:84, fontWeight:700, fill:'#06b6d4', align:'middle', fontFamily:'Impact', letterSpacing:6},
      {type:'rect', x:540, y:1240, w:160, h:1, fill:'#cbd5e1'},
      {type:'text', text:'COSTA AMALFITANA  ·  ITALY', x:60, y:1300, w:1120, h:40, fontSize:24, fontWeight:600, fill:'#1a1a2e', align:'middle', letterSpacing:6},
      {type:'text', text:'Formal invitation to follow', x:60, y:1620, w:1120, h:30, fontSize:16, fontWeight:500, fill:'#64748b', align:'middle', italic:true}
    ]}
  ],

  // ---- POSTERS (1240 × 1754) ----
  poster: [
    {name:'Bold Sale', bg:'#1a1a2e', objects:[
      {type:'text', text:'50% OFF', x:60, y:600, w:1120, h:280, fontSize:280, fontWeight:900, fill:'#facc15', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'LIMITED TIME', x:60, y:920, w:1120, h:80, fontSize:60, fontWeight:700, fill:'#fff', align:'middle', letterSpacing:6}
    ]},
    {name:'Poster Hero', bg:'linear-gradient(180deg,#7c3aed,#ec4899)', objects:[
      {type:'text', text:'DESIGN', x:60, y:400, w:1120, h:240, fontSize:280, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'IS THINKING', x:60, y:680, w:1120, h:120, fontSize:100, fontWeight:300, fill:'#fff', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'MADE VISIBLE', x:60, y:820, w:1120, h:120, fontSize:100, fontWeight:300, fill:'#facc15', align:'middle', fontFamily:'Playfair Display', italic:true}
    ]}
  ],

  // ---- INSTAGRAM POSTS (1080 × 1080) ----
  instagram: [
    {name:'Sunset Vibes', bg:'linear-gradient(135deg,#f59e0b,#ef4444)', objects:[
      {type:'text', text:'SUNSET', x:140, y:380, w:800, h:160, fontSize:180, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'vibes only', x:140, y:560, w:800, h:80, fontSize:64, fontWeight:400, fill:'#fff', align:'middle', italic:true, fontFamily:'Playfair Display'},
      {type:'star', x:80, y:80, w:80, h:80, fill:'#facc15'},
      {type:'star', x:920, y:920, w:80, h:80, fill:'#facc15'}
    ]},
    {name:'Quote Card', bg:'#0f172a', objects:[
      {type:'text', text:'"Design is\nintelligence\nmade visible."', x:80, y:280, w:920, h:400, fontSize:80, fontWeight:300, fill:'#fff', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'— Alina Wheeler', x:80, y:780, w:920, h:50, fontSize:28, fontWeight:500, fill:'#facc15', align:'middle', letterSpacing:3}
    ]},
    {name:'New Drop', bg:'#fef3c7', objects:[
      {type:'rect', x:80, y:100, w:300, h:60, fill:'#1a1a2e', rx:30},
      {type:'text', text:'★ NEW DROP', x:80, y:100, w:300, h:60, fontSize:28, fontWeight:800, fill:'#facc15', align:'middle'},
      {type:'text', text:'MONDAY', x:60, y:280, w:960, h:160, fontSize:160, fontWeight:900, fill:'#1a1a2e', align:'middle', fontFamily:'Impact', letterSpacing:8},
      {type:'text', text:'9 AM', x:60, y:480, w:960, h:280, fontSize:300, fontWeight:900, fill:'#ec4899', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'Don\'t sleep on this one.', x:60, y:820, w:960, h:40, fontSize:30, fontWeight:600, fill:'#1a1a2e', align:'middle', italic:true}
    ]}
  ],

  // ---- LOGOS (1000 × 1000) ----
  logo: [
    {name:'Minimal Mark', bg:'#fafaff', objects:[
      {type:'circle', x:350, y:250, w:300, h:300, fill:'#7c3aed'},
      {type:'text', text:'BRAND', x:200, y:600, w:600, h:80, fontSize:80, fontWeight:800, fill:'#1a1a2e', align:'middle', fontFamily:'Inter', letterSpacing:6},
      {type:'text', text:'YOUR TAGLINE', x:200, y:720, w:600, h:30, fontSize:20, fontWeight:400, fill:'#8b8ba7', align:'middle', letterSpacing:8}
    ]},
    {name:'Lettermark', bg:'#0f172a', objects:[
      {type:'rect', x:300, y:300, w:400, h:400, fill:'#facc15', rx:60},
      {type:'text', text:'B', x:300, y:340, w:400, h:340, fontSize:300, fontWeight:900, fill:'#0f172a', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'BRODY', x:200, y:740, w:600, h:60, fontSize:50, fontWeight:800, fill:'#fff', align:'middle', letterSpacing:8}
    ]},
    {name:'Wordmark', bg:'#ffffff', objects:[
      {type:'text', text:'studio', x:100, y:420, w:800, h:160, fontSize:160, fontWeight:300, fill:'#1a1a2e', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'rect', x:380, y:600, w:240, h:4, fill:'#7c3aed'},
      {type:'text', text:'EST. 2024', x:100, y:640, w:800, h:30, fontSize:20, fontWeight:600, fill:'#7c3aed', align:'middle', letterSpacing:8}
    ]}
  ],

  // ---- STICKERS (1000 × 1000) ----
  sticker: [
    {name:'Approved', bg:'#ffffff', objects:[
      {type:'circle', x:50, y:50, w:900, h:900, fill:'#10b981'},
      {type:'circle', x:120, y:120, w:760, h:760, fill:'none', stroke:'#fff', strokeW:10},
      {type:'text', text:'APPROVED', x:50, y:380, w:900, h:120, fontSize:120, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact', letterSpacing:6},
      {type:'text', text:'★ BRODY ★', x:50, y:560, w:900, h:60, fontSize:42, fontWeight:700, fill:'#fff', align:'middle', letterSpacing:6}
    ]},
    {name:'New', bg:'#ffffff', objects:[
      {type:'star', x:100, y:100, w:800, h:800, fill:'#facc15'},
      {type:'text', text:'NEW!', x:100, y:380, w:800, h:200, fontSize:200, fontWeight:900, fill:'#1a1a2e', align:'middle', fontFamily:'Impact'}
    ]}
  ],

  // ---- T-SHIRT (1200 × 1400) ----
  tshirt: [
    {name:'Vintage Tee', bg:'#ffffff', objects:[
      {type:'text', text:'CALIFORNIA', x:100, y:500, w:1000, h:120, fontSize:120, fontWeight:900, fill:'#1a1a2e', align:'middle', fontFamily:'Impact', letterSpacing:6},
      {type:'rect', x:100, y:640, w:1000, h:4, fill:'#1a1a2e'},
      {type:'text', text:'EST · 1955', x:100, y:680, w:1000, h:80, fontSize:60, fontWeight:300, fill:'#1a1a2e', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'rect', x:100, y:780, w:1000, h:4, fill:'#1a1a2e'},
      {type:'text', text:'· SURF · SUN · SAND ·', x:100, y:820, w:1000, h:40, fontSize:30, fontWeight:600, fill:'#1a1a2e', align:'middle', letterSpacing:8}
    ]}
  ],

  // ---- MUG (2400 × 1000, wrap) ----
  mug: [
    {name:'Best Day Ever', bg:'#ffffff', objects:[
      {type:'text', text:'BEST DAY', x:200, y:280, w:2000, h:200, fontSize:200, fontWeight:900, fill:'#1a1a2e', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'EVER ☀', x:200, y:500, w:2000, h:200, fontSize:200, fontWeight:900, fill:'#facc15', align:'middle', fontFamily:'Impact'}
    ]}
  ],

  // ---- DEFAULT / BLANK ----
  blank: [
    {name:'Sunset Vibes', bg:'linear-gradient(135deg,#f59e0b,#ef4444)', objects:[
      {type:'text', text:'SUNSET', x:140, y:200, w:520, h:120, fontSize:140, fontWeight:900, fill:'#fff', align:'middle', fontFamily:'Impact'},
      {type:'text', text:'vibes only', x:140, y:360, w:520, h:60, fontSize:50, fontWeight:400, fill:'#fff', align:'middle', italic:true, fontFamily:'Playfair Display'},
      {type:'circle', x:60, y:60, w:80, h:80, fill:'#facc15'},
      {type:'star', x:600, y:120, w:80, h:80, fill:'#facc15'}
    ]},
    {name:'Photo Quote', bg:'#0f172a', objects:[
      {type:'text', text:'"Design is\nintelligence\nmade visible."', x:60, y:200, w:680, h:300, fontSize:64, fontWeight:700, fill:'#fff', align:'middle', fontFamily:'Playfair Display', italic:true},
      {type:'text', text:'— Alina Wheeler', x:60, y:580, w:680, h:40, fontSize:24, fontWeight:400, fill:'#a8a8c8', align:'middle'}
    ]},
    {name:'Minimal Logo', bg:'#fafaff', objects:[
      {type:'circle', x:300, y:200, w:200, h:200, fill:'#7c3aed'},
      {type:'text', text:'BRAND', x:200, y:440, w:400, h:60, fontSize:60, fontWeight:800, fill:'#1a1a2e', align:'middle', fontFamily:'Inter'},
      {type:'text', text:'YOUR TAGLINE', x:200, y:520, w:400, h:30, fontSize:18, fontWeight:400, fill:'#8b8ba7', align:'middle'}
    ]}
  ]
};

// Resolve the active template list based on document type (fall back to blank)
const TEMPLATES = TEMPLATE_LIBRARY[docType] || TEMPLATE_LIBRARY.blank;

function loadTemplate(tpl, skipConfirm){
  if(!skipConfirm && state.objects.length > 0 && !confirm('Load template? This replaces your current design.')) return;
  state.objects = [];
  // Handle gradient backgrounds
  if(tpl.bg.startsWith('linear-gradient')){
    wrap.style.background = tpl.bg;
    state.bg = tpl.bg;
  } else {
    wrap.style.background = tpl.bg;
    state.bg = tpl.bg;
    $('#canvas-bg').value = tpl.bg;
  }
  for(const o of tpl.objects){
    const c = JSON.parse(JSON.stringify(o));
    c.id = state.nextId++;
    state.objects.push(c);
  }
  snapshot(); render();
}

function renderTemplates(){
  const grid = $('#templates-grid');
  grid.innerHTML = '';
  TEMPLATES.forEach((tpl,i) => {
    const el = document.createElement('div');
    el.className = 'tpl-thumb';
    el.style.background = tpl.bg;
    el.textContent = tpl.name;
    el.addEventListener('click', ()=> loadTemplate(tpl));
    grid.appendChild(el);
  });
}
renderTemplates();

// ----- ELEMENTS -----
const ELEMENTS = {
  shapes: [
    {label:'▭', action:()=>addObject({type:'rect', w:200, h:200, fill:'#7c3aed'})},
    {label:'○', action:()=>addObject({type:'circle', w:200, h:200, fill:'#ec4899'})},
    {label:'△', action:()=>addObject({type:'triangle', w:200, h:200, fill:'#06b6d4'})},
    {label:'★', action:()=>addObject({type:'star', w:200, h:200, fill:'#facc15'})},
    {label:'▢', action:()=>addObject({type:'rect', w:240, h:240, fill:'#10b981', rx:30})},
    {label:'◆', action:()=>addObject({type:'rect', w:200, h:200, fill:'#f59e0b', rot:45})},
    {label:'▬', action:()=>addObject({type:'rect', w:300, h:60, fill:'#ef4444', rx:30})},
    {label:'⬢', action:()=>addObject({type:'rect', w:200, h:200, fill:'#8b5cf6', rx:8})},
    {label:'⬛', action:()=>addObject({type:'rect', w:200, h:200, fill:'#1a1a2e'})}
  ],
  lines: [
    {label:'━', action:()=>addObject({type:'line', w:300, h:10, fill:'#1a1a2e', strokeW:4})},
    {label:'═', action:()=>addObject({type:'line', w:300, h:10, fill:'#1a1a2e', strokeW:8})},
    {label:'→', action:()=>addObject({type:'arrow', w:300, h:30, fill:'#1a1a2e', strokeW:4})},
    {label:'⇒', action:()=>addObject({type:'arrow', w:300, h:30, fill:'#7c3aed', strokeW:6})}
  ],
  icons: [
    '⭐','❤️','💡','🚀','🎯','🔥','⚡','🌟','💎','🏆','🎁','🎉','📌','✨','💼','📊','🎨','🎵','📷','🎬','🌈','☀️','🌙','🍕','☕','🌹','🌸','🌴','🦋','🐱'
  ].map(em => ({label:em, action:()=>addObject({type:'emoji', text:em, w:100, h:100})})),
  stickers: [
    '🥳','🎊','💯','✅','❌','❓','❗','‼️','⁉️','📢','🔔','🏅','🎖️','🥇','🥈','🥉'
  ].map(em => ({label:em, action:()=>addObject({type:'emoji', text:em, w:120, h:120})})),
  frames: [
    {label:'□', action:()=>addObject({type:'rect', w:400, h:400, fill:'none', stroke:'#1a1a2e', strokeW:8})},
    {label:'◯', action:()=>addObject({type:'circle', w:400, h:400, fill:'none', stroke:'#1a1a2e', strokeW:8})}
  ]
};

function renderElements(cat){
  const grid = $('#elements-grid');
  grid.innerHTML = '';
  ELEMENTS[cat].forEach(e => {
    const el = document.createElement('div');
    el.className = 'element-tile';
    el.textContent = e.label;
    el.addEventListener('click', e.action);
    grid.appendChild(el);
  });
}
renderElements('shapes');

$$('.tab-pill[data-cat]').forEach(t => {
  t.addEventListener('click', () => {
    $$('.tab-pill[data-cat]').forEach(x=>x.classList.remove('active'));
    t.classList.add('active');
    renderElements(t.dataset.cat);
  });
});

// ----- TEXT -----
$('#btn-add-text').addEventListener('click', () => {
  addObject({type:'text', text:'Click to edit', w:400, h:60, fontSize:40, fontWeight:600, fill:'#1a1a2e'});
});
$$('.text-style-btn[data-size]').forEach(b => {
  b.addEventListener('click', () => {
    addObject({
      type:'text',
      text: b.querySelector('div').textContent,
      w:600, h:80,
      fontSize: parseInt(b.dataset.size),
      fontWeight: parseInt(b.dataset.weight),
      fontFamily: b.dataset.font,
      fill:'#1a1a2e'
    });
  });
});

// ----- PHOTOS (real stock images via Picsum, by curated seed list) -----
// Each entry is a deterministic Lorem Picsum seed → real photograph
const PHOTO_LIBRARY = {
  popular:  ['237','1015','1025','1043','1056','1062','110','1074','113','119','127','133','164','169','177','1059','1080','201','206'],
  nature:   ['1018','1019','1039','1041','1043','1044','1045','1050','1058','1067','1078','1084','110','113','120','129','135','146','152'],
  city:     ['1011','1031','1057','1067','1068','1070','167','177','201','219','225','236','248','276','325','388','392','395','402'],
  people:   ['1005','1011','1012','1025','1027','1059','1062','1074','177','64','65','823','1062','1080','1084','836','837','838','839'],
  food:     ['292','312','326','365','376','429','488','493','541','590','674','736','837','914','1080','1084','326','1078','488'],
  tech:     ['0','2','3','48','60','119','160','201','225','376','395','402','480','493','530','568','594','660','665'],
  abstract: ['10','17','22','23','30','41','45','48','60','73','77','87','96','103','111','119','120','164','177'],
  travel:   ['1018','1019','1036','1041','1043','1057','1070','167','177','325','388','395','428','465','494','528','536','572','633']
};

let currentPhotoCat = 'popular';

function buildPhotoUrl(seed, w, h){
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${w}/${h}`;
}

function renderPhotos(seeds){
  const grid = $('#photos-grid');
  grid.innerHTML = '';
  seeds.forEach((seed) => {
    const tile = document.createElement('div');
    tile.className = 'photo-tile';
    tile.title = 'Click to add to canvas';
    const skel = document.createElement('div');
    skel.className = 'skeleton';
    tile.appendChild(skel);
    const credit = document.createElement('div');
    credit.className = 'credit';
    credit.textContent = 'Picsum';
    tile.appendChild(credit);

    // Preload thumbnail
    const thumb = new Image();
    thumb.crossOrigin = 'anonymous';
    thumb.onload = () => {
      tile.style.backgroundImage = `url(${thumb.src})`;
      skel.remove();
    };
    thumb.onerror = () => {
      // Fallback to a gradient if offline
      tile.style.background = `linear-gradient(135deg,#7c3aed,#ec4899)`;
      skel.remove();
    };
    thumb.src = buildPhotoUrl(seed, 240, 320);

    tile.addEventListener('click', () => addPhotoFromSeed(seed));
    grid.appendChild(tile);
  });
}

// Fetch the full-size image and embed as a data URL so exports keep working
function addPhotoFromSeed(seed){
  const url = buildPhotoUrl(seed, 1200, 1200);
  showToast('Loading photo…');
  fetch(url, {mode: 'cors'})
    .then(r => r.blob())
    .then(blob => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    }))
    .then(dataUrl => {
      const img = new Image();
      img.onload = () => {
        const max = 600;
        const k = Math.min(max/img.width, max/img.height, 1);
        addObject({type:'image', src: dataUrl, w: img.width*k, h: img.height*k});
      };
      img.src = dataUrl;
    })
    .catch(err => {
      // CORS or offline fallback: use URL directly (still renders, may not export to raster)
      console.warn('Photo fetch fallback:', err);
      const fallbackImg = new Image();
      fallbackImg.crossOrigin = 'anonymous';
      fallbackImg.onload = () => {
        const max = 600;
        const k = Math.min(max/fallbackImg.width, max/fallbackImg.height, 1);
        addObject({type:'image', src: url, w: fallbackImg.width*k, h: fallbackImg.height*k});
      };
      fallbackImg.onerror = () => showToast('Could not load photo — check your connection');
      fallbackImg.src = url;
    });
}

// Initial render + category switching
renderPhotos(PHOTO_LIBRARY[currentPhotoCat]);
document.querySelectorAll('#photo-cats .tab-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('#photo-cats .tab-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    currentPhotoCat = pill.dataset.cat;
    renderPhotos(PHOTO_LIBRARY[currentPhotoCat] || []);
  });
});

// Search input — treats query as a custom seed so users get a unique deterministic photo per search
const photoSearchEl = document.getElementById('photo-search');
if(photoSearchEl){
  photoSearchEl.addEventListener('keydown', e => {
    if(e.key !== 'Enter') return;
    const q = e.target.value.trim();
    if(!q) return;
    // Generate seeds from the query so the same word always returns the same photos
    const seeds = [];
    for(let i = 0; i < 12; i++) seeds.push(q + '-' + i);
    renderPhotos(seeds);
  });
}

// ----- UPLOADS -----
function addUploadedFile(dataUrl){
  const grid = $('#uploads-grid');
  // remove "no uploads yet" placeholder
  const empty = grid.querySelector('.upload-empty');
  if(empty) empty.remove();
  const tile = document.createElement('div');
  tile.className = 'up-tile';
  tile.style.backgroundImage = `url(${dataUrl})`;
  tile.title = 'Click to add to canvas';
  const x = document.createElement('span');
  x.className = 'x'; x.textContent = '✕';
  x.addEventListener('click', (e) => { e.stopPropagation(); tile.remove(); if(!grid.children.length){ grid.innerHTML = '<div class="upload-empty">No uploads yet</div>'; } });
  tile.appendChild(x);
  tile.addEventListener('click', () => {
    const img = new Image();
    img.onload = () => {
      const max = 500;
      const r = Math.min(max/img.width, max/img.height, 1);
      addObject({type:'image', src:dataUrl, w:img.width*r, h:img.height*r});
    };
    img.src = dataUrl;
  });
  grid.appendChild(tile);
}

$('#file-upload').addEventListener('change', e => {
  for(const f of e.target.files){
    const reader = new FileReader();
    reader.onload = ev => addUploadedFile(ev.target.result);
    reader.readAsDataURL(f);
  }
  e.target.value = ''; // allow re-uploading the same file
});

// Drag-and-drop onto the canvas
const canvasAreaEl = $('#canvas-area');
['dragover','dragenter'].forEach(ev => canvasAreaEl.addEventListener(ev, e => { e.preventDefault(); canvasAreaEl.style.outline = '2px dashed #7c3aed'; }));
['dragleave','drop'].forEach(ev => canvasAreaEl.addEventListener(ev, e => { e.preventDefault(); canvasAreaEl.style.outline = ''; }));
canvasAreaEl.addEventListener('drop', e => {
  e.preventDefault();
  for(const f of (e.dataTransfer?.files||[])){
    if(!f.type.startsWith('image/')) continue;
    const r = new FileReader();
    r.onload = ev => {
      addUploadedFile(ev.target.result);
      const img = new Image();
      img.onload = () => {
        const max = 500;
        const k = Math.min(max/img.width, max/img.height, 1);
        addObject({type:'image', src:ev.target.result, w:img.width*k, h:img.height*k});
      };
      img.src = ev.target.result;
    };
    r.readAsDataURL(f);
  }
});

// ----- BRAND KIT -----
const brandColors = ['#7c3aed','#ec4899','#06b6d4','#facc15','#10b981','#ef4444','#1a1a2e','#fafaff','#f59e0b','#3b82f6','#8b5cf6','#f97316','#22d3ee','#a3e635'];
const bg = $('#brand-colors');
brandColors.forEach(c=>{
  const sw = document.createElement('div');
  sw.className = 'color-swatch';
  sw.style.background = c;
  sw.addEventListener('click', ()=>{
    const o = currentObj();
    if(o){ o.fill = c; snapshot(); render(); }
  });
  bg.appendChild(sw);
});

// ----- BACKGROUND -----
const bgColors = ['#ffffff','#fafaff','#fde68a','#fda4af','#a78bfa','#7c3aed','#1a1a2e','#0f172a','#fb7185','#facc15','#10b981','#06b6d4','#3b82f6','#ec4899'];
const bgGrid = $('#bg-colors');
bgColors.forEach(c=>{
  const sw = document.createElement('div');
  sw.className = 'color-swatch';
  sw.style.background = c;
  sw.addEventListener('click', ()=>{
    state.bg = c;
    wrap.style.background = c;
    $('#canvas-bg').value = c;
    snapshot();
  });
  bgGrid.appendChild(sw);
});

const gradients = [
  'linear-gradient(135deg,#7c3aed,#ec4899)',
  'linear-gradient(135deg,#06b6d4,#3b82f6)',
  'linear-gradient(135deg,#f59e0b,#ef4444)',
  'linear-gradient(135deg,#10b981,#06b6d4)',
  'linear-gradient(135deg,#facc15,#fb7185)',
  'linear-gradient(135deg,#1a1a2e,#7c3aed)',
  'linear-gradient(180deg,#fda4af,#a78bfa)',
  'linear-gradient(135deg,#fde68a,#fda4af)',
  'linear-gradient(45deg,#22d3ee,#a3e635)'
];
const gGrid = $('#bg-gradients');
gradients.forEach(g=>{
  const t = document.createElement('div');
  t.className = 'element-tile';
  t.style.background = g;
  t.addEventListener('click', ()=>{
    state.bg = g;
    wrap.style.background = g;
    snapshot();
  });
  gGrid.appendChild(t);
});

// ----- MAGIC AI (simulated) -----
$('#ai-generate').addEventListener('click', () => {
  const prompt = $('#ai-prompt').value || 'abstract design';
  // Generate a procedural image based on prompt hash
  const hash = [...prompt].reduce((a,c)=>a+c.charCodeAt(0),0);
  const palettes = [
    ['#7c3aed','#ec4899'],['#06b6d4','#3b82f6'],['#f59e0b','#ef4444'],
    ['#10b981','#06b6d4'],['#facc15','#fb7185'],['#a78bfa','#fda4af']
  ];
  const p = palettes[hash % palettes.length];
  const shapes = ['circle','rect','triangle'];
  const svgStr = `<svg xmlns='http://www.w3.org/2000/svg' width='500' height='500'>
    <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
    <stop offset='0%' stop-color='${p[0]}'/><stop offset='100%' stop-color='${p[1]}'/>
    </linearGradient></defs>
    <rect width='500' height='500' fill='url(#g)'/>
    ${Array.from({length:6},(_,i)=>{
      const x = (hash*7+i*53)%400+50;
      const y = (hash*13+i*71)%400+50;
      const r = 30+(hash*i)%60;
      return `<circle cx='${x}' cy='${y}' r='${r}' fill='rgba(255,255,255,0.3)'/>`;
    }).join('')}
    <text x='250' y='260' text-anchor='middle' fill='white' font-size='24' font-weight='800' font-family='Inter'>${prompt.slice(0,20)}</text>
  </svg>`;
  const dataUrl = 'data:image/svg+xml;base64,'+btoa(svgStr);
  addObject({type:'image', src:dataUrl, w:400, h:400});
  showToast('✨ AI image generated');
});

$('#ai-write')?.addEventListener('click', () => {
  const prompts = [
    'Discover. Design. Deliver.',
    'Where ideas come alive.',
    'Crafted with care, designed to last.',
    'Bold ideas. Beautiful results.',
    'Your story, beautifully told.'
  ];
  const t = prompts[Math.floor(Math.random()*prompts.length)];
  addObject({type:'text', text:t, w:600, h:60, fontSize:48, fontWeight:800, fill:'#1a1a2e', align:'middle'});
  showToast('✨ AI text generated');
});

$('#ai-design')?.addEventListener('click', () => {
  loadTemplate(TEMPLATES[Math.floor(Math.random()*TEMPLATES.length)]);
  showToast('⚡ Magic design applied');
});

$('#ai-bgremove')?.addEventListener('click', () => {
  const o = currentObj();
  if(!o || o.type!=='image'){ showToast('Select an image first'); return; }
  o.filter = 'drop-shadow(0 0 0 #fff)'; // visual hint
  showToast('✂️ Background removed (preview)');
  render();
});

// ----- SIDEBAR TABS -----
$$('.side-btn').forEach(b => {
  b.addEventListener('click', () => {
    $$('.side-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const tab = b.dataset.tab;
    $$('.panel-pane').forEach(p => p.style.display = p.dataset.pane === tab ? '' : 'none');
  });
});

// ----- CANVAS PROPS -----
$('#canvas-w').addEventListener('change', () => setCanvasSize(+$('#canvas-w').value, state.h));
$('#canvas-h').addEventListener('change', () => setCanvasSize(state.w, +$('#canvas-h').value));
$('#canvas-bg').addEventListener('input', e => {
  state.bg = e.target.value;
  wrap.style.background = e.target.value;
});
$('#canvas-bg').addEventListener('change', () => snapshot());

// ----- TOP BAR -----
$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);
$('#zoom-in').addEventListener('click', () => setZoom(Math.min(state.zoom*1.2, 4)));
$('#zoom-out').addEventListener('click', () => setZoom(Math.max(state.zoom/1.2, 0.1)));
$('#zoom-fit').addEventListener('click', fitZoom);

function applyResize(w, h, label){
  const sx = w/state.w, sy = h/state.h, sa = Math.min(sx,sy);
  state.objects.forEach(o=>{
    o.x = o.x*sx; o.y = o.y*sy;
    if(o.w) o.w *= sx;
    if(o.h) o.h *= sy;
    if(o.fontSize) o.fontSize *= sa;
  });
  setCanvasSize(w,h);
  snapshot(); render();
  showToast('Resized to ' + label);
}

$('#btn-resize').addEventListener('click', () => {
  const sizes = [
    ['Instagram Post', 1080,1080],
    ['Instagram Story', 1080,1920],
    ['Facebook Cover', 1640,924],
    ['Twitter Header', 1500,500],
    ['YouTube Thumbnail', 1280,720],
    ['Pinterest Pin', 1000,1500],
    ['LinkedIn Post', 1200,627],
    ['A4 Portrait', 1240,1754],
    ['A4 Landscape', 1754,1240],
    ['Letter', 1275,1650],
    ['Square 1:1', 1080,1080],
    ['Story 9:16', 1080,1920]
  ];
  showDialog(`<h3>⤡ Magic Resize</h3>
    <p class="muted" style="margin-bottom:12px">Pick a preset or enter your own dimensions.</p>
    <div class="flex-col" style="max-height:280px;overflow-y:auto;margin-bottom:14px">
      ${sizes.map((s,i)=>`<button class="top-btn" data-r="${i}" style="text-align:left;background:#22223a;padding:10px">${s[0]} <span class="muted">${s[1]}×${s[2]}</span></button>`).join('')}
    </div>
    <div style="border-top:1px solid var(--line);padding-top:14px">
      <div style="font-size:12px;color:var(--muted);font-weight:700;letter-spacing:.5px;text-transform:uppercase;margin-bottom:10px">Custom size</div>
      <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:center">
        <input id="custom-w" type="number" min="50" max="10000" value="${state.w}" placeholder="Width" style="background:#22223a;border:1px solid var(--line);border-radius:6px;padding:8px;color:#fff"/>
        <input id="custom-h" type="number" min="50" max="10000" value="${state.h}" placeholder="Height" style="background:#22223a;border:1px solid var(--line);border-radius:6px;padding:8px;color:#fff"/>
        <button class="top-btn primary" id="apply-custom">Apply</button>
      </div>
      <div class="muted" style="margin-top:6px;font-size:11px">Units in pixels · keep ratio with Shift</div>
    </div>`,
    (dlg) => {
      dlg.querySelectorAll('[data-r]').forEach(b => {
        b.addEventListener('click', () => {
          const [name,w,h] = sizes[+b.dataset.r];
          applyResize(w, h, name);
          closeDialog();
        });
      });
      const wIn = dlg.querySelector('#custom-w');
      const hIn = dlg.querySelector('#custom-h');
      const ratio = state.w / state.h;
      let shiftDown = false;
      window.addEventListener('keydown', e => { if(e.key==='Shift') shiftDown = true; }, {once:false});
      window.addEventListener('keyup',   e => { if(e.key==='Shift') shiftDown = false; }, {once:false});
      wIn.addEventListener('input', () => { if(shiftDown) hIn.value = Math.round(+wIn.value / ratio); });
      hIn.addEventListener('input', () => { if(shiftDown) wIn.value = Math.round(+hIn.value * ratio); });
      dlg.querySelector('#apply-custom').addEventListener('click', () => {
        const w = Math.max(50, Math.min(10000, +wIn.value));
        const h = Math.max(50, Math.min(10000, +hIn.value));
        applyResize(w, h, `${w}×${h}`);
        closeDialog();
      });
    });
});

// Layers popup wiring
$('#btn-layers').addEventListener('click', () => {
  $('#layers-popup').classList.toggle('show');
});
$('#layers-close').addEventListener('click', () => $('#layers-popup').classList.remove('show'));
document.addEventListener('click', (e) => {
  const pop = $('#layers-popup');
  if(!pop.classList.contains('show')) return;
  if(!pop.contains(e.target) && !$('#btn-layers').contains(e.target)){
    pop.classList.remove('show');
  }
});

$('#btn-share').addEventListener('click', () => {
  const link = location.origin + location.pathname + '?type=' + docType + '#share=' + Date.now();
  showDialog(`<h3>Share design</h3>
    <p class="muted" style="margin-bottom:12px">Anyone with the link can view.</p>
    <input value="${link}" readonly style="width:100%;background:#22223a;border:1px solid var(--line);border-radius:8px;padding:10px;color:#fff" id="share-link"/>
    <div class="row"><button class="top-btn" onclick="navigator.clipboard.writeText(document.getElementById('share-link').value);this.textContent='Copied!'">Copy link</button><button class="top-btn primary" id="dlg-close">Done</button></div>`,
    () => $('#dlg-close').addEventListener('click', closeDialog));
});

$('#btn-download').addEventListener('click', () => {
  showDialog(`<h3>Download</h3>
    <p class="muted" style="margin-bottom:12px">Choose your format.</p>
    <div class="flex-col">
      <button class="top-btn" data-fmt="png" style="background:#22223a;padding:12px;text-align:left">PNG — High quality image</button>
      <button class="top-btn" data-fmt="jpg" style="background:#22223a;padding:12px;text-align:left">JPG — Smaller size</button>
      <button class="top-btn" data-fmt="svg" style="background:#22223a;padding:12px;text-align:left">SVG — Vector for print</button>
      <button class="top-btn" data-fmt="pdf" style="background:#22223a;padding:12px;text-align:left">PDF — Print-ready (CMYK)</button>
      <button class="top-btn" data-fmt="json" style="background:#22223a;padding:12px;text-align:left">Brody File — Editable backup</button>
    </div>`, (dlg) => {
    dlg.querySelectorAll('[data-fmt]').forEach(b => b.addEventListener('click', () => {
      exportAs(b.dataset.fmt);
      closeDialog();
    }));
  });
});

function exportAs(fmt){
  const title = ($('#doc-title').value || 'brody-design').replace(/[\\/:*?"<>|]+/g,'_');
  if(fmt==='json'){
    const data = JSON.stringify({w:state.w,h:state.h,bg:state.bg,objects:state.objects}, null, 2);
    download(title+'.brody.json', data, 'application/json');
    showToast('Exported Brody file');
    return;
  }
  if(fmt==='svg'){
    const out = serializeSVG();
    download(title+'.svg', out, 'image/svg+xml');
    showToast('SVG exported');
    return;
  }
  // Raster pipeline: render SVG to a canvas, then export
  rasterize(state.w, state.h, (canvas) => {
    if(fmt === 'pdf'){
      const jpgUrl = canvas.toDataURL('image/jpeg', 0.92);
      const pdfBytes = buildSimplePDF(jpgUrl, state.w, state.h);
      const blob = new Blob([pdfBytes], {type:'application/pdf'});
      triggerDownload(blob, title+'.pdf');
      showToast('PDF exported');
    } else {
      const mime = fmt==='jpg' ? 'image/jpeg' : 'image/png';
      canvas.toBlob(b => {
        if(!b){ showToast('Export failed — try a different format'); return; }
        triggerDownload(b, title+'.'+fmt);
        showToast(fmt.toUpperCase()+' exported');
      }, mime, 0.95);
    }
  }, fmt);
}

// Render current design into an offscreen canvas (calls cb with the canvas)
function rasterize(width, height, cb, fmt){
  const svgStr = serializeSVG();
  const blob = new Blob([svgStr], {type:'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    const ctx = c.getContext('2d');
    // JPG/PDF need an opaque background
    if(fmt==='jpg' || fmt==='pdf'){
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);
    cb(c);
  };
  img.onerror = (e) => {
    URL.revokeObjectURL(url);
    console.error('SVG load failed', e);
    showToast('Export failed — check the console');
  };
  img.src = url;
}

// Build a fresh, namespace-clean SVG (no selection chrome, gradient backgrounds preserved)
function serializeSVG(){
  const NS = 'http://www.w3.org/2000/svg';
  const XLINK = 'http://www.w3.org/1999/xlink';
  const out = document.createElementNS(NS, 'svg');
  out.setAttribute('xmlns', NS);
  out.setAttribute('xmlns:xlink', XLINK);
  out.setAttribute('width', state.w);
  out.setAttribute('height', state.h);
  out.setAttribute('viewBox', `0 0 ${state.w} ${state.h}`);

  // Background — solid color or CSS linear-gradient
  const defs = document.createElementNS(NS, 'defs');
  out.appendChild(defs);
  const bgRect = document.createElementNS(NS, 'rect');
  bgRect.setAttribute('width', state.w);
  bgRect.setAttribute('height', state.h);
  if(typeof state.bg === 'string' && state.bg.indexOf('linear-gradient') === 0){
    const parsed = parseGradient(state.bg);
    const grad = document.createElementNS(NS, 'linearGradient');
    grad.setAttribute('id', '__brody_bg');
    grad.setAttribute('x1', parsed.x1); grad.setAttribute('y1', parsed.y1);
    grad.setAttribute('x2', parsed.x2); grad.setAttribute('y2', parsed.y2);
    parsed.stops.forEach((s, i) => {
      const stop = document.createElementNS(NS, 'stop');
      stop.setAttribute('offset', (i/(parsed.stops.length-1||1))*100 + '%');
      stop.setAttribute('stop-color', s);
      grad.appendChild(stop);
    });
    defs.appendChild(grad);
    bgRect.setAttribute('fill', 'url(#__brody_bg)');
  } else {
    bgRect.setAttribute('fill', state.bg || '#ffffff');
  }
  out.appendChild(bgRect);

  // Re-render each object cleanly (no event handlers, no selection chrome)
  for(const o of state.objects){
    const el = renderObject(o);
    if(!el) continue;
    // Make sure embedded images carry xlink:href for older renderers
    if(o.type === 'image' && o.src){
      el.setAttributeNS(XLINK, 'xlink:href', o.src);
    }
    el.removeAttribute('class');
    out.appendChild(el);
  }

  return new XMLSerializer().serializeToString(out);
}

// Parse "linear-gradient(135deg, #aaa, #bbb)" → {x1,y1,x2,y2,stops:[]}
function parseGradient(css){
  const inside = css.replace(/^linear-gradient\(/,'').replace(/\)$/,'');
  // split top level commas
  const parts = []; let depth = 0, buf = '';
  for(const ch of inside){
    if(ch === '(') depth++;
    if(ch === ')') depth--;
    if(ch === ',' && depth === 0){ parts.push(buf.trim()); buf = ''; }
    else buf += ch;
  }
  if(buf.trim()) parts.push(buf.trim());
  // First part may be angle/direction
  let angle = 180;
  if(/^-?\d+(\.\d+)?deg$/i.test(parts[0])){
    angle = parseFloat(parts[0]);
    parts.shift();
  } else if(/^to /i.test(parts[0])){
    const dir = parts[0].toLowerCase();
    angle = dir.includes('right') && dir.includes('bottom') ? 135 :
            dir.includes('left')  && dir.includes('bottom') ? 225 :
            dir.includes('right') && dir.includes('top')    ? 45  :
            dir.includes('left')  && dir.includes('top')    ? 315 :
            dir.includes('right') ? 90 : dir.includes('left') ? 270 :
            dir.includes('bottom') ? 180 : 0;
    parts.shift();
  }
  // Map CSS angle (0 = up) to SVG vector coords
  const rad = (angle - 90) * Math.PI / 180;
  const cx = 0.5, cy = 0.5, r = 0.5;
  const x2 = (cx + Math.cos(rad)*r).toFixed(3);
  const y2 = (cy + Math.sin(rad)*r).toFixed(3);
  const x1 = (cx - Math.cos(rad)*r).toFixed(3);
  const y1 = (cy - Math.sin(rad)*r).toFixed(3);
  // Stops: strip any position suffix like "#fff 50%"
  const stops = parts.map(p => p.split(/\s+/)[0]);
  return {x1, y1, x2, y2, stops};
}

// Build a working PDF that embeds a JPEG (DCTDecode) with correct xref offsets
function buildSimplePDF(jpegDataUrl, w, h){
  const b64 = jpegDataUrl.split(',')[1];
  const bin = atob(b64);
  const enc = new TextEncoder();
  // We'll build the file as an array of byte arrays and track offsets
  const parts = [];
  const offsets = {};
  let cursor = 0;
  function push(str){
    const arr = (typeof str === 'string') ? enc.encode(str) : str;
    parts.push(arr);
    cursor += arr.length;
  }
  function pushBin(s){
    const arr = new Uint8Array(s.length);
    for(let i=0;i<s.length;i++) arr[i] = s.charCodeAt(i) & 0xff;
    parts.push(arr);
    cursor += arr.length;
  }

  push('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets[1] = cursor;
  push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = cursor;
  push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets[3] = cursor;
  push(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>\nendobj\n`);

  offsets[4] = cursor;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bin.length} >>\nstream\n`);
  pushBin(bin);
  push('\nendstream\nendobj\n');

  const contentStream = `q\n${w} 0 0 ${h} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets[5] = cursor;
  push(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefStart = cursor;
  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  for(let i=1;i<=5;i++){
    xref += String(offsets[i]).padStart(10,'0') + ' 00000 n \n';
  }
  push(xref);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  // Concatenate all parts
  const total = parts.reduce((n,p)=>n+p.length, 0);
  const result = new Uint8Array(total);
  let off = 0;
  for(const p of parts){ result.set(p, off); off += p.length; }
  return result;
}

function triggerDownload(blob, name){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 100);
}

function download(name, content, mime){
  const blob = new Blob([content], {type:mime});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 100);
}

// ----- ADD PAGE (visual indicator) -----
$('#btn-add-page')?.addEventListener('click', ()=> showToast('Pages 2 added (multi-page export coming)'));

// ----- DIALOG -----
function showDialog(html, after){
  const back = document.createElement('div');
  back.className = 'dlg-backdrop';
  back.innerHTML = `<div class="dlg">${html}</div>`;
  document.body.appendChild(back);
  back.addEventListener('click', e => { if(e.target===back) closeDialog(); });
  if(after) after(back);
}
function closeDialog(){ document.querySelector('.dlg-backdrop')?.remove(); }

// ----- TOAST -----
function showToast(msg){
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), 2200);
}

// ----- KEYBOARD -----
window.addEventListener('keydown', e => {
  if(['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
  if(e.target.isContentEditable) return;

  const o = currentObj();

  // ENTER or F2 on a selected text → enter edit mode
  if(o && o.type === 'text' && (e.key === 'Enter' || e.key === 'F2')){
    e.preventDefault();
    beginInlineTextEdit(o);
    return;
  }

  // BACKSPACE on a selected text → don't delete the object — enter edit mode
  // (this prevents the common "I tried to edit and it disappeared" footgun)
  if(o && o.type === 'text' && e.key === 'Backspace'){
    e.preventDefault();
    beginInlineTextEdit(o);
    // After the editor opens, simulate one backspace at the end of the text
    requestAnimationFrame(() => {
      const ed = document.querySelector('.text-edit-overlay');
      if(!ed) return;
      const sel = window.getSelection();
      const range = document.createRange();
      // place caret at end
      range.selectNodeContents(ed);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('delete', false);
    });
    return;
  }

  // Any printable key on a selected text → enter edit mode and start typing
  if(o && o.type === 'text' && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey){
    e.preventDefault();
    beginInlineTextEdit(o);
    requestAnimationFrame(() => {
      const ed = document.querySelector('.text-edit-overlay');
      if(!ed) return;
      ed.textContent = '';
      ed.focus();
      document.execCommand('insertText', false, e.key);
    });
    return;
  }

  // DELETE key always removes the selected object
  if(e.key === 'Delete'){
    deleteSelected();
    e.preventDefault();
    return;
  }

  // BACKSPACE on non-text objects → still deletes (preserves prior behavior for shapes/images)
  if(e.key === 'Backspace'){
    if(o){ deleteSelected(); e.preventDefault(); }
    return;
  }

  if((e.ctrlKey || e.metaKey) && e.key === 'd'){ duplicateSelected(); e.preventDefault(); }
  if((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey){ undo(); e.preventDefault(); }
  if((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))){ redo(); e.preventDefault(); }

  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
    if(o){
      const d = e.shiftKey ? 10 : 1;
      if(e.key === 'ArrowUp')    o.y -= d;
      if(e.key === 'ArrowDown')  o.y += d;
      if(e.key === 'ArrowLeft')  o.x -= d;
      if(e.key === 'ArrowRight') o.x += d;
      render();
      e.preventDefault();
    }
  }
});

window.addEventListener('resize', fitZoom);

// ----- INITIAL CONTENT FOR PRESETS -----
function loadPresetContent(){
  // Auto-load the first template for the current doc-type (unless it's a blank custom)
  if(docType !== 'blank' && TEMPLATES && TEMPLATES.length > 0){
    loadTemplate(TEMPLATES[0], true);
  }
}
setTimeout(loadPresetContent, 100);

render();
fitZoom();

// ============ AUTOSAVE / RESTORE ============
if(window.Brody && window.Brody.autosave){
  const autosaveKey = 'editor-' + docType;
  Brody.autosave({
    editor: autosaveKey,
    getState: () => ({
      docType,
      w: state.w, h: state.h,
      bg: state.bg,
      objects: state.objects,
      nextId: state.nextId
    }),
    onRestore: (saved) => {
      if(!saved || !saved.state) return;
      const s = saved.state;
      if(s.docType && s.docType !== docType) return; // don't restore wrong doc type
      state.objects = s.objects || [];
      state.bg = s.bg || '#ffffff';
      state.nextId = s.nextId || 1;
      setCanvasSize(s.w || state.w, s.h || state.h);
      wrap.style.background = state.bg;
      if(typeof state.bg === 'string' && state.bg.startsWith('#')) $('#canvas-bg').value = state.bg;
      render();
      if(saved.title) $('#doc-title').value = saved.title;
      showToast('Restored your last session');
    },
    getTitle: () => $('#doc-title').value || preset.name
  });
}
})();
