/* Tech Pack - home, library, new pack, import, factory sheet, and the router that ties the screens together. */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var h = TP.h;
  var root, barMid;

  function go(hash) { window.location.hash = hash; }
  function page() { var p = h('div', { class: 'page' }); for (var i = 0; i < arguments.length; i++) TP.add(p, arguments[i]); return p; }
  function indexRow(no, title, desc, action) {
    var inner = [h('span', { class: 'no', text: no }), h('span', { class: 't', text: title }), h('span', { class: 'd', text: desc }), h('span', { class: 'go', text: '>' })];
    return h('li', null, typeof action === 'string' ? h('a', { href: action }, inner) : h('button', { onclick: action }, inner));
  }
  function when(iso) { return iso ? String(iso).slice(0, 10) : ''; }

  /* ---------- home ---------- */
  function home() {
    var packs = TP.store.list();
    TP.clear(root);
    TP.add(root, page(
      h('div', { class: 'kicker', text: 'Garrison  /  Josh Creations  /  Spec room' }),
      h('h1', { class: 'h-xl', text: 'Tech pack' }),
      h('div', { class: 'ruler', 'aria-hidden': 'true' }),
      h('p', { class: 'lede', text: 'The sheet a factory sews from: a drawing to scale, every measurement for every size, the stitching, the materials, the print. Start from a real blank or from nothing.' }),
      h('div', { class: 'sec', style: 'margin-top:0' },
        h('div', { class: 'sec-head' }, h('h2', { text: 'Start a pack' })),
        h('ul', { class: 'index' },
          indexRow('01', 'Pull a blank', 'Pick a brand and style number. Its published size chart loads in, ready to change.', '#/library'),
          indexRow('02', 'Read a neck tag', 'Take a picture of the tag. The app reads it and finds the shirt.', '#/library/tag'),
          indexRow('03', 'Basic template', 'A standard tee, hoodie, crewneck, pants, shorts, cap, beanie or bandana with starter sizes.', '#/new/template'),
          indexRow('04', 'From scratch', 'An empty sheet. You name every size yourself.', '#/new/scratch'),
          indexRow('05', 'Upload a size chart', 'Paste a table or load a spreadsheet file. Also loads a saved pack file.', '#/import'),
          indexRow('06', 'Photo guide', 'Which pictures to take, and how, so measuring from photos comes out right.', '#/guide'))),
      h('div', { class: 'sec' },
        h('div', { class: 'sec-head' }, h('h2', { text: 'Your packs' }), h('span', { class: 'count', text: packs.length + ' on this phone' })),
        packs.length ? h('ul', { class: 'packs' }, packs.map(function (p) {
          var g = TP.GARMENTS[p.garment] || TP.GARMENTS.custom;
          return h('li', null, h('button', { class: 'open', onclick: function () { go('#/pack/' + p.id); } },
            h('span', { class: 'nm', text: p.name || 'Untitled' }),
            h('span', { class: 'meta', text: [g.name, p.styleNo ? 'No. ' + p.styleNo : '', 'changed ' + when(p.updated)].filter(Boolean).join('  /  ') })));
        })) : h('p', { class: 'empty', text: 'No packs yet. Pick a way to start above.' }),
        h('p', { class: 'note', text: 'Packs are kept on this phone or computer only. Nothing is uploaded. To move a pack to another phone, open it and use SEND.' }))));
    barMid.textContent = '';
  }

  /* ---------- library ---------- */
  function library(mode) {
    var q = '', gar = '', open = '', tagMsg = '';
    var list = h('div'), search = h('input', { class: 'in', type: 'search', placeholder: 'Gildan 5000, 1801, Beefy, hoodie', 'aria-label': 'Search brand or style number', oninput: function () { q = search.value; open = ''; render(); } });
    var gSel = h('select', { class: 'in', 'aria-label': 'Kind of garment', onchange: function () { gar = gSel.value; render(); } },
      h('option', { value: '', text: 'Everything' }), TP.GARMENT_ORDER.filter(function (k) { return k !== 'custom'; }).map(function (k) { return h('option', { value: k, text: TP.GARMENTS[k].plural }); }));
    var tagIn = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'hide', onchange: function () { if (tagIn.files && tagIn.files[0]) readTag(tagIn.files[0]); } });
    var tagBox = h('div');

    function detail(b) {
      var g = TP.GARMENTS[b.garment] || TP.GARMENTS.custom, k = b.units === 'cm' ? 'cm' : 'in';
      var fabric = b.fabric ? [b.fabric.content, typeof b.fabric.weight_oz === 'number' ? b.fabric.weight_oz + ' oz' : '', typeof b.fabric.weight_gsm === 'number' ? b.fabric.weight_gsm + ' gsm' : ''].filter(Boolean).join(', ') : '';
      var ms = (b.measurements || []).filter(function (m) { return m.values && m.values.some(function (v) { return typeof v === 'number'; }); });
      return h('div', { class: 'detail' },
        h('div', { class: 'kicker', text: g.name + (b.confidence ? '  /  numbers from the ' + b.confidence : '') }),
        h('h3', { text: b.brand + ' ' + b.style }),
        h('div', { text: b.name || '' }),
        fabric ? h('p', { class: 'note', text: fabric }) : null,
        ms.length ? h('div', { class: 'scroll-x' }, h('table', { class: 'spec' },
          h('thead', null, h('tr', null, h('th', { text: 'Published, ' + k }), (b.sizes || []).map(function (s) { return h('th', { text: s }); }))),
          h('tbody', null, ms.map(function (m) {
            return h('tr', null, h('td', { text: m.label_on_source || m.key }), (b.sizes || []).map(function (s, i) { return h('td', { text: typeof m.values[i] === 'number' ? String(m.values[i]) : '' }); }));
          })))) : h('p', { class: 'note', text: 'The brand publishes no size chart for this one. Loading it gives a standard pattern to adjust.' }),
        (b.construction && b.construction.length) ? h('ul', { class: 'facts' }, b.construction.slice(0, 8).map(function (c) { return h('li', { text: c }); })) : null,
        h('p', { class: 'note', text: 'Brands publish only a few measurements. Loading this fills the rest (neck, armhole, hems) from a standard pattern and marks them ESTIMATE.' }),
        (b.sources || []).length ? h('p', { class: 'note' }, 'Source: ', (b.sources || []).slice(0, 3).map(function (s, i) {
          return /^https:\/\//.test(s.url) ? [i ? ', ' : '', h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.url.replace(/^https:\/\/(www\.)?/, '').split('/')[0] })] : null;
        })) : null,
        h('div', { class: 'row-btns' }, h('button', { class: 'btn red', text: 'Load into a new pack', onclick: function () {
          var p = TP.packFromBlank(b); TP.store.save(p); go('#/pack/' + p.id);
        } })));
    }
    function render() {
      TP.clear(list);
      var hits = TP.findBlanks(q, gar), last = '';
      if (!TP.BLANKS.length) { TP.add(list, h('p', { class: 'empty', text: 'The library has not loaded. Check the connection and reload.' })); return; }
      if (!hits.length) {
        TP.add(list, h('p', { class: 'empty', text: 'Nothing in the library matches "' + q + '". Ask for that brand and style number to be added. Until then, start from a basic template and type the brand\'s numbers in.' }));
        return;
      }
      var ul = h('ul', { class: 'lib' });
      hits.forEach(function (b) {
        if (!q && b.brand !== last) { TP.add(ul, h('li', { class: 'brand-h', text: b.brand })); last = b.brand; }
        var g = TP.GARMENTS[b.garment] || TP.GARMENTS.custom, isOpen = open === b.id;
        var sz = (b.sizes && b.sizes.length) ? (b.sizes.length > 1 ? b.sizes[0] + ' to ' + b.sizes[b.sizes.length - 1] : b.sizes[0]) : '';
        TP.add(ul, h('li', null,
          h('button', { class: 'hit', 'aria-expanded': isOpen ? 'true' : 'false', onclick: function () { open = isOpen ? '' : b.id; render(); } },
            h('span', { class: 'st', text: b.brand + ' ' + b.style }),
            h('span', { class: 'ds', text: [b.name, g.name, sz].filter(Boolean).join('  /  ') })),
          isOpen ? detail(b) : null));
      });
      TP.add(list, ul);
    }

    /* read the tag on this phone; the picture is not uploaded anywhere */
    function readTag(file) {
      TP.clear(tagBox);
      var url = (window.URL || window.webkitURL).createObjectURL(file);
      var typed = h('input', { class: 'in', placeholder: 'Type what the tag says, for example GILDAN 5000', oninput: function () { search.value = q = typed.value; open = ''; render(); } });
      var msg = h('p', { class: 'plain', text: 'Reading the tag. The first time takes up to a minute while the reader loads.' });
      TP.add(tagBox, h('div', { class: 'detail' }, h('img', { src: url, alt: 'Your tag photo', style: 'max-width:100%;max-height:260px;display:block;margin-bottom:10px' }), msg, typed));
      TP.readText(file).then(function (text) {
        var m = TP.matchTag(text), words = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
        if (m.exact) { msg.textContent = 'The tag reads: "' + words + '". That matches ' + m.exact.brand + ' ' + m.exact.style + '.'; search.value = q = m.exact.brand + ' ' + m.exact.style; open = m.exact.id; }
        else if (m.best && m.best.length) { msg.textContent = 'The tag reads: "' + words + '". Closest match: ' + m.best.map(function (b) { return b.brand + ' ' + b.style; }).join(' or ') + '. Check it against the list below.'; search.value = q = m.best.length === 1 ? m.best[0].brand + ' ' + m.best[0].style : m.best[0].brand; open = m.best.length === 1 ? m.best[0].id : ''; }
        else if (m.brands.length) { msg.textContent = 'The tag reads: "' + words + '". Brand found: ' + m.brands.join(', ') + '. Tags rarely print the style number, so pick the style from the list below.'; search.value = q = m.brands[0]; open = ''; }
        else { msg.textContent = (words ? 'The tag reads: "' + words + '". ' : 'Could not read any words on that picture. ') + 'No brand in the library matched. Type the brand and style number in the box.'; }
        typed.value = q; render();
      }, function () {
        msg.textContent = 'The tag reader could not start on this phone. Look at your picture and type the brand and style number in the box.';
      });
    }

    TP.clear(root);
    TP.add(root, page(
      h('div', { class: 'kicker', text: 'Brand blanks' }),
      h('h1', { class: 'h-lg', text: 'Pull a blank' }),
      h('p', { class: 'lede', text: TP.BLANKS.length + ' blank styles with the size charts their brands publish. Search a brand, a style number or a kind of garment, open it, and load it into a pack you can change.' }),
      h('div', { class: 'row-btns' }, tagIn, h('button', { class: 'btn', text: 'Read a neck tag', onclick: function () { tagIn.click(); } })),
      tagBox,
      h('div', { class: 'lib-tools' }, search, gSel),
      list));
    barMid.textContent = 'Library';
    render();
    if (mode === 'tag') TP.add(tagBox, h('p', { class: 'warn', text: 'Tap READ A NECK TAG, then take a sharp, straight-on picture of the tag in good light. The picture stays on this phone.' }));
  }

  /* On-device text reading. The reader is loaded only when someone asks for it. */
  var OCR_SRC = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  var OCR_HASH = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F'; /* the browser refuses the file if it ever changes */
  var ocrLoading = null;
  TP.readText = function (file) {
    if (!ocrLoading) {
      ocrLoading = new Promise(function (res, rej) {
        if (window.Tesseract) { res(); return; }
        var s = document.createElement('script'); s.src = OCR_SRC; s.crossOrigin = 'anonymous'; s.integrity = OCR_HASH;
        s.onload = function () { res(); }; s.onerror = function () { ocrLoading = null; rej(new Error('load')); };
        document.head.appendChild(s);
      });
    }
    return ocrLoading.then(function () {
      return window.Tesseract.recognize(file, 'eng').then(function (r) { return (r && r.data && r.data.text) || ''; });
    });
  };

  /* ---------- new pack: template or scratch ---------- */
  function newPack(kind) {
    var gar = 'tee', fit = '', scratch = kind === 'scratch';
    var ALL = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'], picked = ['S', 'M', 'L', 'XL', '2XL'], base = 'L';
    var box = h('div');
    function render() {
      var G = TP.GARMENTS[gar], fits = Object.keys(G.fits), oneSize = G.sizes.length === 1;
      if (!fit || !G.fits[fit]) fit = fits[0];
      var view = scratch ? null : TP.sketch(TP.newPack(gar, fit), G.base, 0, { dims: false });
      TP.clear(box);
      TP.add(box, [
        h('div', { class: 'sec-head' }, h('h2', { text: 'What is it' })),
        h('div', { class: 'chips', style: 'margin:12px -3px' }, TP.GARMENT_ORDER.map(function (k) {
          return h('button', { class: 'chip' + (gar === k ? ' on' : ''), text: TP.GARMENTS[k].name, onclick: function () { gar = k; fit = ''; render(); } });
        })),
        (!scratch && fits.length > 1) ? [h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Which cut' })),
          h('div', { class: 'chips', style: 'margin:12px -3px' }, fits.map(function (f) { return h('button', { class: 'chip' + (fit === f ? ' on' : ''), text: f, onclick: function () { fit = f; render(); } }); }))] : null,
        oneSize ? null : [h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Which sizes' })),
          h('div', { class: 'chips', style: 'margin:12px -3px' }, ALL.map(function (s) {
            return h('button', { class: 'chip' + (picked.indexOf(s) >= 0 ? ' on' : ''), text: s, onclick: function () {
              if (picked.indexOf(s) >= 0) { if (picked.length > 1) picked = picked.filter(function (x) { return x !== s; }); } else picked = ALL.filter(function (x) { return x === s || picked.indexOf(x) >= 0; });
              if (picked.indexOf(base) < 0) base = picked[Math.floor(picked.length / 2)];
              render();
            } });
          })),
          h('label', { class: 'fld', style: 'max-width:260px' }, h('span', { text: 'Base size (your sample size)' }),
            (function () { var s = h('select', { class: 'in', onchange: function () { base = s.value; } }, picked.map(function (x) { return h('option', { value: x, text: x }); })); s.value = base; return s; })())],
        (view && view.svg) ? h('div', { class: 'board', style: 'margin-top:16px;max-width:520px' }, h('div', { class: 'board-art', svg: view.svg })) : null,
        scratch ? h('p', { class: 'note', text: 'You get the full list of measuring points for this kind of garment, all empty. Type the base size, then use GRADE to fill the other sizes, or type every size yourself.' })
          : h('p', { class: 'note', text: 'Starter numbers are a common industry starting point for this cut, not any one brand. Every one of them can be changed.' }),
        h('div', { class: 'row-btns', style: 'margin-top:16px' }, h('button', { class: 'btn red', text: 'Create the pack', onclick: function () {
          var o = oneSize ? {} : { sizes: picked.slice(), base: base };
          var p = TP.newPack(gar, scratch ? null : fit, o);
          if (scratch) p.poms.forEach(function (r) { r.src = 'you'; r.on = !(TP.pomDefs(gar)[r.k] || {}).opt; });
          TP.store.save(p); go('#/pack/' + p.id);
        } }))
      ]);
    }
    TP.clear(root);
    TP.add(root, page(
      h('div', { class: 'kicker', text: scratch ? 'From scratch' : 'Basic template' }),
      h('h1', { class: 'h-lg', text: scratch ? 'Empty sheet' : 'Pick a starting point' }),
      h('p', { class: 'lede', text: scratch ? 'Choose what it is and which sizes. You fill in every number.' : 'Choose what it is and the cut. You get a full pack with standard sizes to adjust.' }),
      box));
    barMid.textContent = scratch ? 'New' : 'Template';
    render();
  }

  /* ---------- import ---------- */
  function importView() {
    var gar = 'tee', table = null, maps = [];
    var ta = h('textarea', { class: 'in', style: 'min-height:170px', placeholder: 'Size, S, M, L, XL\nChest, 20, 22, 24, 26\nBody length, 28, 29, 30, 31\nSleeve, 8, 8.5, 9, 9.5' });
    var fileIn = h('input', { type: 'file', accept: '.csv,.tsv,.txt,.json,text/csv,text/plain,application/json', class: 'hide', onchange: function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      if (f.size > 6 * 1024 * 1024) { TP.toast('That file is too big to be a size chart.', true); return; }
      var rd = new FileReader();
      rd.onload = function () {
        var text = String(rd.result || '');
        if (/^\s*\{/.test(text)) {
          var raw = null; try { raw = JSON.parse(text); } catch (e) { raw = null; }
          var p = raw ? TP.cleanPack(raw) : null;
          if (!p) { TP.toast('That file is not a saved pack.', true); return; }
          if (raw && Array.isArray(raw.images)) p.images = raw.images.filter(function (im) { return im && typeof im.data === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(im.data) && im.data.length < 600000; }).slice(0, 4).map(function (im) { return { name: String(im.name || 'Picture').slice(0, 60), data: im.data }; });
          TP.store.save(p); TP.toast('Pack loaded.'); go('#/pack/' + p.id); return;
        }
        ta.value = text; read();
      };
      rd.readAsText(f);
    } });
    var out = h('div');
    function read() {
      table = TP.parseTable(ta.value);
      if (!table || !table.rows.length) { TP.clear(out); TP.add(out, h('p', { class: 'warn', text: 'Could not find a table in that. It needs sizes across the top and one measurement per line, separated by commas or tabs.' })); return; }
      maps = table.rows.map(function (r) { return TP.guessPom(r.label, gar) || '+'; });
      render();
    }
    function render() {
      TP.clear(out);
      if (!table) return;
      var defs = TP.GARMENTS[gar].poms;
      var units = table.cm ? 'cm' : 'in';
      var uSel = h('select', { class: 'in', onchange: function () { units = uSel.value; } }, h('option', { value: 'in', text: 'Inches' }), h('option', { value: 'cm', text: 'Centimeters' }));
      uSel.value = units;
      TP.add(out, [
        h('div', { class: 'sec-head', style: 'margin-top:24px' }, h('h2', { text: 'Check what each line is' }), h('span', { class: 'count', text: table.sizes.join(' ') })),
        h('div', { class: 'cols', style: 'margin-top:12px' },
          h('label', { class: 'fld' }, h('span', { text: 'Kind of garment' }), (function () { var s = h('select', { class: 'in', onchange: function () { gar = s.value; maps = table.rows.map(function (r) { return TP.guessPom(r.label, gar) || '+'; }); render(); } }, TP.GARMENT_ORDER.map(function (k) { return h('option', { value: k, text: TP.GARMENTS[k].name }); })); s.value = gar; return s; })()),
          h('label', { class: 'fld' }, h('span', { text: 'The numbers are in' }), uSel)),
        table.rows.map(function (r, i) {
          var s = h('select', { class: 'in', onchange: function () { maps[i] = s.value; } },
            h('option', { value: '+', text: 'Keep as its own row' }), h('option', { value: '', text: 'Skip this line' }), defs.map(function (d) { return h('option', { value: d.k, text: d.n }); }));
          s.value = maps[i];
          return h('div', { class: 'cols' }, h('label', { class: 'fld w2' }, h('span', { text: '"' + r.label + '"  ' + r.cells.slice(0, 6).join('  ') }), s));
        }),
        h('div', { class: 'row-btns' }, h('button', { class: 'btn red', text: 'Create the pack', onclick: function () {
          var sizes = table.sizes.map(function (s) { return String(s).toUpperCase().slice(0, 10); }).filter(Boolean);
          if (!sizes.length) { TP.toast('No sizes found in the top line.', true); return; }
          var p = TP.newPack(gar, null, { sizes: sizes, base: sizes.indexOf('L') >= 0 ? 'L' : sizes[Math.floor(sizes.length / 2)], name: 'IMPORTED ' + TP.GARMENTS[gar].name.toUpperCase() });
          p.units = units;
          p.poms.forEach(function (row) { row.on = false; row.src = 'you'; });
          var bad = 0;
          table.rows.forEach(function (r, i) {
            var m = maps[i]; if (m === '') return;
            var row = m === '+' ? null : p.poms.filter(function (x) { return x.k === m; })[0];
            if (!row || row._used) { row = { k: 'f' + i, n: r.label.slice(0, 60), how: '', tol: 0.25, g: 0, on: true, src: 'file', custom: true, vals: {} }; p.poms.push(row); }
            row.on = true; row.src = 'file'; row._used = true;
            sizes.forEach(function (s, j) { var n = TP.parseNum(r.cells[j], units); if (n !== null) row.vals[s] = Math.round(n * 1000) / 1000; else if (r.cells[j]) bad++; });
          });
          p.poms.forEach(function (row) { delete row._used; });
          TP.store.save(p);
          TP.toast(bad ? (bad + ' cells were not numbers and were left empty.') : 'Size chart loaded.', !!bad);
          go('#/pack/' + p.id);
        } }))
      ]);
    }
    TP.clear(root);
    TP.add(root, page(
      h('div', { class: 'kicker', text: 'Upload' }),
      h('h1', { class: 'h-lg', text: 'Load a size chart' }),
      h('p', { class: 'lede', text: 'Paste a table copied from a spreadsheet, a website or an email, or load a file. Sizes across the top, one measurement on each line. A saved pack file loads here too.' }),
      ta, fileIn,
      h('div', { class: 'row-btns', style: 'margin-top:8px' },
        h('button', { class: 'btn red', text: 'Read the table', onclick: read }),
        h('button', { class: 'btn', text: 'Choose a file', onclick: function () { fileIn.click(); } })),
      out));
    barMid.textContent = 'Upload';
  }

  /* ---------- factory sheet ---------- */
  function sheet(pack) {
    var G = TP.GARMENTS[pack.garment] || TP.GARMENTS.custom, codes = TP.codesFor(pack), u = pack.units, um = TP.unitMark(u);
    function meta(label, val) { return h('div', null, h('b', { text: label }), val || '-'); }
    function tbl(heads, rows) {
      return h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, heads.map(function (x) { return h('th', { class: x.n ? 'n' : '', text: x.t }); }))),
        h('tbody', null, rows.map(function (r) { return h('tr', null, r.map(function (c, i) { return h('td', { class: (heads[i].n ? 'n ' : '') + (c && c.cls ? c.cls : ''), text: c && typeof c === 'object' ? c.t : (c === null || c === undefined ? '' : String(c)) }); })); }))));
    }
    function stitchName(id) { var s = TP.STITCHES.filter(function (x) { return x.id === id; })[0]; return s ? s.n : (id || ''); }
    var flats = G.views.map(function (n, i) { var r = TP.sketch(pack, pack.baseSize, i, {}); return r ? h('div', null, h('div', { svg: r.svg }), h('div', { class: 'cap', text: n + '  /  size ' + pack.baseSize })) : null; });
    var on = pack.poms.filter(function (r) { return r.on; });
    var est = on.filter(function (r) { return r.src === 'est'; }).length;
    var doc = h('div', { class: 'sheet' },
      h('div', { class: 'hd' }, h('div', { class: 'l' }, h('h1', { text: pack.name || 'Untitled' }), h('div', { text: [G.name, pack.fit].filter(Boolean).join(', ') })),
        h('div', { class: 'r' }, h('div', { text: pack.brand || '' }), h('div', { text: 'Tech pack  /  rev ' + (pack.rev || '1') }), h('div', { text: pack.date || '' }))),
      h('div', { class: 'meta' }, meta('Style number', pack.styleNo), meta('Season or drop', pack.season), meta('Designer', pack.designer), meta('Status', pack.status),
        meta('Sizes', pack.sizes.join(' ')), meta('Base size', pack.baseSize), meta('Units', u === 'cm' ? 'Centimeters' : 'Inches'), meta('Colors', pack.colors.map(function (c) { return c.name; }).filter(Boolean).join(', '))),
      flats.length ? [h('h2', { text: 'Flat sketch, drawn to scale' }), h('div', { class: 'flats' }, flats)] : null,
      (pack.images && pack.images.length) ? [h('h2', { text: 'Reference pictures' }), h('div', null, pack.images.map(function (im) { return h('img', { class: 'ref', src: im.data, alt: im.name || 'Reference' }); }))] : null,
      h('h2', { class: flats.length ? 'brk' : '', text: 'Measurements, ' + um + ', garment lying flat' }),
      tbl([{ t: '' }, { t: 'Point of measure' }].concat(pack.sizes.map(function (s) { return { t: s, n: true }; })).concat([{ t: '+/-', n: true }]),
        on.map(function (r) {
          return [{ t: codes[r.k], cls: 'c' }, { t: r.n + (r.src === 'est' ? ' *' : '') }].concat(pack.sizes.map(function (s) { return { t: TP.fmt(r.vals[s], u), cls: s === pack.baseSize ? 'b' : '' }; })).concat([TP.fmt(r.tol, u)]);
        })),
      est ? h('p', { text: '* Estimate from a standard pattern. Confirm on a sample before production.' }) : null,
      h('h2', { text: 'How each point is measured' }),
      tbl([{ t: '' }, { t: 'Point' }, { t: 'How' }], on.filter(function (r) { return r.how; }).map(function (r) { return [{ t: codes[r.k], cls: 'c' }, r.n, r.how]; })),
      h('h2', { class: 'brk', text: 'Construction' }),
      tbl([{ t: 'Seam' }, { t: 'Stitch' }, { t: 'Per inch', n: true }, { t: 'Seam allowance', n: true }, { t: 'Thread' }, { t: 'Note' }],
        pack.seams.map(function (s) { return [s.part, stitchName(s.stitch), s.spi === null || s.spi === undefined ? '' : s.spi, s.sa ? TP.fmt(s.sa, u) + ' ' + um : '', s.thread, s.note]; })),
      h('h2', { text: 'Materials' }),
      tbl([{ t: 'Item' }, { t: 'What it is' }, { t: 'Weight or size' }, { t: 'Color' }, { t: 'Supplier' }], pack.bom.map(function (b) { return [b.item, b.desc, b.spec, b.color, b.supplier]; })),
      pack.colors.length ? [h('h2', { text: 'Colors' }), tbl([{ t: 'Color' }, { t: 'Code' }, { t: 'Note' }], pack.colors.map(function (c) { return [c.name, c.code, c.note]; }))] : null,
      pack.art.length ? [h('h2', { text: 'Art placement' }), tbl([{ t: 'Art' }, { t: 'Where' }, { t: 'Method' }, { t: 'Width', n: true }, { t: 'Height', n: true }, { t: 'Down from top', n: true }, { t: 'Off center', n: true }, { t: 'Note' }],
        pack.art.map(function (a) { return [a.name, (G.views[a.view === 'v1' ? 1 : 0] || 'Front'), a.method, TP.fmt(a.w, u), TP.fmt(a.h, u), TP.fmt(a.fromTop || 0, u) || '0', a.offX ? String(u === 'cm' ? Math.round(a.offX * 25.4) / 10 : a.offX) : '0', a.note]; }))] : null,
      pack.labels.length ? [h('h2', { text: 'Labels and packing' }), tbl([{ t: 'Item' }, { t: 'What it says or is' }, { t: 'Where it goes' }], pack.labels.map(function (l) { return [l.item, l.desc, l.place]; }))] : null,
      pack.notes ? [h('h2', { text: 'Notes' }), h('div', { style: 'white-space:pre-wrap', text: pack.notes })] : null,
      h('div', { class: 'foot', text: (pack.source && pack.source.label ? 'Started from ' + pack.source.label + '. ' : '') + 'All measurements are of the garment lying flat, in ' + (u === 'cm' ? 'centimeters' : 'inches') + ', unless a line says otherwise.' }));
    TP.clear(root);
    TP.add(root, [h('div', { class: 'sheet-tools' }, h('div', { class: 'row-btns' },
      h('button', { class: 'btn red', text: 'Print or save as PDF', onclick: function () { window.print(); } }),
      h('a', { class: 'btn', href: '#/pack/' + pack.id, text: 'Back to the pack' })),
      h('p', { class: 'note', text: 'On an iPhone: tap Print, then pinch the preview outward with two fingers, then tap Share to save it as a PDF or send it.' })), doc]);
    barMid.textContent = 'Factory sheet';
  }

  /* ---------- router ---------- */
  function route() {
    var hsh = window.location.hash.replace(/^#\/?/, ''), parts = hsh.split('/'), p;
    window.scrollTo(0, 0);
    if (parts[0] === 'library') return library(parts[1]);
    if (parts[0] === 'new') return newPack(parts[1] === 'scratch' ? 'scratch' : 'template');
    if (parts[0] === 'import') return importView();
    if (parts[0] === 'guide') { barMid.textContent = 'Photo guide'; return TP.guideView(root); }
    if (parts[0] === 'open' && parts[1]) {
      p = TP.linkToPack(parts.slice(1).join('/'));
      if (!p) { TP.toast('That link is broken or cut short. Ask for it again.', true); go('#/'); return; }
      TP.store.save(p); TP.toast('Pack added: ' + p.name);
      if (window.history && window.history.replaceState) window.history.replaceState(null, '', window.location.pathname + '#/pack/' + p.id);
      barMid.textContent = p.name; return TP.editorView(root, p);
    }
    if ((parts[0] === 'pack' || parts[0] === 'sheet' || parts[0] === 'photo') && parts[1]) {
      p = TP.store.get(parts[1]);
      if (!p) { TP.toast('That pack is not on this phone.', true); go('#/'); return; }
      barMid.textContent = p.name;
      if (parts[0] === 'sheet') return sheet(p);
      if (parts[0] === 'photo') return TP.photoView(root, p, function () { go('#/pack/' + p.id); });
      return TP.editorView(root, p, parts[2]);
    }
    home();
  }

  TP.start = function () {
    root = document.getElementById('view'); barMid = document.getElementById('bar-mid');
    window.addEventListener('hashchange', route);
    route();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', TP.start); else TP.start();
})();
