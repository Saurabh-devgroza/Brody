// Brody Video Editor — working timeline, trim, overlays, captions, filters, export
(()=>{
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);

// ============ STATE ============
const state = {
  videoSrc: null,
  videoDuration: 0,
  trimIn: 0,
  trimOut: null,  // null = end of video
  filter: '',
  speed: 1,
  volume: 1,
  muted: false,
  textOverlays: [],   // {id, text, x, y, fontSize, color, startTime, endTime}
  captions: [],       // {id, text, startTime, endTime}
  audioTracks: [],    // {id, src, name, duration}
  transition: 'none',
  selectedOverlayId: null,
  nextId: 1,
  history: []
};

const video = $('#ve-video');
const overlayLayer = $('#overlay-layer');
const audioElements = new Map(); // id -> HTMLAudioElement

if(new URLSearchParams(location.search).get('mode') === 'youtube'){
  $('#ve-mode').textContent = 'YouTube Video Editor (16:9)';
}

// ============ HELPERS ============
function fmt(s){
  s = Math.max(0, s || 0);
  const m = Math.floor(s/60);
  const sec = Math.floor(s%60);
  return String(m).padStart(2,'0') + ':' + String(sec).padStart(2,'0');
}
function fmtMs(s){
  s = Math.max(0, s || 0);
  const m = Math.floor(s/60);
  return String(m).padStart(2,'0') + ':' + (s%60).toFixed(1).padStart(4,'0');
}

// ============ VIDEO UPLOAD ============
$('#ve-upload').addEventListener('change', e => {
  const f = e.target.files[0]; if(!f) return;
  loadVideoFile(f);
  e.target.value = '';
});

function loadVideoFile(file){
  const url = URL.createObjectURL(file);
  loadVideoUrl(url);
  $('#doc-title').value = (file.name || 'video').replace(/\.[^.]+$/, '');
}
function loadVideoUrl(url){
  state.videoSrc = url;
  video.src = url;
  video.style.display = 'block';
  $('#ve-empty').style.display = 'none';
  state.trimIn = 0; state.trimOut = null;
  state.textOverlays = []; state.captions = [];
  renderOverlays(); renderCaptions(); renderTextClips();
  updateTrimDisplay();
}

video.addEventListener('loadedmetadata', () => {
  state.videoDuration = video.duration;
  updateTimeDisplay();
  renderVideoClip();
});
video.addEventListener('timeupdate', () => {
  const pct = (video.currentTime / (state.videoDuration || 1)) * 100;
  $('#ph-video').style.left = pct + '%';
  updateTimeDisplay();
  updateOverlayVisibility();
  updateCurrentCaption();
  // Enforce trim end
  if(state.trimOut != null && video.currentTime >= state.trimOut){
    video.pause();
    $('#ve-play').textContent = '▶';
  }
});
video.addEventListener('ended', () => { $('#ve-play').textContent = '▶'; });
video.addEventListener('play',  () => { $('#ve-play').textContent = '⏸'; playAudioTracks(); });
video.addEventListener('pause', () => { $('#ve-play').textContent = '▶'; pauseAudioTracks(); });

function updateTimeDisplay(){
  $('#ve-time').textContent = fmt(video.currentTime) + ' / ' + fmt(state.videoDuration);
}

// ============ DRAG & DROP ============
const stage = document.querySelector('.ve-stage');
['dragover','dragenter'].forEach(ev => stage.addEventListener(ev, e => { e.preventDefault(); stage.style.outline = '2px dashed #facc15'; }));
['dragleave','drop'].forEach(ev => stage.addEventListener(ev, e => { e.preventDefault(); stage.style.outline = ''; }));
stage.addEventListener('drop', e => {
  e.preventDefault();
  const f = e.dataTransfer.files[0];
  if(f && f.type.startsWith('video/')) loadVideoFile(f);
});

// ============ SAMPLE VIDEO ============
$('#ve-sample').addEventListener('click', () => {
  // Use Google's public Big Buck Bunny preview which CORS allows on most browsers
  loadVideoUrl('https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4');
  $('#doc-title').value = 'Sample';
});

// ============ PLAYBACK CONTROLS ============
$('#ve-play').addEventListener('click', () => {
  if(!state.videoSrc) return;
  if(video.paused){
    if(state.trimIn != null && video.currentTime < state.trimIn) video.currentTime = state.trimIn;
    video.play();
  } else {
    video.pause();
  }
});
$('#ve-back-frame').addEventListener('click', () => {
  if(state.videoSrc) video.currentTime = Math.max(0, video.currentTime - 1/30);
});
$('#ve-fwd-frame').addEventListener('click', () => {
  if(state.videoSrc) video.currentTime = Math.min(state.videoDuration, video.currentTime + 1/30);
});
$('#ve-mute').addEventListener('click', () => {
  state.muted = !state.muted;
  video.muted = state.muted;
  $('#ve-mute').textContent = state.muted ? '🔇' : '🔊';
});
$('#ve-fullscreen').addEventListener('click', () => {
  const p = $('#ve-player');
  if(document.fullscreenElement) document.exitFullscreen();
  else p.requestFullscreen?.();
});
$('#ve-speed').addEventListener('change', e => {
  state.speed = parseFloat(e.target.value);
  video.playbackRate = state.speed;
});
$('#ve-vol').addEventListener('input', e => {
  state.volume = parseFloat(e.target.value);
  video.volume = state.volume;
});
$('#ve-filter').addEventListener('change', e => {
  state.filter = e.target.value;
  video.style.filter = state.filter;
});

// ============ TIMELINE CLICK TO SEEK ============
$('#track-video').addEventListener('click', e => {
  if(!state.videoSrc || e.target.classList.contains('clip') || e.target.closest('.clip')) return;
  const r = e.currentTarget.getBoundingClientRect();
  const pct = (e.clientX - r.left) / r.width;
  video.currentTime = Math.max(0, Math.min(state.videoDuration, pct * state.videoDuration));
});

// ============ TRIM ============
$('#ve-set-in').addEventListener('click', () => {
  state.trimIn = video.currentTime;
  if(state.trimOut != null && state.trimOut <= state.trimIn) state.trimOut = null;
  updateTrimDisplay();
  renderVideoClip();
});
$('#ve-set-out').addEventListener('click', () => {
  state.trimOut = video.currentTime;
  if(state.trimOut <= state.trimIn){ alert('End must be after start.'); state.trimOut = null; }
  updateTrimDisplay();
  renderVideoClip();
});
$('#ve-trim-reset').addEventListener('click', () => {
  state.trimIn = 0; state.trimOut = null;
  updateTrimDisplay();
  renderVideoClip();
});
function updateTrimDisplay(){
  if(state.trimOut == null){
    $('#ve-trim-display').textContent = 'No trim set — using full ' + fmtMs(state.videoDuration);
  } else {
    $('#ve-trim-display').textContent = `Trim: ${fmtMs(state.trimIn)} → ${fmtMs(state.trimOut)}  ·  Duration: ${(state.trimOut - state.trimIn).toFixed(1)}s`;
  }
}

function renderVideoClip(){
  const strip = $('#track-video');
  strip.querySelectorAll('.clip').forEach(c => c.remove());
  if(!state.videoSrc || !state.videoDuration) return;
  const inPct  = (state.trimIn / state.videoDuration) * 100;
  const outPct = ((state.trimOut == null ? state.videoDuration : state.trimOut) / state.videoDuration) * 100;
  const clip = document.createElement('div');
  clip.className = 'clip video';
  clip.style.left = inPct + '%';
  clip.style.width = (outPct - inPct) + '%';
  clip.textContent = `🎬 Video · ${fmt((state.trimOut||state.videoDuration) - state.trimIn)}`;
  // Add trim handles
  const lh = document.createElement('div');
  lh.className = 'trim-h left';
  const rh = document.createElement('div');
  rh.className = 'trim-h right';
  clip.appendChild(lh); clip.appendChild(rh);
  strip.insertBefore(clip, strip.firstChild);
  // Drag handles to trim
  const dragHandle = (h, isStart) => {
    h.addEventListener('mousedown', e => {
      e.stopPropagation(); e.preventDefault();
      const start = e.clientX;
      const r = strip.getBoundingClientRect();
      const originalIn  = state.trimIn;
      const originalOut = state.trimOut == null ? state.videoDuration : state.trimOut;
      const move = ev => {
        const dx = (ev.clientX - start) / r.width;
        const dSec = dx * state.videoDuration;
        if(isStart){
          state.trimIn = Math.max(0, Math.min(originalOut - 0.5, originalIn + dSec));
        } else {
          state.trimOut = Math.max(state.trimIn + 0.5, Math.min(state.videoDuration, originalOut + dSec));
        }
        renderVideoClip();
        updateTrimDisplay();
      };
      const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });
  };
  dragHandle(lh, true);
  dragHandle(rh, false);
}

// ============ TEXT OVERLAYS ============
$('#ve-add-text').addEventListener('click', () => {
  if(!state.videoSrc) return alert('Upload a video first.');
  const overlay = {
    id: state.nextId++,
    text: 'Your text here',
    x: 50,   // percentage of stage width
    y: 80,   // percentage of stage height
    fontSize: 40,
    color: '#ffffff',
    weight: 800,
    startTime: video.currentTime,
    endTime: Math.min(state.videoDuration, video.currentTime + 3)
  };
  state.textOverlays.push(overlay);
  state.selectedOverlayId = overlay.id;
  renderOverlays();
  renderTextClips();
  renderTextProps();
});

function renderOverlays(){
  overlayLayer.innerHTML = '';
  for(const ov of state.textOverlays){
    const el = document.createElement('div');
    el.className = 've-text-overlay' + (state.selectedOverlayId === ov.id ? ' selected' : '');
    el.style.left = ov.x + '%';
    el.style.top  = ov.y + '%';
    el.style.transform = 'translate(-50%, -50%)';
    el.style.fontSize = ov.fontSize + 'px';
    el.style.color = ov.color;
    el.style.fontWeight = ov.weight;
    el.dataset.id = ov.id;
    el.textContent = ov.text;
    attachOverlayDrag(el, ov);
    overlayLayer.appendChild(el);
  }
  overlayLayer.style.pointerEvents = state.textOverlays.length ? 'auto' : 'none';
  updateOverlayVisibility();
}

function updateOverlayVisibility(){
  const t = video.currentTime;
  [...overlayLayer.children].forEach(el => {
    const ov = state.textOverlays.find(o => o.id == el.dataset.id);
    if(!ov) return;
    el.style.display = (t >= ov.startTime && t <= ov.endTime) ? '' : 'none';
  });
}

function attachOverlayDrag(el, ov){
  el.addEventListener('mousedown', e => {
    e.stopPropagation();
    state.selectedOverlayId = ov.id;
    renderOverlays();
    renderTextProps();
    const stage = $('#ve-player').getBoundingClientRect();
    const startX = e.clientX, startY = e.clientY;
    const ox = ov.x, oy = ov.y;
    const move = ev => {
      ov.x = Math.max(0, Math.min(100, ox + (ev.clientX - startX) / stage.width * 100));
      ov.y = Math.max(0, Math.min(100, oy + (ev.clientY - startY) / stage.height * 100));
      el.style.left = ov.x + '%';
      el.style.top  = ov.y + '%';
    };
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
  el.addEventListener('dblclick', e => {
    e.stopPropagation();
    const t = prompt('Edit text:', ov.text);
    if(t !== null){ ov.text = t; renderOverlays(); renderTextClips(); }
  });
}

overlayLayer.addEventListener('mousedown', e => {
  if(e.target === overlayLayer){
    state.selectedOverlayId = null;
    renderOverlays();
    renderTextProps();
  }
});

function renderTextClips(){
  const strip = $('#track-text');
  strip.innerHTML = '';
  if(!state.videoDuration) return;
  state.textOverlays.forEach(ov => {
    const inPct  = (ov.startTime / state.videoDuration) * 100;
    const wPct   = ((ov.endTime - ov.startTime) / state.videoDuration) * 100;
    const clip = document.createElement('div');
    clip.className = 'clip text';
    clip.style.left = inPct + '%';
    clip.style.width = wPct + '%';
    clip.textContent = (ov.text || '').slice(0, 18);
    clip.dataset.id = ov.id;
    const lh = document.createElement('div'); lh.className = 'trim-h left';
    const rh = document.createElement('div'); rh.className = 'trim-h right';
    clip.appendChild(lh); clip.appendChild(rh);
    strip.appendChild(clip);
    // Click to select
    clip.addEventListener('click', e => {
      if(e.target.classList.contains('trim-h')) return;
      state.selectedOverlayId = ov.id;
      renderOverlays();
      renderTextProps();
    });
    // Drag handles to change timing
    const drag = (h, isStart) => {
      h.addEventListener('mousedown', e => {
        e.stopPropagation();
        const r = strip.getBoundingClientRect();
        const startX = e.clientX;
        const origStart = ov.startTime, origEnd = ov.endTime;
        const move = ev => {
          const dSec = (ev.clientX - startX) / r.width * state.videoDuration;
          if(isStart) ov.startTime = Math.max(0, Math.min(origEnd - 0.2, origStart + dSec));
          else        ov.endTime   = Math.max(origStart + 0.2, Math.min(state.videoDuration, origEnd + dSec));
          renderTextClips(); updateOverlayVisibility();
        };
        const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
        window.addEventListener('mousemove', move);
        window.addEventListener('mouseup', up);
      });
    };
    drag(lh, true); drag(rh, false);
  });
}

function renderTextProps(){
  const wrap = $('#text-props');
  const ov = state.textOverlays.find(o => o.id === state.selectedOverlayId);
  if(!ov){
    wrap.className = 'muted';
    wrap.style.fontSize = '12px';
    wrap.innerHTML = 'Click a text overlay to edit it.';
    return;
  }
  wrap.className = '';
  wrap.style.fontSize = '';
  wrap.innerHTML = `
    <div class="prop-row"><label>Text</label><input type="text" id="ov-text" value="${escapeHtml(ov.text)}" style="background:#22223a;border:1px solid var(--line);border-radius:6px;padding:5px;color:#fff;font:inherit;flex:1"></div>
    <div class="prop-row"><label>Size</label><input type="range" min="14" max="120" id="ov-size" value="${ov.fontSize}"><span style="color:var(--muted);font-size:11px">${ov.fontSize}px</span></div>
    <div class="prop-row"><label>Color</label><input type="color" id="ov-color" value="${ov.color}"></div>
    <div class="prop-row"><label>Weight</label>
      <select id="ov-weight">${[300,400,600,700,800,900].map(w=>`<option ${ov.weight==w?'selected':''}>${w}</option>`).join('')}</select>
    </div>
    <div class="prop-row"><label>Start</label><input type="number" step="0.1" id="ov-start" value="${ov.startTime.toFixed(1)}" style="background:#22223a;border:1px solid var(--line);border-radius:6px;padding:5px;color:#fff;font:inherit;flex:1"></div>
    <div class="prop-row"><label>End</label><input type="number" step="0.1" id="ov-end" value="${ov.endTime.toFixed(1)}" style="background:#22223a;border:1px solid var(--line);border-radius:6px;padding:5px;color:#fff;font:inherit;flex:1"></div>
    <button class="btn-block danger" id="ov-delete" style="margin-top:8px">🗑 Delete overlay</button>
  `;
  wrap.querySelector('#ov-text').addEventListener('input', e => { ov.text = e.target.value; renderOverlays(); renderTextClips(); });
  wrap.querySelector('#ov-size').addEventListener('input', e => { ov.fontSize = parseInt(e.target.value); renderOverlays(); renderTextProps(); });
  wrap.querySelector('#ov-color').addEventListener('input', e => { ov.color = e.target.value; renderOverlays(); });
  wrap.querySelector('#ov-weight').addEventListener('change', e => { ov.weight = parseInt(e.target.value); renderOverlays(); });
  wrap.querySelector('#ov-start').addEventListener('change', e => { ov.startTime = Math.max(0, parseFloat(e.target.value)); renderOverlays(); renderTextClips(); });
  wrap.querySelector('#ov-end').addEventListener('change', e => { ov.endTime = Math.min(state.videoDuration, parseFloat(e.target.value)); renderOverlays(); renderTextClips(); });
  wrap.querySelector('#ov-delete').addEventListener('click', () => {
    state.textOverlays = state.textOverlays.filter(o => o.id !== ov.id);
    state.selectedOverlayId = null;
    renderOverlays(); renderTextClips(); renderTextProps();
  });
}

// ============ BACKGROUND MUSIC ============
$('#ve-add-music').addEventListener('click', () => $('#ve-music-upload').click());
$('#ve-music-upload').addEventListener('change', e => {
  const f = e.target.files[0]; if(!f) return;
  const url = URL.createObjectURL(f);
  const audio = new Audio(url);
  audio.loop = true;
  audio.volume = 0.5;
  const id = state.nextId++;
  audio.addEventListener('loadedmetadata', () => {
    const track = { id, src: url, name: f.name, duration: audio.duration };
    state.audioTracks.push(track);
    audioElements.set(id, audio);
    renderAudioClips();
  });
  e.target.value = '';
});

function renderAudioClips(){
  const strip = $('#track-audio');
  strip.innerHTML = '';
  state.audioTracks.forEach(t => {
    const clip = document.createElement('div');
    clip.className = 'clip audio';
    clip.style.left = '0';
    clip.style.width = '100%';
    clip.textContent = '🎵 ' + (t.name || 'Music');
    clip.addEventListener('dblclick', () => {
      if(confirm('Remove this audio track?')){
        const audio = audioElements.get(t.id);
        if(audio){ audio.pause(); audio.src = ''; audioElements.delete(t.id); }
        state.audioTracks = state.audioTracks.filter(x => x.id !== t.id);
        renderAudioClips();
      }
    });
    strip.appendChild(clip);
  });
}

function playAudioTracks(){
  audioElements.forEach(a => { a.currentTime = 0; a.play().catch(()=>{}); });
}
function pauseAudioTracks(){
  audioElements.forEach(a => a.pause());
}

// ============ CAPTIONS ============
$('#ve-add-caption').addEventListener('click', () => {
  if(!state.videoSrc) return alert('Upload a video first.');
  const text = prompt('Caption text:');
  if(!text) return;
  const cap = {
    id: state.nextId++,
    text,
    startTime: video.currentTime,
    endTime: Math.min(state.videoDuration, video.currentTime + 3)
  };
  state.captions.push(cap);
  state.captions.sort((a,b) => a.startTime - b.startTime);
  renderCaptions();
});
$('#ve-auto-captions').addEventListener('click', () => {
  if(!state.videoDuration) return alert('Upload a video first.');
  // Generate sample captions spaced through the video
  const samples = [
    'Welcome to the show',
    'Today we explore design',
    'Let me show you something cool',
    'This is where it gets interesting',
    'Try this at home',
    'Thanks for watching — subscribe!'
  ];
  state.captions = [];
  const step = state.videoDuration / samples.length;
  samples.forEach((text, i) => {
    state.captions.push({
      id: state.nextId++,
      text,
      startTime: i * step,
      endTime: (i+1) * step - 0.3
    });
  });
  renderCaptions();
  showInfo('Generated ' + samples.length + ' caption placeholders. Edit each one inline.');
});

function renderCaptions(){
  const wrap = $('#captions-list');
  if(!wrap) return;
  if(state.captions.length === 0){
    wrap.innerHTML = '<div class="muted" style="font-size:11px;padding:6px;text-align:center">No captions yet</div>';
    return;
  }
  wrap.innerHTML = '';
  state.captions.forEach(cap => {
    const row = document.createElement('div');
    row.className = 'cap-row';
    row.innerHTML = `
      <span class="t">${fmt(cap.startTime)}</span>
      <input value="${escapeHtml(cap.text)}">
      <span class="x">✕</span>
    `;
    row.querySelector('input').addEventListener('input', e => { cap.text = e.target.value; updateCurrentCaption(); });
    row.querySelector('input').addEventListener('click', () => { video.currentTime = cap.startTime; });
    row.querySelector('.x').addEventListener('click', () => {
      state.captions = state.captions.filter(c => c.id !== cap.id);
      renderCaptions();
    });
    wrap.appendChild(row);
  });
}

function updateCurrentCaption(){
  let activeCapEl = document.getElementById('current-caption');
  if(!activeCapEl){
    activeCapEl = document.createElement('div');
    activeCapEl.id = 'current-caption';
    activeCapEl.style.cssText = 'position:absolute;bottom:8%;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.8);color:#fff;padding:6px 16px;border-radius:6px;font-size:18px;font-weight:600;text-align:center;max-width:80%;pointer-events:none;display:none';
    $('#ve-player').appendChild(activeCapEl);
  }
  const t = video.currentTime;
  const active = state.captions.find(c => t >= c.startTime && t <= c.endTime);
  if(active){
    activeCapEl.textContent = active.text;
    activeCapEl.style.display = '';
  } else {
    activeCapEl.style.display = 'none';
  }
}

// ============ TRANSITIONS ============
document.querySelectorAll('[data-trans]').forEach(t => {
  t.addEventListener('click', () => {
    document.querySelectorAll('[data-trans]').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    state.transition = t.dataset.trans;
    // Apply a brief CSS animation as a preview
    if(state.transition !== 'none'){
      const anim = {
        fade:  [{opacity:0},{opacity:1}],
        slide: [{transform:'translateX(-100%)'},{transform:'translateX(0)'}],
        wipe:  [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],
        zoom:  [{transform:'scale(0.5)',opacity:0},{transform:'scale(1)',opacity:1}],
        blur:  [{filter:'blur(20px)',opacity:0},{filter:'blur(0)',opacity:1}]
      }[state.transition];
      if(anim) video.animate(anim, {duration: 800, easing: 'ease-out'});
    }
  });
});

// ============ EXPORT (MediaRecorder pipeline) ============
$('#ve-export').addEventListener('click', () => {
  if(!state.videoSrc){ alert('Upload a video first.'); return; }
  showDialog(`<h3 style="margin-bottom:14px">Export video</h3>
    <p class="muted" style="font-size:12px;margin-bottom:14px">Brody records playback through your browser's video engine and saves the result. Audio and text overlays are baked in.</p>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button class="btn-block" data-fmt="webm">WebM — Best quality, smaller file</button>
      <button class="btn-block" data-fmt="mp4">MP4 — Try (browser support varies)</button>
      <button class="btn-block" data-fmt="gif" style="display:none">GIF (coming soon)</button>
      <button class="btn-block" data-fmt="frames">Export current frame as PNG</button>
    </div>
    <p class="muted" style="font-size:11px;margin-top:14px">Tip: trim to just the segment you need to keep the export shorter.</p>`,
  dlg => {
    dlg.querySelectorAll('[data-fmt]').forEach(b => {
      b.addEventListener('click', () => { doExport(b.dataset.fmt); closeDialog(); });
    });
  });
});

async function doExport(fmt){
  if(fmt === 'frames'){
    // Just capture current frame as PNG, with overlays composited
    const c = document.createElement('canvas');
    const w = video.videoWidth || 1280, h = video.videoHeight || 720;
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.filter = state.filter || 'none';
    ctx.drawImage(video, 0, 0, w, h);
    ctx.filter = 'none';
    // Draw overlays at their relative positions
    state.textOverlays.forEach(ov => {
      const t = video.currentTime;
      if(t < ov.startTime || t > ov.endTime) return;
      ctx.save();
      ctx.font = `${ov.weight} ${ov.fontSize}px Inter, sans-serif`;
      ctx.fillStyle = ov.color;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8;
      ctx.fillText(ov.text, (ov.x/100)*w, (ov.y/100)*h);
      ctx.restore();
    });
    const active = state.captions.find(cap => video.currentTime >= cap.startTime && video.currentTime <= cap.endTime);
    if(active){
      ctx.save();
      ctx.font = `600 ${Math.floor(h*0.04)}px Inter, sans-serif`;
      const text = active.text;
      const padding = h * 0.015;
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      const m = ctx.measureText(text);
      const cx = w/2;
      const cy = h * 0.9;
      ctx.fillRect(cx - m.width/2 - padding, cy - h*0.03, m.width + padding*2, h*0.06);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy);
      ctx.restore();
    }
    c.toBlob(b => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = ($('#doc-title').value || 'frame') + '.png';
      document.body.appendChild(a); a.click(); setTimeout(()=>a.remove(), 100);
    });
    return;
  }

  if(!('captureStream' in HTMLVideoElement.prototype)){
    alert('Your browser does not support captureStream. Try Chrome/Edge or use "Export current frame".');
    return;
  }
  if(typeof MediaRecorder === 'undefined'){
    alert('MediaRecorder is unavailable in this browser. Try Chrome/Edge.');
    return;
  }

  // Record from a canvas that composites video + overlays
  await exportWithCompositing(fmt);
}

async function exportWithCompositing(fmt){
  const w = video.videoWidth || 1280, h = video.videoHeight || 720;
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const ctx = out.getContext('2d');

  // Pick mime type
  const mimePrefs = fmt === 'mp4'
    ? ['video/mp4;codecs=h264,aac', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mime = mimePrefs.find(m => MediaRecorder.isTypeSupported(m));
  if(!mime){ alert('No supported MediaRecorder mime type.'); return; }

  // Set up stream from canvas + capture audio from video
  const fps = 30;
  const canvasStream = out.captureStream(fps);
  let combinedStream = canvasStream;
  try {
    const audioStream = video.captureStream();
    audioStream.getAudioTracks().forEach(t => canvasStream.addTrack(t));
  } catch(e){ /* audio capture may fail on some files */ }

  const recorder = new MediaRecorder(combinedStream, { mimeType: mime });
  const chunks = [];
  recorder.ondataavailable = e => { if(e.data.size > 0) chunks.push(e.data); };

  // Show recording indicator
  $('#rec-ind').classList.add('show');

  // Seek to trim-in and play
  const startTime = state.trimIn;
  const endTime = state.trimOut == null ? state.videoDuration : state.trimOut;
  video.currentTime = startTime;
  await new Promise(r => video.addEventListener('seeked', r, {once:true}));
  recorder.start();
  video.play();

  // Draw frames in a loop
  let stopped = false;
  function drawFrame(){
    if(stopped) return;
    ctx.save();
    ctx.filter = state.filter || 'none';
    ctx.drawImage(video, 0, 0, w, h);
    ctx.filter = 'none';
    // Overlays
    state.textOverlays.forEach(ov => {
      const t = video.currentTime;
      if(t < ov.startTime || t > ov.endTime) return;
      ctx.save();
      ctx.font = `${ov.weight} ${ov.fontSize}px Inter, sans-serif`;
      ctx.fillStyle = ov.color;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8;
      ctx.fillText(ov.text, (ov.x/100)*w, (ov.y/100)*h);
      ctx.restore();
    });
    // Captions
    const active = state.captions.find(cap => video.currentTime >= cap.startTime && video.currentTime <= cap.endTime);
    if(active){
      ctx.save();
      ctx.font = `600 ${Math.floor(h*0.04)}px Inter, sans-serif`;
      const padding = h * 0.015;
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      const m = ctx.measureText(active.text);
      const cx = w/2, cy = h * 0.9;
      ctx.fillRect(cx - m.width/2 - padding, cy - h*0.03, m.width + padding*2, h*0.06);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(active.text, cx, cy);
      ctx.restore();
    }
    if(!video.paused && video.currentTime < endTime){
      requestAnimationFrame(drawFrame);
    } else {
      stop();
    }
  }
  function stop(){
    if(stopped) return;
    stopped = true;
    video.pause();
    recorder.stop();
  }
  recorder.onstop = () => {
    $('#rec-ind').classList.remove('show');
    const blob = new Blob(chunks, {type: mime});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    a.download = ($('#doc-title').value || 'brody-video') + '.' + ext;
    document.body.appendChild(a); a.click();
    setTimeout(()=> a.remove(), 100);
  };
  // Safety: stop after the expected duration
  setTimeout(stop, ((endTime - startTime) / state.speed) * 1000 + 500);
  requestAnimationFrame(drawFrame);
}

// ============ UNDO (simple — last destructive action) ============
$('#ve-undo').addEventListener('click', () => {
  // Lightweight: undo just removes the most recent overlay or caption
  if(state.textOverlays.length){
    state.textOverlays.pop();
    renderOverlays(); renderTextClips(); renderTextProps();
    return;
  }
  if(state.captions.length){
    state.captions.pop();
    renderCaptions();
    return;
  }
  showInfo('Nothing to undo.');
});

// ============ HELPERS ============
function escapeHtml(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function showDialog(html, after){
  const back = document.createElement('div');
  back.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:200;display:grid;place-items:center';
  back.innerHTML = `<div style="background:#191929;border:1px solid var(--line);border-radius:14px;padding:22px;width:440px;max-width:90vw">${html}</div>`;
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
  if(e.key === ' '){ $('#ve-play').click(); e.preventDefault(); }
  if(e.key === 'ArrowLeft' && e.shiftKey){ $('#ve-back-frame').click(); e.preventDefault(); }
  if(e.key === 'ArrowRight' && e.shiftKey){ $('#ve-fwd-frame').click(); e.preventDefault(); }
});

// ============ AUTOSAVE / RESTORE ============
// We save the editorial decisions (overlays, captions, trim, filter, speed) but not the
// video blob itself — browser blob URLs don't survive a reload.
if(window.Brody && window.Brody.autosave){
  Brody.autosave({
    editor: 'video-editor',
    getState: () => ({
      textOverlays: state.textOverlays,
      captions: state.captions,
      trimIn: state.trimIn,
      trimOut: state.trimOut,
      filter: state.filter,
      speed: state.speed,
      volume: state.volume,
      muted: state.muted,
      transition: state.transition,
      nextId: state.nextId
    }),
    onRestore: (saved) => {
      if(!saved || !saved.state) return;
      const s = saved.state;
      state.textOverlays = s.textOverlays || [];
      state.captions = s.captions || [];
      state.filter = s.filter || '';
      state.speed = s.speed || 1;
      state.volume = s.volume != null ? s.volume : 1;
      state.muted = !!s.muted;
      state.transition = s.transition || 'none';
      state.nextId = s.nextId || 1;
      $('#ve-filter').value = state.filter;
      $('#ve-speed').value = state.speed;
      $('#ve-vol').value = state.volume;
      video.muted = state.muted;
      $('#ve-mute').textContent = state.muted ? '🔇' : '🔊';
      renderOverlays(); renderCaptions(); renderTextClips();
      if(saved.title) $('#doc-title').value = saved.title;
      if(state.textOverlays.length || state.captions.length){
        showInfo('Restored your editorial edits — re-upload the video to continue.');
      }
    },
    getTitle: () => $('#doc-title').value || 'My video'
  });
}

})();
