// Brody Sheets — Canva-class spreadsheet
(()=>{
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);

const ROWS_INIT = 60, COLS_INIT = 22;

// ============ MODEL ============
const state = {
  sheets: [],
  currentSheet: 0,
  selectedCell: 'A1',
  selectionRange: null, // {r1,c1,r2,c2}
  rows: ROWS_INIT,
  cols: COLS_INIT,
  history: [],
  hi: -1
};

function makeSheet(name){
  return {
    name,
    cells: {},          // 'A1' -> {raw, fmt:{}, format:''}
    merges: [],         // {top,left,bottom,right}
    charts: [],         // {id,type,range,x,y,w,h,palette}
    cfRules: [],        // {range, op:'>'|'<'|'between', val, val2, bg, color}
    frozenRows: 0,
    frozenCols: 0,
    nextChartId: 1
  };
}

state.sheets.push(makeSheet('Sheet 1'));

// Helpers
function colName(i){ let s = ''; i++; while(i){ i--; s = String.fromCharCode(65 + (i%26)) + s; i = Math.floor(i/26); } return s; }
function parseColName(s){ let c = 0; for(const ch of s) c = c*26 + (ch.charCodeAt(0) - 64); return c - 1; }
function key(r, c){ return colName(c) + (r + 1); }
function parseKey(k){ const m = k.match(/([A-Z]+)(\d+)/); if(!m) return null; return { r: +m[2] - 1, c: parseColName(m[1]) }; }
function currentSheet(){ return state.sheets[state.currentSheet]; }

// ============ FORMULA ENGINE ============
function getValue(k, visited = new Set()){
  if(visited.has(k)) return '#CIRC';
  visited.add(k);
  const cell = currentSheet().cells[k];
  if(!cell) return '';
  const raw = cell.raw;
  if(raw == null || raw === '') return '';
  if(typeof raw === 'string' && raw.startsWith('=')){
    return evalFormula(raw.slice(1), visited);
  }
  return raw;
}

function rangeValues(a, b){
  const A = parseKey(a), B = parseKey(b);
  const r1 = Math.min(A.r, B.r), r2 = Math.max(A.r, B.r);
  const c1 = Math.min(A.c, B.c), c2 = Math.max(A.c, B.c);
  const out = [];
  for(let r = r1; r <= r2; r++){
    for(let c = c1; c <= c2; c++){
      const v = getValue(key(r, c));
      out.push(v);
    }
  }
  return out;
}
function rangeMatrix(a, b){
  const A = parseKey(a), B = parseKey(b);
  const r1 = Math.min(A.r, B.r), r2 = Math.max(A.r, B.r);
  const c1 = Math.min(A.c, B.c), c2 = Math.max(A.c, B.c);
  const m = [];
  for(let r = r1; r <= r2; r++){
    const row = [];
    for(let c = c1; c <= c2; c++) row.push(getValue(key(r, c)));
    m.push(row);
  }
  return m;
}

const FUNCS = {
  SUM: (args) => args.flat().reduce((a, b) => a + (parseFloat(b) || 0), 0),
  AVERAGE: (args) => {
    const flat = args.flat().map(parseFloat).filter(v => !isNaN(v));
    return flat.length ? flat.reduce((a, b) => a + b, 0) / flat.length : 0;
  },
  AVG: (args) => FUNCS.AVERAGE(args),
  MIN: (args) => Math.min(...args.flat().map(parseFloat).filter(v => !isNaN(v))),
  MAX: (args) => Math.max(...args.flat().map(parseFloat).filter(v => !isNaN(v))),
  COUNT: (args) => args.flat().filter(v => v !== '' && !isNaN(parseFloat(v))).length,
  COUNTA: (args) => args.flat().filter(v => v !== '' && v != null).length,
  COUNTIF: (args) => {
    const [range, criterion] = args;
    const c = String(criterion).trim();
    let match;
    if((match = c.match(/^([<>=!]+)(.+)$/))){
      const op = match[1], val = parseFloat(match[2]);
      return range.flat().filter(v => {
        const n = parseFloat(v); if(isNaN(n)) return false;
        if(op === '>') return n > val; if(op === '<') return n < val;
        if(op === '>=') return n >= val; if(op === '<=') return n <= val;
        if(op === '<>' || op === '!=') return n !== val;
        return n === val;
      }).length;
    }
    return range.flat().filter(v => String(v).toLowerCase() === c.toLowerCase()).length;
  },
  SUMIF: (args) => {
    const [range, criterion, sumRange] = args;
    const r = range.flat();
    const s = (sumRange || range).flat();
    const c = String(criterion).trim();
    let pred;
    let m;
    if((m = c.match(/^([<>=!]+)(.+)$/))){
      const op = m[1], val = parseFloat(m[2]);
      pred = v => { const n = parseFloat(v); if(isNaN(n)) return false;
        if(op === '>') return n > val; if(op === '<') return n < val;
        if(op === '>=') return n >= val; if(op === '<=') return n <= val;
        if(op === '<>' || op === '!=') return n !== val;
        return n === val; };
    } else {
      pred = v => String(v).toLowerCase() === c.toLowerCase();
    }
    let sum = 0;
    for(let i = 0; i < r.length; i++) if(pred(r[i])) sum += parseFloat(s[i]) || 0;
    return sum;
  },
  IF: (args) => {
    const [cond, yes, no] = args;
    return truthy(cond) ? yes : no;
  },
  AND: (args) => args.flat().every(truthy),
  OR:  (args) => args.flat().some(truthy),
  NOT: (args) => !truthy(args[0]),
  ROUND: (args) => {
    const n = parseFloat(args[0]) || 0;
    const d = args[1] != null ? parseInt(args[1]) : 0;
    const f = Math.pow(10, d);
    return Math.round(n * f) / f;
  },
  FLOOR: (args) => Math.floor(parseFloat(args[0]) || 0),
  CEILING: (args) => Math.ceil(parseFloat(args[0]) || 0),
  ABS: (args) => Math.abs(parseFloat(args[0]) || 0),
  SQRT: (args) => Math.sqrt(parseFloat(args[0]) || 0),
  POWER: (args) => Math.pow(parseFloat(args[0]) || 0, parseFloat(args[1]) || 0),
  MOD: (args) => (parseFloat(args[0]) || 0) % (parseFloat(args[1]) || 1),
  CONCAT: (args) => args.flat().map(v => v == null ? '' : v).join(''),
  CONCATENATE: (args) => FUNCS.CONCAT(args),
  UPPER: (args) => String(args[0] ?? '').toUpperCase(),
  LOWER: (args) => String(args[0] ?? '').toLowerCase(),
  PROPER: (args) => String(args[0] ?? '').replace(/\b\w/g, c => c.toUpperCase()),
  TRIM:  (args) => String(args[0] ?? '').trim(),
  LEN:   (args) => String(args[0] ?? '').length,
  LEFT:  (args) => String(args[0] ?? '').slice(0, parseInt(args[1]) || 1),
  RIGHT: (args) => { const s = String(args[0] ?? ''); const n = parseInt(args[1]) || 1; return s.slice(-n); },
  MID:   (args) => String(args[0] ?? '').substr((parseInt(args[1]) || 1) - 1, parseInt(args[2]) || 0),
  REPLACE: (args) => { const s = String(args[0] ?? ''); const find = String(args[1]); const repl = String(args[2] ?? ''); return s.split(find).join(repl); },
  TODAY: () => new Date().toISOString().split('T')[0],
  NOW:   () => new Date().toLocaleString(),
  YEAR:  (args) => new Date(args[0]).getFullYear() || '',
  MONTH: (args) => (new Date(args[0]).getMonth() + 1) || '',
  DAY:   (args) => new Date(args[0]).getDate() || '',
  VLOOKUP: (args) => {
    const [needle, table, col, exact] = args;
    const colIdx = (parseInt(col) || 1) - 1;
    const wantExact = exact === false || String(exact).toUpperCase() === 'FALSE' || exact === 0;
    if(!Array.isArray(table)) return '#N/A';
    for(const row of table){
      if(wantExact ? row[0] == needle : String(row[0]).toLowerCase() === String(needle).toLowerCase()){
        return row[colIdx] ?? '#N/A';
      }
    }
    return '#N/A';
  },
  HLOOKUP: (args) => {
    const [needle, table, row, exact] = args;
    const rowIdx = (parseInt(row) || 1) - 1;
    if(!Array.isArray(table) || !table[0]) return '#N/A';
    for(let i = 0; i < table[0].length; i++){
      const v = table[0][i];
      if(String(v).toLowerCase() === String(needle).toLowerCase()){
        return table[rowIdx]?.[i] ?? '#N/A';
      }
    }
    return '#N/A';
  },
  INDEX: (args) => { const [table, r, c] = args; return (Array.isArray(table) && table[(r||1)-1]) ? table[(r||1)-1][(c||1)-1] : '#REF'; },
  MATCH: (args) => {
    const [needle, range] = args;
    const flat = (Array.isArray(range[0]) ? range.flat() : range);
    for(let i = 0; i < flat.length; i++){
      if(String(flat[i]).toLowerCase() === String(needle).toLowerCase()) return i + 1;
    }
    return '#N/A';
  },
  PI: () => Math.PI,
  PRODUCT: (args) => args.flat().reduce((a, b) => a * (parseFloat(b) || 0), 1),
  MEDIAN: (args) => {
    const arr = args.flat().map(parseFloat).filter(v => !isNaN(v)).sort((a,b)=>a-b);
    if(!arr.length) return 0;
    const mid = Math.floor(arr.length/2);
    return arr.length % 2 ? arr[mid] : (arr[mid-1] + arr[mid]) / 2;
  },
  RAND: () => Math.random(),
  RANDBETWEEN: (args) => Math.floor(Math.random() * (parseInt(args[1]) - parseInt(args[0]) + 1)) + parseInt(args[0])
};

function truthy(v){
  if(v == null || v === '') return false;
  if(typeof v === 'string'){
    const lo = v.toLowerCase();
    if(lo === 'true') return true;
    if(lo === 'false') return false;
    const n = parseFloat(v);
    return !isNaN(n) ? n !== 0 : v.length > 0;
  }
  return Boolean(v);
}

// Tokenise and evaluate a formula expression (without the leading '=')
function evalFormula(expr, visited){
  try{
    const tokens = tokenise(expr);
    const ast = parseExpr(tokens);
    if(tokens.length) throw new Error('Unexpected tokens after expression');
    return evalAst(ast, visited);
  } catch(e){
    return '#ERR';
  }
}

function tokenise(expr){
  const tokens = [];
  let i = 0;
  while(i < expr.length){
    const ch = expr[i];
    if(/\s/.test(ch)){ i++; continue; }
    if(/[\d.]/.test(ch)){
      let s = '';
      while(i < expr.length && /[\d.]/.test(expr[i])) s += expr[i++];
      tokens.push({t:'num', v: parseFloat(s)});
    } else if(ch === '"'){
      i++; let s = '';
      while(i < expr.length && expr[i] !== '"') s += expr[i++];
      i++;
      tokens.push({t:'str', v:s});
    } else if(/[A-Za-z_]/.test(ch)){
      let s = '';
      while(i < expr.length && /[A-Za-z0-9_]/.test(expr[i])) s += expr[i++];
      // Detect "A1" or "A1:B5" range vs function call
      if(expr[i] === ':' && /^[A-Z]+$/.test(s)){
        // A1:B5 — but we don't have a digit; only if "name" had digits we'd have parsed differently
      }
      // Try to consume the digit portion if this is a cell ref
      if(/^[A-Z]+$/i.test(s) && /\d/.test(expr[i] || '')){
        let nums = '';
        while(i < expr.length && /\d/.test(expr[i])) nums += expr[i++];
        const cell = s.toUpperCase() + nums;
        // Range?
        if(expr[i] === ':'){
          i++;
          let s2 = '';
          while(i < expr.length && /[A-Za-z0-9]/.test(expr[i])) s2 += expr[i++];
          tokens.push({t:'range', a:cell, b:s2.toUpperCase()});
        } else {
          tokens.push({t:'cell', v:cell});
        }
      } else {
        tokens.push({t:'name', v:s.toUpperCase()});
      }
    } else if('+-*/%^()<>=,&!'.includes(ch)){
      // Multi-char operators
      if(ch === '<' && expr[i+1] === '='){ tokens.push({t:'op', v:'<='}); i+=2; }
      else if(ch === '>' && expr[i+1] === '='){ tokens.push({t:'op', v:'>='}); i+=2; }
      else if(ch === '<' && expr[i+1] === '>'){ tokens.push({t:'op', v:'<>'}); i+=2; }
      else if(ch === '!' && expr[i+1] === '='){ tokens.push({t:'op', v:'<>'}); i+=2; }
      else if(ch === ','){ tokens.push({t:'comma'}); i++; }
      else if(ch === '('){ tokens.push({t:'lpar'}); i++; }
      else if(ch === ')'){ tokens.push({t:'rpar'}); i++; }
      else { tokens.push({t:'op', v:ch}); i++; }
    } else {
      i++;
    }
  }
  return tokens;
}

function parseExpr(tokens){ return parseComparison(tokens); }
function parseComparison(tokens){
  let left = parseAddSub(tokens);
  while(tokens[0] && tokens[0].t === 'op' && '<,<=,>,>=,=,<>'.split(',').includes(tokens[0].v)){
    const op = tokens.shift().v;
    const right = parseAddSub(tokens);
    left = {t:'op', op, l:left, r:right};
  }
  return left;
}
function parseAddSub(tokens){
  let left = parseMulDiv(tokens);
  while(tokens[0] && tokens[0].t === 'op' && (tokens[0].v === '+' || tokens[0].v === '-' || tokens[0].v === '&')){
    const op = tokens.shift().v;
    const right = parseMulDiv(tokens);
    left = {t:'op', op, l:left, r:right};
  }
  return left;
}
function parseMulDiv(tokens){
  let left = parsePower(tokens);
  while(tokens[0] && tokens[0].t === 'op' && (tokens[0].v === '*' || tokens[0].v === '/' || tokens[0].v === '%')){
    const op = tokens.shift().v;
    const right = parsePower(tokens);
    left = {t:'op', op, l:left, r:right};
  }
  return left;
}
function parsePower(tokens){
  let left = parseUnary(tokens);
  while(tokens[0] && tokens[0].t === 'op' && tokens[0].v === '^'){
    tokens.shift();
    const right = parseUnary(tokens);
    left = {t:'op', op:'^', l:left, r:right};
  }
  return left;
}
function parseUnary(tokens){
  if(tokens[0] && tokens[0].t === 'op' && (tokens[0].v === '-' || tokens[0].v === '+')){
    const op = tokens.shift().v;
    return {t:'unary', op, v: parseUnary(tokens)};
  }
  return parseAtom(tokens);
}
function parseAtom(tokens){
  const tok = tokens.shift();
  if(!tok) throw new Error('Unexpected end');
  if(tok.t === 'num') return {t:'num', v:tok.v};
  if(tok.t === 'str') return {t:'str', v:tok.v};
  if(tok.t === 'cell') return {t:'cell', v:tok.v};
  if(tok.t === 'range') return {t:'range', a:tok.a, b:tok.b};
  if(tok.t === 'name'){
    if(tokens[0] && tokens[0].t === 'lpar'){
      tokens.shift();
      const args = [];
      if(tokens[0] && tokens[0].t !== 'rpar'){
        args.push(parseExpr(tokens));
        while(tokens[0] && tokens[0].t === 'comma'){ tokens.shift(); args.push(parseExpr(tokens)); }
      }
      if(!tokens[0] || tokens[0].t !== 'rpar') throw new Error('Missing )');
      tokens.shift();
      return {t:'call', name:tok.v, args};
    }
    if(tok.v === 'TRUE') return {t:'num', v:1};
    if(tok.v === 'FALSE') return {t:'num', v:0};
    return {t:'str', v:tok.v};
  }
  if(tok.t === 'lpar'){
    const e = parseExpr(tokens);
    if(!tokens[0] || tokens[0].t !== 'rpar') throw new Error('Missing )');
    tokens.shift();
    return e;
  }
  throw new Error('Bad token');
}

function evalAst(node, visited){
  if(node.t === 'num') return node.v;
  if(node.t === 'str') return node.v;
  if(node.t === 'cell'){
    const v = getValue(node.v, new Set(visited));
    if(v === '') return 0;
    const n = parseFloat(v);
    return isNaN(n) ? v : n;
  }
  if(node.t === 'range'){
    return rangeMatrix(node.a, node.b);
  }
  if(node.t === 'unary'){
    const v = evalAst(node.v, visited);
    return node.op === '-' ? -v : +v;
  }
  if(node.t === 'op'){
    const a = evalAst(node.l, visited);
    const b = evalAst(node.r, visited);
    if(node.op === '+') return (parseFloat(a)||0) + (parseFloat(b)||0);
    if(node.op === '-') return (parseFloat(a)||0) - (parseFloat(b)||0);
    if(node.op === '*') return (parseFloat(a)||0) * (parseFloat(b)||0);
    if(node.op === '/') return (parseFloat(b)||0) === 0 ? '#DIV/0' : (parseFloat(a)||0) / (parseFloat(b)||1);
    if(node.op === '^') return Math.pow(parseFloat(a)||0, parseFloat(b)||0);
    if(node.op === '%') return (parseFloat(a)||0) % (parseFloat(b)||1);
    if(node.op === '&') return String(a) + String(b);
    if(node.op === '=') return a == b;
    if(node.op === '<>') return a != b;
    if(node.op === '<') return parseFloat(a) < parseFloat(b);
    if(node.op === '>') return parseFloat(a) > parseFloat(b);
    if(node.op === '<=') return parseFloat(a) <= parseFloat(b);
    if(node.op === '>=') return parseFloat(a) >= parseFloat(b);
  }
  if(node.t === 'call'){
    const args = node.args.map(a => {
      if(a.t === 'range') return rangeMatrix(a.a, a.b);
      if(a.t === 'cell')  return getValue(a.v, new Set(visited));
      return evalAst(a, visited);
    });
    const fn = FUNCS[node.name];
    if(!fn) return '#NAME?';
    return fn(args);
  }
  return 0;
}

// ============ FORMATTING ============
function formatValue(v, fmt){
  if(v === '' || v == null) return '';
  if(fmt === 'currency'){
    const n = parseFloat(v); if(isNaN(n)) return v;
    return '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  if(fmt === 'percent'){
    const n = parseFloat(v); if(isNaN(n)) return v;
    return (n * 100).toFixed(1) + '%';
  }
  if(fmt === 'number'){
    const n = parseFloat(v); if(isNaN(n)) return v;
    return Math.round(n).toString();
  }
  if(fmt === 'decimal'){
    const n = parseFloat(v); if(isNaN(n)) return v;
    return n.toFixed(2);
  }
  if(fmt === 'thousands'){
    const n = parseFloat(v); if(isNaN(n)) return v;
    return n.toLocaleString();
  }
  if(fmt === 'date'){
    const d = new Date(v); if(isNaN(d.getTime())) return v;
    return d.toISOString().split('T')[0];
  }
  return v;
}

// ============ HISTORY ============
function snapshot(){
  const s = JSON.stringify({sheets:state.sheets, currentSheet:state.currentSheet, rows:state.rows, cols:state.cols});
  state.history = state.history.slice(0, state.hi+1);
  state.history.push(s);
  state.hi = state.history.length - 1;
  if(state.history.length > 40){ state.history.shift(); state.hi--; }
}
function restore(snap){
  const d = JSON.parse(snap);
  state.sheets = d.sheets; state.currentSheet = d.currentSheet; state.rows = d.rows; state.cols = d.cols;
  renderAll();
}
function undo(){ if(state.hi > 0){ state.hi--; restore(state.history[state.hi]); } }
function redo(){ if(state.hi < state.history.length-1){ state.hi++; restore(state.history[state.hi]); } }

// ============ RENDER GRID ============
function buildGrid(){
  const wrap = $('#grid-wrap');
  // Preserve charts layer
  const chartsLayer = $('#charts-layer');
  wrap.innerHTML = '';
  wrap.appendChild(chartsLayer);
  let html = '<table class="sheet"><thead><tr><th class="row-h corner"></th>';
  for(let c = 0; c < state.cols; c++) html += `<th data-col="${c}">${colName(c)}</th>`;
  html += '</tr></thead><tbody>';
  for(let r = 0; r < state.rows; r++){
    html += `<tr><th class="row-h" data-row="${r}">${r+1}</th>`;
    for(let c = 0; c < state.cols; c++){
      const k = key(r, c);
      html += `<td data-k="${k}"><input data-k="${k}"></td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';
  const table = document.createElement('div');
  table.innerHTML = html;
  wrap.appendChild(table.firstChild);
}

function recompute(){
  const sheet = currentSheet();
  // Determine row/col selection range for highlights
  const rng = state.selectionRange;
  document.querySelectorAll('td[data-k] input').forEach(inp => {
    const k = inp.dataset.k;
    const td = inp.parentElement;
    td.classList.remove('selected','in-range');
    td.style.fontWeight = '';
    td.style.fontStyle = '';
    td.style.textDecoration = '';
    td.style.color = '';
    td.style.background = '';
    td.style.textAlign = '';
    td.style.fontSize = '';
    td.style.fontFamily = '';
    td.style.border = '';
    td.style.display = '';

    const cell = sheet.cells[k];
    if(!cell){
      if(document.activeElement !== inp) inp.value = '';
    } else {
      const raw = cell.raw;
      let display;
      if(typeof raw === 'string' && raw.startsWith('=')){
        display = getValue(k);
        if(typeof display === 'number') display = formatValue(display, cell.format);
        else display = formatValue(display, cell.format);
        if(document.activeElement !== inp) inp.value = display;
      } else {
        if(document.activeElement !== inp) inp.value = formatValue(raw, cell.format);
      }
      // Apply formatting
      const fmt = cell.fmt || {};
      if(fmt.bold) td.style.fontWeight = '700';
      if(fmt.italic) td.style.fontStyle = 'italic';
      if(fmt.underline) td.style.textDecoration = 'underline';
      if(fmt.strike){
        td.style.textDecoration = (td.style.textDecoration || '') + ' line-through';
      }
      if(fmt.color) td.style.color = fmt.color;
      if(fmt.bg) td.style.background = fmt.bg;
      if(fmt.align) td.style.textAlign = fmt.align;
      if(fmt.fontSize) td.style.fontSize = fmt.fontSize + 'px';
      if(fmt.fontFamily) td.style.fontFamily = fmt.fontFamily;
      if(fmt.border) td.style.border = '2px solid #1a1a2e';
    }

    // Selected cell outline
    if(k === state.selectedCell) td.classList.add('selected');
    // Range highlight
    if(rng){
      const p = parseKey(k);
      if(p.r >= Math.min(rng.r1, rng.r2) && p.r <= Math.max(rng.r1, rng.r2) &&
         p.c >= Math.min(rng.c1, rng.c2) && p.c <= Math.max(rng.c1, rng.c2)){
        td.classList.add('in-range');
      }
    }
  });

  // Apply conditional formatting
  for(const rule of sheet.cfRules){
    if(!rule.range) continue;
    const [a, b] = rule.range.split(':');
    if(!a) continue;
    const range = b ? rangeKeys(a, b) : [a];
    for(const k of range){
      const v = getValue(k);
      const n = parseFloat(v);
      let match = false;
      if(rule.op === '>')      match = !isNaN(n) && n > parseFloat(rule.val);
      else if(rule.op === '<') match = !isNaN(n) && n < parseFloat(rule.val);
      else if(rule.op === '=') match = String(v) == String(rule.val);
      else if(rule.op === 'between') match = !isNaN(n) && n >= parseFloat(rule.val) && n <= parseFloat(rule.val2);
      else if(rule.op === 'contains') match = String(v).toLowerCase().includes(String(rule.val).toLowerCase());
      if(match){
        const td = document.querySelector(`td[data-k="${k}"]`);
        if(td){
          if(rule.bg) td.style.background = rule.bg;
          if(rule.color) td.style.color = rule.color;
        }
      }
    }
  }

  // Apply merges (hide overlapped cells; expand the top-left)
  for(const m of sheet.merges){
    const topLeftKey = key(m.top, m.left);
    const topTd = document.querySelector(`td[data-k="${topLeftKey}"]`);
    if(!topTd) continue;
    topTd.setAttribute('colspan', m.right - m.left + 1);
    topTd.setAttribute('rowspan', m.bottom - m.top + 1);
    for(let r = m.top; r <= m.bottom; r++){
      for(let c = m.left; c <= m.right; c++){
        if(r === m.top && c === m.left) continue;
        const td = document.querySelector(`td[data-k="${key(r,c)}"]`);
        if(td) td.style.display = 'none';
      }
    }
  }
  updateStatusBar();
  renderCharts();
}

function rangeKeys(a, b){
  const A = parseKey(a), B = parseKey(b);
  const r1 = Math.min(A.r, B.r), r2 = Math.max(A.r, B.r);
  const c1 = Math.min(A.c, B.c), c2 = Math.max(A.c, B.c);
  const keys = [];
  for(let r = r1; r <= r2; r++) for(let c = c1; c <= c2; c++) keys.push(key(r, c));
  return keys;
}

// ============ CELL OPERATIONS ============
function setCellRaw(k, raw){
  const sheet = currentSheet();
  if(!raw && raw !== 0){
    if(sheet.cells[k]){
      delete sheet.cells[k].raw;
      if(!sheet.cells[k].fmt && !sheet.cells[k].format) delete sheet.cells[k];
    }
  } else {
    sheet.cells[k] = sheet.cells[k] || {};
    sheet.cells[k].raw = raw;
  }
  recompute();
}

function selectCell(k){
  state.selectedCell = k;
  state.selectionRange = null;
  $('#cell-ref').textContent = k;
  $('#formula-input').value = currentSheet().cells[k]?.raw ?? '';
  syncToolbar();
  recompute();
}

function selectRange(r1, c1, r2, c2){
  state.selectionRange = {r1, c1, r2, c2};
  recompute();
  $('#sel-range-display').textContent = `${key(Math.min(r1,r2), Math.min(c1,c2))}:${key(Math.max(r1,r2), Math.max(c1,c2))}`;
}

function applyFormat(prop, val){
  const sheet = currentSheet();
  const keys = getSelectedKeys();
  keys.forEach(k => {
    sheet.cells[k] = sheet.cells[k] || {};
    sheet.cells[k].fmt = sheet.cells[k].fmt || {};
    if(val === undefined) sheet.cells[k].fmt[prop] = !sheet.cells[k].fmt[prop];
    else sheet.cells[k].fmt[prop] = val;
  });
  snapshot();
  recompute();
}

function applyNumberFormat(fmt){
  const sheet = currentSheet();
  const keys = getSelectedKeys();
  keys.forEach(k => {
    sheet.cells[k] = sheet.cells[k] || {};
    sheet.cells[k].format = fmt;
  });
  snapshot();
  recompute();
}

function getSelectedKeys(){
  if(state.selectionRange){
    const r = state.selectionRange;
    return rangeKeys(key(r.r1, r.c1), key(r.r2, r.c2));
  }
  return [state.selectedCell];
}

function syncToolbar(){
  const cell = currentSheet().cells[state.selectedCell];
  const fmt = cell?.fmt || {};
  $('#tb-bold').classList.toggle('active', !!fmt.bold);
  $('#tb-italic').classList.toggle('active', !!fmt.italic);
  $('#tb-under').classList.toggle('active', !!fmt.underline);
  $('#tb-strike').classList.toggle('active', !!fmt.strike);
  if(fmt.color) $('#tb-color').value = fmt.color;
  if(fmt.bg) $('#tb-bg').value = fmt.bg;
  if(fmt.fontFamily) $('#tb-fontfamily').value = fmt.fontFamily;
  if(fmt.fontSize) $('#tb-fontsize').value = fmt.fontSize;
  $('#tb-format').value = cell?.format || '';
  ['left','center','right'].forEach(a => $(`[data-align="${a}"]`).classList.toggle('active', fmt.align === a));
}

// ============ STATUS BAR ============
function updateStatusBar(){
  $('#status-cell').textContent = 'Cell: ' + state.selectedCell;
  $('#status-sheet').textContent = currentSheet().name;
  const keys = getSelectedKeys();
  if(keys.length > 1){
    const nums = keys.map(k => parseFloat(getValue(k))).filter(v => !isNaN(v));
    if(nums.length){
      const sum = nums.reduce((a,b)=>a+b, 0);
      const avg = sum / nums.length;
      $('#status-stats').textContent = `Sum: ${sum.toFixed(2)}  ·  Avg: ${avg.toFixed(2)}  ·  Count: ${nums.length}`;
    } else {
      $('#status-stats').textContent = `Count: ${keys.length} cells`;
    }
  } else {
    $('#status-stats').textContent = '—';
  }
}

// ============ EVENT WIRING ============
function wireGrid(){
  const wrap = $('#grid-wrap');
  // Click cell to select
  wrap.addEventListener('mousedown', e => {
    const td = e.target.closest('td[data-k]');
    const colHeader = e.target.closest('th[data-col]');
    const rowHeader = e.target.closest('th[data-row]');
    if(colHeader){
      const c = parseInt(colHeader.dataset.col);
      selectRange(0, c, state.rows - 1, c);
      selectCell(key(0, c));
      return;
    }
    if(rowHeader){
      const r = parseInt(rowHeader.dataset.row);
      selectRange(r, 0, r, state.cols - 1);
      selectCell(key(r, 0));
      return;
    }
    if(!td) return;
    selectCell(td.dataset.k);
    // Start range drag
    const startP = parseKey(td.dataset.k);
    let dragging = false;
    const move = ev => {
      const target = document.elementFromPoint(ev.clientX, ev.clientY);
      const t2 = target?.closest('td[data-k]');
      if(!t2) return;
      const p = parseKey(t2.dataset.k);
      if(p.r !== startP.r || p.c !== startP.c) dragging = true;
      if(dragging){ selectRange(startP.r, startP.c, p.r, p.c); }
    };
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });

  // Type into cell
  wrap.addEventListener('focus', e => {
    if(e.target.tagName === 'INPUT' && e.target.dataset.k){
      selectCell(e.target.dataset.k);
      e.target.value = currentSheet().cells[e.target.dataset.k]?.raw || '';
    }
  }, true);
  wrap.addEventListener('blur', e => {
    if(e.target.tagName === 'INPUT' && e.target.dataset.k){
      setCellRaw(e.target.dataset.k, e.target.value);
      snapshot();
    }
  }, true);
  wrap.addEventListener('keydown', e => {
    if(e.target.tagName === 'INPUT' && e.target.dataset.k){
      if(e.key === 'Enter'){
        setCellRaw(e.target.dataset.k, e.target.value);
        e.target.blur();
        const p = parseKey(e.target.dataset.k);
        const nextK = key(p.r + 1, p.c);
        const nextInput = document.querySelector(`input[data-k="${nextK}"]`);
        if(nextInput) nextInput.focus();
        e.preventDefault();
      }
      if(e.key === 'Tab'){
        setCellRaw(e.target.dataset.k, e.target.value);
        e.target.blur();
        const p = parseKey(e.target.dataset.k);
        const nextK = key(p.r, p.c + (e.shiftKey ? -1 : 1));
        const nextInput = document.querySelector(`input[data-k="${nextK}"]`);
        if(nextInput) nextInput.focus();
        e.preventDefault();
      }
      if(e.key === 'Escape'){
        e.target.value = currentSheet().cells[e.target.dataset.k]?.raw || '';
        e.target.blur();
      }
    }
  });
}

// Formula input
$('#formula-input').addEventListener('keydown', e => {
  if(e.key === 'Enter'){
    setCellRaw(state.selectedCell, e.target.value);
    snapshot();
    // Move down
    const p = parseKey(state.selectedCell);
    const next = key(p.r + 1, p.c);
    selectCell(next);
  }
});

// ============ TOOLBAR ============
$('#tb-bold').addEventListener('click', () => applyFormat('bold'));
$('#tb-italic').addEventListener('click', () => applyFormat('italic'));
$('#tb-under').addEventListener('click', () => applyFormat('underline'));
$('#tb-strike').addEventListener('click', () => applyFormat('strike'));
$('#tb-color').addEventListener('input', e => applyFormat('color', e.target.value));
$('#tb-bg').addEventListener('input', e => applyFormat('bg', e.target.value));
$('#tb-fontfamily').addEventListener('change', e => applyFormat('fontFamily', e.target.value));
$('#tb-fontsize').addEventListener('change', e => applyFormat('fontSize', parseInt(e.target.value)));
$$('[data-align]').forEach(b => b.addEventListener('click', () => applyFormat('align', b.dataset.align)));
$('#tb-format').addEventListener('change', e => applyNumberFormat(e.target.value));
$('#tb-merge').addEventListener('click', () => {
  if(!state.selectionRange) return alert('Select a range first.');
  const r = state.selectionRange;
  const merge = {top: Math.min(r.r1,r.r2), left: Math.min(r.c1,r.c2), bottom: Math.max(r.r1,r.r2), right: Math.max(r.c1,r.c2)};
  if(merge.top === merge.bottom && merge.left === merge.right) return;
  currentSheet().merges.push(merge);
  snapshot();
  buildGrid();
  wireGrid();
  recompute();
});
$('#tb-border').addEventListener('click', () => applyFormat('border', true));
$('#tb-freeze').addEventListener('click', () => {
  const p = parseKey(state.selectedCell);
  currentSheet().frozenRows = p.r;
  currentSheet().frozenCols = p.c;
  snapshot();
  recompute();
  showToast('Frozen at ' + state.selectedCell);
});
$('#tb-row').addEventListener('click', () => {
  state.rows++;
  snapshot();
  buildGrid(); wireGrid(); recompute();
});
$('#tb-col').addEventListener('click', () => {
  state.cols++;
  snapshot();
  buildGrid(); wireGrid(); recompute();
});
$('#tb-delrow').addEventListener('click', () => {
  if(state.rows <= 1) return;
  state.rows--;
  snapshot();
  buildGrid(); wireGrid(); recompute();
});
$('#tb-delcol').addEventListener('click', () => {
  if(state.cols <= 1) return;
  state.cols--;
  snapshot();
  buildGrid(); wireGrid(); recompute();
});
$('#tb-sort').addEventListener('click', () => {
  if(!state.selectionRange) return alert('Select a range to sort.');
  const r = state.selectionRange;
  const r1 = Math.min(r.r1,r.r2), r2 = Math.max(r.r1,r.r2);
  const c1 = Math.min(r.c1,r.c2), c2 = Math.max(r.c1,r.c2);
  const sortCol = c1;
  const rows = [];
  for(let row = r1; row <= r2; row++){
    const data = {};
    for(let col = c1; col <= c2; col++){
      data[col] = currentSheet().cells[key(row, col)]?.raw ?? '';
    }
    rows.push(data);
  }
  rows.sort((a, b) => {
    const av = a[sortCol], bv = b[sortCol];
    const an = parseFloat(av), bn = parseFloat(bv);
    if(!isNaN(an) && !isNaN(bn)) return an - bn;
    return String(av).localeCompare(String(bv));
  });
  for(let i = 0; i < rows.length; i++){
    for(let col = c1; col <= c2; col++){
      const k = key(r1 + i, col);
      const v = rows[i][col];
      if(v === '' || v == null){
        if(currentSheet().cells[k]) delete currentSheet().cells[k].raw;
      } else {
        currentSheet().cells[k] = currentSheet().cells[k] || {};
        currentSheet().cells[k].raw = v;
      }
    }
  }
  snapshot();
  recompute();
});
$('#tb-cf').addEventListener('click', () => switchSidePane('cf'));
$('#tb-chart').addEventListener('click', () => switchSidePane('charts'));

// ============ SIDE PANE ============
$$('.sh-side-tabs button').forEach(b => {
  b.addEventListener('click', () => switchSidePane(b.dataset.side));
});
function switchSidePane(pane){
  $$('.sh-side-tabs button').forEach(b => b.classList.toggle('active', b.dataset.side === pane));
  $$('.sh-side [data-pane]').forEach(p => p.style.display = p.dataset.pane === pane ? '' : 'none');
}

// ============ FORMULA QUICK INSERT ============
const QUICK_FORMULAS = [
  {f:'=SUM(A1:A10)',     d:'Sum a range'},
  {f:'=AVERAGE(A1:A10)', d:'Mean of a range'},
  {f:'=MAX(A1:A10)',     d:'Largest value'},
  {f:'=MIN(A1:A10)',     d:'Smallest value'},
  {f:'=COUNT(A1:A10)',   d:'Count numeric cells'},
  {f:'=COUNTA(A1:A10)',  d:'Count non-empty cells'},
  {f:'=COUNTIF(A1:A10,">5")', d:'Count cells matching'},
  {f:'=SUMIF(A1:A10,">5",B1:B10)', d:'Sum where condition'},
  {f:'=IF(A1>5,"yes","no")', d:'Conditional'},
  {f:'=ROUND(A1,2)',     d:'Round to N decimals'},
  {f:'=VLOOKUP(A1,B1:D5,2,FALSE)', d:'Vertical lookup'},
  {f:'=CONCAT(A1," ",B1)', d:'Concatenate values'},
  {f:'=LEN(A1)',         d:'String length'},
  {f:'=UPPER(A1)',       d:'Uppercase'},
  {f:'=LOWER(A1)',       d:'Lowercase'},
  {f:'=TODAY()',         d:"Today's date"},
  {f:'=NOW()',           d:'Date & time'},
  {f:'=PRODUCT(A1:A10)', d:'Multiply values'},
  {f:'=MEDIAN(A1:A10)',  d:'Median value'},
  {f:'=ABS(A1)',         d:'Absolute value'},
  {f:'=SQRT(A1)',        d:'Square root'},
  {f:'=POWER(A1,2)',     d:'Power / exponent'},
  {f:'=RANDBETWEEN(1,100)', d:'Random integer'}
];
function renderFormulaList(){
  const wrap = $('#formula-list');
  wrap.innerHTML = '';
  QUICK_FORMULAS.forEach(f => {
    const c = document.createElement('div');
    c.className = 'formula-card';
    c.innerHTML = `<strong>${escapeHtml(f.f)}</strong><span class="desc">${escapeHtml(f.d)}</span>`;
    c.addEventListener('click', () => {
      $('#formula-input').value = f.f;
      $('#formula-input').focus();
    });
    wrap.appendChild(c);
  });
}

// ============ CHARTS ============
const CHART_TYPES = [
  {t:'bar', n:'Bar', ic:'📊'},
  {t:'column', n:'Column', ic:'📊'},
  {t:'line', n:'Line', ic:'📈'},
  {t:'area', n:'Area', ic:'📉'},
  {t:'pie', n:'Pie', ic:'🥧'},
  {t:'donut', n:'Donut', ic:'◯'}
];
function renderChartGrid(){
  const wrap = $('#chart-grid');
  wrap.innerHTML = '';
  CHART_TYPES.forEach(c => {
    const tile = document.createElement('div');
    tile.className = 'chart-tile';
    tile.innerHTML = `<span class="ic">${c.ic}</span>${c.n}`;
    tile.addEventListener('click', () => insertChart(c.t));
    wrap.appendChild(tile);
  });
}

function insertChart(type){
  if(!state.selectionRange){
    alert('Select a range with numeric data first.');
    return;
  }
  const sheet = currentSheet();
  const r = state.selectionRange;
  const rangeStr = `${key(Math.min(r.r1,r.r2), Math.min(r.c1,r.c2))}:${key(Math.max(r.r1,r.r2), Math.max(r.c1,r.c2))}`;
  const chart = {
    id: sheet.nextChartId++,
    type,
    range: rangeStr,
    x: 60,
    y: 60,
    w: 420,
    h: 280,
    palette: ['#7c3aed','#ec4899','#06b6d4','#facc15','#10b981','#f97316','#3b82f6']
  };
  sheet.charts.push(chart);
  snapshot();
  renderCharts();
}

function renderCharts(){
  const layer = $('#charts-layer');
  layer.innerHTML = '';
  layer.style.pointerEvents = 'none';
  const sheet = currentSheet();
  for(const chart of sheet.charts){
    const el = buildChart(chart);
    layer.appendChild(el);
  }
}

function buildChart(chart){
  const wrap = document.createElement('div');
  wrap.className = 'chart-preview';
  wrap.style.left = chart.x + 'px';
  wrap.style.top  = chart.y + 'px';
  wrap.style.width  = chart.w + 'px';
  wrap.style.height = chart.h + 'px';
  wrap.style.pointerEvents = 'auto';
  wrap.dataset.id = chart.id;

  // Tools
  const tools = document.createElement('div');
  tools.className = 'chart-tools';
  tools.innerHTML = `<button data-act="dup">📋</button><button data-act="del">✕</button>`;
  wrap.appendChild(tools);
  tools.querySelector('[data-act="dup"]').addEventListener('click', e => {
    e.stopPropagation();
    const copy = JSON.parse(JSON.stringify(chart));
    copy.id = currentSheet().nextChartId++;
    copy.x += 30; copy.y += 30;
    currentSheet().charts.push(copy);
    snapshot();
    renderCharts();
  });
  tools.querySelector('[data-act="del"]').addEventListener('click', e => {
    e.stopPropagation();
    currentSheet().charts = currentSheet().charts.filter(c => c.id !== chart.id);
    snapshot();
    renderCharts();
  });

  // Resize handle
  const resize = document.createElement('div');
  resize.className = 'resize-handle';
  wrap.appendChild(resize);
  resize.addEventListener('mousedown', e => {
    e.stopPropagation();
    const startX = e.clientX, startY = e.clientY;
    const ow = chart.w, oh = chart.h;
    const move = ev => {
      chart.w = Math.max(200, ow + (ev.clientX - startX));
      chart.h = Math.max(150, oh + (ev.clientY - startY));
      wrap.style.width = chart.w + 'px'; wrap.style.height = chart.h + 'px';
      renderChartSvg(chart, wrap);
    };
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); snapshot(); };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });

  // Drag the chart
  wrap.addEventListener('mousedown', e => {
    if(e.target.closest('.chart-tools') || e.target.closest('.resize-handle')) return;
    const startX = e.clientX, startY = e.clientY;
    const ox = chart.x, oy = chart.y;
    const move = ev => {
      chart.x = ox + (ev.clientX - startX);
      chart.y = oy + (ev.clientY - startY);
      wrap.style.left = chart.x + 'px'; wrap.style.top = chart.y + 'px';
    };
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); snapshot(); };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });

  // Chart body
  renderChartSvg(chart, wrap);
  return wrap;
}

function renderChartSvg(chart, wrap){
  // Pull data
  const [a, b] = chart.range.split(':');
  const matrix = rangeMatrix(a, b).map(row => row.map(v => parseFloat(v) || 0));
  // Use first row as labels if it's non-numeric; otherwise generate
  const rangeMatrixRaw = rangeMatrix(a, b);
  const firstRow = rangeMatrixRaw[0] || [];
  const labelsAreText = firstRow.every(v => isNaN(parseFloat(v)));
  let labels, dataRows;
  if(labelsAreText && rangeMatrixRaw.length > 1){
    labels = firstRow.map(v => String(v));
    dataRows = rangeMatrixRaw.slice(1).map(row => row.map(v => parseFloat(v) || 0));
  } else {
    labels = firstRow.map((_, i) => 'Col ' + (i+1));
    dataRows = matrix;
  }
  // For now, flatten to a single series — use first numeric column or the first data row
  let data;
  if(dataRows[0]?.length === 1){
    data = dataRows.map(r => r[0]);
  } else if(dataRows.length === 1){
    data = dataRows[0];
  } else {
    data = dataRows.map(r => r.reduce((a,b)=>a+b, 0));
  }
  if(data.length > labels.length) labels = data.map((_, i) => 'Item ' + (i+1));

  // Existing svg/body
  const oldSvg = wrap.querySelector('svg');
  if(oldSvg) oldSvg.remove();
  const W = chart.w - 16, H = chart.h - 30;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  svg.style.cssText = 'display:block;margin-top:14px';
  const max = Math.max(...data) * 1.1 || 1;
  const padding = 28;
  const innerW = W - padding*2, innerH = H - padding*1.4;
  if(chart.type === 'bar' || chart.type === 'column'){
    const isCol = chart.type === 'column';
    const slot = isCol ? innerW / data.length : innerH / data.length;
    data.forEach((v, i) => {
      const ratio = v / max;
      const bw = slot * 0.7;
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('fill', chart.palette[i % chart.palette.length]);
      r.setAttribute('rx', 3);
      if(isCol){
        const bh = ratio * innerH;
        r.setAttribute('x', padding + i*slot + (slot-bw)/2);
        r.setAttribute('y', padding + innerH - bh);
        r.setAttribute('width', bw);
        r.setAttribute('height', bh);
      } else {
        const bl = ratio * innerW;
        r.setAttribute('x', padding);
        r.setAttribute('y', padding + i*slot + (slot-bw)/2);
        r.setAttribute('width', bl);
        r.setAttribute('height', bw);
      }
      svg.appendChild(r);
      const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      lbl.setAttribute('font-size', 9);
      lbl.setAttribute('fill', '#475569');
      if(isCol){
        lbl.setAttribute('x', padding + i*slot + slot/2);
        lbl.setAttribute('y', padding + innerH + 14);
        lbl.setAttribute('text-anchor','middle');
      } else {
        lbl.setAttribute('x', padding - 4);
        lbl.setAttribute('y', padding + i*slot + slot/2 + 3);
        lbl.setAttribute('text-anchor','end');
      }
      lbl.textContent = labels[i] || '';
      svg.appendChild(lbl);
    });
  } else if(chart.type === 'line' || chart.type === 'area'){
    const stepX = innerW / Math.max(1, data.length - 1);
    let path = '';
    data.forEach((v, i) => {
      const px = padding + i*stepX;
      const py = padding + innerH - (v/max)*innerH;
      path += (i === 0 ? 'M' : 'L') + px + ',' + py + ' ';
    });
    if(chart.type === 'area'){
      const areaPath = path + `L${padding + (data.length-1)*stepX},${padding+innerH} L${padding},${padding+innerH} Z`;
      const ar = document.createElementNS('http://www.w3.org/2000/svg','path');
      ar.setAttribute('d', areaPath);
      ar.setAttribute('fill', chart.palette[0]);
      ar.setAttribute('opacity', 0.25);
      svg.appendChild(ar);
    }
    const line = document.createElementNS('http://www.w3.org/2000/svg','path');
    line.setAttribute('d', path);
    line.setAttribute('stroke', chart.palette[0]);
    line.setAttribute('stroke-width', 2.5);
    line.setAttribute('fill','none');
    svg.appendChild(line);
    data.forEach((v, i) => {
      const px = padding + i*stepX;
      const py = padding + innerH - (v/max)*innerH;
      const c = document.createElementNS('http://www.w3.org/2000/svg','circle');
      c.setAttribute('cx',px); c.setAttribute('cy',py); c.setAttribute('r',3.5);
      c.setAttribute('fill', chart.palette[0]);
      svg.appendChild(c);
    });
  } else if(chart.type === 'pie' || chart.type === 'donut'){
    const cx = W/2, cy = H/2;
    const r = Math.min(innerW, innerH)/2 * 0.85;
    const innerR = chart.type === 'donut' ? r * 0.55 : 0;
    const total = data.reduce((a,b)=>a+b,0) || 1;
    let acc = 0;
    data.forEach((v, i) => {
      const a0 = (acc/total) * Math.PI*2 - Math.PI/2;
      acc += v;
      const a1 = (acc/total) * Math.PI*2 - Math.PI/2;
      const large = (a1 - a0) > Math.PI ? 1 : 0;
      const x0 = cx + Math.cos(a0)*r, y0 = cy + Math.sin(a0)*r;
      const x1 = cx + Math.cos(a1)*r, y1 = cy + Math.sin(a1)*r;
      const ix0 = cx + Math.cos(a0)*innerR, iy0 = cy + Math.sin(a0)*innerR;
      const ix1 = cx + Math.cos(a1)*innerR, iy1 = cy + Math.sin(a1)*innerR;
      const path = chart.type === 'donut'
        ? `M${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} L${ix1},${iy1} A${innerR},${innerR} 0 ${large} 0 ${ix0},${iy0} Z`
        : `M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z`;
      const p = document.createElementNS('http://www.w3.org/2000/svg','path');
      p.setAttribute('d', path);
      p.setAttribute('fill', chart.palette[i % chart.palette.length]);
      svg.appendChild(p);
    });
  }
  wrap.appendChild(svg);
}

// ============ CONDITIONAL FORMATTING ============
$('#add-cf-rule').addEventListener('click', () => {
  const range = state.selectionRange
    ? `${key(state.selectionRange.r1, state.selectionRange.c1)}:${key(state.selectionRange.r2, state.selectionRange.c2)}`
    : state.selectedCell;
  currentSheet().cfRules.push({range, op:'>', val:0, val2:0, bg:'#fde68a', color:'#1a1a2e'});
  snapshot();
  renderCfRules();
  recompute();
});

function renderCfRules(){
  const wrap = $('#cf-rules');
  wrap.innerHTML = '';
  currentSheet().cfRules.forEach((rule, i) => {
    const row = document.createElement('div');
    row.className = 'cf-row';
    row.innerHTML = `
      <div class="header"><strong>Rule ${i+1}</strong><button data-del="${i}">✕</button></div>
      <div style="display:flex;gap:4px;margin-bottom:6px"><input type="text" data-cf="range" value="${escapeHtml(rule.range)}" style="flex:1;background:#11111d;border:1px solid var(--line);border-radius:6px;padding:4px 6px;color:#fff;font-size:11px;font-family:monospace"></div>
      <div style="display:flex;gap:4px;margin-bottom:6px">
        <select data-cf="op" style="background:#11111d;border:1px solid var(--line);border-radius:6px;padding:4px 6px;color:#fff;font-size:11px">
          <option value=">" ${rule.op==='>'?'selected':''}>greater than</option>
          <option value="<" ${rule.op==='<'?'selected':''}>less than</option>
          <option value="=" ${rule.op==='='?'selected':''}>equals</option>
          <option value="between" ${rule.op==='between'?'selected':''}>between</option>
          <option value="contains" ${rule.op==='contains'?'selected':''}>contains</option>
        </select>
        <input type="text" data-cf="val" value="${escapeHtml(rule.val)}" style="flex:1;background:#11111d;border:1px solid var(--line);border-radius:6px;padding:4px 6px;color:#fff;font-size:11px">
        ${rule.op==='between'?`<input type="text" data-cf="val2" value="${escapeHtml(rule.val2)}" style="flex:1;background:#11111d;border:1px solid var(--line);border-radius:6px;padding:4px 6px;color:#fff;font-size:11px">`:''}
      </div>
      <div style="display:flex;gap:4px;align-items:center">
        <span style="font-size:11px;color:var(--muted)">BG</span><input type="color" data-cf="bg" value="${rule.bg}" style="width:28px;height:24px;border-radius:4px;border:1px solid var(--line)">
        <span style="font-size:11px;color:var(--muted)">Color</span><input type="color" data-cf="color" value="${rule.color}" style="width:28px;height:24px;border-radius:4px;border:1px solid var(--line)">
      </div>
    `;
    row.querySelectorAll('[data-cf]').forEach(input => {
      input.addEventListener('input', () => { rule[input.dataset.cf] = input.value; recompute(); });
      input.addEventListener('change', () => snapshot());
    });
    row.querySelector(`[data-del="${i}"]`).addEventListener('click', () => {
      currentSheet().cfRules.splice(i, 1);
      snapshot();
      renderCfRules();
      recompute();
    });
    wrap.appendChild(row);
  });
}

// ============ SHEETS TABS ============
function renderTabBar(){
  const wrap = $('#tab-bar');
  wrap.innerHTML = '';
  state.sheets.forEach((s, i) => {
    const tab = document.createElement('div');
    tab.className = 'sheet-tab' + (i === state.currentSheet ? ' active' : '');
    tab.innerHTML = `<span>${escapeHtml(s.name)}</span>${state.sheets.length > 1 ? `<span class="x" data-del="${i}">✕</span>` : ''}`;
    tab.addEventListener('click', e => {
      if(e.target.classList.contains('x')){
        e.stopPropagation();
        if(confirm(`Delete sheet "${s.name}"?`)){
          state.sheets.splice(i, 1);
          if(state.currentSheet >= state.sheets.length) state.currentSheet = state.sheets.length - 1;
          snapshot();
          renderAll();
        }
        return;
      }
      if(e.detail === 2 && i === state.currentSheet){
        const n = prompt('Rename sheet:', s.name);
        if(n){ s.name = n; snapshot(); renderTabBar(); }
        return;
      }
      state.currentSheet = i;
      state.selectedCell = 'A1';
      state.selectionRange = null;
      renderAll();
    });
    wrap.appendChild(tab);
  });
  const add = document.createElement('div');
  add.className = 'sheet-tab add';
  add.textContent = '+ Sheet';
  add.addEventListener('click', () => {
    const n = state.sheets.length + 1;
    state.sheets.push(makeSheet('Sheet ' + n));
    state.currentSheet = state.sheets.length - 1;
    snapshot();
    renderAll();
  });
  wrap.appendChild(add);
}

// ============ EXPORT ============
$('#btn-export').addEventListener('click', () => {
  showDialog(`<h3 style="margin-bottom:14px">Export</h3>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button class="add-row-btn" data-fmt="csv">📋 CSV — current sheet</button>
      <button class="add-row-btn" data-fmt="tsv">📋 TSV — current sheet (tabs)</button>
      <button class="add-row-btn" data-fmt="html">🌐 HTML — print friendly</button>
      <button class="add-row-btn" data-fmt="json">💾 Brody file (all sheets)</button>
    </div>`, dlg => {
    dlg.querySelectorAll('[data-fmt]').forEach(b => {
      b.style.cssText = 'width:100%;padding:10px;background:#22223a;color:#fff;border:1px solid var(--line);border-radius:6px;cursor:pointer;font-weight:600;text-align:left;font-size:13px';
      b.addEventListener('click', () => { exportAs(b.dataset.fmt); closeDialog(); });
    });
  });
});
function exportAs(fmt){
  const title = $('#doc-title').value || 'sheet';
  if(fmt === 'csv' || fmt === 'tsv'){
    const sep = fmt === 'csv' ? ',' : '\t';
    let out = '';
    for(let r = 0; r < state.rows; r++){
      const row = [];
      for(let c = 0; c < state.cols; c++){
        let v = String(getValue(key(r, c)));
        v = v.replace(/"/g, '""');
        if(/[",\n\t]/.test(v)) v = '"' + v + '"';
        row.push(v);
      }
      out += row.join(sep) + '\n';
    }
    downloadFile(title + '.' + fmt, out, 'text/' + fmt);
    return;
  }
  if(fmt === 'html'){
    let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>body{font-family:Inter,sans-serif;padding:30px}table{border-collapse:collapse}td,th{border:1px solid #cbd5e1;padding:6px 10px;font-size:13px}th{background:#f1f5f9}</style></head><body><h1>${escapeHtml(title)}</h1>`;
    state.sheets.forEach(sheet => {
      html += `<h2>${escapeHtml(sheet.name)}</h2><table><thead><tr><th></th>`;
      for(let c = 0; c < state.cols; c++) html += `<th>${colName(c)}</th>`;
      html += '</tr></thead><tbody>';
      for(let r = 0; r < state.rows; r++){
        html += `<tr><th>${r+1}</th>`;
        for(let c = 0; c < state.cols; c++){
          const v = sheet.cells[key(r,c)];
          let display = '';
          if(v){
            if(typeof v.raw === 'string' && v.raw.startsWith('=')) display = evalFormula(v.raw.slice(1));
            else display = v.raw ?? '';
          }
          html += `<td>${escapeHtml(String(display))}</td>`;
        }
        html += '</tr>';
      }
      html += '</tbody></table>';
    });
    html += '</body></html>';
    downloadFile(title + '.html', html, 'text/html');
    return;
  }
  if(fmt === 'json'){
    downloadFile(title + '.brody.json', JSON.stringify({sheets:state.sheets, rows:state.rows, cols:state.cols}, null, 2), 'application/json');
  }
}
function downloadFile(name, content, mime){
  const blob = new Blob([content], {type:mime});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 100);
}

// ============ HELPERS ============
function escapeHtml(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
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
function showToast(msg){
  const t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#11111d;border:1px solid var(--brand);color:#fff;padding:12px 18px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.5);z-index:200;font-size:13px;font-weight:600';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), 2200);
}

// ============ TOGGLE SIDE PANE ============
let sideOpen = true;
$('#toggle-side').addEventListener('click', () => {
  sideOpen = !sideOpen;
  $('#sh-shell').classList.toggle('no-panel', !sideOpen);
});

// ============ KEYBOARD ============
window.addEventListener('keydown', e => {
  if(['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
  if(e.target.isContentEditable) return;
  if((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey){ undo(); e.preventDefault(); }
  if((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))){ redo(); e.preventDefault(); }
  if((e.ctrlKey || e.metaKey) && e.key === 'b'){ applyFormat('bold'); e.preventDefault(); }
  if((e.ctrlKey || e.metaKey) && e.key === 'i'){ applyFormat('italic'); e.preventDefault(); }
  if((e.ctrlKey || e.metaKey) && e.key === 'u'){ applyFormat('underline'); e.preventDefault(); }
  if(e.key === 'Delete' && state.selectionRange){
    const sheet = currentSheet();
    getSelectedKeys().forEach(k => { if(sheet.cells[k]) delete sheet.cells[k].raw; });
    snapshot();
    recompute();
  }
  // Arrow keys to navigate
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
    const p = parseKey(state.selectedCell); if(!p) return;
    let r = p.r, c = p.c;
    if(e.key === 'ArrowUp') r--;
    if(e.key === 'ArrowDown') r++;
    if(e.key === 'ArrowLeft') c--;
    if(e.key === 'ArrowRight') c++;
    if(r < 0 || r >= state.rows || c < 0 || c >= state.cols) return;
    selectCell(key(r,c));
    document.querySelector(`input[data-k="${state.selectedCell}"]`)?.focus();
    e.preventDefault();
  }
});

$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);

// ============ SAMPLE DATA ============
function seedSampleData(){
  const sheet = currentSheet();
  const sample = {
    'A1':{raw:'Month',  fmt:{bold:true, bg:'#fde68a', align:'center'}},
    'B1':{raw:'Revenue',fmt:{bold:true, bg:'#fde68a', align:'center'}},
    'C1':{raw:'Cost',   fmt:{bold:true, bg:'#fde68a', align:'center'}},
    'D1':{raw:'Profit', fmt:{bold:true, bg:'#fde68a', align:'center'}},
    'E1':{raw:'Margin', fmt:{bold:true, bg:'#fde68a', align:'center'}},
    'A2':{raw:'Jan'},'B2':{raw:12000},'C2':{raw:7000},'D2':{raw:'=B2-C2'},'E2':{raw:'=D2/B2', format:'percent'},
    'A3':{raw:'Feb'},'B3':{raw:15000},'C3':{raw:8200},'D3':{raw:'=B3-C3'},'E3':{raw:'=D3/B3', format:'percent'},
    'A4':{raw:'Mar'},'B4':{raw:18500},'C4':{raw:9100},'D4':{raw:'=B4-C4'},'E4':{raw:'=D4/B4', format:'percent'},
    'A5':{raw:'Apr'},'B5':{raw:21000},'C5':{raw:10300},'D5':{raw:'=B5-C5'},'E5':{raw:'=D5/B5', format:'percent'},
    'A6':{raw:'May'},'B6':{raw:24500},'C6':{raw:11500},'D6':{raw:'=B6-C6'},'E6':{raw:'=D6/B6', format:'percent'},
    'A7':{raw:'Jun'},'B7':{raw:28200},'C7':{raw:12800},'D7':{raw:'=B7-C7'},'E7':{raw:'=D7/B7', format:'percent'},
    'A8':{raw:'Total', fmt:{bold:true, bg:'#c7d2fe'}}, 'B8':{raw:'=SUM(B2:B7)', fmt:{bold:true, bg:'#c7d2fe'}, format:'currency'},
    'C8':{raw:'=SUM(C2:C7)', fmt:{bold:true, bg:'#c7d2fe'}, format:'currency'},
    'D8':{raw:'=SUM(D2:D7)', fmt:{bold:true, bg:'#c7d2fe'}, format:'currency'},
    'E8':{raw:'=D8/B8', fmt:{bold:true, bg:'#c7d2fe'}, format:'percent'},
    'A10':{raw:'Avg profit', fmt:{italic:true}}, 'B10':{raw:'=AVERAGE(D2:D7)', fmt:{italic:true}, format:'currency'},
    'A11':{raw:'Best month',  fmt:{italic:true}}, 'B11':{raw:'=MAX(D2:D7)', fmt:{italic:true}, format:'currency'},
    'A12':{raw:'Above target', fmt:{italic:true}}, 'B12':{raw:'=COUNTIF(D2:D7,">10000")', fmt:{italic:true}},
    'A13':{raw:'Hit goal?', fmt:{italic:true}}, 'B13':{raw:'=IF(D8>50000,"Yes 🎉","Not yet")', fmt:{italic:true}}
  };
  Object.assign(sheet.cells, sample);
  // Sample CF rule: highlight profits > 10000 green
  sheet.cfRules.push({range:'D2:D7', op:'>', val:10000, val2:0, bg:'#bbf7d0', color:'#064e3b'});
  sheet.cfRules.push({range:'D2:D7', op:'<', val:6000,  val2:0, bg:'#fecaca', color:'#7f1d1d'});
}

// ============ INIT ============
function renderAll(){
  buildGrid();
  wireGrid();
  renderTabBar();
  renderFormulaList();
  renderChartGrid();
  renderCfRules();
  selectCell(state.selectedCell);
  recompute();
}

seedSampleData();
snapshot();
renderAll();

// ============ AUTOSAVE / RESTORE ============
if(window.Brody && window.Brody.autosave){
  Brody.autosave({
    editor: 'sheets',
    getState: () => ({
      sheets: state.sheets,
      currentSheet: state.currentSheet,
      rows: state.rows,
      cols: state.cols,
      selectedCell: state.selectedCell
    }),
    onRestore: (saved) => {
      if(!saved || !saved.state) return;
      const s = saved.state;
      if(!Array.isArray(s.sheets) || s.sheets.length === 0) return;
      state.sheets = s.sheets;
      state.currentSheet = Math.min(s.currentSheet || 0, s.sheets.length - 1);
      state.rows = s.rows || ROWS_INIT;
      state.cols = s.cols || COLS_INIT;
      state.selectedCell = s.selectedCell || 'A1';
      renderAll();
      if(saved.title) $('#doc-title').value = saved.title;
    },
    getTitle: () => $('#doc-title').value || 'Untitled spreadsheet'
  });
}

})();
