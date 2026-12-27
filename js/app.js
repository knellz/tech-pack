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
  function when(iso) { /* the day on this phone's clock, not the world clock */
    if (!iso) return '';
    var d = new Date(iso), m, day;
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    m = d.getMonth() + 1; day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  /* ---------- home ---------- */
  function home() {
    var packs = TP.store.list(), styles = TP.styles.list();
    TP.clear(root);
    TP.add(root, page(
      h('div', { class: 'kicker', text: 'Garrison  /  Josh Creations  /  Spec room' }),
      h('h1', { class: 'h-xl', text: 'Tech pack' }),
      h('div', { class: 'ruler', 'aria-hidden': 'true' }),
      h('p', { class: 'lede', text: 'The sheet a factory sews from: a drawing to scale, every measurement for every size, the stitching, the materials, the print. Start from a real blank or from nothing.' }),
      h('div', { class: 'sec', style: 'margin-top:0' },
        h('div', { class: 'sec-head' }, h('h2', { text: 'Start a pack' })),
        h('ul', { class: 'index' },
          indexRow('01', 'Pull a blank', 'Pick the garment, then the brand and style number. Its published size chart loads in, ready to change.', '#/library'),
          indexRow('02', 'Read a neck tag', 'Pick the garment, then take a picture of its tag. The app reads it and finds the blank.', '#/tag'),
          indexRow('03', 'Starter style', 'Pick the garment, then the style. A standard cut with starter sizes loads in.', '#/new/template'),
          indexRow('04', 'From scratch', 'Pick the garment, then the style. An empty sheet: you name every size yourself.', '#/new/scratch'),
          indexRow('05', 'My styles', styles.length ? styles.length + (styles.length === 1 ? ' piece' : ' pieces') + ' you saved. Start a new pack from one.' : 'Pieces you build and keep, to start from again. Save one from SEND inside any pack.', '#/mine'),
          indexRow('06', 'Upload a size chart', 'Pick the garment, then paste a table or load a spreadsheet file. Also loads a saved pack file.', '#/import'),
          indexRow('07', 'Photo guide', 'Which pictures to take, and how, so measuring from photos comes out right.', '#/guide'))),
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

  /* ---------- the garment page: every way of starting opens this first ---------- */
  function typeGars(t) { var a = []; t.styles.forEach(function (st) { if (a.indexOf(st.g) < 0) a.push(st.g); }); return a; }
  function blankCount(gars) { var n = 0, i; for (i = 0; i < TP.BLANKS.length; i++) if (!gars || gars.indexOf(TP.BLANKS[i].garment) >= 0) n++; return n; }
  /* o: bar, crumbs, title, lede, sub(type), href(type), skip(type), first [li], last [li], after [nodes] */
  function pickType(o) {
    var tiles = (o.first || []).slice(), n = 0;
    TP.TYPES.forEach(function (t) {
      if (o.skip && o.skip(t)) return;
      var p = TP.newPack(t.styles[0].g, t.styles[0].fit), r = TP.sketch(p, p.baseSize, 0, { dims: false });
      n++;
      tiles.push(h('li', null, tile(two(n), t.name, o.sub ? o.sub(t) : '', r ? r.svg : '', o.href(t))));
    });
    (o.last || []).forEach(function (li) { tiles.push(li); });
    barMid.textContent = o.bar || '';
    TP.clear(root);
    TP.add(root, page(crumbs(o.crumbs), h('h1', { class: 'h-lg', text: o.title }), h('p', { class: 'lede', text: o.lede }), h('ul', { class: 'tiles' }, tiles), o.after || null));
  }

  /* ---------- library ---------- */
  function library(mode, typeId) {
    var tagMode = mode === 'tag', base0 = tagMode ? '#/tag' : '#/library';
    var type = typeId && typeId !== 'all' ? typeById(typeId) : null;
    if (!type && typeId !== 'all') {
      pickType({
        bar: tagMode ? 'Neck tag' : 'Library',
        crumbs: [['Home', '#/'], [tagMode ? 'Read a neck tag' : 'Pull a blank']],
        title: tagMode ? 'What is the tag on' : 'What are you pulling',
        lede: tagMode ? 'Pick the garment you are about to take a picture of. The tag reader comes next.' : 'Pick the garment first. Every brand blank of that kind comes next.',
        skip: function (t) { return t.id === 'custom'; },
        sub: function (t) { var c = blankCount(typeGars(t)); return c ? c + (c === 1 ? ' blank' : ' blanks') : 'No brand blanks yet'; },
        href: function (t) { return base0 + '/' + t.id; },
        last: [h('li', null, tile('', 'All of them', 'Every blank in one list (' + TP.BLANKS.length + '). For when you only know the style number.', '', base0 + '/all', String(TP.BLANKS.length)))]
      });
      return;
    }
    var gars = type ? typeGars(type) : null;
    function inType(g) { return !gars || gars.indexOf(g) >= 0; }
    var q = '', open = '', tagMsg = '';
    var list = h('div'), search = h('input', { class: 'in', type: 'search', placeholder: 'Gildan 5000, 1801, Beefy, hoodie', 'aria-label': 'Search brand or style number', oninput: function () { q = search.value; open = ''; render(); } });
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
      var hits = TP.findBlanks(q, '').filter(function (b) { return inType(b.garment); }), last = '';
      var words = String(q || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      var own = TP.styles.list().filter(function (s) {
        if (!inType(s.garment)) return false;
        var hay = (s.name + ' ' + s.styleNo + ' ' + s.fit + ' ' + (TP.GARMENTS[s.garment] || {}).name + ' my style').toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) >= 0; });
      });
      if (own.length) {
        TP.add(list, h('ul', { class: 'lib' }, h('li', { class: 'brand-h', text: 'Your styles' }), own.map(function (s) {
          return h('li', null, h('button', { class: 'hit', onclick: function () {
            var p = TP.styles.toPack(s.id);
            if (!p) { TP.toast('That style would not open.', true); return; }
            TP.store.save(p); go('#/pack/' + p.id);
          } }, h('span', { class: 'st', text: s.name }), h('span', { class: 'ds', text: [(TP.GARMENTS[s.garment] || TP.GARMENTS.custom).name, s.fit, 'saved by you'].filter(Boolean).join('  /  ') })));
        })));
      }
      if (!TP.BLANKS.length) { TP.add(list, h('p', { class: 'empty', text: 'The library has not loaded. Check the connection and reload.' })); return; }
      if (!hits.length && own.length) return;
      if (!hits.length) {
        var kind = type ? type.name.toLowerCase() : 'blank';
        TP.add(list, h('p', { class: 'empty', text: q ? 'No ' + kind + ' in the library matches "' + q + '". Ask for that brand and style number to be added. Until then, start from a starter style and type the brand\'s numbers in.'
          : 'No brand blanks for a ' + kind + ' are in the library yet. Start from a starter style instead and change the numbers.' }));
        TP.add(list, h('div', { class: 'row-btns' },
          type ? h('a', { class: 'btn red', href: '#/new/template/' + type.id, text: 'Starter ' + type.name.toLowerCase() + ' styles' }) : null,
          type ? h('a', { class: 'btn', href: base0 + '/all', text: 'Look in all blanks' }) : null));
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
        var found = m.exact ? [m.exact] : (m.best || []);
        if (gars && found.length && !found.some(function (b) { return inType(b.garment); })) gars = null; /* the tag is from another kind of garment: do not hide it */
        if (m.exact) { msg.textContent = 'The tag reads: "' + words + '". That matches ' + m.exact.brand + ' ' + m.exact.style + '.'; search.value = q = m.exact.brand + ' ' + m.exact.style; open = m.exact.id; }
        else if (m.best && m.best.length) { msg.textContent = 'The tag reads: "' + words + '". Closest match: ' + m.best.map(function (b) { return b.brand + ' ' + b.style; }).join(' or ') + '. Check it against the list below.'; search.value = q = m.best.length === 1 ? m.best[0].brand + ' ' + m.best[0].style : m.best[0].brand; open = m.best.length === 1 ? m.best[0].id : ''; }
        else if (m.brands.length) { msg.textContent = 'The tag reads: "' + words + '". Brand found: ' + m.brands.join(', ') + '. Tags rarely print the style number, so pick the style from the list below.'; search.value = q = m.brands[0]; open = ''; }
        else { msg.textContent = (words ? 'The tag reads: "' + words + '". ' : 'Could not read any words on that picture. ') + 'No brand in the library matched. Type the brand and style number in the box.'; }
        typed.value = q; render();
      }, function () {
        msg.textContent = 'The tag reader could not start on this phone. Look at your picture and type the brand and style number in the box.';
      });
    }

    var nBl = blankCount(gars), tName = type ? type.name : 'All blanks';
    TP.clear(root);
    TP.add(root, page(
      crumbs([['Home', '#/'], [tagMode ? 'Read a neck tag' : 'Pull a blank', base0], [tName]]),
      h('h1', { class: 'h-lg', text: tagMode ? (type ? type.name + ' tag' : 'Neck tag') : (type ? type.name + ' blanks' : 'All blanks') }),
      h('p', { class: 'lede', text: tagMode ? 'Take a sharp, straight-on picture of the tag in good light. The app reads it on this phone and finds the blank. The picture is not uploaded.'
        : nBl + (nBl === 1 ? ' blank' : ' blanks') + ' with the size charts their brands publish. Search a brand or a style number, open one, and load it into a pack you can change.' }),
      h('div', { class: 'row-btns' }, tagIn, h('button', { class: tagMode ? 'btn red' : 'btn', text: tagMode ? 'Take the picture of the tag' : 'Read a neck tag instead', onclick: function () { tagIn.click(); } })),
      tagBox,
      h('div', { class: 'lib-tools' }, search),
      list));
    barMid.textContent = tagMode ? 'Neck tag' : 'Library';
    render();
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

  /* ---------- new pack: kind of clothing, then the style, then the sizes ---------- */
  function typeById(id) { for (var i = 0; i < TP.TYPES.length; i++) if (TP.TYPES[i].id === id) return TP.TYPES[i]; return null; }
  /* small drawings of several styles on one shared scale, so the differences between them are real */
  function thumbs(styles) {
    var packs = styles.map(function (st) { return TP.newPack(st.g, st.fit); }), box = null, u = 0;
    var rs = packs.map(function (p) { return TP.sketch(p, p.baseSize, 0, { dims: false }); });
    rs.forEach(function (r) {
      if (!r) return;
      if (!box) box = r.box.slice();
      else {
        var x1 = Math.max(box[0] + box[2], r.box[0] + r.box[2]), y1 = Math.max(box[1] + box[3], r.box[1] + r.box[3]);
        box[0] = Math.min(box[0], r.box[0]); box[1] = Math.min(box[1], r.box[1]); box[2] = x1 - box[0]; box[3] = y1 - box[1];
      }
      if (r.u > u) u = r.u;
    });
    return packs.map(function (p, i) { var r = rs[i] ? TP.sketch(p, p.baseSize, 0, { dims: false, box: box, u: u }) : null; return r ? r.svg : ''; });
  }
  function tile(no, title, desc, svg, action, mark) {
    var inner = [svg ? h('span', { class: 'th board-art', svg: svg }) : h('span', { class: 'th none', text: mark || '+' }),
      h('span', { class: 'tx' }, h('span', { class: 'no', text: no }), h('span', { class: 't', text: title }), desc ? h('span', { class: 'd', text: desc }) : null)];
    return typeof action === 'string' ? h('a', { class: 'tile', href: action }, inner) : h('button', { class: 'tile', onclick: action }, inner);
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function crumbs(list) {
    var out = [];
    list.forEach(function (c, i) { if (i) out.push('  /  '); out.push(c[1] ? h('a', { href: c[1], text: c[0] }) : h('span', { text: c[0] })); });
    return h('div', { class: 'kicker crumbs' }, out);
  }

  function newPack(kind, typeId, styleNo) {
    var scratch = kind === 'scratch', base0 = '#/new/' + (scratch ? 'scratch' : 'template');
    var type = typeId ? typeById(typeId) : null, si = parseInt(styleNo, 10);
    barMid.textContent = scratch ? 'New' : 'New pack';
    TP.clear(root);

    /* step 1: what kind of clothing */
    if (!type) {
      var mine = TP.styles.list(), firstMine = mine.length ? TP.styles.get(mine[0].id) : null, mr = null;
      if (firstMine) { try { mr = TP.sketch(firstMine, firstMine.baseSize, 0, { dims: false }); } catch (e) { mr = null; } }
      pickType({
        bar: scratch ? 'New' : 'New pack',
        crumbs: [['Home', '#/'], [scratch ? 'From scratch' : 'Starter style']],
        title: 'What are you making',
        lede: scratch ? 'Pick the garment, then the style. You get an empty sheet and fill in every number yourself.' : 'Pick the garment first. The styles inside it come next.',
        sub: function (t) { return t.styles.length > 1 ? t.styles.length + ' styles' : ''; },
        href: function (t) { return base0 + '/' + t.id; },
        first: mine.length ? [h('li', null, tile('', 'My styles', mine.length + (mine.length === 1 ? ' piece you saved' : ' pieces you saved'), mr ? mr.svg : '', '#/mine'))] : []
      });
      return;
    }

    /* step 2: which style inside it */
    if (type.styles.length === 1) si = 0;
    if (!(si >= 0 && si < type.styles.length)) {
      var svgs = thumbs(type.styles);
      TP.add(root, page(
        crumbs([['Home', '#/'], [scratch ? 'From scratch' : 'Starter style', base0], [type.name]]),
        h('h1', { class: 'h-lg', text: 'Which ' + type.name.toLowerCase() }),
        h('p', { class: 'lede', text: 'The drawings share one scale, so what looks wider or longer here really is.' + (scratch ? ' Your sheet starts empty: the style only sets the drawing and the list of measuring points.' : '') }),
        h('ul', { class: 'tiles' }, type.styles.map(function (st, i) { return h('li', null, tile(two(i + 1), st.n, st.d, svgs[i], base0 + '/' + type.id + '/' + i)); })),
        h('p', { class: 'note', text: 'Starter numbers are a common starting point for each cut, not any one brand. Every one of them can be changed, and a piece you finish can be kept under My styles.' })));
      return;
    }

    /* step 3: sizes, then create */
    var st = type.styles[si], gar = st.g, fit = st.fit, G = TP.GARMENTS[gar], oneSize = G.sizes.length === 1;
    var ALL = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'], picked = ['S', 'M', 'L', 'XL', '2XL'], base = 'L';
    var box = h('div');
    function render() {
      var views = G.views.map(function (n, i) { var r = TP.sketch(TP.newPack(gar, fit), G.base, i, { dims: false }); return r ? h('div', { class: 'board', style: 'margin-top:16px' }, h('div', { class: 'board-art', svg: r.svg }), h('div', { class: 'board-cap', text: n })) : null; });
      TP.clear(box);
      TP.add(box, [
        oneSize ? null : [h('div', { class: 'sec-head' }, h('h2', { text: 'Which sizes' })),
          h('div', { class: 'chips', style: 'margin:12px -3px' }, ALL.map(function (s) {
            return h('button', { class: 'chip' + (picked.indexOf(s) >= 0 ? ' on' : ''), text: s, onclick: function () {
              if (picked.indexOf(s) >= 0) { if (picked.length > 1) picked = picked.filter(function (x) { return x !== s; }); } else picked = ALL.filter(function (x) { return x === s || picked.indexOf(x) >= 0; });
              if (picked.indexOf(base) < 0) base = picked[Math.floor(picked.length / 2)];
              render();
            } });
          })),
          h('label', { class: 'fld', style: 'max-width:260px' }, h('span', { text: 'Base size (your sample size)' }),
            (function () { var s = h('select', { class: 'in', onchange: function () { base = s.value; } }, picked.map(function (x) { return h('option', { value: x, text: x }); })); s.value = base; return s; })())],
        h('div', { class: 'row-btns', style: 'margin-top:16px' }, h('button', { class: 'btn red', text: 'Create the pack', onclick: function () {
          var o = oneSize ? {} : { sizes: picked.slice(), base: base };
          o.name = 'NEW ' + st.n.toUpperCase();
          var p = TP.newPack(gar, scratch ? null : fit, o);
          if (scratch) {
            p.opts = TP.newPack(gar, fit).opts; p.fit = gar === 'custom' ? '' : fit;
            p.poms.forEach(function (r) { r.src = 'you'; r.on = !(TP.pomDefs(gar)[r.k] || {}).opt; });
          }
          TP.store.save(p); go('#/pack/' + p.id);
        } })),
        scratch ? h('p', { class: 'note', text: 'You get the full list of measuring points for this style, all empty. Type the base size, then use GRADE to fill the other sizes, or type every size yourself.' })
          : h('p', { class: 'note', text: 'Starter numbers are a common industry starting point for this cut, not any one brand. Every one of them can be changed.' }),
        views.length ? h('div', { class: 'pair' }, views) : null
      ]);
    }
    TP.add(root, page(
      crumbs([['Home', '#/'], [scratch ? 'From scratch' : 'Starter style', base0]].concat(type.styles.length > 1 ? [[type.name, base0 + '/' + type.id]] : []).concat([[st.n]])),
      h('h1', { class: 'h-lg', text: st.n }),
      h('p', { class: 'lede', text: st.d }),
      box));
    render();
  }

  /* ---------- my styles: pieces saved to start from again ---------- */
  function mine() {
    var list = TP.styles.list();
    barMid.textContent = 'My styles';
    TP.clear(root);
    TP.add(root, page(
      crumbs([['Home', '#/'], ['My styles']]),
      h('h1', { class: 'h-lg', text: 'My styles' }),
      h('p', { class: 'lede', text: 'Pieces you built and kept. Tap one to start a new pack from it. The saved style itself stays as it is.' }),
      list.length ? h('ul', { class: 'tiles' }, list.map(function (s, i) {
        var G = TP.GARMENTS[s.garment] || TP.GARMENTS.custom, full = TP.styles.get(s.id), r = null;
        if (full) { try { r = TP.sketch(full, full.baseSize, 0, { dims: false }); } catch (e) { r = null; } }
        return h('li', null,
          tile(two(i + 1), s.name, [G.name, s.fit, s.styleNo ? 'No. ' + s.styleNo : '', 'saved ' + when(s.saved)].filter(Boolean).join('  /  '), r ? r.svg : '', function () {
            var p = TP.styles.toPack(s.id);
            if (!p) { TP.toast('That style would not open.', true); return; }
            TP.store.save(p); go('#/pack/' + p.id);
          }),
          h('button', { class: 'btn quiet rm', text: 'Remove', onclick: function () {
            if (window.confirm('Remove "' + s.name + '" from My styles? Packs already made from it stay.')) { TP.styles.remove(s.id); mine(); }
          } }));
      })) : h('p', { class: 'empty', text: 'Nothing saved yet. Build a piece any way you like (a blank, a template, your own numbers and pictures), then open SEND inside that pack and tap SAVE AS MY STYLE.' }),
      h('p', { class: 'note', text: 'My styles are kept on this phone or computer only. To put one on another phone, start a pack from it, send that pack with SEND, and save it as a style there.' })));
  }

  /* ---------- import ---------- */
  function importView(typeId) {
    var type = typeId ? typeById(typeId) : null, gars = type ? typeGars(type) : [], gar = gars[0] || 'tee', table = null, maps = [];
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
        if (!type) { TP.toast('That is a size chart, not a saved pack. Pick the garment first, then load it.', true); return; }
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
          gars.length > 1 ? h('div', { class: 'fld' }, h('span', { text: 'Which one' }), h('div', { class: 'chips', style: 'margin:6px -3px 0' }, gars.map(function (k) {
            return h('button', { class: 'chip' + (gar === k ? ' on' : ''), text: TP.GARMENTS[k].name, onclick: function () { gar = k; maps = table.rows.map(function (r) { return TP.guessPom(r.label, gar) || '+'; }); render(); } });
          }))) : null,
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
    if (!type) {
      pickType({
        bar: 'Upload', crumbs: [['Home', '#/'], ['Upload a size chart']], title: 'What is the chart for',
        lede: 'Pick the garment the size chart belongs to. Pasting or loading the chart comes next.',
        href: function (t) { return '#/import/' + t.id; },
        after: [fileIn, h('div', { class: 'row-btns', style: 'margin-top:16px' }, h('button', { class: 'btn', text: 'Load a saved pack file', onclick: function () { fileIn.click(); } })),
          h('p', { class: 'note', text: 'A saved pack file (from SEND, Save a file) already knows what it is, so it loads straight from here.' })]
      });
      return;
    }
    TP.clear(root);
    TP.add(root, page(
      crumbs([['Home', '#/'], ['Upload a size chart', '#/import'], [type.name]]),
      h('h1', { class: 'h-lg', text: type.name + ' size chart' }),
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
    if (parts[0] === 'library') return parts[1] === 'tag' ? library('tag', parts[2]) : library('', parts[1]);
    if (parts[0] === 'tag') return library('tag', parts[1]);
    if (parts[0] === 'new') return newPack(parts[1] === 'scratch' ? 'scratch' : 'template', parts[2], parts[3]);
    if (parts[0] === 'mine') return mine();
    if (parts[0] === 'import') return importView(parts[1]);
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
