/* Tech Pack - measure from a photo.
   A photo only knows proportions. To get real inches it needs one known length lying flat on the garment
   (a ruler), or a flat rectangle of known size (a sheet of paper), which also lets us undo camera tilt. */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var h = TP.h;

  /* ---------- the maths ---------- */
  function solve(A, b) { /* Gaussian elimination with pivoting; A is n x n */
    var n = b.length, i, j, k, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (i = 0; i < n; i++) {
      var p = i; for (j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
      if (Math.abs(M[p][i]) < 1e-12) return null;
      var t = M[i]; M[i] = M[p]; M[p] = t;
      for (j = i + 1; j < n; j++) { var fct = M[j][i] / M[i][i]; for (k = i; k <= n; k++) M[j][k] -= fct * M[i][k]; }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) { var s = M[i][n]; for (j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  /* 4 photo points -> 4 real points gives the map that undoes perspective */
  function homography(src, dst) {
    var A = [], b = [], i;
    for (i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], X = dst[i][0], Y = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]); b.push(X);
      A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]); b.push(Y);
    }
    return solve(A, b);
  }
  function applyH(H, p) {
    var w = H[6] * p[0] + H[7] * p[1] + 1;
    return [(H[0] * p[0] + H[1] * p[1] + H[2]) / w, (H[3] * p[0] + H[4] * p[1] + H[5]) / w];
  }
  /* put 4 tapped corners in order around the shape, and match long side to long side */
  function orderCorners(pts, w, hgt) {
    var cx = 0, cy = 0, i;
    for (i = 0; i < 4; i++) { cx += pts[i][0] / 4; cy += pts[i][1] / 4; }
    var s = pts.slice().sort(function (a, b) { return Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx); });
    function d(a, b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2)); }
    var side01 = (d(s[0], s[1]) + d(s[2], s[3])) / 2, side12 = (d(s[1], s[2]) + d(s[3], s[0])) / 2;
    var W = w, Hh = hgt;
    if ((side01 > side12) !== (w > hgt)) { W = hgt; Hh = w; }
    return { src: s, dst: [[0, 0], [W, 0], [W, Hh], [0, Hh]] };
  }
  TP.photoMath = { homography: homography, applyH: applyH, orderCorners: orderCorners };

  var REFS = [
    { id: 'letter', n: 'Letter paper, 8.5 x 11 in', w: 8.5, h: 11 },
    { id: 'a4', n: 'A4 paper, 21 x 29.7 cm', w: 8.268, h: 11.693 },
    { id: 'custom', n: 'Something else (type its size)', w: 0, h: 0 }
  ];

  /* ---------- the screen ---------- */
  TP.photoView = function (root, pack, done) {
    var S = {
      img: null, cv: null, zoom: 1, mode: 'ruler', refPts: [], refLen: null, ref: 'letter', cw: null, ch: null,
      scale: null, H: null, pts: [], curve: false, target: '', size: pack.baseSize, got: [], last: null
    };
    var G = TP.GARMENTS[pack.garment] || TP.GARMENTS.custom;

    var fileIn = h('input', { type: 'file', accept: 'image/*', class: 'hide', onchange: function () { if (fileIn.files && fileIn.files[0]) load(fileIn.files[0]); } });
    var shot = h('div', { class: 'shot' }, h('div', { class: 'shot-none', text: 'No photo yet. Choose one below.' }));
    var loupe = h('canvas', { width: 240, height: 240 });
    var status = h('div', { class: 'big-read' }, h('small', { text: 'CHOOSE A PHOTO TO START' }));
    var stepBox = h('div');

    function load(file) {
      var url = (window.URL || window.webkitURL).createObjectURL(file), im = new Image();
      im.onload = function () {
        var max = 2000, k = Math.min(1, max / Math.max(im.width, im.height));
        var cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        S.img = cv; S.refPts = []; S.pts = []; S.scale = null; S.H = null; S.zoom = 1; S.last = null;
        (window.URL || window.webkitURL).revokeObjectURL(url);
        mount(); renderSteps(); draw();
      };
      im.onerror = function () { TP.toast('That file would not open as a picture.', true); };
      im.src = url;
    }
    function rotate() {
      if (!S.img) return;
      var cv = document.createElement('canvas'); cv.width = S.img.height; cv.height = S.img.width;
      var c = cv.getContext('2d'); c.translate(cv.width, 0); c.rotate(Math.PI / 2); c.drawImage(S.img, 0, 0);
      S.img = cv; S.refPts = []; S.pts = []; S.scale = null; S.H = null; S.last = null;
      mount(); renderSteps(); draw();
    }
    function mount() {
      TP.clear(shot);
      S.cv = h('canvas', { width: S.img.width, height: S.img.height, onclick: tap });
      shot.appendChild(S.cv); size();
    }
    function size() {
      if (!S.cv) return;
      var w = (shot.clientWidth || 320) * S.zoom;
      S.cv.style.width = Math.round(w) + 'px'; S.cv.style.height = Math.round(w * S.img.height / S.img.width) + 'px';
    }
    function zoomBy(f) { if (!S.cv) return; S.zoom = Math.max(1, Math.min(6, S.zoom * f)); size(); }

    function calibrated() { return S.mode === 'rect' ? !!S.H : !!S.scale; }
    function needRef() { return S.mode === 'rect' ? 4 : 2; }

    function tap(e) {
      var r = S.cv.getBoundingClientRect();
      var p = [(e.clientX - r.left) * S.img.width / r.width, (e.clientY - r.top) * S.img.height / r.height];
      if (!calibrated()) {
        if (S.refPts.length >= needRef()) S.refPts = [];
        S.refPts.push(p); S.last = { arr: S.refPts, i: S.refPts.length - 1 };
        tryCalibrate();
      } else {
        if (!S.curve && S.pts.length >= 2) S.pts = [];
        S.pts.push(p); S.last = { arr: S.pts, i: S.pts.length - 1 };
      }
      renderSteps(); draw();
    }
    function nudge(dx, dy) {
      if (!S.last) return;
      var p = S.last.arr[S.last.i]; if (!p) return;
      var st = Math.max(0.5, S.img.width / 2000);
      p[0] += dx * st; p[1] += dy * st;
      if (S.last.arr === S.refPts) tryCalibrate();
      renderSteps(); draw();
    }
    function undo() {
      if (calibrated() && S.pts.length) { S.pts.pop(); S.last = S.pts.length ? { arr: S.pts, i: S.pts.length - 1 } : null; }
      else if (S.refPts.length) { S.refPts.pop(); S.scale = null; S.H = null; S.last = S.refPts.length ? { arr: S.refPts, i: S.refPts.length - 1 } : null; }
      renderSteps(); draw();
    }
    function refDims() {
      if (S.ref === 'custom') return (S.cw > 0 && S.ch > 0) ? [S.cw, S.ch] : null;
      for (var i = 0; i < REFS.length; i++) if (REFS[i].id === S.ref) return [REFS[i].w, REFS[i].h];
      return null;
    }
    function tryCalibrate() {
      S.scale = null; S.H = null;
      if (S.mode === 'rect') {
        var d = refDims(); if (S.refPts.length === 4 && d) { var o = orderCorners(S.refPts, d[0], d[1]); S.H = homography(o.src, o.dst); }
      } else if (S.refPts.length === 2 && S.refLen > 0) {
        var px = Math.sqrt(Math.pow(S.refPts[0][0] - S.refPts[1][0], 2) + Math.pow(S.refPts[0][1] - S.refPts[1][1], 2));
        if (px > 2) S.scale = S.refLen / px;
      }
    }
    function real(a, b) {
      if (S.H) { var A = applyH(S.H, a), B = applyH(S.H, b); return Math.sqrt(Math.pow(A[0] - B[0], 2) + Math.pow(A[1] - B[1], 2)); }
      if (S.scale) return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2)) * S.scale;
      return null;
    }
    function reading() {
      if (!calibrated() || S.pts.length < 2) return null;
      var t = 0, i; for (i = 1; i < S.pts.length; i++) t += real(S.pts[i - 1], S.pts[i]);
      return t;
    }

    function draw() {
      if (!S.cv) return;
      var c = S.cv.getContext('2d'), k = S.img.width / (parseFloat(S.cv.style.width) || S.img.width), i;
      c.drawImage(S.img, 0, 0);
      function dot(p, col, label) {
        c.beginPath(); c.arc(p[0], p[1], 7 * k, 0, Math.PI * 2); c.lineWidth = 2 * k; c.strokeStyle = '#000'; c.stroke();
        c.beginPath(); c.arc(p[0], p[1], 5.5 * k, 0, Math.PI * 2); c.strokeStyle = col; c.stroke();
        c.beginPath(); c.moveTo(p[0] - 10 * k, p[1]); c.lineTo(p[0] + 10 * k, p[1]); c.moveTo(p[0], p[1] - 10 * k); c.lineTo(p[0], p[1] + 10 * k); c.lineWidth = 1 * k; c.stroke();
        if (label) { c.font = 'bold ' + Math.round(13 * k) + 'px monospace'; c.fillStyle = '#000'; c.fillText(label, p[0] + 11 * k, p[1] - 9 * k); c.fillStyle = col; c.fillText(label, p[0] + 10 * k, p[1] - 10 * k); }
      }
      function path(pts, col, close) {
        if (pts.length < 2) return;
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
        if (close) c.closePath();
        c.lineWidth = 4 * k; c.strokeStyle = '#000'; c.stroke(); c.lineWidth = 2 * k; c.strokeStyle = col; c.stroke();
      }
      var rp = S.refPts;
      if (S.mode === 'rect' && rp.length === 4) { var o = orderCorners(rp, 2, 1); path(o.src, '#c9a45c', true); } else path(rp, '#c9a45c', false);
      for (i = 0; i < rp.length; i++) dot(rp[i], '#c9a45c', 'R' + (i + 1));
      path(S.pts, '#ff3b2f', false);
      for (i = 0; i < S.pts.length; i++) dot(S.pts[i], '#ff3b2f', String(i + 1));
      /* the loupe: a close look at the last point so it can be nudged exactly */
      var lc = loupe.getContext('2d'); lc.fillStyle = '#000'; lc.fillRect(0, 0, 240, 240);
      if (S.last && S.last.arr[S.last.i]) {
        var p = S.last.arr[S.last.i], sw = Math.max(40, S.img.width / 18);
        lc.imageSmoothingEnabled = false;
        lc.drawImage(S.cv, p[0] - sw / 2, p[1] - sw / 2, sw, sw, 0, 0, 240, 240);
      }
      lc.strokeStyle = '#fff'; lc.lineWidth = 1; lc.beginPath(); lc.moveTo(120, 0); lc.lineTo(120, 240); lc.moveTo(0, 120); lc.lineTo(240, 120); lc.stroke();
    }

    function targets() {
      var o = [{ v: '', n: 'Just measure (do not save)' }], codes = TP.codesFor(pack), i;
      for (i = 0; i < pack.poms.length; i++) if (pack.poms[i].on) o.push({ v: 'pom:' + pack.poms[i].k, n: codes[pack.poms[i].k] + '  ' + pack.poms[i].n });
      for (i = 0; i < pack.seams.length; i++) o.push({ v: 'sa:' + i, n: 'Seam allowance: ' + pack.seams[i].part });
      for (i = 0; i < pack.seams.length; i++) o.push({ v: 'spi:' + i, n: 'Stitches per inch: ' + pack.seams[i].part });
      return o;
    }
    function save(count) {
      var v = reading(); if (v === null || !S.target) return;
      var parts = S.target.split(':'), kind = parts[0], id = parts[1], label = '';
      if (kind === 'pom') {
        var row = pack.poms.filter(function (r) { return r.k === id; })[0]; if (!row) return;
        row.vals[S.size] = Math.round(v * 16) / 16; row.src = 'photo'; label = row.n + ' (' + S.size + ')';
        S.got.unshift({ t: label, v: TP.fmt(row.vals[S.size], pack.units) + ' ' + TP.unitMark(pack.units) });
      } else if (kind === 'sa') {
        pack.seams[+id].sa = Math.round(v * 16) / 16; label = 'Seam allowance, ' + pack.seams[+id].part;
        S.got.unshift({ t: label, v: TP.fmt(pack.seams[+id].sa, pack.units) + ' ' + TP.unitMark(pack.units) });
      } else if (kind === 'spi') {
        if (!(count > 0)) { TP.toast('Type how many stitches sit between your two points.', true); return; }
        pack.seams[+id].spi = Math.round(count / v * 2) / 2; label = 'Stitches per inch, ' + pack.seams[+id].part;
        S.got.unshift({ t: label, v: String(pack.seams[+id].spi) });
      }
      TP.store.save(pack); S.pts = []; S.last = null;
      /* move on to the next measuring point so he can keep tapping */
      if (kind === 'pom') {
        var list = targets().filter(function (t) { return t.v.indexOf('pom:') === 0; }), ix = -1, i;
        for (i = 0; i < list.length; i++) if (list[i].v === S.target) ix = i;
        if (ix >= 0 && ix < list.length - 1) S.target = list[ix + 1].v;
      }
      TP.toast('Saved: ' + label);
      renderSteps(); draw();
    }

    function renderSteps() {
      TP.clear(stepBox);
      if (!S.img) return;
      var cal = calibrated(), v = reading(), um = TP.unitMark(pack.units);
      TP.clear(status);
      if (!cal) TP.add(status, h('small', { text: S.mode === 'rect' ? ('TAP THE 4 CORNERS OF THE PAPER  (' + S.refPts.length + ' OF 4)') : ('TAP THE TWO ENDS OF THE KNOWN LENGTH  (' + S.refPts.length + ' OF 2)') }));
      else if (v === null) TP.add(status, h('small', { text: 'SCALE IS SET. TAP TWO POINTS TO MEASURE.' }));
      else TP.add(status, [TP.fmt(Math.round(v * 16) / 16, pack.units) + ' ', h('small', { text: um.toUpperCase() + (S.H ? '  TILT CORRECTED' : '') })]);

      var modeSel = h('select', { class: 'in', onchange: function () { S.mode = modeSel.value; S.refPts = []; S.scale = null; S.H = null; S.pts = []; renderSteps(); draw(); } },
        h('option', { value: 'ruler', text: 'A ruler or tape is lying on the garment' }),
        h('option', { value: 'rect', text: 'A sheet of paper is lying on it (fixes tilt)' }),
        h('option', { value: 'known', text: 'No ruler, but I know one measurement' }));
      modeSel.value = S.mode;
      var one = h('li', null, h('h3', { text: 'Set the scale' }), h('label', { class: 'fld' }, h('span', { text: 'What is in the photo' }), modeSel));
      if (S.mode === 'rect') {
        var refSel = h('select', { class: 'in', onchange: function () { S.ref = refSel.value; tryCalibrate(); renderSteps(); draw(); } }, REFS.map(function (r) { return h('option', { value: r.id, text: r.n }); }));
        refSel.value = S.ref;
        TP.add(one, h('label', { class: 'fld' }, h('span', { text: 'Which flat thing' }), refSel));
        if (S.ref === 'custom') {
          TP.add(one, h('div', { class: 'cols' },
            h('label', { class: 'fld' }, h('span', { text: 'Its width, ' + um }), h('input', { class: 'in num', inputmode: 'decimal', value: S.cw ? TP.fmt(S.cw, pack.units) : '', onchange: function (e) { S.cw = TP.parseNum(e.target.value, pack.units); tryCalibrate(); renderSteps(); draw(); } })),
            h('label', { class: 'fld' }, h('span', { text: 'Its height, ' + um }), h('input', { class: 'in num', inputmode: 'decimal', value: S.ch ? TP.fmt(S.ch, pack.units) : '', onchange: function (e) { S.ch = TP.parseNum(e.target.value, pack.units); tryCalibrate(); renderSteps(); draw(); } }))));
        }
        TP.add(one, h('p', { class: 'plain', text: 'Tap its 4 corners in any order. The app works out the camera tilt from them and removes it.' }));
      } else {
        TP.add(one, h('label', { class: 'fld' }, h('span', { text: (S.mode === 'ruler' ? 'How long is the stretch of ruler between your two taps, ' : 'The measurement you know, ') + um }),
          h('input', { class: 'in num', inputmode: 'decimal', placeholder: S.mode === 'ruler' ? '12' : '22', value: S.refLen ? TP.fmt(S.refLen, pack.units) : '', onchange: function (e) { S.refLen = TP.parseNum(e.target.value, pack.units); tryCalibrate(); renderSteps(); draw(); } })));
        TP.add(one, h('p', { class: 'plain', text: S.mode === 'ruler' ? 'Tap two marks on the ruler that are far apart, for example 0 and 12. The longer the stretch, the smaller the error.' : 'Tap the two ends of the part you already know, for example chest edge to chest edge. Every other number is worked out from it.' }));
      }
      TP.add(one, h('div', { class: 'plain', text: cal ? 'Scale set.' : 'Scale not set yet.' }));

      var two = h('li', null, h('h3', { text: 'Measure' }));
      if (cal) {
        var tSel = h('select', { class: 'in', onchange: function () { S.target = tSel.value; S.pts = []; renderSteps(); draw(); } }, targets().map(function (t) { return h('option', { value: t.v, text: t.n }); }));
        tSel.value = S.target;
        TP.add(two, h('label', { class: 'fld' }, h('span', { text: 'What you are measuring' }), tSel));
        if (S.target.indexOf('pom:') === 0 && pack.sizes.length > 1) {
          var sSel = h('select', { class: 'in', onchange: function () { S.size = sSel.value; } }, pack.sizes.map(function (s) { return h('option', { value: s, text: s }); }));
          sSel.value = S.size;
          TP.add(two, h('label', { class: 'fld' }, h('span', { text: 'Size of the garment in the photo' }), sSel));
          var how = pack.poms.filter(function (r) { return 'pom:' + r.k === S.target; })[0];
          if (how && how.how) TP.add(two, h('p', { class: 'plain', text: how.how }));
        }
        var cnt = null;
        if (S.target.indexOf('spi:') === 0) {
          cnt = h('input', { class: 'in num', inputmode: 'numeric', placeholder: '12' });
          TP.add(two, h('label', { class: 'fld' }, h('span', { text: 'How many stitches sit between your two taps' }), cnt));
          TP.add(two, h('p', { class: 'plain', text: 'Lay a ruler along the seam, tap two points about 1 inch apart, then count the stitches between them.' }));
        }
        if (S.target.indexOf('sa:') === 0) TP.add(two, h('p', { class: 'plain', text: 'Turn the garment inside out. Tap the stitch line, then the cut edge of the fabric.' }));
        var curveBtn = h('button', { class: 'btn sm' + (S.curve ? ' red' : ' quiet'), text: S.curve ? 'Curve: on' : 'Curve: off', onclick: function () { S.curve = !S.curve; S.pts = []; renderSteps(); draw(); } });
        TP.add(two, h('div', { class: 'tools' },
          S.target ? h('button', { class: 'btn red', text: 'Save this', disabled: v === null, onclick: function () { save(cnt ? parseFloat(cnt.value) : 0); } }) : null,
          curveBtn,
          h('button', { class: 'btn sm quiet', text: 'Clear points', onclick: function () { S.pts = []; S.last = null; renderSteps(); draw(); } })));
        TP.add(two, h('p', { class: 'plain', text: 'Curve on: tap along a curved edge (armhole, neckline) and the pieces are added up.' }));
      } else {
        TP.add(two, h('p', { class: 'plain', text: 'Set the scale first.' }));
      }
      var three = h('li', null, h('h3', { text: 'Saved from this photo' }));
      if (S.got.length) TP.add(three, h('ul', { class: 'got' }, S.got.map(function (g) { return h('li', null, h('span', { text: g.t }), h('b', { text: g.v })); })));
      else TP.add(three, h('p', { class: 'plain', text: 'Nothing saved yet.' }));
      TP.add(stepBox, h('ol', { class: 'steps' }, one, two, three));
    }

    TP.clear(root);
    TP.add(root, h('div', { class: 'page' },
      h('div', { class: 'kicker', text: (pack.name || '') + '  /  ' + G.name }),
      h('h1', { class: 'h-lg', text: 'Measure from a photo' }),
      h('p', { class: 'lede', text: 'Lay the garment flat, put a ruler or a sheet of paper on it, and shoot from straight above. Then tap two points to measure.' }),
      fileIn, shot,
      h('div', { class: 'tools', style: 'margin-top:8px' },
        h('button', { class: 'btn red', text: 'Choose photo', onclick: function () { fileIn.click(); } }),
        h('button', { class: 'btn sm', text: 'Zoom +', onclick: function () { zoomBy(1.5); } }),
        h('button', { class: 'btn sm', text: 'Zoom -', onclick: function () { zoomBy(1 / 1.5); } }),
        h('button', { class: 'btn sm quiet', text: 'Turn', onclick: rotate }),
        h('button', { class: 'btn sm quiet', text: 'Undo tap', onclick: undo })),
      status,
      h('div', { class: 'loupe-wrap' }, loupe,
        h('div', { class: 'nudge' },
          h('div', null, h('button', { class: 'btn sm', text: '\u2191', 'aria-label': 'Move point up', onclick: function () { nudge(0, -1); } })),
          h('div', null,
            h('button', { class: 'btn sm', text: '\u2190', 'aria-label': 'Move point left', onclick: function () { nudge(-1, 0); } }),
            h('button', { class: 'btn sm', text: '\u2192', 'aria-label': 'Move point right', onclick: function () { nudge(1, 0); } })),
          h('div', null, h('button', { class: 'btn sm', text: '\u2193', 'aria-label': 'Move point down', onclick: function () { nudge(0, 1); } })),
          h('div', { class: 'plain', style: 'margin-top:6px', text: 'Close-up of your last tap. Arrows move it a hair.' }))),
      stepBox,
      h('div', { class: 'sec' },
        h('div', { class: 'row-btns' },
          h('button', { class: 'btn', text: 'Back to the pack', onclick: done }),
          h('a', { class: 'btn quiet', href: '#/guide', text: 'Which photos to take' })))));
    window.addEventListener('resize', size);
    return { load: load, state: S, tap: tap, redraw: function () { renderSteps(); draw(); } };
  };

  /* ---------- the photo guide ---------- */
  TP.guideView = function (root) {
    function sec(title, items) {
      return h('div', { class: 'sec' }, h('div', { class: 'sec-head' }, h('h2', { text: title })),
        h('ul', { class: 'facts' }, items.map(function (t) { return h('li', { text: t }); })));
    }
    TP.clear(root);
    TP.add(root, h('div', { class: 'page' },
      h('div', { class: 'kicker', text: 'Photo guide' }),
      h('h1', { class: 'h-lg', text: 'Shoot it so the numbers come out right' }),
      h('p', { class: 'lede', text: 'A photo by itself only gives the shape. For real inches the picture needs one thing of known size lying flat on the garment. Here is what to shoot and how.' }),
      sec('The setup', [
        'Lay the garment on a flat floor or table, on a plain surface that is a different color from it.',
        'Smooth it flat with your hands. Do not stretch it, and do not leave folds.',
        'Put a ruler or tape measure on the garment itself, near the middle, lying flat. Not beside it on the floor, and not at the edge of the picture.',
        'Better still: put a full sheet of letter paper flat on the middle of the garment. With its 4 corners the app can undo a tilted camera. A bank card or a dollar bill is too small for that.',
        'Stand over the middle, hold the phone flat like a tray, and step back. Use the 2x lens if the phone has one. Close-up wide shots bend the edges.',
        'Fill the frame with the garment but leave a little space on every side.',
        'Even light, no flash glare, no hard shadow across an edge you will tap.'
      ]),
      sec('The shots to take', [
        'Front, laid flat, whole garment. Gives body length, chest, bottom width, sleeve, sleeve opening, neck drop.',
        'Back, laid flat, whole garment. Gives shoulder width, neck width, back neck drop.',
        'Collar close-up with the ruler across it. Gives collar height and neck width.',
        'Sleeve end close-up with the ruler. Gives the hem or cuff height and the sleeve opening.',
        'Bottom hem close-up with the ruler. Gives the hem height and shows the stitch rows.',
        'Inside out, side seam close-up with the ruler lying along the seam. Shows the stitch type, and you can count stitches per inch and measure the seam allowance (stitch line to cut edge).',
        'Inside out, shoulder and back neck. Shows the neck tape and how the collar is joined.',
        'Neck label and care label, sharp and straight on. Gives the brand, style, fabric and where it was made.'
      ]),
      sec('What to expect', [
        'With a ruler and a level phone, expect about a quarter inch on the big measurements. By our own maths check (not a lab test), a phone tilted 5 degrees is off about an eighth to a quarter inch on a chest, and 10 degrees about a third of an inch.',
        'With a sheet of letter paper in the middle and its 4 corners tapped, the same check holds about a quarter inch even with the phone tilted.',
        'Anything lifted off the fabric reads big. A hood or a thick pocket standing a half inch up adds about 1 percent.',
        'A tilted phone stretches one side of the picture. That is what the paper and its 4 corners fix.',
        'The ruler must lie at the same height as the fabric. A ruler on a thick hoodie pocket and a tap on the thin hem will not agree exactly.',
        'Small things (hem height, collar rib, seam allowance) need their own close-up. Do not read them off the full-garment shot.',
        'Always check two or three numbers with a real tape before you send a pack to a factory.'
      ]),
      h('div', { class: 'sec' }, h('a', { class: 'btn', href: '#/', text: 'Back' }))));
  };
})();
