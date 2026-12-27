/* Tech Pack - draws the flat sketch to scale from the numbers. One inch in the pack is one unit in the drawing. */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};

  function f(n) { return String(Math.round(n * 100) / 100); }
  function P(x, y) { return [x, y]; }
  function mir(p) { return [-p[0], p[1]]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k]; }
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function dist(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }
  function pos(v, fb) { return (typeof v === 'number' && v > 0) ? v : fb; }

  function Ctx(codes, hi) {
    this.main = []; this.thin = []; this.dims = []; this.art = [];
    this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9;
    this.codes = codes || {}; this.hi = hi || ''; this.u = 1; this.artOrigin = [0, 0];
  }
  Ctx.prototype.ext = function (p) {
    if (p[0] < this.x0) this.x0 = p[0]; if (p[0] > this.x1) this.x1 = p[0];
    if (p[1] < this.y0) this.y0 = p[1]; if (p[1] > this.y1) this.y1 = p[1];
  };
  Ctx.prototype.extAll = function (pts) { for (var i = 0; i < pts.length; i++) this.ext(pts[i]); };
  /* shape from a "d" string; pts is every point it touches so the frame fits */
  Ctx.prototype.shape = function (d, cls, pts, thin) {
    if (pts) this.extAll(pts);
    (thin ? this.thin : this.main).push('<path class="' + cls + '" d="' + d + '"/>');
  };
  Ctx.prototype.line = function (a, b, cls, thin) {
    this.shape('M' + f(a[0]) + ' ' + f(a[1]) + 'L' + f(b[0]) + ' ' + f(b[1]), cls, [a, b], thin);
  };
  Ctx.prototype.poly = function (pts, cls, close, thin) {
    var d = '', i;
    for (i = 0; i < pts.length; i++) d += (i ? 'L' : 'M') + f(pts[i][0]) + ' ' + f(pts[i][1]);
    this.shape(d + (close ? 'Z' : ''), cls, pts, thin);
  };
  Ctx.prototype.circle = function (c, r, cls) {
    this.ext([c[0] - r, c[1] - r]); this.ext([c[0] + r, c[1] + r]);
    this.thin.push('<circle class="' + cls + '" cx="' + f(c[0]) + '" cy="' + f(c[1]) + '" r="' + f(r) + '"/>');
  };

  /* A measuring line from a to b, pushed sideways by "off" inches, with its letter in a square. */
  Ctx.prototype.dim = function (k, a, b, off, side) {
    var code = this.codes[k];
    if (!code) return;
    var u = this.u, len = dist(a, b);
    if (len < 0.01) return;
    var ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = -uy, ny = ux;
    off = off || 0;
    var a2 = [a[0] + nx * off, a[1] + ny * off], b2 = [b[0] + nx * off, b[1] + ny * off];
    var t = u * 0.45, s = '';
    if (off) {
      s += '<path class="dx" d="M' + f(a[0]) + ' ' + f(a[1]) + 'L' + f(a2[0] + nx * t * (off > 0 ? 1 : -1)) + ' ' + f(a2[1] + ny * t * (off > 0 ? 1 : -1)) +
        'M' + f(b[0]) + ' ' + f(b[1]) + 'L' + f(b2[0] + nx * t * (off > 0 ? 1 : -1)) + ' ' + f(b2[1] + ny * t * (off > 0 ? 1 : -1)) + '"/>';
    }
    s += '<path class="dl" d="M' + f(a2[0]) + ' ' + f(a2[1]) + 'L' + f(b2[0]) + ' ' + f(b2[1]) +
      'M' + f(a2[0] - nx * t) + ' ' + f(a2[1] - ny * t) + 'L' + f(a2[0] + nx * t) + ' ' + f(a2[1] + ny * t) +
      'M' + f(b2[0] - nx * t) + ' ' + f(b2[1] - ny * t) + 'L' + f(b2[0] + nx * t) + ' ' + f(b2[1] + ny * t) + '"/>';
    var m = mid(a2, b2), bs = u * (code.length > 1 ? 1.9 : 1.5), bh = u * 1.5;
    if (len < u * 2.6) { /* too short to carry the square: hang it to the side */
      var sd = side || 1, m2 = [m[0] + nx * sd * u * 2.1, m[1] + ny * sd * u * 2.1];
      s += '<path class="dx" d="M' + f(m[0]) + ' ' + f(m[1]) + 'L' + f(m2[0]) + ' ' + f(m2[1]) + '"/>';
      m = m2;
    }
    s += '<rect class="db" x="' + f(m[0] - bs / 2) + '" y="' + f(m[1] - bh / 2) + '" width="' + f(bs) + '" height="' + f(bh) + '"/>' +
      '<text class="dt" x="' + f(m[0]) + '" y="' + f(m[1] + u * 0.36) + '" font-size="' + f(u * 1.02) + '" text-anchor="middle">' + code + '</text>';
    this.ext([m[0] - bs, m[1] - bh]); this.ext([m[0] + bs, m[1] + bh]); this.ext(a2); this.ext(b2);
    this.dims.push('<g class="dim' + (this.hi === k ? ' on' : '') + '" data-k="' + k + '">' + s + '</g>');
  };

  /* A print or embroidery box, drawn to scale. */
  Ctx.prototype.artBox = function (art, units) {
    var w = pos(art.w, 0), h = pos(art.h, 0);
    if (!w || !h) return;
    var cx = this.artOrigin[0] + (art.offX || 0), top = this.artOrigin[1] + (art.fromTop || 0), u = this.u;
    var x = cx - w / 2;
    this.ext([x, top]); this.ext([x + w, top + h]);
    var label = TP.esc((art.name || 'ART').toUpperCase()) + ' ' + TP.fmt(w, units) + ' x ' + TP.fmt(h, units);
    this.art.push('<g class="art"><rect x="' + f(x) + '" y="' + f(top) + '" width="' + f(w) + '" height="' + f(h) + '"/>' +
      '<path d="M' + f(x) + ' ' + f(top) + 'L' + f(x + w) + ' ' + f(top + h) + 'M' + f(x + w) + ' ' + f(top) + 'L' + f(x) + ' ' + f(top + h) + '"/>' +
      '<text x="' + f(cx) + '" y="' + f(top + h + u * 1.25) + '" font-size="' + f(u * 0.9) + '" text-anchor="middle">' + label + '</text></g>');
    this.ext([cx, top + h + u * 1.6]);
  };

  /* smooth curve through points (Catmull-Rom turned into cubic segments) */
  function spline(pts) {
    var d = '', i, p0, p1, p2, p3;
    for (i = 0; i < pts.length - 1; i++) {
      p0 = pts[i - 1] || pts[i]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[i + 2] || p2;
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d;
  }
  function sideX(a, b, y) { /* x on the line a-b at height y */
    if (Math.abs(b[1] - a[1]) < 0.001) return a[0];
    var t = (y - a[1]) / (b[1] - a[1]); if (t < 0) t = 0; if (t > 1) t = 1;
    return a[0] + (b[0] - a[0]) * t;
  }

  /* ---------------- tops: tee, long sleeve, hoodie, zip hoodie, crewneck ---------------- */
  function top(c, v, o, view) {
    var C = pos(v.chest, 22), L = pos(v.body_length, C * 1.34), SH = Math.min(pos(v.shoulder, C * 0.91), C + 4),
      SD = pos(v.shoulder_drop, 1.75), AH = pos(v.armhole, C * 0.48), NW = pos(v.neck_width, o.hood ? 8.5 : 7.5),
      FD = pos(v.front_drop, o.stand ? 3 : 4), BD = pos(v.back_drop, 0.875), CH = o.hood ? 0 : pos(v.collar_h, o.stand ? 2.75 : 0.875),
      RH = o.rib ? pos(v.hem_rib_h, 2.75) : 0, B = pos(v.bottom, o.rib ? C * 0.86 : C);
    var SL = pos(v.sleeve, v.sleeve_cb ? Math.max(v.sleeve_cb - SH / 2, 3) : (o.long ? 25 : 8.75));
    var SO = pos(v.sleeve_open, C * 0.35), BI = pos(v.bicep, C * 0.39), CW = pos(v.cuff_w, 3.75),
      CUH = o.long ? (typeof v.cuff_h === 'number' ? v.cuff_h : 2.5) : 0;
    var BH = pos(v.bottom_hem, 1), SHM = pos(v.sleeve_hem, 1);

    var hps = P(NW / 2, 0), sp = P(SH / 2, SD);
    var dx = C / 2 - SH / 2, dy = Math.sqrt(Math.max(AH * AH - dx * dx, AH * AH * 0.36));
    var ua = P(C / 2, SD + dy), bodyBot = L - RH;
    var th = (o.long ? 62 : 25) * Math.PI / 180, ux, uy, px, py, T, B1, wEnd, guard = 0;
    wEnd = o.long ? (CUH > 0 ? Math.min(Math.max(CW * 1.3, CW + 0.8), BI) : pos(v.sleeve_open, CW)) : SO;
    var bodyLen = o.long ? Math.max(SL - CUH, 2) : SL;
    do {
      ux = Math.cos(th); uy = Math.sin(th); px = -uy; py = ux;
      T = add(sp, [ux, uy], bodyLen); B1 = add(T, [px, py], wEnd);
      th -= 2 * Math.PI / 180; guard++;
    } while (!o.long && B1[0] < ua[0] + 0.9 && guard < 12);
    var U = [ux, uy], N = [px, py];

    /* right half of the outline, top to bottom */
    var iR = P(Math.max(NW / 2 - CH * 0.9, 0.4), -CH * 0.3);
    var d = 'M' + f(hps[0]) + ' ' + f(hps[1]) + 'L' + f(sp[0]) + ' ' + f(sp[1]) + 'L' + f(T[0]) + ' ' + f(T[1]);
    var c1t, c1b, c2t, c2b, pts = [hps, sp, T, B1, ua];
    if (CUH > 0) {
      var m0 = mid(T, B1);
      c1t = add(m0, N, -CW / 2); c1b = add(m0, N, CW / 2); c2t = add(c1t, U, CUH); c2b = add(c1b, U, CUH);
      d += 'L' + f(c1t[0]) + ' ' + f(c1t[1]) + 'L' + f(c2t[0]) + ' ' + f(c2t[1]) + 'L' + f(c2b[0]) + ' ' + f(c2b[1]) + 'L' + f(c1b[0]) + ' ' + f(c1b[1]);
      pts.push(c1t, c2t, c2b, c1b);
    }
    d += 'L' + f(B1[0]) + ' ' + f(B1[1]) + 'L' + f(ua[0]) + ' ' + f(ua[1]);
    var hemR;
    if (o.rib) {
      hemR = P(B / 2, L);
      d += 'Q' + f(C / 2) + ' ' + f(bodyBot - 1.2) + ' ' + f(B / 2 + 0.3) + ' ' + f(bodyBot) + 'L' + f(B / 2) + ' ' + f(bodyBot) + 'L' + f(B / 2) + ' ' + f(L);
    } else {
      hemR = P(B / 2, L);
      d += 'L' + f(hemR[0]) + ' ' + f(hemR[1]);
    }
    pts.push(hemR);
    /* left half, bottom to top (mirror) */
    if (o.rib) {
      d += 'L' + f(-B / 2) + ' ' + f(L) + 'L' + f(-B / 2) + ' ' + f(bodyBot) + 'L' + f(-B / 2 - 0.3) + ' ' + f(bodyBot) +
        'Q' + f(-C / 2) + ' ' + f(bodyBot - 1.2) + ' ' + f(-ua[0]) + ' ' + f(ua[1]);
    } else {
      d += 'L' + f(-hemR[0]) + ' ' + f(hemR[1]) + 'L' + f(-ua[0]) + ' ' + f(ua[1]);
    }
    d += 'L' + f(-B1[0]) + ' ' + f(B1[1]);
    if (CUH > 0) d += 'L' + f(-c1b[0]) + ' ' + f(c1b[1]) + 'L' + f(-c2b[0]) + ' ' + f(c2b[1]) + 'L' + f(-c2t[0]) + ' ' + f(c2t[1]) + 'L' + f(-c1t[0]) + ' ' + f(c1t[1]);
    d += 'L' + f(-T[0]) + ' ' + f(T[1]) + 'L' + f(-sp[0]) + ' ' + f(sp[1]) + 'L' + f(-hps[0]) + ' ' + f(hps[1]);
    if (o.hood || o.stand) {
      d += 'Q0 ' + f(BD * 1.2) + ' ' + f(hps[0]) + ' ' + f(hps[1]) + 'Z';
    } else {
      var yb = BD - CH, cy = 2 * yb - iR[1];
      d += 'L' + f(-iR[0]) + ' ' + f(iR[1]) + 'Q0 ' + f(cy) + ' ' + f(iR[0]) + ' ' + f(iR[1]) + 'Z';
      pts.push(iR, P(0, Math.min(yb, iR[1])));
    }
    var all = pts.slice(), i;
    for (i = 0; i < pts.length; i++) all.push(mir(pts[i]));
    c.shape(d, 'gf', all);

    /* seams and details */
    var ahc = P(sp[0] - 0.55, sp[1] + (ua[1] - sp[1]) * 0.62);
    c.shape('M' + f(sp[0]) + ' ' + f(sp[1]) + 'Q' + f(ahc[0]) + ' ' + f(ahc[1]) + ' ' + f(ua[0]) + ' ' + f(ua[1]) +
      'M' + f(-sp[0]) + ' ' + f(sp[1]) + 'Q' + f(-ahc[0]) + ' ' + f(ahc[1]) + ' ' + f(-ua[0]) + ' ' + f(ua[1]), 'gl');
    if (o.rib) {
      c.line(P(-B / 2, bodyBot), P(B / 2, bodyBot), 'gl');
      var rx; for (rx = -B / 2 + 0.6; rx < B / 2; rx += 0.6) c.line(P(rx, bodyBot + 0.25), P(rx, L - 0.25), 'gr', true);
    } else {
      var hy = L - BH, hx = sideX(ua, hemR, hy);
      c.line(P(-hx, hy), P(hx, hy), 'gs', true);
    }
    if (CUH > 0) {
      c.line(c1t, c1b, 'gl'); c.line(mir(c1t), mir(c1b), 'gl');
    } else {
      var s1 = add(T, U, -SHM), s2 = add(B1, U, -SHM);
      c.line(s1, s2, 'gs', true); c.line(mir(s1), mir(s2), 'gs', true);
    }

    var front = view === 0;
    /* standing collar (track jacket): a band that stands up from the neck seam and closes at center front */
    var ts = P(Math.max(NW / 2 - 0.35, 0.5), -CH), ctY = Math.max(FD - CH, -CH + 0.8), ZL = pos(v.zip_len, 10);
    if (o.stand && front) {
      c.shape('M' + f(hps[0]) + ' 0L' + f(ts[0]) + ' ' + f(ts[1]) + 'Q' + f(ts[0]) + ' ' + f(ctY) + ' 0 ' + f(ctY) + 'Q' + f(-ts[0]) + ' ' + f(ctY) + ' ' + f(-ts[0]) + ' ' + f(ts[1]) +
        'L' + f(-hps[0]) + ' 0Q' + f(-hps[0]) + ' ' + f(FD) + ' 0 ' + f(FD) + 'Q' + f(hps[0]) + ' ' + f(FD) + ' ' + f(hps[0]) + ' 0Z', 'gf', [ts, mir(ts), P(0, FD)]);
      c.shape('M' + f(-ts[0]) + ' ' + f(ts[1]) + 'Q0 ' + f(-CH + 1.1) + ' ' + f(ts[0]) + ' ' + f(ts[1]) + 'Q' + f(ts[0]) + ' ' + f(ctY) + ' 0 ' + f(ctY) + 'Q' + f(-ts[0]) + ' ' + f(ctY) + ' ' + f(-ts[0]) + ' ' + f(ts[1]) + 'Z', 'gi');
    }
    if (o.stand && !front) {
      c.shape('M' + f(-hps[0]) + ' 0L' + f(-ts[0]) + ' ' + f(ts[1]) + 'Q0 ' + f(-CH - 0.5) + ' ' + f(ts[0]) + ' ' + f(ts[1]) + 'L' + f(hps[0]) + ' 0Q0 ' + f(2 * BD) + ' ' + f(-hps[0]) + ' 0Z', 'gf', [ts, mir(ts), P(0, -CH - 0.25)]);
    }
    if (!o.hood && !o.stand) {
      if (front) {
        var fcy = ((FD - CH) - iR[1] * 0.25) / 0.75;
        c.shape('M' + f(-hps[0]) + ' 0C' + f(-hps[0]) + ' ' + f(FD * 4 / 3) + ' ' + f(hps[0]) + ' ' + f(FD * 4 / 3) + ' ' + f(hps[0]) + ' 0', 'gl', [P(0, FD)]);
        c.shape('M' + f(-iR[0]) + ' ' + f(iR[1]) + 'C' + f(-iR[0]) + ' ' + f(fcy) + ' ' + f(iR[0]) + ' ' + f(fcy) + ' ' + f(iR[0]) + ' ' + f(iR[1]), 'gl');
        c.shape('M' + f(-hps[0]) + ' 0Q0 ' + f(2 * BD) + ' ' + f(hps[0]) + ' 0', 'gs', null, true);
      } else {
        c.shape('M' + f(-hps[0]) + ' 0Q0 ' + f(2 * BD) + ' ' + f(hps[0]) + ' 0', 'gl');
      }
    }
    var hh = pos(v.hood_h, 14), hw = pos(v.hood_w, 10.5), pw = pos(v.pocket_w, 14), ph = pos(v.pocket_h, 8.5), tw = pw * 0.64;
    if (o.hood && front) {
      var hx0 = NW / 2 + 0.3, top0 = -hh * 0.98;
      c.shape('M' + f(-hx0) + ' 0.4C' + f(-hw * 0.95) + ' ' + f(-hh * 0.25) + ' ' + f(-hw * 0.72) + ' ' + f(top0) + ' 0 ' + f(top0) +
        'C' + f(hw * 0.72) + ' ' + f(top0) + ' ' + f(hw * 0.95) + ' ' + f(-hh * 0.25) + ' ' + f(hx0) + ' 0.4' +
        'Q' + f(hx0 * 0.5) + ' ' + f(FD + 1.6) + ' 0 ' + f(FD + 1.2) + 'Q' + f(-hx0 * 0.5) + ' ' + f(FD + 1.6) + ' ' + f(-hx0) + ' 0.4Z',
        'gf', [P(-hw * 0.86, top0), P(hw * 0.86, top0), P(0, FD + 1.4)]);
      var ix = NW / 2 - 0.5, it = -hh * 0.76;
      c.shape('M' + f(-ix) + ' 0.3C' + f(-hw * 0.58) + ' ' + f(-hh * 0.3) + ' ' + f(-hw * 0.44) + ' ' + f(it) + ' 0 ' + f(it) +
        'C' + f(hw * 0.44) + ' ' + f(it) + ' ' + f(hw * 0.58) + ' ' + f(-hh * 0.3) + ' ' + f(ix) + ' 0.3' +
        'L' + f(-0.7) + ' ' + f(FD + 0.7) + 'L0 ' + f(FD + 0.25) + 'L0.7 ' + f(FD + 0.7) + 'Z', 'gi');
      c.line(P(-1.1, FD + 0.3), P(-1.3, FD + 6), 'gl'); c.line(P(1.1, FD + 0.3), P(1.3, FD + 6), 'gl');
    }
    if (o.hood && !front) {
      var bx = NW / 2 + 0.4;
      c.shape('M' + f(-bx) + ' 0.1C' + f(-hw * 0.85) + ' ' + f(hh * 0.15) + ' ' + f(-hw * 0.5) + ' ' + f(hh * 0.78) + ' 0 ' + f(hh * 0.8) +
        'C' + f(hw * 0.5) + ' ' + f(hh * 0.78) + ' ' + f(hw * 0.85) + ' ' + f(hh * 0.15) + ' ' + f(bx) + ' 0.1Q0 -1.3 ' + f(-bx) + ' 0.1Z',
        'gf', [P(0, -0.7), P(0, hh * 0.8)]);
      c.line(P(0, -0.5), P(0, hh * 0.8), 'gl');
    }
    if (o.pocket && front) {
      var pb = bodyBot;
      c.poly([P(-tw / 2, pb - ph), P(tw / 2, pb - ph), P(pw / 2, pb - ph * 0.45), P(pw / 2, pb), P(-pw / 2, pb), P(-pw / 2, pb - ph * 0.45)], 'gl', true);
    }
    var zTop = o.stand ? ctY : FD + 0.6, zEnd = o.qzip ? Math.min(zTop + ZL, bodyBot - 1) : L;
    if ((o.zip || o.qzip) && front) {
      c.line(P(-0.25, zTop), P(-0.25, zEnd), 'gl'); c.line(P(0.25, zTop), P(0.25, zEnd), 'gl');
      if (o.qzip) c.line(P(-0.25, zEnd), P(0.25, zEnd), 'gl');
      c.poly([P(-0.22, zTop + 0.5), P(0.22, zTop + 0.5), P(0.22, zTop + 1.5), P(-0.22, zTop + 1.5)], 'gi', true);
    }
    if (o.welt && front) {
      var wy = bodyBot - 2.5;
      c.line(P(C * 0.2, wy - 6), P(C * 0.29, wy), 'gl'); c.line(P(-C * 0.2, wy - 6), P(-C * 0.29, wy), 'gl');
      c.line(P(C * 0.2 + 0.45, wy - 6), P(C * 0.29 + 0.45, wy), 'gs', true); c.line(P(-C * 0.2 - 0.45, wy - 6), P(-C * 0.29 - 0.45, wy), 'gs', true);
    }

    c.artOrigin = [0, front ? (o.hood ? FD + 1.2 : FD) : (o.hood ? hh * 0.8 : BD)];
    c.dimsFn = function () {
      var u = c.u;
      if (front) {
        c.dim('body_length', P(-hps[0], 0), P(-hps[0], L), 0);
        var yc = ua[1] + 1, xc = o.rib ? C / 2 : sideX(ua, hemR, yc);
        c.dim('chest', P(-xc, yc), P(xc, yc), 0);
        if (o.rib) { c.dim('bottom', P(-B / 2, bodyBot + RH / 2), P(B / 2, bodyBot + RH / 2), 0); c.dim('hem_rib_h', P(B / 2, bodyBot), P(B / 2, L), -u * 1.3, -1); }
        else { var yy = L - BH - u * 1.6; c.dim('bottom', P(-sideX(ua, hemR, yy), yy), P(sideX(ua, hemR, yy), yy), 0); c.dim('bottom_hem', P(hemR[0], L - BH), P(hemR[0], L), -u * 1.3, -1); }
        c.dim('sleeve', sp, CUH > 0 ? add(T, U, CUH) : T, -u * 1.5);
        if (CUH > 0) { c.dim('cuff_w', c2t, c2b, -u * 1.4); c.dim('cuff_h', mir(c2t), mir(c1t), -u * 1.4, -1); }
        else if (o.long) { c.dim('sleeve_open', T, B1, -u * 1.4); }
        else { c.dim('sleeve_open', T, B1, -u * 1.4); c.dim('sleeve_hem', mir(T), mir(add(T, U, -SHM)), -u * 1.3, -1); }
        if (o.long) { var tb = Math.min(SL * 0.3, dy * 0.55 + 1.5), ba = add(sp, U, tb); c.dim('bicep', mir(ba), mir(add(ba, N, BI)), 0); }
        c.dim('armhole', mir(sp), mir(ua), 0);
        if (o.stand) { c.dim('front_drop', P(-NW * 0.28, 0), P(-NW * 0.28, FD), 0, -1); c.dim('zip_len', P(0.25, zTop), P(0.25, zEnd), -u * 2.4); }
        else c.dim('front_drop', P(0, 0), P(0, FD), 0, 1);
        if (o.pocket) { c.dim('pocket_w', P(-pw / 2, bodyBot - u * 1.2), P(pw / 2, bodyBot - u * 1.2), 0); c.dim('pocket_h', P(0, bodyBot - ph), P(0, bodyBot), 0); }
        if (o.hood) { c.dim('hood_h', P(hw * 0.86, 0), P(hw * 0.86, -hh * 0.98), u * 1.6); c.dim('hood_w', P(-hw * 0.8, -hh * 0.5), P(hw * 0.8, -hh * 0.5), 0); }
      } else {
        c.dim('shoulder', mir(sp), sp, 0);
        c.dim('neck_width', mir(hps), hps, -u * 2.2);
        if (o.stand) { c.dim('back_drop', P(0, 0), P(0, BD), 0, 1); c.dim('collar_h', P(NW * 0.2, -CH), P(NW * 0.2, 0), 0, -1); }
        else if (!o.hood) { c.dim('back_drop', P(0, 0), P(0, BD), 0, 1); c.dim('collar_h', P(NW * 0.2, BD - CH), P(NW * 0.2, BD), 0, -1); }
        c.dim('shoulder_drop', P(sp[0], 0), sp, -u * 1.6, -1);
        if (c.codes.sleeve_cb) {
          var end = CUH > 0 ? add(T, U, CUH) : T;
          c.shape('M0 ' + f(BD) + 'L' + f(sp[0]) + ' ' + f(sp[1]), 'dlp', null, true);
          c.dim('sleeve_cb', sp, end, 0);
        }
      }
    };
  }

  /* ---------------- pants and shorts ---------------- */
  function bottoms(c, v, o, view) {
    var W = pos(v.waist, 16), H = pos(v.hip, W + 6.5), FR = pos(v.front_rise, 12.5), BR = pos(v.back_rise, FR + 3.5),
      TH = pos(v.thigh, 13), IN = pos(v.inseam, o.shorts ? 7 : 29), OUT = pos(v.outseam, FR + IN - 1),
      WB = pos(v.waistband_h, 2), LO = pos(v.leg_open, o.shorts ? 12 : 4.75),
      CU = o.shorts ? 0 : (typeof v.cuff_h === 'number' ? v.cuff_h : 2.5), KN = pos(v.knee, (TH + LO) / 2),
      HM = pos(v.hem_h, 1);
    if (o.openLeg) CU = 0;
    var cy = OUT - IN; if (cy < FR * 0.75) cy = FR * 0.9;
    var yb = cy + IN, g = o.shorts ? 0.5 : 2.5;
    var legBot = yb - CU, LOw = CU > 0 ? Math.max(LO * 1.35, LO + 1.2) : LO;
    var hy = WB + (cy - WB) * 0.6;
    var innerX = function (y) { return g * (y - cy) / (legBot - cy); };
    var outer = [P(W / 2, 0), P(W / 2 + 0.2, WB), P(H / 2, hy), P(innerX(cy + 1) + TH, cy + 1)];
    if (!o.shorts) outer.push(P(innerX(cy + IN / 2) + KN, cy + IN / 2));
    outer.push(P(g + LOw, legBot));
    var d = 'M' + f(-W / 2) + ' 0L' + f(W / 2) + ' 0' + spline(outer), pts = outer.slice(), i;
    var cl = g + (LOw - LO) / 2, cr = cl + LO;
    if (CU > 0) { d += 'L' + f(cr) + ' ' + f(legBot) + 'L' + f(cr) + ' ' + f(yb) + 'L' + f(cl) + ' ' + f(yb) + 'L' + f(cl) + ' ' + f(legBot); pts.push(P(cr, yb)); }
    d += 'L' + f(g) + ' ' + f(legBot) + 'L0 ' + f(cy) + 'L' + f(-g) + ' ' + f(legBot);
    if (CU > 0) d += 'L' + f(-cl) + ' ' + f(legBot) + 'L' + f(-cl) + ' ' + f(yb) + 'L' + f(-cr) + ' ' + f(yb) + 'L' + f(-cr) + ' ' + f(legBot);
    var rev = outer.slice().reverse().map(mir);
    d += 'L' + f(rev[0][0]) + ' ' + f(rev[0][1]) + spline(rev) + 'Z';
    var all = pts.slice(); for (i = 0; i < pts.length; i++) all.push(mir(pts[i]));
    all.push(P(0, yb));
    c.shape(d, 'gf', all);
    c.line(P(-W / 2 - 0.2, WB), P(W / 2 + 0.2, WB), 'gl');
    c.line(P(-W / 2, WB / 3), P(W / 2, WB / 3), 'gs', true); c.line(P(-W / 2, WB * 2 / 3), P(W / 2, WB * 2 / 3), 'gs', true);
    c.line(P(0, WB), P(0, cy), 'gl');
    if (o.stripe) { /* side stripe: follows the outside of the leg, a little way in */
      var sw = Math.min(1.3, LOw * 0.3), st = outer.slice(1).map(function (q) { return P(q[0] - sw, q[1]); }), stm = st.map(mir);
      c.shape('M' + f(st[0][0]) + ' ' + f(st[0][1]) + spline(st), 'gl'); c.shape('M' + f(stm[0][0]) + ' ' + f(stm[0][1]) + spline(stm), 'gl');
    }
    if (CU > 0) { c.line(P(cl, legBot), P(cr, legBot), 'gl'); c.line(P(-cl, legBot), P(-cr, legBot), 'gl'); }
    else { c.line(P(g + 0.05, yb - HM), P(g + LOw - 0.05, yb - HM), 'gs', true); c.line(P(-g - 0.05, yb - HM), P(-g - LOw + 0.05, yb - HM), 'gs', true); }
    if (view === 0) {
      c.line(P(-0.7, WB * 0.5), P(-1, WB + 4.5), 'gl'); c.line(P(0.7, WB * 0.5), P(1, WB + 4.5), 'gl');
      var py = Math.min(hy, WB + 6.5);
      c.line(P(W / 2 * 0.6, WB), P(H / 2 - 0.35, py), 'gl'); c.line(P(-W / 2 * 0.6, WB), P(-H / 2 + 0.35, py), 'gl');
    } else {
      c.poly([P(W * 0.1, WB + 2.5), P(W * 0.1 + 5.5, WB + 2.5), P(W * 0.1 + 5.5, WB + 8), P(W * 0.1 + 2.75, WB + 8.8), P(W * 0.1, WB + 8)], 'gl', true);
    }
    c.artOrigin = [o.shorts ? H / 4 + 0.5 : innerX(cy + 1) + TH / 2, cy + 1];
    c.dimsFn = function () {
      var u = c.u, far = Math.max(H / 2, g + LOw) + u * 1.2;
      c.dim('waist', P(-W / 2, 0), P(W / 2, 0), -u * 1.5);
      c.dim('hip', P(-H / 2, hy), P(H / 2, hy), 0);
      c.dim(view === 0 ? 'front_rise' : 'back_rise', P(0, 0), P(0, cy), 0);
      var ty = cy + 1; c.dim('thigh', P(innerX(ty), ty), P(innerX(ty) + TH, ty), 0);
      if (!o.shorts) { var ky = cy + IN / 2; c.dim('knee', P(innerX(ky), ky), P(innerX(ky) + KN, ky), 0); }
      c.dim('leg_open', P(CU > 0 ? cl : g, yb), P(CU > 0 ? cr : g + LOw, yb), u * 1.5);
      c.dim('inseam', P(0, cy), P(-g, legBot), 0);
      c.dim('outseam', P(far, 0), P(far, yb), -u * 0.9);
      c.dim('waistband_h', P(-W / 2, 0), P(-W / 2, WB), u * 1.3, 1);
      if (CU > 0) c.dim('cuff_h', P(-cr, legBot), P(-cr, yb), u * 1.3, 1);
      else c.dim('hem_h', P(-g - LOw, yb - HM), P(-g - LOw, yb), u * 1.3, 1);
    };
  }

  /* ---------------- cap ---------------- */
  function cap(c, v, o, view) {
    var circ = (pos(v.circ_min, 21.625) + pos(v.circ_max, 23.625)) / 2, CHt = pos(v.crown_height, 3.75),
      VL = pos(v.visor_length, 2.875), VW = pos(v.visor_width, 7.25), st = o.structured !== false;
    if (view === 0) {
      var a = circ / Math.PI * 1.06;
      c.shape('M0 0C0 ' + f(-CHt * 0.75) + ' ' + f(a * 0.18) + ' ' + f(-CHt) + ' ' + f(a * 0.5) + ' ' + f(-CHt) +
        'C' + f(a * 0.8) + ' ' + f(-CHt) + ' ' + f(a * (st ? 1 : 0.97)) + ' ' + f(-CHt * (st ? 0.62 : 0.5)) + ' ' + f(a) + ' 0Z',
        'gf', [P(0, 0), P(a, 0), P(a * 0.5, -CHt)]);
      if (o.flatVisor) c.poly([P(a - 0.15, -0.05), P(a + VL, 0.18), P(a + VL, 0.38), P(a - 0.3, 0.2)], 'gf', true);
      else c.shape('M' + f(a - 0.15) + ' -0.05Q' + f(a + VL * 0.6) + ' 0 ' + f(a + VL * 0.95) + ' 0.75L' + f(a + VL * 0.9) + ' 0.95Q' + f(a + VL * 0.5) + ' 0.35 ' + f(a - 0.3) + ' 0.2Z', 'gf', [P(a + VL, 0.95)]);
      c.poly([P(a * 0.5 - 0.3, -CHt - 0.2), P(a * 0.5 + 0.3, -CHt - 0.2), P(a * 0.5 + 0.3, -CHt), P(a * 0.5 - 0.3, -CHt)], 'gf', true);
      c.shape('M' + f(a * 0.5) + ' ' + f(-CHt) + 'Q' + f(a * 0.68) + ' ' + f(-CHt * 0.6) + ' ' + f(a * 0.62) + ' 0M' + f(a * 0.5) + ' ' + f(-CHt) + 'Q' + f(a * 0.22) + ' ' + f(-CHt * 0.6) + ' ' + f(a * 0.24) + ' 0', 'gl');
      c.circle(P(a * 0.4, -CHt * 0.62), 0.12, 'gl'); c.circle(P(a * 0.8, -CHt * 0.5), 0.12, 'gl');
      if (!o.fitted) { c.shape('M0.35 0Q0.5 -1.5 1.5 -1.55Q2.5 -1.5 2.7 0', 'gl'); c.line(P(0.4, -0.4), P(2.65, -0.4), 'gl'); }
      if (o.mesh) { var mx; for (mx = 0.5; mx < a * 0.55; mx += 0.45) c.line(P(mx, -0.1), P(mx + 0.3, -CHt * 0.55), 'gr', true); }
      c.artOrigin = [a * 0.82, -CHt * 0.85];
      c.dimsFn = function () {
        var u = c.u;
        c.dim('crown_height', P(a, 0), P(a, -CHt), VL + u * 1.6);
        c.dim('visor_length', P(a, 0), P(a + VL, 0), u * 2.6);
        c.dim('circ_min', P(0, 0), P(a, 0), u * 4.6);
      };
    } else {
      var w = circ / Math.PI * 0.94;
      c.shape('M' + f(-w / 2) + ' 0C' + f(-w / 2) + ' ' + f(-CHt * 0.95) + ' ' + f(-w * 0.28) + ' ' + f(-CHt) + ' 0 ' + f(-CHt) +
        'C' + f(w * 0.28) + ' ' + f(-CHt) + ' ' + f(w / 2) + ' ' + f(-CHt * 0.95) + ' ' + f(w / 2) + ' 0Z', 'gf', [P(-w / 2, 0), P(w / 2, 0), P(0, -CHt)]);
      var dip = o.flatVisor ? 0.45 : VL * 0.75;
      c.shape('M' + f(-VW / 2) + ' -0.05Q0 ' + f(dip * 2) + ' ' + f(VW / 2) + ' -0.05Q0 0.5 ' + f(-VW / 2) + ' -0.05Z', 'gf', [P(-VW / 2, 0), P(VW / 2, 0), P(0, dip)]);
      c.poly([P(-0.3, -CHt - 0.2), P(0.3, -CHt - 0.2), P(0.3, -CHt), P(-0.3, -CHt)], 'gf', true);
      c.line(P(0, -CHt), P(0, 0), 'gl');
      c.shape('M0 ' + f(-CHt) + 'Q' + f(w * 0.42) + ' ' + f(-CHt * 0.7) + ' ' + f(w * 0.36) + ' 0M0 ' + f(-CHt) + 'Q' + f(-w * 0.42) + ' ' + f(-CHt * 0.7) + ' ' + f(-w * 0.36) + ' 0', 'gl');
      c.circle(P(w * 0.17, -CHt * 0.62), 0.12, 'gl'); c.circle(P(-w * 0.17, -CHt * 0.62), 0.12, 'gl');
      c.artOrigin = [0, -CHt * 0.82];
      c.dimsFn = function () {
        var u = c.u;
        c.dim('visor_width', P(-VW / 2, 0), P(VW / 2, 0), dip + u * 1.8);
        c.dim('crown_height', P(w / 2, 0), P(w / 2, -CHt), u * 1.8);
      };
    }
  }

  /* ---------------- beanie (laid flat, cuff unfolded) and bandana ---------------- */
  function beanie(c, v) {
    var BW = pos(v.beanie_width, 8.5), BL = pos(v.beanie_length, 12), CU = (typeof v.cuff_h === 'number') ? v.cuff_h : 3;
    var sh = BL - BW * 0.45;
    c.shape('M' + f(-BW / 2) + ' 0L' + f(-BW / 2) + ' ' + f(-sh) + 'C' + f(-BW / 2) + ' ' + f(-BL * 0.98) + ' ' + f(-BW * 0.2) + ' ' + f(-BL) + ' 0 ' + f(-BL) +
      'C' + f(BW * 0.2) + ' ' + f(-BL) + ' ' + f(BW / 2) + ' ' + f(-BL * 0.98) + ' ' + f(BW / 2) + ' ' + f(-sh) + 'L' + f(BW / 2) + ' 0Z',
      'gf', [P(-BW / 2, 0), P(BW / 2, 0), P(0, -BL)]);
    var x; for (x = -BW / 2 + 0.5; x < BW / 2; x += 0.5) c.line(P(x, -0.2), P(x, -sh), 'gr', true);
    if (CU > 0) c.line(P(-BW / 2, -CU), P(BW / 2, -CU), 'gs', true);
    c.artOrigin = [0, -BL * 0.6];
    c.dimsFn = function () {
      var u = c.u;
      c.dim('beanie_width', P(-BW / 2, -BL * 0.5), P(BW / 2, -BL * 0.5), 0);
      c.dim('beanie_length', P(BW / 2, 0), P(BW / 2, -BL), u * 1.8);
      if (CU > 0) c.dim('cuff_h', P(-BW / 2, 0), P(-BW / 2, -CU), -u * 1.6, -1);
    };
  }
  function bandana(c, v) {
    var W = pos(v.width, 22), H = pos(v.height, 22), HM = pos(v.hem, 0.25);
    c.poly([P(-W / 2, 0), P(W / 2, 0), P(W / 2, H), P(-W / 2, H)], 'gf', true);
    c.poly([P(-W / 2 + HM, HM), P(W / 2 - HM, HM), P(W / 2 - HM, H - HM), P(-W / 2 + HM, H - HM)], 'gs', true, true);
    c.artOrigin = [0, 0];
    c.dimsFn = function () {
      var u = c.u;
      c.dim('width', P(-W / 2, H), P(W / 2, H), u * 1.8);
      c.dim('height', P(W / 2, 0), P(W / 2, H), -u * 1.8);
      c.dim('hem', P(-W / 2, H * 0.3), P(-W / 2 + HM, H * 0.3), 0, 1);
    };
  }

  var TOPS = {
    tee: { long: false }, longsleeve: { long: true },
    hoodie: { long: true, rib: true, hood: true, pocket: true },
    ziphoodie: { long: true, rib: true, hood: true, pocket: true, zip: true },
    crewneck: { long: true, rib: true },
    trackjacket: { long: true, rib: true, stand: true }
  };

  /* codes: which letter each measurement carries (only rows switched on) */
  TP.codesFor = function (pack) {
    var o = {}, n = 0, i;
    for (i = 0; i < pack.poms.length; i++) if (pack.poms[i].on) { o[pack.poms[i].k] = TP.code(n); n++; }
    return o;
  };

  /* Draw one view. opt: { hi: key to light up, box: [x,y,w,h] and u to reuse a frame, dims: false to hide } */
  TP.sketch = function (pack, size, view, opt) {
    opt = opt || {};
    var g = pack.garment, v = TP.valsFor(pack, size), c = new Ctx(opt.dims === false ? {} : TP.codesFor(pack), opt.hi), o, k;
    if (TOPS[g]) {
      o = {}; for (k in TOPS[g]) o[k] = TOPS[g][k];
      if (g === 'trackjacket') { if (pack.opts && pack.opts.quarterZip) o.qzip = true; else { o.zip = true; o.welt = true; } }
      top(c, v, o, view);
    }
    else if (g === 'pants' || g === 'trackpants') bottoms(c, v, { openLeg: !!(pack.opts && pack.opts.openLeg), stripe: g === 'trackpants' && !!(pack.opts && pack.opts.stripe) }, view);
    else if (g === 'shorts') bottoms(c, v, { shorts: true }, view);
    else if (g === 'cap') cap(c, v, pack.opts || {}, view);
    else if (g === 'beanie') beanie(c, v);
    else if (g === 'bandana') bandana(c, v);
    else return null;
    var gw = c.x1 - c.x0, gh = c.y1 - c.y0;
    c.u = opt.u || Math.max(gw, gh) / 34;
    if (c.dimsFn) c.dimsFn();
    var i;
    for (i = 0; i < pack.art.length; i++) {
      if ((pack.art[i].view === 'v1' ? 1 : 0) === view) c.artBox(pack.art[i], pack.units);
    }
    var pad = c.u * 1.2, box = opt.box || [c.x0 - pad, c.y0 - pad, (c.x1 - c.x0) + pad * 2, (c.y1 - c.y0) + pad * 2];
    var u = c.u;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" class="flat" viewBox="' + f(box[0]) + ' ' + f(box[1]) + ' ' + f(box[2]) + ' ' + f(box[3]) +
      '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Flat sketch drawn to scale">' +
      '<g class="gm" stroke-width="' + f(u * 0.11) + '">' + c.main.join('') + '</g>' +
      '<g class="gt" stroke-width="' + f(u * 0.06) + '" stroke-dasharray="' + f(u * 0.32) + ' ' + f(u * 0.24) + '">' + c.thin.join('') + '</g>' +
      '<g class="ga" stroke-width="' + f(u * 0.08) + '" stroke-dasharray="' + f(u * 0.5) + ' ' + f(u * 0.3) + '">' + c.art.join('') + '</g>' +
      '<g class="gd" stroke-width="' + f(u * 0.07) + '">' + c.dims.join('') + '</g></svg>';
    return { svg: svg, box: box, u: u };
  };
})();
