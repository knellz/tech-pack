/* Tech Pack - the library of brand blanks, and turning one into a pack.
   Published numbers stay marked "brand". Anything the brand does not publish is filled from a
   standard pattern and marked "estimate" so nobody mistakes it for the brand's own number. */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  TP.BLANKS = TP.BLANKS || [];

  var MAP = {
    body_width: 'chest', body_length: 'body_length', shoulder_width: 'shoulder', sleeve_opening: 'sleeve_open',
    neck_width: 'neck_width', collar_height: 'collar_h', bottom_width: 'bottom', cuff_height: 'cuff_h',
    hem_rib_height: 'hem_rib_h', hood_height: 'hood_h', hood_width: 'hood_w',
    waist_relaxed: 'waist', waist_stretched: 'waist_ext', hip: 'hip', inseam: 'inseam', outseam: 'outseam',
    front_rise: 'front_rise', back_rise: 'back_rise', thigh: 'thigh', knee: 'knee', leg_opening: 'leg_open',
    waistband_height: 'waistband_h', crown_height: 'crown_height', visor_length: 'visor_length',
    visor_width: 'visor_width', circumference_min: 'circ_min', circumference_max: 'circ_max',
    cuff_height_beanie: 'cuff_h', beanie_length: 'beanie_length', beanie_width: 'beanie_width',
    width: 'width', height: 'height'
  };
  var ANCHOR = { tee: 'chest', longsleeve: 'chest', hoodie: 'chest', ziphoodie: 'chest', crewneck: 'chest', trackjacket: 'chest', pants: 'waist', trackpants: 'waist', shorts: 'waist' };

  function firstNum(a) { for (var i = 0; i < a.length; i++) if (typeof a[i] === 'number') return a[i]; return null; }
  function midNum(a) { var b = a.filter(function (x) { return typeof x === 'number'; }); return b.length ? b[Math.floor(b.length / 2)] : null; }

  /* Is this sleeve number measured from the center of the back neck (long) or from the shoulder seam (short)? */
  function sleeveIsCB(m, garment) {
    var t = ((m.method || '') + ' ' + (m.label_on_source || '')).toLowerCase();
    if (/center\s*back|centre\s*back|\bcb\b|center of (the )?(back|neck)|from neck|back neck/.test(t)) return true;
    if (/shoulder (seam|point)|from shoulder|set.?in/.test(t)) return false;
    var v = midNum(m.values || []);
    if (v === null) return false;
    return garment === 'tee' ? v > 13 : v > 30;
  }

  TP.blankLabel = function (b) { return (b.brand + ' ' + b.style).toUpperCase(); };

  /* Build a pack from a library blank. */
  TP.packFromBlank = function (b) {
    var G = TP.GARMENTS, g = G[b.garment] ? b.garment : 'custom', def = G[g];
    var cm = b.units === 'cm', k = cm ? 1 / 2.54 : 1;
    var sizes = (b.sizes && b.sizes.length ? b.sizes : def.sizes).map(function (s) { return String(s).slice(0, 10); });
    var base = sizes.indexOf('L') >= 0 ? 'L' : (sizes.indexOf('OSFA') >= 0 ? 'OSFA' : sizes[Math.floor(sizes.length / 2)]);
    var fitName = Object.keys(def.fits)[0];
    if (g === 'cap' && b.details) {
      var pr = String(b.details.profile || '').toLowerCase(), cl = String(b.details.closure || '').toLowerCase();
      if (/low/.test(pr) || /unstructured/.test(String(b.details.structured || '').toLowerCase())) fitName = 'Dad hat, low crown';
      else if (/truck|mesh/.test((b.name || '').toLowerCase())) fitName = 'Trucker, mid crown';
      else if (/snap/.test(cl)) fitName = 'Snapback, high crown';
    }
    var pack = TP.newPack(g, null, { sizes: sizes, base: base, name: TP.blankLabel(b) });
    pack.fit = b.fit ? String(b.fit).split(/[(;:]/)[0].trim().slice(0, 40) : '';
    pack.styleNo = String(b.style || '');
    pack.units = cm ? 'cm' : 'in';
    pack.source = { type: 'blank', id: b.id, label: b.brand + ' ' + b.style + ' ' + (b.name || ''), urls: (b.sources || []).map(function (s) { return s.url; }).filter(function (u) { return /^https:\/\//.test(u); }).slice(0, 6) };
    var rows = {}, i, j;
    for (i = 0; i < pack.poms.length; i++) { rows[pack.poms[i].k] = pack.poms[i]; pack.poms[i].on = false; pack.poms[i].src = 'est'; }
    var notes = [];
    var ms = b.measurements || [];
    for (i = 0; i < ms.length; i++) {
      var m = ms[i], key = MAP[m.key], mk = (m.units === 'cm') ? 1 / 2.54 : k;
      if (m.key === 'sleeve_length') key = sleeveIsCB(m, g) ? 'sleeve_cb' : 'sleeve';
      if (g === 'beanie' && m.key === 'cuff_height') key = 'cuff_h';
      var row = key ? rows[key] : null;
      if (row && row._filled) row = null; /* a second line for the same point: keep it as its own row */
      if (!row) {
        if (!m.values || firstNum(m.values) === null) continue;
        row = { k: 'x' + i, n: String(m.label_on_source || m.key || 'Measurement').slice(0, 60), how: String(m.method || '').slice(0, 300), tol: 0.25, g: 0, on: true, src: 'brand', custom: true, vals: {} };
        pack.poms.push(row);
      }
      row.on = true; row.src = 'brand'; row._filled = true;
      for (j = 0; j < sizes.length; j++) if (m.values && typeof m.values[j] === 'number') row.vals[sizes[j]] = Math.round(m.values[j] * mk * 1000) / 1000;
      if (m.method && m.method !== 'not stated' && !row.custom) notes.push(row.n + ': the brand measures it "' + m.method + '".');
    }
    estimate(pack, g, fitName, rows);
    for (i = 0; i < pack.poms.length; i++) delete pack.poms[i]._filled;
    /* materials and notes from the brand's own words */
    if (b.fabric) {
      var w = [];
      if (typeof b.fabric.weight_oz === 'number') w.push(b.fabric.weight_oz + ' oz');
      if (typeof b.fabric.weight_gsm === 'number') w.push(b.fabric.weight_gsm + ' gsm');
      if (pack.bom.length) { pack.bom[0].desc = String(b.fabric.content || pack.bom[0].desc); pack.bom[0].spec = w.join(' / '); }
      if (b.fabric.notes) notes.unshift('Fabric: ' + b.fabric.notes);
    }
    var txt = [];
    if (b.construction && b.construction.length) txt.push('HOW THE BRAND BUILDS IT\n- ' + b.construction.join('\n- '));
    if (b.details) {
      var dl = []; for (var dk in b.details) if (Object.prototype.hasOwnProperty.call(b.details, dk) && b.details[dk] !== null && b.details[dk] !== '') dl.push(dk.replace(/_/g, ' ') + ': ' + b.details[dk]);
      if (dl.length) txt.push('DETAILS\n- ' + dl.join('\n- '));
    }
    if (notes.length) txt.push('MEASURING NOTES\n- ' + notes.join('\n- '));
    if (b.tolerance) txt.push('BRAND TOLERANCE\n' + b.tolerance);
    if (b.notes) txt.push('RESEARCH NOTES\n' + b.notes);
    pack.notes = txt.join('\n\n').slice(0, 4000);
    if (g === 'cap' && b.details) {
      pack.opts.structured = !/unstructured/i.test(String(b.details.structured || ''));
      pack.opts.fitted = /fitted|stretch|flex/i.test(String(b.details.closure || '') + ' ' + String(b.fit || ''));
      pack.opts.flatVisor = /flat/i.test(String(b.details.visor_shape || b.details['visor shape'] || ''));
      pack.opts.mesh = /mesh|truck/i.test((b.name || '') + ' ' + String(b.details.back || ''));
    }
    return pack;
  };

  /* Fill the points the brand does not publish, scaled to the brand's own chest or waist. */
  function estimate(pack, g, fitName, rows) {
    var def = TP.GARMENTS[g], fit = def.fits[fitName] || {}, defs = TP.pomDefs(g), sizes = pack.sizes;
    var an = ANCHOR[g], anRow = an ? rows[an] : null, j, key;
    if (anRow && !anRow._filled) anRow = null;
    var bi = sizes.indexOf(pack.baseSize);
    function tAt(j) { /* where this size sits on the standard pattern's size ladder */
      if (anRow && typeof anRow.vals[sizes[j]] === 'number' && typeof fit[an] === 'number' && defs[an].g) return (anRow.vals[sizes[j]] - fit[an]) / defs[an].g;
      return j - bi;
    }
    for (key in rows) {
      if (!Object.prototype.hasOwnProperty.call(rows, key)) continue;
      var r = rows[key], d = defs[key];
      if (r._filled || !d || d.opt) continue;
      if (typeof fit[key] !== 'number') continue;
      if (key === 'cuff_h' && fit[key] === 0) continue;
      r.on = true; r.src = 'est';
      for (j = 0; j < sizes.length; j++) r.vals[sizes[j]] = Math.round((fit[key] + d.g * tAt(j)) * 8) / 8;
    }
    /* a sleeve given from center back still needs a from-the-shoulder number to draw with */
    if (rows.sleeve_cb && rows.sleeve_cb._filled && rows.sleeve && !rows.sleeve._filled && rows.shoulder) {
      rows.sleeve.on = true; rows.sleeve.src = 'est';
      for (j = 0; j < sizes.length; j++) {
        var cb = rows.sleeve_cb.vals[sizes[j]], sh = rows.shoulder.vals[sizes[j]];
        if (typeof cb === 'number' && typeof sh === 'number') rows.sleeve.vals[sizes[j]] = Math.round((cb - sh / 2) * 8) / 8;
      }
    }
    if (g === 'tee' && rows.bottom && !rows.bottom._filled && rows.chest && rows.chest._filled) {
      for (j = 0; j < sizes.length; j++) if (typeof rows.chest.vals[sizes[j]] === 'number') rows.bottom.vals[sizes[j]] = rows.chest.vals[sizes[j]];
    }
  }

  /* ---------- search ---------- */
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function hay(b) { return norm([b.brand, b.style, b.name, (b.aka || []).join(' '), (TP.GARMENTS[b.garment] || {}).name].join(' ')); }

  TP.findBlanks = function (q, garment) {
    var toks = norm(q).split(' ').filter(Boolean), out = [], i, j;
    for (i = 0; i < TP.BLANKS.length; i++) {
      var b = TP.BLANKS[i];
      if (garment && b.garment !== garment) continue;
      var h = ' ' + hay(b) + ' ', hc = h.replace(/ /g, ''), score = 0, miss = false;
      for (j = 0; j < toks.length; j++) {
        if (h.indexOf(' ' + toks[j] + ' ') >= 0) score += 3;
        else if (h.indexOf(toks[j]) >= 0 || hc.indexOf(toks[j]) >= 0) score += 1;
        else miss = true;
      }
      if (!miss) out.push({ b: b, score: score });
    }
    out.sort(function (x, y) {
      if (y.score !== x.score) return y.score - x.score;
      if (x.b.brand !== y.b.brand) return x.b.brand < y.b.brand ? -1 : 1;
      return String(x.b.style) < String(y.b.style) ? -1 : 1;
    });
    return out.map(function (x) { return x.b; });
  };

  /* Words read off a neck tag -> the blanks they most likely point to. */
  var GENERIC = { tee: 1, shirt: 1, tshirt: 1, t: 1, adult: 1, mens: 1, men: 1, unisex: 1, short: 1, long: 1, sleeve: 1, hoodie: 1, hooded: 1, sweatshirt: 1, pullover: 1, crewneck: 1, crew: 1, neck: 1, the: 1, and: 1, 'with': 1, oz: 1, pocket: 1, cap: 1, hat: 1, pants: 1, shorts: 1, fleece: 1, jersey: 1, classic: 1, garment: 1, cotton: 0 };
  TP.matchTag = function (text) {
    var t = ' ' + norm(text) + ' ', tc = t.replace(/ /g, ''), out = [], brands = {}, i;
    for (i = 0; i < TP.BLANKS.length; i++) {
      var b = TP.BLANKS[i], s = 0, nb = norm(b.brand), st = norm(b.style).replace(/ /g, '');
      var bw = nb.split(' ')[0];
      if (nb && (t.indexOf(' ' + nb + ' ') >= 0 || (nb.length > 5 && tc.indexOf(nb.replace(/ /g, '')) >= 0))) s += 4;
      else if (bw.length > 4 && t.indexOf(' ' + bw + ' ') >= 0) s += 3;
      if (st.length >= 3 && (t.indexOf(' ' + st + ' ') >= 0 || (st.length >= 4 && tc.indexOf(st) >= 0))) s += 5;
      (b.aka || []).forEach(function (a) { var na = norm(a).replace(/ /g, ''); if (na.length >= 4 && tc.indexOf(na) >= 0) s += 4; });
      if (s >= 3) { /* the product line printed on the tag, like HEAVY COTTON or BEEFY */
        var nw = norm(b.name).split(' ').filter(function (w) { return w && !GENERIC[w] && nb.indexOf(w) < 0; }), line = false, j;
        for (j = 0; j < nw.length; j++) {
          if (nw[j].length >= 6 && t.indexOf(' ' + nw[j] + ' ') >= 0) line = true;
          if (j + 1 < nw.length && t.indexOf(' ' + nw[j] + ' ' + nw[j + 1] + ' ') >= 0) line = true;
        }
        if (line) s += 2;
        out.push({ b: b, score: s }); brands[b.brand] = true;
      }
    }
    out.sort(function (x, y) { return y.score - x.score; });
    var best = out.length && out[0].score >= 5 ? out.filter(function (x) { return x.score === out[0].score; }).map(function (x) { return x.b; }) : [];
    if (best.length > 3) best = [];
    return { hits: out.map(function (x) { return x.b; }), brands: Object.keys(brands), best: best, exact: out.length && out[0].score >= 8 ? out[0].b : null };
  };

  TP.brandList = function () {
    var o = {}, i; for (i = 0; i < TP.BLANKS.length; i++) o[TP.BLANKS[i].brand] = (o[TP.BLANKS[i].brand] || 0) + 1;
    return Object.keys(o).sort().map(function (k) { return { brand: k, n: o[k] }; });
  };

  /* ---------- size chart import (pasted table or CSV) ---------- */
  var SYN = {
    chest: ['chest', 'body width', 'width', 'pit to pit', 'p2p', 'half chest', '1/2 chest', 'bust', 'across chest'],
    body_length: ['body length', 'length', 'hps length', 'front length', 'back length', 'center back length'],
    bottom: ['bottom', 'hem width', 'bottom width', 'sweep', 'bottom opening', 'waistband width'],
    shoulder: ['shoulder', 'across shoulder', 'shoulder width', 'shoulder to shoulder'],
    sleeve: ['sleeve', 'sleeve length'],
    sleeve_cb: ['sleeve from center back', 'sleeve cb', 'sleeve length from center back', 'center back sleeve'],
    sleeve_open: ['sleeve opening', 'sleeve hem width', 'armband'],
    bicep: ['bicep', 'upper arm', 'sleeve width'],
    armhole: ['armhole', 'arm hole'],
    neck_width: ['neck width', 'neck opening', 'neck'],
    front_drop: ['front neck drop', 'front drop', 'neck drop'],
    back_drop: ['back neck drop', 'back drop'],
    collar_h: ['collar height', 'collar', 'rib height', 'neck rib'],
    cuff_w: ['cuff width', 'cuff opening'], cuff_h: ['cuff height', 'cuff'],
    hem_rib_h: ['bottom rib', 'waistband height', 'hem rib', 'bottom band'],
    hood_h: ['hood height'], hood_w: ['hood width'],
    waist: ['waist', 'waist relaxed', 'half waist'], waist_ext: ['waist stretched', 'waist extended'],
    hip: ['hip', 'seat'], front_rise: ['front rise', 'rise'], back_rise: ['back rise'],
    thigh: ['thigh'], knee: ['knee'], leg_open: ['leg opening', 'ankle', 'hem opening', 'leg hem'],
    inseam: ['inseam'], outseam: ['outseam', 'side length', 'side seam'], waistband_h: ['waistband'],
    crown_height: ['crown height', 'crown'], visor_length: ['visor length', 'bill length', 'brim length'],
    visor_width: ['visor width', 'bill width'], beanie_length: ['beanie length'], beanie_width: ['beanie width'],
    width: ['width'], height: ['height']
  };
  TP.guessPom = function (label, garment) {
    var n = norm(label), defs = TP.pomDefs(garment), best = '', bl = 0, k, i;
    for (k in SYN) {
      if (!defs[k]) continue;
      for (i = 0; i < SYN[k].length; i++) {
        var s = SYN[k][i];
        if (n === s) return k;
        if ((' ' + n + ' ').indexOf(' ' + s + ' ') >= 0 && s.length > bl) { best = k; bl = s.length; }
      }
    }
    return best;
  };

  /* Split pasted text into a table. Works with commas, tabs or semicolons. */
  TP.parseTable = function (text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim() !== ''; });
    if (!lines.length) return null;
    var tabs = 0, commas = 0, semis = 0;
    lines.forEach(function (l) { tabs += (l.match(/\t/g) || []).length; commas += (l.match(/,/g) || []).length; semis += (l.match(/;/g) || []).length; });
    var sep = tabs >= commas && tabs >= semis && tabs > 0 ? '\t' : (semis > commas ? ';' : ',');
    function split(line) {
      var out = [], cur = '', q = false, i, ch;
      for (i = 0; i < line.length; i++) {
        ch = line.charAt(i);
        if (ch === '"') { if (q && line.charAt(i + 1) === '"') { cur += '"'; i++; } else q = !q; }
        else if (ch === sep && !q) { out.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      out.push(cur.trim());
      return out;
    }
    var rows = lines.map(split);
    if (rows.length < 2 || rows[0].length < 2) {
      /* maybe spaces: "Chest 20 22 24" */
      rows = lines.map(function (l) { var m = l.trim().split(/\s{2,}|\s(?=[\d.]+(\s|$))/); return m.map(function (x) { return x.trim(); }).filter(Boolean); });
      if (rows.length < 2 || rows[0].length < 2) return null;
    }
    var head = rows[0], sizes = head.slice(1).map(function (s) { return s.slice(0, 10); }).filter(Boolean);
    /* sizes might run down the side instead of across the top: flip if the first column looks like sizes */
    var sizeLike = /^(xxs|xs|s|m|l|xl|xxl|xxxl|[2-6]xl|[2-6]x|os|osfa|one size|\d{1,2})$/i, down = 0;
    rows.slice(1).forEach(function (r) { if (sizeLike.test(r[0] || '')) down++; });
    if (down >= Math.max(2, (rows.length - 1) * 0.6)) {
      var flipped = [[head[0]].concat(rows.slice(1).map(function (r) { return r[0]; }))], c;
      for (c = 1; c < head.length; c++) flipped.push([head[c]].concat(rows.slice(1).map(function (r) { return r[c] || ''; })));
      rows = flipped; sizes = rows[0].slice(1);
    }
    var cmHint = /\bcm\b|centim/i.test(text) && !/\bin\b|inch/i.test(text);
    return { sizes: sizes, cm: cmHint, rows: rows.slice(1).map(function (r) { return { label: r[0] || '', cells: r.slice(1) }; }).filter(function (r) { return r.label; }) };
  };
})();
