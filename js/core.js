/* Tech Pack - core helpers. Plain JavaScript on purpose so older iPhones run it. */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};

  /* ---------- tiny DOM builder ---------- */
  TP.h = function (tag, props) {
    var el = document.createElement(tag), k, i, c;
    if (props) {
      for (k in props) {
        if (!Object.prototype.hasOwnProperty.call(props, k)) continue;
        var v = props[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'svg') el.innerHTML = v; /* only ever our own generated drawing */
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else if (k === 'checked') el.checked = !!v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (i = 2; i < arguments.length; i++) TP.add(el, arguments[i]);
    return el;
  };
  TP.add = function (el, c) {
    var i;
    if (c === null || c === undefined || c === false) return el;
    if (Array.isArray(c)) { for (i = 0; i < c.length; i++) TP.add(el, c[i]); return el; }
    if (typeof c === 'string' || typeof c === 'number') { el.appendChild(document.createTextNode(String(c))); return el; }
    el.appendChild(c);
    return el;
  };
  TP.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  TP.esc = function (s) {
    return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  /* ---------- numbers: stored in inches, shown in the pack's units ---------- */
  var FR = { 1: '1/8', 2: '1/4', 3: '3/8', 4: '1/2', 5: '5/8', 6: '3/4', 7: '7/8' };
  TP.fmtIn = function (v) {
    if (v === null || v === undefined || v === '' || isNaN(v)) return '';
    var neg = v < 0; v = Math.abs(v);
    var e = Math.round(v * 8);
    if (Math.abs(v - e / 8) > 0.011) { /* not on an eighth: show what was given */
      return (neg ? '-' : '') + String(Math.round(v * 100) / 100);
    }
    var whole = Math.floor(e / 8), r = e % 8;
    var s = r ? (whole ? whole + ' ' + FR[r] : FR[r]) : String(whole);
    return (neg ? '-' : '') + s;
  };
  TP.fmt = function (v, units) {
    if (v === null || v === undefined || v === '' || isNaN(v)) return '';
    if (units === 'cm') return String(Math.round(v * 2.54 * 10) / 10);
    return TP.fmtIn(v);
  };
  TP.unitMark = function (units) { return units === 'cm' ? 'cm' : 'in'; };

  var WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
    nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  var FWORDS = { half: 0.5, quarter: 0.25, quarters: 0.25, eighth: 0.125, eighths: 0.125, sixteenth: 0.0625,
    sixteenths: 0.0625, third: 1 / 3, thirds: 1 / 3 };

  /* Reads "22", "22.5", "22 1/2", "7/8", "twenty two and a half", "57 cm". Returns inches or null. */
  TP.parseNum = function (raw, units) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw).toLowerCase().replace(/["\u201d\u2033]/g, ' in ').replace(/,/g, '.').trim();
    if (!s) return null;
    var isCm = /\bcm\b|centimet/.test(s), isIn = /\bin\b|inch/.test(s);
    s = s.replace(/\b(cm|centimeters?|centimetres?|inches|inch|in)\b/g, ' ').replace(/-/g, ' ').trim();
    var toks = s.split(/\s+/), total = 0, got = false, pendingNum = null, i, t, m;
    for (i = 0; i < toks.length; i++) {
      t = toks[i];
      if (t === 'and') { if (pendingNum !== null) { total += pendingNum; pendingNum = null; } continue; }
      if (t === 'a' || t === 'an' || t === '') continue;
      m = /^(\d+)\/(\d+)$/.exec(t);
      if (m) { if (+m[2] === 0) return null; total += (+m[1]) / (+m[2]); got = true; continue; }
      if (/^\d*\.?\d+$/.test(t)) {
        if (pendingNum !== null) total += pendingNum;
        pendingNum = parseFloat(t); got = true; continue;
      }
      if (Object.prototype.hasOwnProperty.call(WORDS, t)) {
        pendingNum = (pendingNum === null ? 0 : pendingNum) + WORDS[t]; got = true; continue;
      }
      if (Object.prototype.hasOwnProperty.call(FWORDS, t)) {
        /* "three quarters" = 3 x 1/4 ; "a half" = 1 x 1/2 ; "22 and a half" keeps the 22 */
        var prev = toks[i - 1];
        var isCount = pendingNum !== null && pendingNum < 16 && prev !== 'a' && prev !== 'an' && prev !== 'and' &&
          (t.charAt(t.length - 1) === 's' || pendingNum === 1);
        if (isCount) { total += pendingNum * FWORDS[t]; pendingNum = null; }
        else { total += FWORDS[t]; }
        got = true; continue;
      }
      return null; /* a word we do not know: do not guess */
    }
    if (pendingNum !== null) total += pendingNum;
    if (!got || isNaN(total)) return null;
    var useCm = isCm || (!isIn && units === 'cm');
    return useCm ? total / 2.54 : total;
  };

  /* ---------- ids, dates, copy ---------- */
  TP.uid = function () {
    return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  };
  TP.today = function () {
    var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  };
  TP.copy = function (o) { return JSON.parse(JSON.stringify(o)); };

  /* ---------- storage: on this device only ---------- */
  var IDX = 'tp.index.v1', PRE = 'tp.pack.';
  var mem = {}; /* fallback when the browser blocks storage (private mode) */
  function lsGet(k) { try { var v = window.localStorage.getItem(k); return v === null ? (mem[k] || null) : v; } catch (e) { return mem[k] || null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { mem[k] = v; return false; } }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) { } delete mem[k]; }

  TP.store = {
    list: function () {
      var raw = lsGet(IDX), a;
      try { a = raw ? JSON.parse(raw) : []; } catch (e) { a = []; }
      return Array.isArray(a) ? a : [];
    },
    get: function (id) {
      var raw = lsGet(PRE + id);
      if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    },
    save: function (pack) {
      pack.updated = new Date().toISOString();
      var ok = lsSet(PRE + pack.id, JSON.stringify(pack));
      var a = TP.store.list().filter(function (x) { return x.id !== pack.id; });
      a.unshift({ id: pack.id, name: pack.name, styleNo: pack.styleNo, garment: pack.garment, updated: pack.updated });
      lsSet(IDX, JSON.stringify(a));
      return ok;
    },
    remove: function (id) {
      lsDel(PRE + id);
      lsSet(IDX, JSON.stringify(TP.store.list().filter(function (x) { return x.id !== id; })));
    }
  };

  /* ---------- my styles: pieces saved to start new packs from, on this device only ---------- */
  var SIDX = 'tp.styles.v1', SPRE = 'tp.style.';
  TP.styles = {
    list: function () {
      var raw = lsGet(SIDX), a;
      try { a = raw ? JSON.parse(raw) : []; } catch (e) { a = []; }
      return Array.isArray(a) ? a : [];
    },
    get: function (id) {
      var raw = lsGet(SPRE + id);
      if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    },
    /* Returns 'ok', 'nopics' (kept, but the pictures did not fit) or 'fail'. A style with the same name is replaced. */
    save: function (pack, name) {
      name = String(name || pack.name || 'My style').replace(/\s+/g, ' ').trim().slice(0, 80) || 'MY STYLE';
      var list = TP.styles.list(), same = list.filter(function (x) { return String(x.name).toLowerCase() === name.toLowerCase(); })[0];
      var id = same ? same.id : TP.uid(), c = TP.copy(pack), res = 'ok';
      c.name = name;
      if (!lsSet(SPRE + id, JSON.stringify(c))) {
        delete mem[SPRE + id];
        if (c.images && c.images.length) { c.images = []; res = lsSet(SPRE + id, JSON.stringify(c)) ? 'nopics' : 'fail'; } else res = 'fail';
        if (res === 'fail') { delete mem[SPRE + id]; return res; }
      }
      list = list.filter(function (x) { return x.id !== id; });
      list.unshift({ id: id, name: name, garment: c.garment, fit: c.fit || '', styleNo: c.styleNo || '', saved: new Date().toISOString() });
      lsSet(SIDX, JSON.stringify(list));
      return res;
    },
    remove: function (id) {
      lsDel(SPRE + id);
      lsSet(SIDX, JSON.stringify(TP.styles.list().filter(function (x) { return x.id !== id; })));
    },
    /* A fresh pack that starts as a copy of the saved style. */
    toPack: function (id) {
      var c = TP.styles.get(id);
      if (!c || !Array.isArray(c.poms)) return null;
      c.id = TP.uid(); c.created = new Date().toISOString(); c.updated = c.created;
      c.status = 'Draft'; c.rev = '1'; c.date = TP.today();
      return c;
    }
  };

  /* ---------- share: a pack packed into a link or a file ---------- */
  function b64urlEncode(str) {
    var utf8 = unescape(encodeURIComponent(str));
    return window.btoa(utf8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return decodeURIComponent(escape(window.atob(s)));
  }
  /* Drop what can be rebuilt (the how-to-measure text, pictures) so the link stays short. */
  TP.slim = function (pack) {
    var p = TP.copy(pack), i;
    delete p.images;
    for (i = 0; i < p.poms.length; i++) { if (!p.poms[i].custom) delete p.poms[i].how; }
    return p;
  };
  TP.packToLink = function (pack) {
    var base = window.location.href.split('#')[0];
    return base + '#/open/' + b64urlEncode(JSON.stringify(TP.slim(pack)));
  };
  TP.linkToPack = function (code) {
    try { return TP.cleanPack(JSON.parse(b64urlDecode(code))); } catch (e) { return null; }
  };

  /* Anything loaded from a link or a file is checked before it is trusted. */
  function str(v, max) { return (typeof v === 'string' ? v : (v === null || v === undefined ? '' : String(v))).slice(0, max || 300); }
  function num(v) { return (typeof v === 'number' && isFinite(v) && Math.abs(v) < 1000) ? v : null; }
  TP.cleanPack = function (raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.poms) || !Array.isArray(raw.sizes)) return null;
    var G = TP.GARMENTS, g = G[raw.garment] ? raw.garment : 'custom', i, j;
    var p = {
      id: TP.uid(), v: 1, created: new Date().toISOString(), updated: new Date().toISOString(),
      name: str(raw.name, 80) || 'UNTITLED', styleNo: str(raw.styleNo, 40), brand: str(raw.brand, 60),
      season: str(raw.season, 40), designer: str(raw.designer, 60), rev: str(raw.rev, 10) || '1',
      status: str(raw.status, 30) || 'Draft', date: str(raw.date, 12) || TP.today(),
      garment: g, fit: str(raw.fit, 40), units: raw.units === 'cm' ? 'cm' : 'in',
      opts: {}, sizes: [], baseSize: '', poms: [], seams: [], bom: [], colors: [], art: [], labels: [],
      notes: str(raw.notes, 4000), source: null, images: []
    };
    if (raw.opts && typeof raw.opts === 'object') {
      for (var ok in raw.opts) if (Object.prototype.hasOwnProperty.call(raw.opts, ok)) p.opts[str(ok, 20)] = !!raw.opts[ok];
    }
    for (i = 0; i < raw.sizes.length && i < 16; i++) { var sz = str(raw.sizes[i], 10); if (sz && p.sizes.indexOf(sz) < 0) p.sizes.push(sz); }
    if (!p.sizes.length) p.sizes = ['OS'];
    p.baseSize = p.sizes.indexOf(str(raw.baseSize, 10)) >= 0 ? str(raw.baseSize, 10) : p.sizes[Math.floor(p.sizes.length / 2)];
    var defs = TP.pomDefs(g);
    for (i = 0; i < raw.poms.length && i < 80; i++) {
      var r = raw.poms[i]; if (!r || typeof r !== 'object') continue;
      var d = defs[str(r.k, 30)];
      var row = { k: str(r.k, 30) || ('c' + i), n: str(r.n, 60) || (d ? d.n : 'Measurement'), how: d && !r.custom ? d.how : str(r.how, 300),
        tol: num(r.tol) === null ? (d ? d.tol : 0.25) : num(r.tol), g: num(r.g) === null ? (d ? d.g : 0) : num(r.g),
        on: r.on !== false, src: ['brand', 'est', 'you', 'photo', 'file'].indexOf(r.src) >= 0 ? r.src : 'you',
        custom: !d || !!r.custom, vals: {} };
      if (r.vals && typeof r.vals === 'object') for (j = 0; j < p.sizes.length; j++) { var nv = num(r.vals[p.sizes[j]]); if (nv !== null) row.vals[p.sizes[j]] = nv; }
      p.poms.push(row);
    }
    function rows(src, fields, max) {
      var out = [], a, b, o;
      if (!Array.isArray(src)) return out;
      for (a = 0; a < src.length && a < max; a++) {
        if (!src[a] || typeof src[a] !== 'object') continue;
        o = {};
        for (b = 0; b < fields.length; b++) {
          var f = fields[b];
          if (f.charAt(0) === '#') { o[f.slice(1)] = num(src[a][f.slice(1)]); } else { o[f] = str(src[a][f], 300); }
        }
        out.push(o);
      }
      return out;
    }
    p.seams = rows(raw.seams, ['part', 'stitch', '#spi', '#sa', 'thread', 'note'], 40);
    p.bom = rows(raw.bom, ['item', 'desc', 'spec', 'color', 'supplier'], 40);
    p.colors = rows(raw.colors, ['name', 'code', 'note'], 30);
    p.art = rows(raw.art, ['name', 'view', 'method', '#w', '#h', '#fromTop', '#offX', 'note'], 20);
    p.labels = rows(raw.labels, ['item', 'desc', 'place'], 30);
    if (raw.source && typeof raw.source === 'object') {
      p.source = { type: str(raw.source.type, 20), id: str(raw.source.id, 60), label: str(raw.source.label, 120), urls: [] };
      if (Array.isArray(raw.source.urls)) for (i = 0; i < raw.source.urls.length && i < 6; i++) {
        var u = str(raw.source.urls[i], 400); if (/^https:\/\//.test(u)) p.source.urls.push(u);
      }
    }
    return p;
  };

  /* ---------- file download that also works on phones ---------- */
  TP.download = function (name, text, mime) {
    var blob;
    try { blob = new Blob([text], { type: mime || 'text/plain' }); } catch (e) { blob = null; }
    var a = document.createElement('a');
    if (blob && window.URL && window.URL.createObjectURL && 'download' in a) {
      var url = window.URL.createObjectURL(blob);
      a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); window.URL.revokeObjectURL(url); }, 500);
      return true;
    }
    return false;
  };
  TP.clip = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return oldCopy(text); });
    }
    return Promise.resolve(oldCopy(text));
  };
  function oldCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) { }
    var ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* ---------- small message at the bottom of the screen ---------- */
  var toastT = null;
  TP.toast = function (msg, bad) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.className = 'toast'; }, bad ? 5200 : 2800);
  };
})();
