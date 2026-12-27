/* Tech Pack - the pack editor: drawing on top, tabs underneath. */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var h = TP.h;
  var TABS = [['sizes', 'Sizes'], ['build', 'Build'], ['materials', 'Materials'], ['art', 'Art'], ['labels', 'Labels'], ['info', 'Info'], ['send', 'Send']];
  var METHODS = ['DTF print', 'Screen print', 'Embroidery', 'Heat transfer', 'Patch', 'Puff print', 'Woven label', 'Other'];
  var SRC = { brand: 'Brand number', est: 'Estimate, check it', you: 'Typed in', photo: 'From a photo', file: 'From a file' };

  TP.editorView = function (root, pack, startTab) {
    var G = TP.GARMENTS[pack.garment] || TP.GARMENTS.custom;
    var E = { size: pack.baseSize, view: 0, tab: startTab || 'sizes', all: false, open: '', hi: '', say: false };
    var savedEl = h('div', { class: 'saved', text: 'Saved' }), saveT = null;
    var art = h('div', { class: 'board-art' }), cap = h('span'), pane = h('div', { class: 'pane' });
    var viewChips = h('div', { class: 'chips' }), sizeChips = h('div', { class: 'chips' }), tabBar = h('div', { class: 'tabs' });

    function changed(redraw) {
      savedEl.className = 'saved'; savedEl.textContent = 'Saving';
      clearTimeout(saveT);
      saveT = setTimeout(function () {
        var ok = TP.store.save(pack);
        savedEl.className = 'saved on'; savedEl.textContent = ok ? 'Saved' : 'Not saved: storage is full or blocked';
        if (!ok) TP.toast('This phone would not store the pack. Use SEND to save a file.', true);
      }, 350);
      if (redraw !== false) drawBoard();
    }
    function um() { return TP.unitMark(pack.units); }

    /* ----- the drawing ----- */
    function drawBoard() {
      TP.clear(viewChips); TP.clear(sizeChips);
      G.views.forEach(function (n, i) {
        TP.add(viewChips, h('button', { class: 'chip' + (E.view === i ? ' on' : ''), text: n, onclick: function () { E.view = i; drawBoard(); } }));
      });
      pack.sizes.forEach(function (s) {
        TP.add(sizeChips, h('button', { class: 'chip' + (E.size === s ? ' on' : '') + (s === pack.baseSize ? ' base' : ''), text: s, onclick: function () { E.size = s; drawBoard(); if (E.tab === 'sizes' && !E.all) renderPane(); } }));
      });
      if (!G.views.length) {
        TP.clear(art); TP.add(art, h('div', { class: 'none', text: 'No automatic drawing for this kind of item. Add your own pictures under LABELS.' }));
        cap.textContent = ''; return;
      }
      /* one frame for every size, so switching sizes shows the real difference */
      var box = null, u = 0, i, r;
      for (i = 0; i < pack.sizes.length; i++) {
        r = TP.sketch(pack, pack.sizes[i], E.view, {});
        if (!r) continue;
        if (!box) box = r.box.slice();
        else {
          var x1 = Math.max(box[0] + box[2], r.box[0] + r.box[2]), y1 = Math.max(box[1] + box[3], r.box[1] + r.box[3]);
          box[0] = Math.min(box[0], r.box[0]); box[1] = Math.min(box[1], r.box[1]); box[2] = x1 - box[0]; box[3] = y1 - box[1];
        }
        if (r.u > u) u = r.u;
      }
      r = TP.sketch(pack, E.size, E.view, { box: box, u: u, hi: E.hi });
      art.innerHTML = r ? r.svg : '';
      cap.textContent = 'Drawn to scale  /  size ' + E.size + '  /  tap a red letter';
    }
    art.addEventListener('click', function (e) {
      var n = e.target;
      while (n && n !== art) {
        if (n.getAttribute && n.getAttribute('class') && String(n.getAttribute('class')).indexOf('dim') === 0 && n.getAttribute('data-k')) {
          E.hi = n.getAttribute('data-k'); E.open = E.hi; E.tab = 'sizes'; E.all = false;
          drawBoard(); renderTabs(); renderPane();
          var row = document.getElementById('pom-' + E.hi); if (row && row.scrollIntoView) row.scrollIntoView();
          return;
        }
        n = n.parentNode;
      }
    });

    /* ----- number field: shows fractions, takes decimals, fractions or words ----- */
    function numIn(get, set, cls, ph) {
      var el = h('input', { class: (cls || 'in num'), inputmode: 'decimal', autocomplete: 'off', placeholder: ph || '', value: TP.fmt(get(), pack.units) });
      el.addEventListener('focus', function () {
        var v = get();
        if (typeof v === 'number') el.value = pack.units === 'cm' ? String(Math.round(v * 25.4) / 10) : String(Math.round(v * 1000) / 1000);
        setTimeout(function () { try { el.select(); } catch (e) { } }, 0);
      });
      el.addEventListener('blur', function () {
        var raw = el.value.trim();
        if (raw === '') set(null);
        else { var n = TP.parseNum(raw, pack.units); if (n === null || n < 0) TP.toast('Could not read "' + raw + '" as a number.', true); else set(n); }
        el.value = TP.fmt(get(), pack.units);
      });
      return el;
    }
    function plainNum(get, set, ph) { /* a count, not a length (stitches per inch) */
      var el = h('input', { class: 'in num', inputmode: 'decimal', placeholder: ph || '', value: get() === null || get() === undefined ? '' : String(get()) });
      el.addEventListener('blur', function () { var n = parseFloat(el.value); set(isNaN(n) || n < 0 ? null : n); el.value = get() === null ? '' : String(get()); });
      return el;
    }
    function textIn(obj, key, ph, cls, after) {
      return h('input', { class: cls || 'in', value: obj[key] || '', placeholder: ph || '', oninput: function (e) { obj[key] = e.target.value; changed(false); if (after) after(); } });
    }
    function fld(label, control, cls) { return h('label', { class: 'fld' + (cls ? ' ' + cls : '') }, h('span', { text: label }), control); }
    function sel(options, value, onchange) {
      var s = h('select', { class: 'in', onchange: function () { onchange(s.value); } }, options.map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
      s.value = value; return s;
    }

    /* ----- SIZES ----- */
    function sizesPane() {
      var codes = TP.codesFor(pack), out = [];
      out.push(h('div', { class: 'tools' },
        h('button', { class: 'btn sm', text: 'Units: ' + (pack.units === 'cm' ? 'cm' : 'inches'), onclick: function () { pack.units = pack.units === 'cm' ? 'in' : 'cm'; changed(); renderPane(); } }),
        h('button', { class: 'btn sm', text: E.all ? 'Show one size' : 'Show all sizes', onclick: function () { E.all = !E.all; renderPane(); } }),
        h('button', { class: 'btn sm' + (E.say ? ' red' : ''), text: 'Say it', onclick: function () { E.say = !E.say; renderPane(); } }),
        h('a', { class: 'btn sm', href: '#/photo/' + pack.id, text: 'From a photo' }),
        h('button', { class: 'btn sm quiet', text: '+ Row', onclick: addRow })));
      if (E.say) out.push(sayBox());
      var est = pack.poms.filter(function (r) { return r.on && r.src === 'est'; }).length;
      if (est) out.push(h('div', { class: 'warn', text: est + ' of these rows are estimates from a standard pattern, not numbers from the brand or from you. They are marked ESTIMATE. Measure a real sample to confirm them.' }));
      if (E.all) {
        var head = h('tr', null, h('th', { text: 'Point' }), pack.sizes.map(function (s) { return h('th', { class: s === pack.baseSize ? 'base' : '', text: s }); }), h('th', { text: '+/-' }));
        var body = pack.poms.filter(function (r) { return r.on; }).map(function (r) {
          return h('tr', null, h('td', { class: 'nm' }, h('b', { text: codes[r.k] || '' }), r.n),
            pack.sizes.map(function (s) {
              return h('td', { class: s === pack.baseSize ? 'base' : '' }, numIn(function () { return r.vals[s]; }, function (n) { if (n === null) delete r.vals[s]; else r.vals[s] = n; r.src = 'you'; changed(); }, ' '));
            }),
            h('td', null, numIn(function () { return r.tol; }, function (n) { r.tol = n === null ? 0 : n; changed(false); }, ' ')));
        });
        out.push(h('div', { class: 'scroll-x' }, h('table', { class: 'grid' }, h('thead', null, head), h('tbody', null, body))));
      } else {
        pack.poms.forEach(function (r) { out.push(pomRow(r, codes[r.k])); });
      }
      out.push(h('p', { class: 'note', text: 'Sizes are flat measurements in ' + (pack.units === 'cm' ? 'centimeters' : 'inches') + '. Type 22.5 or 22 1/2. The size with the star is the base size the others are graded from.' }));
      return out;
    }
    function pomRow(r, code) {
      var open = E.open === r.k;
      var wrap = h('div', { class: 'pom' + (r.on ? '' : ' off'), id: 'pom-' + r.k });
      var name = h('button', { class: 'pom-name', onclick: function () { E.open = open ? '' : r.k; E.hi = r.on ? r.k : ''; drawBoard(); renderPane(); } },
        r.n, h('small', { class: 'src-' + r.src, text: r.on ? (SRC[r.src] || '') : 'Not in this pack' }));
      TP.add(wrap, h('div', { class: 'pom-main' },
        h('button', { class: 'code', text: code || '-', 'aria-label': 'Show on the drawing', onclick: function () { E.hi = r.k; drawBoard(); } }),
        name,
        r.on ? h('div', { class: 'pom-val' }, numIn(function () { return r.vals[E.size]; }, function (n) { if (n === null) delete r.vals[E.size]; else r.vals[E.size] = n; r.src = 'you'; changed(); var sm = wrap.querySelector('small'); if (sm) { sm.className = 'src-you'; sm.textContent = SRC.you; } })) : null,
        r.on ? h('div', { class: 'pom-tol', text: '\u00b1 ' + TP.fmt(r.tol, pack.units) }) : null));
      if (open) {
        var more = h('div', { class: 'pom-more' });
        if (r.custom) TP.add(more, fld('Name', h('input', { class: 'in', value: r.n, oninput: function (e) { r.n = e.target.value; changed(false); } })));
        if (r.custom) TP.add(more, fld('How to measure it', h('input', { class: 'in', value: r.how || '', oninput: function (e) { r.how = e.target.value; changed(false); } })));
        else if (r.how) TP.add(more, h('p', { text: r.how }));
        TP.add(more, h('div', { class: 'mini' },
          fld('Allowed +/- , ' + um(), numIn(function () { return r.tol; }, function (n) { r.tol = n === null ? 0 : n; changed(false); })),
          fld('Grows per size, ' + um(), numIn(function () { return r.g; }, function (n) { r.g = n === null ? 0 : n; changed(false); })),
          pack.sizes.length > 1 ? h('button', { class: 'btn sm', text: 'Grade from ' + pack.baseSize, onclick: function () {
            if (TP.gradeRow(pack, r)) { changed(); renderPane(); TP.toast('Every size filled from ' + pack.baseSize + '.'); } else TP.toast('Type the ' + pack.baseSize + ' number first.', true);
          } }) : null,
          h('button', { class: 'btn sm quiet', text: r.on ? 'Remove' : 'Put back', onclick: function () { r.on = !r.on; if (!r.on && E.hi === r.k) E.hi = ''; changed(); renderPane(); } }),
          r.custom ? h('button', { class: 'btn sm quiet', text: 'Delete row', onclick: function () { pack.poms = pack.poms.filter(function (x) { return x !== r; }); E.open = ''; changed(); renderPane(); } }) : null));
        TP.add(wrap, more);
      }
      return wrap;
    }
    function addRow() {
      var r = { k: 'c' + Date.now().toString(36), n: 'New measurement', how: '', tol: 0.25, g: 0, on: true, src: 'you', custom: true, vals: {} };
      pack.poms.push(r); E.open = r.k; E.all = false; changed(); renderPane();
    }

    /* "chest 22, length 30 and a half" -> numbers in the right rows */
    function applySaid(text) {
      var chunks = String(text).toLowerCase().replace(/\binches\b|\binch\b/g, ' ').split(/[,;\n]+|\.\s+|\bthen\b|\bnext\b/), set = [], missed = [];
      chunks.forEach(function (ch) {
        ch = ch.trim().replace(/\s+(is|equals|at|of|to)\s+/g, ' ').replace(/[.]$/, '');
        if (!ch) return;
        var toks = ch.split(/\s+/), i, found = false;
        for (i = toks.length - 1; i >= 1; i--) {
          var n = TP.parseNum(toks.slice(i).join(' '), pack.units), label = toks.slice(0, i).join(' ');
          if (n === null) continue;
          var n2 = i > 1 ? TP.parseNum(toks.slice(i - 1).join(' '), pack.units) : null; /* take the longest number */
          if (n2 !== null) continue;
          var k = TP.guessPom(label, pack.garment), row = null;
          if (k) row = pack.poms.filter(function (r) { return r.k === k; })[0];
          if (!row) row = pack.poms.filter(function (r) { return r.n.toLowerCase() === label; })[0];
          if (row) { row.on = true; row.vals[E.size] = n; row.src = 'you'; set.push(row.n + ' ' + TP.fmt(n, pack.units)); found = true; }
          break;
        }
        if (!found) missed.push(ch);
      });
      return { set: set, missed: missed };
    }
    function sayBox() {
      var ta = h('textarea', { class: 'in', placeholder: 'chest 22, body length 30 and a half, sleeve 8 3/4, shoulder 20' });
      var Rec = window.SpeechRecognition || window.webkitSpeechRecognition, mic = null;
      if (Rec) {
        mic = h('button', { class: 'btn sm', text: 'Start listening', onclick: function () {
          var rec; try { rec = new Rec(); } catch (e) { TP.toast('The microphone did not start. Use the keyboard microphone instead.', true); return; }
          rec.lang = 'en-US'; rec.interimResults = false;
          rec.onresult = function (ev) { var t = ''; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript + ', '; ta.value = (ta.value ? ta.value + ', ' : '') + t; };
          rec.onerror = function () { TP.toast('Could not hear that. Use the microphone on the keyboard instead.', true); };
          rec.onend = function () { mic.textContent = 'Start listening'; };
          mic.textContent = 'Listening'; try { rec.start(); } catch (e2) { }
        } });
      }
      return h('div', { class: 'cardrow' },
        h('span', { class: 'lbl', text: 'Say or type the numbers for size ' + E.size }),
        ta,
        h('p', { class: 'plain', style: 'margin-top:8px', text: 'Tap the box, then the microphone on your keyboard, and read them out: the name, then the number. Separate them with a pause or a comma.' }),
        h('div', { class: 'tools' }, mic,
          h('button', { class: 'btn sm red', text: 'Put them in', onclick: function () {
            var r = applySaid(ta.value);
            if (r.set.length) { changed(); renderPane(); }
            TP.toast(r.set.length ? ('Set: ' + r.set.join(', ') + (r.missed.length ? '. Did not understand: ' + r.missed.join(' / ') : '')) : 'Did not understand that. Say the name, then the number.', !r.set.length);
          } })));
    }

    /* ----- generic list of editable rows ----- */
    function rowList(list, makeBody, blank, addLabel) {
      var out = list.map(function (item, i) {
        var head = makeBody(item, i);
        return h('div', { class: 'cardrow' },
          h('div', { class: 'hd' }, head.title, h('button', { class: 'x', text: '\u00d7', 'aria-label': 'Remove', onclick: function () { list.splice(i, 1); changed(); renderPane(); } })),
          head.body);
      });
      out.push(h('button', { class: 'btn sm', text: addLabel, onclick: function () { list.push(blank()); changed(); renderPane(); } }));
      return out;
    }

    function buildPane() {
      var opts = TP.STITCHES.map(function (s) { return [s.id, s.n]; });
      function plain(id) { var s = TP.STITCHES.filter(function (x) { return x.id === id; })[0]; return s ? s.plain : ''; }
      return [h('p', { class: 'note', style: 'margin:0 0 12px', text: 'One row per seam. The stitch number is the code factories use. Stitches per inch is how tight the stitching is: more per inch means smaller stitches.' })].concat(
        rowList(pack.seams, function (s) {
          var p = h('p', { class: 'plain', text: plain(s.stitch) });
          var mm = h('p', { class: 'plain', text: s.spi ? ('Stitch length ' + (Math.round(254 / s.spi) / 10) + ' mm') : '' });
          return { title: textIn(s, 'part', 'Seam'), body: h('div', null,
            h('div', { class: 'cols' },
              fld('Stitch', sel(opts, s.stitch || '301', function (v) { s.stitch = v; p.textContent = plain(v); changed(false); }), 'w2'),
              fld('Stitches per inch', plainNum(function () { return s.spi; }, function (n) { s.spi = n; mm.textContent = n ? ('Stitch length ' + (Math.round(254 / n) / 10) + ' mm') : ''; changed(false); }, '12'), 'w0'),
              fld('Seam allowance, ' + um(), numIn(function () { return s.sa; }, function (n) { s.sa = n; changed(false); }), 'w0')),
            p, mm,
            h('div', { class: 'cols' }, fld('Thread', textIn(s, 'thread', 'Color and weight')), fld('Note', textIn(s, 'note', ''), 'w2'))) };
        }, function () { return { part: 'New seam', stitch: '301', spi: 10, sa: null, thread: '', note: '' }; }, '+ Seam'));
    }
    function materialsPane() {
      return [h('div', { class: 'sec-head' }, h('h2', { text: 'Materials' }))].concat(
        [h('div', { style: 'height:12px' })],
        rowList(pack.bom, function (b) {
          return { title: textIn(b, 'item', 'Item'), body: h('div', { class: 'cols' },
            fld('What it is', textIn(b, 'desc', 'Fiber, knit, finish'), 'w2'), fld('Weight or size', textIn(b, 'spec', '6.5 oz')),
            fld('Color', textIn(b, 'color', '')), fld('Supplier', textIn(b, 'supplier', ''))) };
        }, function () { return { item: 'New item', desc: '', spec: '', color: '', supplier: '' }; }, '+ Material'),
        [h('div', { class: 'sec-head', style: 'margin-top:36px' }, h('h2', { text: 'Colors' })), h('div', { style: 'height:12px' })],
        rowList(pack.colors, function (c) {
          return { title: textIn(c, 'name', 'Color name'), body: h('div', { class: 'cols' },
            fld('Code (Pantone or swatch number)', textIn(c, 'code', '')), fld('Note', textIn(c, 'note', ''), 'w2')) };
        }, function () { return { name: 'New color', code: '', note: '' }; }, '+ Color'));
    }
    function artPane() {
      var isTop = ['tee', 'longsleeve', 'hoodie', 'ziphoodie', 'crewneck', 'trackjacket'].indexOf(pack.garment) >= 0;
      var downLabel = isTop ? 'Down from the collar seam, ' : 'Down from the top, ';
      var views = G.views.length ? G.views.map(function (n, i) { return ['v' + i, n.charAt(0) + n.slice(1).toLowerCase()]; }) : [['v0', 'Front']];
      return [h('p', { class: 'note', style: 'margin:0 0 12px', text: 'Each print, patch or embroidery. The box shows on the drawing at its real size, so you can see how it sits on each size.' })].concat(
        rowList(pack.art, function (a) {
          return { title: textIn(a, 'name', 'Name', null, drawBoard), body: h('div', null,
            h('div', { class: 'cols' },
              fld('Where', sel(views, a.view || 'v0', function (v) { a.view = v; E.view = v === 'v1' ? 1 : 0; changed(); })),
              fld('How it is made', sel(METHODS.map(function (m) { return [m, m]; }), a.method || METHODS[0], function (v) { a.method = v; changed(false); }))),
            h('div', { class: 'cols' },
              fld('Width, ' + um(), numIn(function () { return a.w; }, function (n) { a.w = n; changed(); })),
              fld('Height, ' + um(), numIn(function () { return a.h; }, function (n) { a.h = n; changed(); })),
              fld(downLabel + um(), numIn(function () { return a.fromTop; }, function (n) { a.fromTop = n === null ? 0 : n; changed(); })),
              fld('Off center (right is +), ' + um(), h('input', { class: 'in num', inputmode: 'text', value: a.offX ? String(a.offX) : '0', onblur: function (e) { var n = parseFloat(e.target.value); a.offX = isNaN(n) ? 0 : (pack.units === 'cm' ? n / 2.54 : n); changed(); } }))),
            fld('Note', textIn(a, 'note', 'Colors, file name, special ink'))) };
        }, function () {
          return { name: 'Front print', view: pack.garment === 'cap' ? 'v1' : 'v0', method: METHODS[0], w: isTop ? 12 : 3, h: isTop ? 14 : 2, fromTop: isTop ? 3 : 0.5, offX: 0, note: '' };
        }, '+ Art'));
    }
    function labelsPane() {
      var notes = h('textarea', { class: 'in', style: 'min-height:200px', oninput: function () { pack.notes = notes.value; changed(false); } });
      notes.value = pack.notes || '';
      var imgIn = h('input', { type: 'file', accept: 'image/*', class: 'hide', onchange: function () { if (imgIn.files && imgIn.files[0]) addImage(imgIn.files[0]); } });
      var pics = h('div', null, (pack.images || []).map(function (im, i) {
        return h('div', { class: 'cardrow' }, h('div', { class: 'hd' }, h('span', { class: 'in', text: im.name || 'Picture' }),
          h('button', { class: 'x', text: '\u00d7', 'aria-label': 'Remove picture', onclick: function () { pack.images.splice(i, 1); changed(false); renderPane(); } })),
          h('img', { src: im.data, alt: im.name || 'Reference picture', style: 'max-width:100%;display:block;margin-bottom:8px' }));
      }));
      return [h('div', { class: 'sec-head' }, h('h2', { text: 'Labels and packing' })), h('div', { style: 'height:12px' })].concat(
        rowList(pack.labels, function (l) {
          return { title: textIn(l, 'item', 'Item'), body: h('div', { class: 'cols' }, fld('What it says or is', textIn(l, 'desc', ''), 'w2'), fld('Where it goes', textIn(l, 'place', ''))) };
        }, function () { return { item: 'New label', desc: '', place: '' }; }, '+ Label'),
        [h('div', { class: 'sec-head', style: 'margin-top:36px' }, h('h2', { text: 'Notes for the factory' })), h('div', { style: 'height:12px' }), notes,
          h('div', { class: 'sec-head', style: 'margin-top:36px' }, h('h2', { text: 'Reference pictures' })), h('div', { style: 'height:12px' }), pics, imgIn,
          h('button', { class: 'btn sm', text: '+ Picture', onclick: function () { imgIn.click(); } }),
          h('p', { class: 'note', text: 'Up to 4 pictures. They are shrunk to fit and stay on this phone. They print on the factory sheet but do not travel in a share link.' })]);
    }
    function addImage(file) {
      if ((pack.images || []).length >= 4) { TP.toast('4 pictures is the limit. Remove one first.', true); return; }
      var url = (window.URL || window.webkitURL).createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        pack.images = pack.images || [];
        pack.images.push({ name: String(file.name || 'Picture').slice(0, 60), data: cv.toDataURL('image/jpeg', 0.72) });
        (window.URL || window.webkitURL).revokeObjectURL(url);
        changed(false); renderPane();
      };
      im.onerror = function () { TP.toast('That file would not open as a picture.', true); };
      im.src = url;
    }
    function infoPane() {
      var sizesIn = h('input', { class: 'in', value: pack.sizes.join(', '), onchange: function () {
        var list = [], bi = pack.sizes.indexOf(pack.baseSize), oldSizes = pack.sizes.slice();
        sizesIn.value.split(/[,\s]+/).forEach(function (s) { s = s.trim().toUpperCase().slice(0, 10); if (s && list.indexOf(s) < 0 && list.length < 16) list.push(s); });
        if (!list.length) { sizesIn.value = pack.sizes.join(', '); return; }
        if (list.indexOf(pack.baseSize) < 0) pack.baseSize = list[Math.min(Math.floor(list.length / 2), list.length - 1)];
        pack.sizes = list;
        var nb = list.indexOf(pack.baseSize);
        pack.poms.forEach(function (r) { /* new sizes are graded from the base so they do not start empty */
          var b = r.vals[pack.baseSize];
          list.forEach(function (s, j) { if (typeof r.vals[s] !== 'number' && typeof b === 'number' && oldSizes.indexOf(s) < 0) r.vals[s] = Math.round((b + (r.g || 0) * (j - nb)) * 1000) / 1000; });
        });
        if (list.indexOf(E.size) < 0) E.size = pack.baseSize;
        changed(); renderPane();
      } });
      var out = [
        h('div', { class: 'cols' }, fld('Style name', textIn(pack, 'name', '', null, function () { nameIn.value = pack.name; }), 'w2'), fld('Style number', textIn(pack, 'styleNo', 'GRSN-T001'))),
        h('div', { class: 'cols' }, fld('Brand', textIn(pack, 'brand', '')), fld('Season or drop', textIn(pack, 'season', '')), fld('Designer', textIn(pack, 'designer', ''))),
        h('div', { class: 'cols' }, fld('Date', textIn(pack, 'date', '')), fld('Revision', textIn(pack, 'rev', '1')),
          fld('Status', sel([['Draft', 'Draft'], ['Sample requested', 'Sample requested'], ['Sample approved', 'Sample approved'], ['Production', 'Production']], pack.status || 'Draft', function (v) { pack.status = v; changed(false); })),
          fld('Fit', textIn(pack, 'fit', 'Classic, boxy, slim'))),
        h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Sizes' })), h('div', { style: 'height:12px' }),
        fld('Sizes in this pack, in order, with commas', sizesIn),
        fld('Base size (the sample size)', sel(pack.sizes.map(function (s) { return [s, s]; }), pack.baseSize, function (v) { pack.baseSize = v; changed(); }))
      ];
      var o = pack.opts || (pack.opts = {});
      function check(key, label) {
        return h('label', { class: 'fld' }, h('input', { type: 'checkbox', checked: !!o[key], onchange: function (e) { o[key] = e.target.checked; changed(); }, style: 'width:22px;height:22px;vertical-align:middle;margin-right:10px' }), label);
      }
      if (pack.garment === 'cap') out.push(h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Cap build' })), h('div', { style: 'height:12px' }), check('structured', 'Structured front (stands up by itself)'), check('flatVisor', 'Flat visor (not curved)'), check('mesh', 'Mesh back (trucker)'), check('fitted', 'Fitted or stretch back (no strap opening)'));
      if (pack.garment === 'pants') out.push(h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Leg' })), h('div', { style: 'height:12px' }), check('openLeg', 'Open leg with a hem (no ankle cuff)'));
      if (pack.garment === 'trackpants') out.push(h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Leg' })), h('div', { style: 'height:12px' }), check('openLeg', 'Open leg with a hem (no ankle cuff)'), check('stripe', 'Stripe down the outside of each leg'));
      if (pack.garment === 'trackjacket') out.push(h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Front' })), h('div', { style: 'height:12px' }), check('quarterZip', 'Quarter zip: the zipper stops at the chest. Off means a full zipper with side pockets.'));
      if (pack.source && pack.source.label) {
        out.push(h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Where the numbers came from' })),
          h('p', { class: 'note', text: 'Started from ' + pack.source.label + '. Rows marked BRAND NUMBER are the published size chart. Rows marked ESTIMATE are filled from a standard pattern because the brand does not publish them.' }),
          h('ul', { class: 'facts' }, (pack.source.urls || []).map(function (u) { return h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: u.replace(/^https:\/\//, '').slice(0, 70) })); })));
      }
      return out;
    }
    function sendPane() {
      var linkBox = h('textarea', { class: 'in hide', readonly: true, style: 'min-height:90px;font-size:12px' });
      var styleName = h('input', { class: 'in', maxlength: 80, 'aria-label': 'Name for this style', placeholder: 'ZARA HEAVY TEE' });
      var styleMsg = h('p', { class: 'note', text: 'Everything in this pack is kept: sizes, stitching, materials, art and pictures. Saving again under the same name replaces the old one.' });
      var styleBox = h('div', { class: 'detail hide', style: 'margin-top:16px' },
        h('label', { class: 'fld' }, h('span', { text: 'Name it the way you will look for it' }), styleName),
        h('div', { class: 'row-btns' }, h('button', { class: 'btn red', text: 'Save the style', onclick: function () {
          var nm = styleName.value.replace(/\s+/g, ' ').trim();
          if (!nm) { TP.toast('Give it a name first.', true); return; }
          var res = TP.styles.save(pack, nm);
          if (res === 'fail') { TP.toast('This phone would not store the style. Storage is full or blocked.', true); return; }
          styleMsg.textContent = res === 'nopics' ? 'Saved as "' + nm.toUpperCase() + '", but without the pictures: this phone ran out of room for them.' : 'Saved as "' + nm.toUpperCase() + '". Find it under My styles on the home screen and when you start a pack.';
          TP.toast(res === 'nopics' ? 'Style saved without its pictures.' : 'Style saved.', res === 'nopics');
        } }), h('a', { class: 'btn', href: '#/mine', text: 'See my styles' })),
        styleMsg);
      return [
        h('ul', { class: 'index' },
          h('li', null, h('a', { href: '#/sheet/' + pack.id }, h('span', { class: 'no', text: '01' }), h('span', { class: 't', text: 'Factory sheet' }), h('span', { class: 'd', text: 'The white printable pack. Print it or save it as a PDF to send to a factory.' }), h('span', { class: 'go', text: '>' }))),
          h('li', null, h('button', { onclick: function () {
            var link = TP.packToLink(pack);
            linkBox.value = link; linkBox.className = 'in';
            TP.clip(link).then(function (ok) { TP.toast(ok ? 'Link copied. Paste it in a text to send this pack.' : 'Copy the link from the box below.'); });
          } }, h('span', { class: 'no', text: '02' }), h('span', { class: 't', text: 'Copy a link' }), h('span', { class: 'd', text: 'Whoever opens the link gets their own copy of this pack in the app. Pictures do not travel.' }), h('span', { class: 'go', text: '>' }))),
          h('li', null, h('button', { onclick: function () {
            if (!TP.download((pack.styleNo || pack.name || 'pack').replace(/[^A-Za-z0-9_-]+/g, '-') + '.techpack.json', JSON.stringify(pack, null, 1), 'application/json')) TP.toast('This phone cannot save files from a web page. Use Copy a link.', true);
          } }, h('span', { class: 'no', text: '03' }), h('span', { class: 't', text: 'Save a file' }), h('span', { class: 'd', text: 'A backup of the whole pack, pictures included. Load it back with Upload on the home screen.' }), h('span', { class: 'go', text: '>' }))),
          h('li', null, h('button', { onclick: function () {
            if (!TP.download((pack.styleNo || pack.name || 'pack').replace(/[^A-Za-z0-9_-]+/g, '-') + '-sizes.csv', TP.packCsv(pack), 'text/csv')) TP.toast('This phone cannot save files from a web page.', true);
          } }, h('span', { class: 'no', text: '04' }), h('span', { class: 't', text: 'Size chart file' }), h('span', { class: 'd', text: 'Just the measurements, as a spreadsheet file.' }), h('span', { class: 'go', text: '>' }))),
          h('li', null, h('button', { onclick: function () {
            var c = TP.copy(pack); c.id = TP.uid(); c.name = (pack.name + ' COPY').slice(0, 80); c.created = new Date().toISOString();
            TP.store.save(c); TP.toast('Copy made.'); window.location.hash = '#/pack/' + c.id;
          } }, h('span', { class: 'no', text: '05' }), h('span', { class: 't', text: 'Duplicate' }), h('span', { class: 'd', text: 'Make a second pack from this one, to change without losing the original.' }), h('span', { class: 'go', text: '>' }))),
          h('li', null, h('button', { onclick: function () { styleBox.className = 'detail'; styleName.value = pack.name; try { styleName.focus(); } catch (e) { } } },
            h('span', { class: 'no', text: '06' }), h('span', { class: 't', text: 'Save as my style' }), h('span', { class: 'd', text: 'Keep this piece as a starting point you can always come back to. It shows up under My styles when you start a pack.' }), h('span', { class: 'go', text: '>' }))),
          h('li', null, h('button', { onclick: function () {
            if (window.confirm('Delete "' + pack.name + '" from this phone? This cannot be undone.')) { clearTimeout(saveT); TP.store.remove(pack.id); window.location.hash = '#/'; }
          } }, h('span', { class: 'no', text: '07' }), h('span', { class: 't', text: 'Delete' }), h('span', { class: 'd', text: 'Remove this pack from this phone.' }), h('span', { class: 'go', text: '>' })))),
        styleBox,
        linkBox
      ];
    }

    function renderTabs() {
      TP.clear(tabBar);
      TABS.forEach(function (t) { TP.add(tabBar, h('button', { class: 'tab' + (E.tab === t[0] ? ' on' : ''), text: t[1], onclick: function () { E.tab = t[0]; renderTabs(); renderPane(); } })); });
    }
    function renderPane() {
      TP.clear(pane);
      var f = { sizes: sizesPane, build: buildPane, materials: materialsPane, art: artPane, labels: labelsPane, info: infoPane, send: sendPane }[E.tab] || sizesPane;
      TP.add(pane, f());
    }

    var nameIn = h('input', { value: pack.name, 'aria-label': 'Style name', oninput: function () { pack.name = nameIn.value; changed(false); } });
    var sub = [G.name, pack.fit, pack.styleNo ? 'No. ' + pack.styleNo : '', pack.source && pack.source.type === 'blank' ? 'from a brand blank' : ''].filter(Boolean).join('  /  ');
    TP.clear(root);
    TP.add(root, h('div', { class: 'page' },
      h('div', { class: 'ed-top' }, h('div', { class: 'ed-name' }, nameIn, h('div', { class: 'ed-sub', text: sub })), savedEl),
      h('div', { class: 'bench' },
        h('div', { class: 'board' },
          h('div', { class: 'board-tools' }, viewChips, h('div', { class: 'sp' }), sizeChips),
          art,
          h('div', { class: 'board-cap' }, cap)),
        h('div', { class: 'work' }, tabBar, pane))));
    drawBoard(); renderTabs(); renderPane();
  };

  /* the measurements as a spreadsheet file */
  TP.packCsv = function (pack) {
    var codes = TP.codesFor(pack), lines = [];
    function q(s) { s = String(s === null || s === undefined ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
    lines.push(['Code', 'Measurement (' + TP.unitMark(pack.units) + ')'].concat(pack.sizes).concat(['Tolerance', 'How to measure']).map(q).join(','));
    pack.poms.forEach(function (r) {
      if (!r.on) return;
      lines.push([codes[r.k], r.n].concat(pack.sizes.map(function (s) { return typeof r.vals[s] === 'number' ? (pack.units === 'cm' ? Math.round(r.vals[s] * 25.4) / 10 : Math.round(r.vals[s] * 1000) / 1000) : ''; }))
        .concat([pack.units === 'cm' ? Math.round(r.tol * 25.4) / 10 : r.tol, r.how || '']).map(q).join(','));
    });
    return lines.join('\r\n');
  };
})();
