/* V4.0 — Activité : moteur de carte léger (tuiles OpenStreetMap / CARTO), traces GPS, GPX, statistiques.
 * Aucune dépendance. Les fonctions de calcul (Track*) fonctionnent aussi dans Node (tests).
 */

/* =====================================================================
 * CALCULS SUR LES TRACES
 * Un point = [lat, lon, ele|null, t (ms epoch)|null]
 * ===================================================================== */
const Track = {
  R: 6371008.8,
  dist(a, b) {
    const toR = Math.PI / 180;
    const dLat = (b[0] - a[0]) * toR, dLon = (b[1] - a[1]) * toR;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLon / 2) ** 2;
    return 2 * Track.R * Math.asin(Math.min(1, Math.sqrt(s)));
  },
  cumul(pts) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Track.dist(pts[i - 1], pts[i])); return c; },
  /* Altitude lissée (moyenne glissante) puis dénivelé avec seuil anti-bruit de 3 m */
  elevation(pts) {
    const raw = pts.map(p => (p[2] == null || isNaN(p[2]) ? null : +p[2]));
    if (raw.filter(v => v != null).length < 2) return { smooth: raw, gain: null, loss: null, min: null, max: null };
    let last = raw.find(v => v != null); const filled = raw.map(v => { if (v != null) last = v; return last; });
    const k = 4; const smooth = filled.map((v, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - k); j <= Math.min(filled.length - 1, i + k); j++) { s += filled[j]; n++; } return s / n; });
    let gain = 0, loss = 0, ref = smooth[0];
    smooth.forEach(v => { if (v - ref >= 3) { gain += v - ref; ref = v; } else if (ref - v >= 3) { loss += ref - v; ref = v; } });
    return { smooth, gain, loss, min: Math.min(...smooth), max: Math.max(...smooth) };
  },
  /* Temps en mouvement : on ignore les pauses (> 20 s pour < 5 m) et les trous (écran verrouillé) */
  timing(pts, cum) {
    const t0 = pts[0] && pts[0][3], t1 = pts.length && pts[pts.length - 1][3];
    if (!t0 || !t1) return { total: null, moving: null, gaps: 0 };
    let moving = 0, gaps = 0;
    for (let i = 1; i < pts.length; i++) {
      const dt = (pts[i][3] - pts[i - 1][3]) / 1000; const dd = cum[i] - cum[i - 1];
      if (dt <= 0) continue;
      if (dt > 120 && dd / dt < 0.3) { gaps++; continue; }
      if (dd / dt < 0.25 && dt > 20) continue;
      moving += dt;
    }
    return { total: (t1 - t0) / 1000, moving, gaps };
  },
  /* Temps de passage au km (interpolés) */
  splits(pts, cum) {
    const out = []; if (!pts.length || !pts[0][3]) return out;
    let km = 1, prevT = pts[0][3], prevE = null;
    const el = Track.elevation(pts).smooth; prevE = el[0];
    for (let i = 1; i < pts.length; i++) {
      while (cum[i] >= km * 1000) {
        const f = (km * 1000 - cum[i - 1]) / Math.max(0.001, cum[i] - cum[i - 1]);
        const t = pts[i - 1][3] + f * (pts[i][3] - pts[i - 1][3]);
        const e = el[i - 1] != null && el[i] != null ? el[i - 1] + f * (el[i] - el[i - 1]) : null;
        out.push({ km, sec: (t - prevT) / 1000, dEle: e != null && prevE != null ? e - prevE : null });
        prevT = t; prevE = e; km++;
      }
    }
    const rest = cum[cum.length - 1] - (km - 1) * 1000;
    if (rest > 50 && pts[pts.length - 1][3]) out.push({ km: (km - 1) + rest / 1000, sec: (pts[pts.length - 1][3] - prevT) / 1000, partial: true, dEle: null });
    return out;
  },
  /* Calories de marche (équation ACSM) : brutes et nettes (en plus du repos) */
  kcal(distM, sec, gainM, kg) {
    if (!sec || !distM) return { gross: null, net: null };
    const vMin = distM / (sec / 60);           // m/min
    const grade = gainM ? gainM / distM : 0;   // pente moyenne en montée
    const vo2 = 0.1 * vMin + 1.8 * vMin * grade + 3.5; // ml/kg/min
    const min = sec / 60;
    const gross = vo2 * kg / 1000 * 5 * min;
    const net = (vo2 - 3.5) * kg / 1000 * 5 * min;
    return { gross: Math.round(gross), net: Math.round(net) };
  },
  summary(pts, kg) {
    const cum = Track.cumul(pts); const dist = cum[cum.length - 1] || 0;
    const el = Track.elevation(pts); const tm = Track.timing(pts, cum);
    const sec = tm.moving || tm.total;
    const lats = pts.map(p => p[0]), lons = pts.map(p => p[1]);
    return {
      dist: Math.round(dist), total: tm.total ? Math.round(tm.total) : null, moving: tm.moving ? Math.round(tm.moving) : null, gaps: tm.gaps,
      gain: el.gain != null ? Math.round(el.gain) : null, loss: el.loss != null ? Math.round(el.loss) : null, eleMin: el.min, eleMax: el.max,
      kcal: Track.kcal(dist, sec, el.gain || 0, kg),
      pace: sec && dist > 50 ? sec / (dist / 1000) : null, // s/km
      bbox: pts.length ? [Math.min(...lats), Math.min(...lons), Math.max(...lats), Math.max(...lons)] : null,
      n: pts.length, start: pts[0] && pts[0][3] ? pts[0][3] : null
    };
  },
  /* Simplification Douglas-Peucker (tolérance en mètres), conserve le 1er et le dernier point */
  simplify(pts, tol) {
    if (pts.length < 3) return pts.slice();
    tol = tol || 2.5;
    const lat0 = pts[0][0] * Math.PI / 180;
    const xy = pts.map(p => [p[1] * Math.cos(lat0) * 111320, p[0] * 110540]);
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop(); let best = -1, bd = 0;
      const [ax, ay] = xy[a], [bx, by] = xy[b]; const L = Math.hypot(bx - ax, by - ay) || 1e-9;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - xy[i][1]) - (ax - xy[i][0]) * (by - ay)) / L; if (d > bd) { bd = d; best = i; } }
      if (bd > tol && best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
    }
    // garde au moins un point tous les 25 m (profil d'altitude, temps de passage)
    const cum = Track.cumul(pts); let lastK = 0;
    for (let i = 1; i < pts.length; i++) { if (keep[i]) { lastK = i; continue; } if (cum[i] - cum[lastK] >= 25) { keep[i] = 1; lastK = i; } }
    return pts.filter((p, i) => keep[i]);
  },
  round(pts) { return pts.map(p => [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6, p[2] == null ? null : Math.round(p[2] * 10) / 10, p[3] == null ? null : Math.round(p[3])]); },
  /* ---------- GPX ---------- */
  parseGPX(text) {
    const num = v => (v == null || v === '' ? null : parseFloat(v));
    const pts = []; let name = '';
    const nameM = /<trk>[\s\S]*?<name>([\s\S]*?)<\/name>/i.exec(text) || /<metadata>[\s\S]*?<name>([\s\S]*?)<\/name>/i.exec(text) || /<name>([\s\S]*?)<\/name>/i.exec(text);
    if (nameM) name = nameM[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').trim();
    const re = /<(trkpt|rtept)\b([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/gi; let m;
    while ((m = re.exec(text))) {
      const attrs = m[2]; const inner = m[4] || '';
      const la = /lat\s*=\s*["']([-\d.eE+]+)["']/.exec(attrs), lo = /lon\s*=\s*["']([-\d.eE+]+)["']/.exec(attrs);
      if (!la || !lo) continue;
      const ele = /<ele>\s*([-\d.eE+]+)\s*<\/ele>/i.exec(inner); const tm = /<time>\s*([^<]+?)\s*<\/time>/i.exec(inner);
      const t = tm ? Date.parse(tm[1]) : NaN;
      pts.push([num(la[1]), num(lo[1]), ele ? num(ele[1]) : null, isNaN(t) ? null : t]);
    }
    return { name, pts: pts.filter(p => isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180) };
  },
  toGPX(name, pts) {
    const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Ma seche" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>' + x(name) + '</name></metadata>\n<trk><name>' + x(name) + '</name><type>walking</type><trkseg>\n' +
      pts.map(p => '<trkpt lat="' + p[0].toFixed(6) + '" lon="' + p[1].toFixed(6) + '">' + (p[2] != null ? '<ele>' + p[2].toFixed(1) + '</ele>' : '') + (p[3] ? '<time>' + new Date(p[3]).toISOString() + '</time>' : '') + '</trkpt>').join('\n') +
      '\n</trkseg></trk>\n</gpx>\n';
  },
  /* Profil d'altitude (SVG) */
  profileSVG(pts, w, h) {
    const cum = Track.cumul(pts); const el = Track.elevation(pts).smooth; const dist = cum[cum.length - 1] || 1;
    if (el.filter(v => v != null).length < 2) return '';
    const lo = Math.min(...el), hi = Math.max(...el); const span = Math.max(10, hi - lo);
    const step = Math.max(1, Math.floor(pts.length / 300));
    const P = []; for (let i = 0; i < pts.length; i += step) P.push([cum[i] / dist * w, h - 18 - (el[i] - lo) / span * (h - 30)]);
    P.push([w, h - 18 - (el[el.length - 1] - lo) / span * (h - 30)]);
    const line = P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    const kmTicks = []; for (let k = 1; k * 1000 < dist; k += dist > 12000 ? 5 : dist > 4000 ? 2 : 1) kmTicks.push(k);
    return '<svg class="eleprof" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><path d="' + line + 'L' + w + ' ' + (h - 18) + 'L0 ' + (h - 18) + 'Z" class="ep-fill"/><path d="' + line + '" class="ep-line"/>' +
      kmTicks.map(k => '<text x="' + (k * 1000 / dist * w).toFixed(1) + '" y="' + (h - 4) + '" class="ep-t">' + k + ' km</text>').join('') +
      '<text x="4" y="12" class="ep-t">' + Math.round(hi) + ' m</text><text x="4" y="' + (h - 22) + '" class="ep-t">' + Math.round(lo) + ' m</text></svg>';
  },
  /* Vignette (SVG, sans fond de carte) */
  thumbSVG(pts, w, h) {
    if (pts.length < 2) return '';
    const lat0 = pts[0][0] * Math.PI / 180;
    const xy = pts.map(p => [p[1] * Math.cos(lat0), -p[0]]);
    const xs = xy.map(p => p[0]), ys = xy.map(p => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), sx = Math.max(...xs) - x0 || 1e-6, sy = Math.max(...ys) - y0 || 1e-6;
    const s = Math.min((w - 8) / sx, (h - 8) / sy); const ox = (w - sx * s) / 2, oy = (h - sy * s) / 2;
    const step = Math.max(1, Math.floor(pts.length / 120)); const P = [];
    for (let i = 0; i < xy.length; i += step) P.push(xy[i]); P.push(xy[xy.length - 1]);
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" class="tthumb"><polyline points="' + P.map(p => ((p[0] - x0) * s + ox).toFixed(1) + ',' + ((p[1] - y0) * s + oy).toFixed(1)).join(' ') + '"/></svg>';
  }
};

/* Stockage des traces (IndexedDB, même base que les photos) */
const TrackDB = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const rq = indexedDB.open('ma-seche-tracks', 1);
      rq.onupgradeneeded = () => { rq.result.createObjectStore('tracks'); };
      rq.onsuccess = () => { this._db = rq.result; res(this._db); };
      rq.onerror = () => rej(rq.error);
    });
  },
  async put(id, pts) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('tracks', 'readwrite'); tx.objectStore('tracks').put(pts, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
  async get(id) { const db = await this.open(); return new Promise((res, rej) => { const rq = db.transaction('tracks').objectStore('tracks').get(id); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => rej(rq.error); }); },
  async del(id) { const db = await this.open(); return new Promise(res => { const tx = db.transaction('tracks', 'readwrite'); tx.objectStore('tracks').delete(id); tx.oncomplete = res; }); },
  async keys() { const db = await this.open(); return new Promise(res => { const rq = db.transaction('tracks').objectStore('tracks').getAllKeys(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => res([]); }); },
  async clear() { const db = await this.open(); return new Promise(res => { const tx = db.transaction('tracks', 'readwrite'); tx.objectStore('tracks').clear(); tx.oncomplete = res; }); }
};

/* =====================================================================
 * MOTEUR DE CARTE (canvas) : tuiles raster, glisser, pincer, double-tap
 * ===================================================================== */
const MAP_TILES = {
  light: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', bg: '#eef0ea', grid: 'rgba(0,0,0,.06)' },
  dark: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', bg: '#1d1f22', grid: 'rgba(255,255,255,.06)' }
};
const TILE_CACHE = new Map(); // url → Image (en mémoire)
function MiniMap(el, opts) {
  opts = opts || {};
  const self = this;
  this.el = el; this.dark = !!opts.dark; this.lines = []; this.markers = []; this.me = null;
  this.lat = opts.lat != null ? opts.lat : 50.85; this.lon = opts.lon != null ? opts.lon : 4.35; this.zoom = opts.zoom || 13;
  this.minZ = 3; this.maxZ = 19; this.follow = false; this.onUserMove = null;
  const c = document.createElement('canvas'); c.className = 'map-canvas'; el.appendChild(c); this.canvas = c; this.ctx = c.getContext('2d');
  const attr = document.createElement('div'); attr.className = 'map-attr'; attr.textContent = '© OpenStreetMap · © CARTO'; el.appendChild(attr);
  this.resize = () => { const r = el.getBoundingClientRect(); const d = window.devicePixelRatio || 1; self.w = r.width; self.h = r.height; c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); c.style.width = r.width + 'px'; c.style.height = r.height + 'px'; self.dpr = d; self.draw(); };
  // gestes
  const ptrs = new Map(); let last = null, pinch = null, lastTap = 0, moved = false;
  c.style.touchAction = 'none';
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); moved = false; if (ptrs.size === 1) last = { x: e.offsetX, y: e.offsetY }; else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: self.zoom, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; } });
  c.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (ptrs.size === 2 && pinch) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); self.zoomAround(pinch.z + Math.log2(d / pinch.d), (a.x + b.x) / 2, (a.y + b.y) / 2); moved = true; self.userMoved(); return; }
    if (ptrs.size === 1 && last) { const dx = e.offsetX - last.x, dy = e.offsetY - last.y; if (Math.abs(dx) + Math.abs(dy) > 2) moved = true; last = { x: e.offsetX, y: e.offsetY }; self.panBy(-dx, -dy); if (moved) self.userMoved(); }
  });
  const up = e => {
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
    if (ptrs.size === 1) { last = [...ptrs.values()][0]; } else last = null;
    if (!moved && ptrs.size === 0) { const now = Date.now(); if (self.onClick && now - lastTap >= 320) { const c0 = self.world(self.lat, self.lon, self.zoom); const ll = self.unworld(c0[0] + e.offsetX - self.w / 2, c0[1] + e.offsetY - self.h / 2, self.zoom); self.onClick(ll[0], ll[1]); } if (now - lastTap < 320) { self.zoomAround(Math.round(self.zoom) + 1, e.offsetX, e.offsetY); self.userMoved(); lastTap = 0; } else lastTap = now; }
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); self.zoomAround(self.zoom - e.deltaY / 300, e.offsetX, e.offsetY); self.userMoved(); }, { passive: false });
  if (window.ResizeObserver) { this.ro = new ResizeObserver(() => self.resize()); this.ro.observe(el); }
  setTimeout(this.resize, 0);
}
MiniMap.prototype.userMoved = function () { this.follow = false; if (this.onUserMove) this.onUserMove(); };
MiniMap.prototype.world = function (lat, lon, z) {
  const s = 256 * Math.pow(2, z); const la = Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180;
  return [(lon + 180) / 360 * s, (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * s];
};
MiniMap.prototype.unworld = function (x, y, z) {
  const s = 256 * Math.pow(2, z); const lon = x / s * 360 - 180; const n = Math.PI - 2 * Math.PI * y / s;
  return [180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), lon];
};
MiniMap.prototype.toScreen = function (lat, lon) { const c = this.world(this.lat, this.lon, this.zoom); const p = this.world(lat, lon, this.zoom); return [p[0] - c[0] + this.w / 2, p[1] - c[1] + this.h / 2]; };
MiniMap.prototype.panBy = function (dx, dy) { const c = this.world(this.lat, this.lon, this.zoom); const ll = this.unworld(c[0] + dx, c[1] + dy, this.zoom); this.lat = ll[0]; this.lon = ll[1]; this.draw(); };
MiniMap.prototype.zoomAround = function (z, sx, sy) {
  z = Math.max(this.minZ, Math.min(this.maxZ, z));
  const c = this.world(this.lat, this.lon, this.zoom); const px = c[0] + sx - this.w / 2, py = c[1] + sy - this.h / 2;
  const ll = this.unworld(px, py, this.zoom); const p2 = this.world(ll[0], ll[1], z);
  const nc = this.unworld(p2[0] - (sx - this.w / 2), p2[1] - (sy - this.h / 2), z);
  this.lat = nc[0]; this.lon = nc[1]; this.zoom = z; this.draw();
};
MiniMap.prototype.setView = function (lat, lon, z) { this.lat = lat; this.lon = lon; if (z != null) this.zoom = Math.max(this.minZ, Math.min(this.maxZ, z)); this.draw(); };
MiniMap.prototype.fit = function (bbox, pad) {
  if (!bbox || !this.w) { if (bbox) { this.lat = (bbox[0] + bbox[2]) / 2; this.lon = (bbox[1] + bbox[3]) / 2; } return; }
  pad = pad == null ? 36 : pad;
  let z = this.maxZ - 2;
  for (; z > this.minZ; z -= 0.25) { const a = this.world(bbox[0], bbox[1], z), b = this.world(bbox[2], bbox[3], z); if (Math.abs(b[0] - a[0]) <= this.w - 2 * pad && Math.abs(a[1] - b[1]) <= this.h - 2 * pad) break; }
  this.setView((bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2, Math.min(17, z));
};
MiniMap.prototype.setDark = function (d) { this.dark = !!d; this.draw(); };
MiniMap.prototype.tileURL = function (z, x, y) { const n = Math.pow(2, z); x = ((x % n) + n) % n; const t = (this.dark ? MAP_TILES.dark : MAP_TILES.light).url; return t.replace('{s}', 'abcd'[(x + y) % 4]).replace('{z}', z).replace('{x}', x).replace('{y}', y); };
MiniMap.prototype.draw = function () {
  if (this._raf) return; const self = this;
  this._raf = requestAnimationFrame(() => { self._raf = null; self._draw(); });
};
MiniMap.prototype._draw = function () {
  const ctx = this.ctx, d = this.dpr || 1; if (!this.w) return;
  const theme = this.dark ? MAP_TILES.dark : MAP_TILES.light;
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = theme.bg; ctx.fillRect(0, 0, this.w, this.h);
  const z = Math.max(0, Math.min(this.maxZ, Math.floor(this.zoom))); const k = Math.pow(2, this.zoom - z);
  const c = this.world(this.lat, this.lon, z); const ts = 256 * k;
  const x0 = c[0] - this.w / 2 / k, y0 = c[1] - this.h / 2 / k;
  const tx0 = Math.floor(x0 / 256), ty0 = Math.floor(y0 / 256), tx1 = Math.floor((x0 + this.w / k) / 256), ty1 = Math.floor((y0 + this.h / k) / 256);
  const n = Math.pow(2, z); const self = this;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    if (ty < 0 || ty >= n) continue;
    const sx = (tx * 256 - x0) * k, sy = (ty * 256 - y0) * k;
    const url = this.tileURL(z, tx, ty); let img = TILE_CACHE.get(url);
    if (!img) { img = new Image(); img.onload = () => self.draw(); img.onerror = () => { img.failed = true; self.draw(); }; img.src = url; TILE_CACHE.set(url, img); if (TILE_CACHE.size > 600) TILE_CACHE.delete(TILE_CACHE.keys().next().value); }
    if (img.complete && img.naturalWidth && !img.failed) ctx.drawImage(img, sx, sy, ts + 0.5, ts + 0.5);
    else { // repli hors ligne : tuile parente si disponible, sinon quadrillage
      let drawn = false;
      for (let up = 1; up <= 4 && !drawn; up++) {
        const pz = z - up; if (pz < 0) break; const f = Math.pow(2, up);
        const purl = this.tileURL(pz, Math.floor(tx / f), Math.floor(ty / f)); const pimg = TILE_CACHE.get(purl);
        if (pimg && pimg.complete && pimg.naturalWidth && !pimg.failed) { const sw = pimg.naturalWidth / f; ctx.drawImage(pimg, ((tx % f) + f) % f * sw, ((ty % f) + f) % f * sw, sw, sw, sx, sy, ts + 0.5, ts + 0.5); drawn = true; }
      }
      if (!drawn) { ctx.strokeStyle = theme.grid; ctx.lineWidth = 1; ctx.strokeRect(sx + 0.5, sy + 0.5, ts, ts); }
    }
  }
  // tracés
  this.lines.forEach(L => {
    if (!L.pts || L.pts.length < 2) return;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const path = () => { ctx.beginPath(); L.pts.forEach((p, i) => { const s = self.toScreen(p[0], p[1]); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); }); };
    path(); ctx.strokeStyle = L.halo || 'rgba(255,255,255,.95)'; ctx.lineWidth = (L.width || 5) + 3; ctx.globalAlpha = L.alpha || 1; ctx.stroke();
    path(); ctx.strokeStyle = L.color || '#f26419'; ctx.lineWidth = L.width || 5; if (L.dash) ctx.setLineDash(String(L.dash).split(/[\s,]+/).map(Number)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; // V5.5 (M-05) : pointillés = trou GPS
  });
  this.markers.forEach(m => {
    const s = this.toScreen(m.lat, m.lon);
    ctx.beginPath(); ctx.arc(s[0], s[1], m.r || 7, 0, Math.PI * 2); ctx.fillStyle = m.color || '#141414'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (m.label) { ctx.font = '700 11px -apple-system, system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m.label, s[0], s[1] + 0.5); }
  });
  if (this.me) {
    const s = this.toScreen(this.me.lat, this.me.lon);
    const mpp = 156543.03 * Math.cos(this.me.lat * Math.PI / 180) / Math.pow(2, this.zoom);
    const rAcc = Math.min(200, (this.me.acc || 0) / mpp);
    if (rAcc > 8) { ctx.beginPath(); ctx.arc(s[0], s[1], rAcc, 0, Math.PI * 2); ctx.fillStyle = 'rgba(10,132,255,.14)'; ctx.fill(); }
    ctx.beginPath(); ctx.arc(s[0], s[1], 8, 0, Math.PI * 2); ctx.fillStyle = '#0a84ff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
  }
  // échelle
  const mpp = 156543.03 * Math.cos(this.lat * Math.PI / 180) / Math.pow(2, this.zoom);
  const cand = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]; const m = cand.find(v => v / mpp >= 60) || 20000; const px = m / mpp;
  ctx.fillStyle = this.dark ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.8)'; ctx.fillRect(10, this.h - 58, px + 12, 22);
  ctx.strokeStyle = this.dark ? '#fff' : '#141414'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(16, this.h - 40); ctx.lineTo(16 + px, this.h - 40); ctx.stroke();
  ctx.font = '600 10px -apple-system, system-ui, sans-serif'; ctx.fillStyle = this.dark ? '#fff' : '#141414'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(m >= 1000 ? (m / 1000) + ' km' : m + ' m', 18, this.h - 45);
};
MiniMap.prototype.destroy = function () { if (this.ro) this.ro.disconnect(); this.el.innerHTML = ''; };



/* =====================================================================
 * V4.1 — Leaflet (CDN jsDelivr, repli unpkg, intégrité SRI) + adaptateur
 * même interface que MiniMap ; si Leaflet ne charge pas : MiniMap de secours.
 * ===================================================================== */
const LEAFLET = {
  v: '1.9.4',
  css: 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=',
  js: 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=',
  hosts: ['https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/', 'https://unpkg.com/leaflet@1.9.4/dist/'],
  _p: null
};
function ensureLeaflet(timeoutMs) {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.L && window.L.map) return Promise.resolve(true);
  if (LEAFLET._p) return LEAFLET._p;
  const load = host => new Promise(res => {
    if (!document.querySelector('link[data-leaflet]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = host + 'leaflet.css'; l.integrity = LEAFLET.css; l.crossOrigin = 'anonymous'; l.setAttribute('data-leaflet', '1'); document.head.appendChild(l);
    }
    const sc = document.createElement('script'); sc.src = host + 'leaflet.js'; sc.integrity = LEAFLET.js; sc.crossOrigin = 'anonymous';
    sc.onload = () => res(!!(window.L && window.L.map)); sc.onerror = () => { sc.remove(); res(false); };
    document.head.appendChild(sc);
  });
  LEAFLET._p = new Promise(async res => {
    const timer = setTimeout(() => res(false), timeoutMs || 9000);
    for (const h of LEAFLET.hosts) { if (await load(h)) { clearTimeout(timer); res(true); return; } }
    clearTimeout(timer); res(false);
  }).then(ok => { if (!ok) LEAFLET._p = null; return ok; });
  return LEAFLET._p;
}
/* V4.2 : fond de carte OpenStreetMap officiel uniquement (sans clé API). Mode sombre = même fond, inversé en CSS. */
const OSM_ATTR = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>';
const TILE_PROVIDERS = {
  light: [{ url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', sub: '', attr: OSM_ATTR, max: 19 }],
  dark: [{ url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', sub: '', attr: OSM_ATTR, max: 19, invert: true }]
};
function LMap(el, opts) {
  const L = window.L; const self = this; opts = opts || {};
  this.el = el; this.dark = !!opts.dark; this.lines = []; this.markers = []; this.me = null; this.follow = false; this.onUserMove = null; this.onClick = null; this.leaflet = true;
  this.map = L.map(el, { zoomControl: false, attributionControl: true, preferCanvas: true, tap: true }).setView([opts.lat != null ? opts.lat : 50.85, opts.lon != null ? opts.lon : 4.35], opts.zoom || 13);
  this.map.attributionControl.setPrefix('');
  this._pi = 0; this._setTiles();
  this.map.on('dragstart', () => { self.follow = false; if (self.onUserMove) self.onUserMove(); });
  this.map.on('zoomstart', e => { if (e && e.originalEvent) self.follow = false; });
  this.map.on('click', e => { if (self.onClick) self.onClick(e.latlng.lat, e.latlng.lng); });
  this._lineLayers = []; this._markerLayers = []; this._meLayers = [];
  setTimeout(() => self.map.invalidateSize(), 60); setTimeout(() => self.map.invalidateSize(), 400);
  if (window.ResizeObserver) { this.ro = new ResizeObserver(() => self.map.invalidateSize()); this.ro.observe(el); }
}
LMap.prototype._setTiles = function () {
  const L = window.L; const self = this; const list = this.dark ? TILE_PROVIDERS.dark : TILE_PROVIDERS.light; const P = list[Math.min(this._pi, list.length - 1)];
  if (this.tiles) this.map.removeLayer(this.tiles);
  let ok = 0, ko = 0;
  this.tiles = L.tileLayer(P.url, { subdomains: P.sub || 'abc', attribution: P.attr, maxZoom: P.max, maxNativeZoom: P.max >= 20 ? 19 : P.max, detectRetina: false, crossOrigin: false, referrerPolicy: 'strict-origin-when-cross-origin' });
  this.tiles.on('tileload', () => { ok++; });
  this.tiles.on('tileerror', () => { ko++; if (!ok && ko >= 6 && self._pi < list.length - 1) { self._pi++; self._setTiles(); } });
  this.tiles.addTo(this.map);
  this.el.classList.toggle('osm-dark', !!(this.dark && P.invert));
};
Object.defineProperty(LMap.prototype, 'zoom', { get() { return this.map.getZoom(); } });
Object.defineProperty(LMap.prototype, 'w', { get() { return this.map.getSize().x; } });
Object.defineProperty(LMap.prototype, 'h', { get() { return this.map.getSize().y; } });
LMap.prototype.setView = function (lat, lon, z) { this.map.setView([lat, lon], z != null ? Math.min(19, Math.round(z)) : this.map.getZoom(), { animate: false }); this.draw(); };
LMap.prototype.fit = function (bbox, pad) { if (!bbox) return; pad = pad == null ? 36 : pad; this.map.fitBounds([[bbox[0], bbox[1]], [bbox[2], bbox[3]]], { padding: [pad, pad], maxZoom: 17, animate: false }); };
LMap.prototype.zoomAround = function (z) { this.map.setZoom(Math.max(3, Math.min(19, Math.round(z)))); };
LMap.prototype.panBy = function (dx, dy) { this.map.panBy([dx, dy], { animate: false }); };
LMap.prototype.setDark = function (d) { d = !!d; if (d === this.dark) return; this.dark = d; this._pi = 0; this._setTiles(); };
LMap.prototype.draw = function () {
  const L = window.L; const map = this.map;
  // tracés : mise à jour en place si possible (enregistrement en direct)
  const want = this.lines.filter(l => l.pts && l.pts.length > 1);
  if (this._lineLayers.length !== want.length * 2) { this._lineLayers.forEach(x => map.removeLayer(x)); this._lineLayers = []; want.forEach(l => { const ll = l.pts.map(p => [p[0], p[1]]); this._lineLayers.push(L.polyline(ll, { color: l.halo || '#ffffff', weight: (l.width || 5) + 4, opacity: (l.alpha || 1) * 0.9, interactive: false }).addTo(map)); this._lineLayers.push(L.polyline(ll, { color: l.color || '#f26419', weight: l.width || 5, opacity: l.alpha || 1, dashArray: l.dash || null, interactive: false }).addTo(map)); }); }
  else want.forEach((l, i) => { const ll = l.pts.map(p => [p[0], p[1]]); this._lineLayers[2 * i].setLatLngs(ll); this._lineLayers[2 * i + 1].setLatLngs(ll); this._lineLayers[2 * i + 1].setStyle({ color: l.color || '#f26419', weight: l.width || 5, opacity: l.alpha || 1, dashArray: l.dash || null }); this._lineLayers[2 * i].setStyle({ weight: (l.width || 5) + 4 }); });
  this._markerLayers.forEach(x => map.removeLayer(x));
  this._markerLayers = this.markers.map(m => L.circleMarker([m.lat, m.lon], { radius: m.r || 7, color: '#ffffff', weight: 3, fillColor: m.color || '#141414', fillOpacity: 1, interactive: false }).addTo(map));
  this._meLayers.forEach(x => map.removeLayer(x)); this._meLayers = [];
  if (this.me) {
    if (this.me.acc > 8) this._meLayers.push(L.circle([this.me.lat, this.me.lon], { radius: Math.min(300, this.me.acc), stroke: false, fillColor: '#0a84ff', fillOpacity: 0.14, interactive: false }).addTo(map));
    this._meLayers.push(L.circleMarker([this.me.lat, this.me.lon], { radius: 8, color: '#ffffff', weight: 3, fillColor: '#0a84ff', fillOpacity: 1, interactive: false }).addTo(map));
  }
};
LMap.prototype.destroy = function () { if (this.ro) this.ro.disconnect(); try { this.map.remove(); } catch (e) { } this.el.innerHTML = ''; };
MiniMap.prototype.panBy = MiniMap.prototype.panBy || function () {};
async function createMap(el, opts) {
  const ok = await ensureLeaflet(9000);
  if (ok && window.L) { try { return new LMap(el, opts); } catch (e) { /* repli */ } }
  const m = new MiniMap(el, opts); m.fallback = true; return m;
}

/* =====================================================================
 * V4.1 — Générateur de boucles de marche (OSRM piéton + altitudes Open-Meteo)
 * ===================================================================== */
const Loops = {
  ROUTERS: ['https://routing.openstreetmap.de/routed-foot/route/v1/foot/', 'https://router.project-osrm.org/route/v1/foot/'],
  ELEV: 'https://api.open-meteo.com/v1/elevation',
  FACTOR: 1.3, // distance réelle sur chemins ≈ 1,3 × la boucle « à vol d'oiseau »
  dest(lat, lon, brg, d) {
    const R = 6371008.8, toR = Math.PI / 180, b = brg * toR, la = lat * toR, lo = lon * toR, dr = d / R;
    const la2 = Math.asin(Math.sin(la) * Math.cos(dr) + Math.cos(la) * Math.sin(dr) * Math.cos(b));
    const lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(dr) * Math.cos(la), Math.cos(dr) - Math.sin(la) * Math.sin(la2));
    return [la2 / toR, ((lo2 / toR + 540) % 360) - 180];
  },
  /* Boucle : cercle passant par le départ, centre dans la direction choisie, 3 points de passage */
  waypoints(start, distM, brg, factor) {
    const r = distM / (2 * Math.PI * (factor || Loops.FACTOR));
    const c = Loops.dest(start[0], start[1], brg, r);
    return [1, 2, 3].map(k => Loops.dest(c[0], c[1], brg + 180 + 90 * k, r));
  },
  async route(start, wps, fetchFn) {
    const coords = [start].concat(wps, [start]).map(p => p[1].toFixed(6) + ',' + p[0].toFixed(6)).join(';');
    let lastErr = null;
    for (let i = 0; i < Loops.ROUTERS.length; i++) {
      try {
        const res = await fetchFn(Loops.ROUTERS[i] + coords + '?overview=full&geometries=geojson&continue_straight=true&steps=true');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const js = await res.json();
        if (!js.routes || !js.routes.length) throw new Error(js.code || 'aucun itinéraire');
        const r = js.routes[0];
        return { dist: r.distance, pts: r.geometry.coordinates.map(c => [c[1], c[0]]), router: i === 0 ? 'piéton' : 'routier (secours)', small: Loops.smallShare(r) };
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('routage indisponible');
  },
  /* V5.5 (M-11) : part de petites rues, chemins et parcs (étapes sans nom ou au nom de sentier, chemin, parc…) */
  SMALL_RE: /^$|sentier|chemin|parc|all[ée]e|venelle|passage|pi[ée]ton|square|promenade|ravel|bois|for[êe]t|jardin|path|footway|track/i,
  smallShare(route) {
    let tot = 0, small = 0; ((route && route.legs) || []).forEach(l => (l.steps || []).forEach(st => { const d = st.distance || 0; tot += d; if (Loops.SMALL_RE.test(String(st.name || '').trim())) small += d; }));
    return tot > 0 ? small / tot : null;
  },
  /* Boucle passant par un point choisi : le point de passage le plus proche de ce point est remplacé par lui */
  waypointsVia(start, distM, via, factor) {
    const brg = Walk.bearing(start, via); const w = Loops.waypoints(start, distM, brg, factor);
    let bi = 0, bd = 1e12; w.forEach((p, i) => { const d = Track.dist(p, via); if (d < bd) { bd = d; bi = i; } });
    w[bi] = via; return w;
  },
  /* Part du tracé parcourue deux fois (aller-retour sur la même route) */
  overlap(pts) {
    const cells = new Map(); let rep = 0; const cum = Track.cumul(pts.map(p => [p[0], p[1], null, null]));
    const k = 1 / 0.00025;
    for (let i = 0; i < pts.length; i++) {
      const key = Math.round(pts[i][0] * k) + ':' + Math.round(pts[i][1] * k * Math.cos(pts[i][0] * Math.PI / 180));
      const prev = cells.get(key);
      if (prev != null && cum[i] - cum[prev] > 400) rep++;
      else if (prev == null) cells.set(key, i);
    }
    return pts.length ? rep / pts.length : 0;
  },
  /* Échantillonne ≤ 100 points à distance régulière (limite Open-Meteo par requête) */
  sample(pts, n) {
    const P = pts.map(p => [p[0], p[1], null, null]); const cum = Track.cumul(P); const tot = cum[cum.length - 1] || 1; const out = [];
    n = Math.min(n || 100, Math.max(2, pts.length));
    let j = 0;
    for (let i = 0; i < n; i++) {
      const d = tot * i / (n - 1);
      while (j < cum.length - 2 && cum[j + 1] < d) j++;
      const f = cum[j + 1] > cum[j] ? (d - cum[j]) / (cum[j + 1] - cum[j]) : 0;
      out.push([P[j][0] + f * (P[j + 1][0] - P[j][0]), P[j][1] + f * (P[j + 1][1] - P[j][1]), d]);
    }
    return out;
  },
  async elevation(samples, fetchFn) {
    const url = Loops.ELEV + '?latitude=' + samples.map(s => s[0].toFixed(5)).join(',') + '&longitude=' + samples.map(s => s[1].toFixed(5)).join(',');
    const res = await fetchFn(url); if (!res.ok) throw new Error('altitudes HTTP ' + res.status);
    const js = await res.json(); if (!js || !Array.isArray(js.elevation)) throw new Error('altitudes indisponibles');
    return js.elevation;
  },
  /* D+, D−, durée et calories (ACSM, avec le coût de la montée segment par segment) */
  stats(samples, ele, kg, kmh) {
    kmh = kmh || 6.25; const v = kmh * 1000 / 60; // m/min
    let gain = 0, loss = 0, gross = 0, net = 0; let ref = ele[0];
    for (let i = 1; i < samples.length; i++) {
      const d = samples[i][2] - samples[i - 1][2]; if (d <= 0) continue;
      const dz = ele[i] - ele[i - 1]; const grade = Math.max(0, dz / d);
      const min = d / v; const vo2 = 0.1 * v + 1.8 * v * Math.min(grade, 0.3) + 3.5;
      gross += vo2 * kg / 1000 * 5 * min; net += (vo2 - 3.5) * kg / 1000 * 5 * min;
    }
    ele.forEach(z => { if (z - ref >= 2) { gain += z - ref; ref = z; } else if (ref - z >= 2) { loss += ref - z; ref = z; } });
    const dist = samples[samples.length - 1][2];
    return { dist, gain: Math.round(gain), loss: Math.round(loss), min: Math.min(...ele), max: Math.max(...ele), sec: dist / (kmh / 3.6), sec60: dist / (6 / 3.6), sec65: dist / (6.5 / 3.6), kcal: { gross: Math.round(gross), net: Math.round(net) } };
  },
  /* Points de la boucle avec altitude interpolée (pour le profil et le .gpx) */
  withEle(pts, samples, ele) {
    const P = pts.map(p => [p[0], p[1], null, null]); const cum = Track.cumul(P); let j = 0;
    return P.map((p, i) => { while (j < samples.length - 2 && samples[j + 1][2] < cum[i]) j++; const a = samples[j], b = samples[j + 1] || a; const f = b[2] > a[2] ? Math.min(1, Math.max(0, (cum[i] - a[2]) / (b[2] - a[2]))) : 0; return [p[0], p[1], Math.round((ele[j] + f * ((ele[j + 1] != null ? ele[j + 1] : ele[j]) - ele[j])) * 10) / 10, null]; });
  },
  /* 2 à 3 boucles proches de la distance demandée */
  async generate(start, distM, brgChoice, kg, fetchFn, onProgress, sleep, opts) {
    sleep = sleep || (ms => new Promise(r => setTimeout(r, ms))); opts = opts || {};
    const base = opts.via ? Walk.bearing(start, opts.via) : brgChoice == null ? Math.random() * 360 : brgChoice;
    let brgs = opts.via ? [base, base - 30, base + 30] : brgChoice == null ? [base, base + 120, base + 240] : [base, base - 40, base + 40];
    if (opts.explore && !opts.via) brgs = brgChoice == null ? [base, base + 72, base + 144, base + 216, base + 288] : [base, base - 30, base + 30, base - 60, base + 60]; // M-08 : plus d'essais, on garde les moins connues
    const out = []; let n = 0;
    for (const b0 of brgs) {
      let b = b0, factor = Loops.FACTOR, best = null;
      for (let attempt = 0; attempt < 3 && out.length < 3; attempt++) {
        if (onProgress) onProgress(++n);
        let r;
        const wps = opts.via ? Loops.waypointsVia(start, distM, opts.via, factor) : Loops.waypoints(start, distM, b, factor);
        try { r = await Loops.route(start, wps, fetchFn); } catch (e) { if (attempt === 0 && !out.length && b0 === brgs[0]) throw e; break; }
        await sleep(1100); // 1 requête / seconde max (règle du serveur)
        const ov = Loops.overlap(r.pts);
        const err = Math.abs(r.dist - distM) / distM;
        if (!best || (ov <= 0.35 && (best.ov > 0.35 || err < best.err))) best = Object.assign(r, { ov, err, brg: b });
        if (err <= 0.12 && ov <= 0.35) break;
        if (ov > 0.35) { b += 55; continue; }
        factor = Math.max(0.7, Math.min(2.6, factor * r.dist / distM));
      }
      if (best && best.ov <= 0.5 && !out.some(o => Math.abs(o.dist - best.dist) < 150 && Loops.overlap(o.pts.concat(best.pts)) > 0.6)) out.push(best);
    }
    if (opts.explore) { out.forEach(o => { o.fresh = Walk.newShare(o.pts, opts.explore); }); out.sort((a, b) => b.fresh - a.fresh); out.splice(3); }
    for (const o of out) {
      try { const sm = Loops.sample(o.pts, 100); const ele = await Loops.elevation(sm, fetchFn); o.st = Loops.stats(sm, ele, kg, opts.kmh); o.pts3 = Loops.withEle(o.pts, sm, ele); }
      catch (e) { const sm = Loops.sample(o.pts, 50); o.st = Loops.stats(sm, sm.map(() => 0), kg, opts.kmh); o.st.gain = o.st.loss = null; o.pts3 = o.pts.map(p => [p[0], p[1], null, null]); o.eleErr = true; }
    }
    return out;
  }
};

/* =====================================================================
 * V5.5 — MARCHE (M-01 à M-17) : calculs purs (testés dans Node)
 * Un point = [lat, lon, ele|null, t (ms)|null, acc|null]
 * ===================================================================== */
const Walk = {
  ACC_MAX: 25,       // M-02 : point rejeté si la précision est pire que 25 m
  SPEED_MAX: 3,      // M-02 : ou si la vitesse depuis le dernier point gardé dépasse 3 m/s (marche)
  PAUSE_V: 0.5, PAUSE_S: 10, RESUME_V: 0.8,  // M-03 : pause auto sous 0,5 m/s pendant 10 s, reprise à 0,8 m/s
  GAP_S: 45, GAP_M: 150,                     // M-05 : trou GPS = plus de 45 s ET plus de 150 m sans point
  /* M-02 : garder ce point ? (précision et vitesse plausibles) */
  accept(last, pt) {
    if (pt[4] != null && pt[4] > Walk.ACC_MAX) return false;
    if (!last) return true;
    const dt = ((pt[3] || 0) - (last[3] || 0)) / 1000; const d = Track.dist(last, pt);
    if (dt <= 0) return false;
    if (dt <= Walk.GAP_S && d / dt > Walk.SPEED_MAX) return false; // saut impossible à pied (sauf après un trou GPS)
    return true;
  },
  filter(pts) { const out = []; pts.forEach(p => { if (Walk.accept(out[out.length - 1], p)) out.push(p); }); return out; },
  /* M-02 : moyenne glissante sur 5 points (les 2 extrémités restent en place) */
  smooth(pts) {
    if (pts.length < 5) return pts.slice();
    return pts.map((p, i) => {
      if (i < 2 || i > pts.length - 3) return p.slice();
      let la = 0, lo = 0; for (let j = i - 2; j <= i + 2; j++) { la += pts[j][0]; lo += pts[j][1]; }
      const q = p.slice(); q[0] = la / 5; q[1] = lo / 5; return q;
    });
  },
  /* M-05 : trous GPS [{ i (index du point après le trou), dist, sec }] */
  gaps(pts) {
    const out = [];
    for (let i = 1; i < pts.length; i++) { const dt = ((pts[i][3] || 0) - (pts[i - 1][3] || 0)) / 1000, d = Track.dist(pts[i - 1], pts[i]); if (dt > Walk.GAP_S && d > Walk.GAP_M) out.push({ i, dist: d, sec: dt }); }
    return out;
  },
  /* M-03 : pause auto. Renvoie l'état suivant à partir de la vitesse instantanée */
  pauseStep(st, v, t) {
    st = st || { paused: false, slowSince: null };
    if (!st.paused) { if (v < Walk.PAUSE_V) { if (st.slowSince == null) st.slowSince = t; if (t - st.slowSince >= Walk.PAUSE_S * 1000) { st.paused = true; st.pausedAt = st.slowSince; } } else st.slowSince = null; }
    else if (v >= Walk.RESUME_V) { st.paused = false; st.slowSince = null; }
    return st;
  },
  /* Vitesse « propre » : déplacement sur au moins 10 s (le bruit GPS d'un arrêt ne ressemble plus à de la marche) */
  speedAt(pts, i) {
    let j = i - 1; while (j > 0 && (pts[i][3] - pts[j][3]) < 10000) j--;
    const dt = (pts[i][3] - pts[j][3]) / 1000; return dt > 0 ? Track.dist(pts[j], pts[i]) / dt : 0;
  },
  /* Temps en mouvement avec la pause auto (les trous GPS comptent, la marche continue pendant un trou) */
  moving(raw) {
    const pts = Walk.smooth(raw);
    let st = { paused: false, slowSince: null }, moving = 0, pausedSec = 0;
    for (let i = 1; i < pts.length; i++) {
      const dt = ((pts[i][3] || 0) - (pts[i - 1][3] || 0)) / 1000; if (dt <= 0) continue;
      const seg = Track.dist(pts[i - 1], pts[i]) / dt;
      if (dt >= Walk.PAUSE_S && seg < Walk.PAUSE_V) { pausedSec += dt; continue; } // arrêt sans point (pause auto pendant l'enregistrement)
      const v = Walk.speedAt(pts, i); const was = st.paused;
      st = Walk.pauseStep(st, v, pts[i][3]);
      if (st.paused) { pausedSec += dt; if (!was) { const back = (pts[i][3] - st.pausedAt) / 1000 - dt; moving -= back; pausedSec += back; } }
      else moving += dt;
    }
    return { moving: Math.max(0, moving), paused: pausedSec };
  },
  /* Résumé V5.5 : points filtrés + lissés ; distance sans les trous comptée à part */
  summary(raw, kg) {
    const pts = Walk.smooth(Walk.filter(raw)); const s = Track.summary(pts, kg);
    const g = Walk.gaps(pts); const mv = pts.length > 1 && pts[0][3] ? Walk.moving(pts) : null;
    if (mv) { s.moving = Math.round(mv.moving); s.autoPause = Math.round(mv.paused); s.pace = s.moving && s.dist > 50 ? s.moving / (s.dist / 1000) : s.pace; }
    s.gapList = g.map(x => ({ i: x.i, dist: Math.round(x.dist) })); s.gapDist = Math.round(g.reduce((a, x) => a + x.dist, 0));
    return { pts, s };
  },
  /* M-06 : meilleurs temps sur une distance (hors trous GPS), en secondes */
  bestOver(pts, distM) {
    if (pts.length < 2 || !pts[0][3]) return null;
    const cum = Track.cumul(pts); const gapAt = new Set(Walk.gaps(pts).map(x => x.i));
    let best = null, j = 0;
    for (let i = 1; i < pts.length; i++) {
      if (gapAt.has(i)) { j = i; continue; }
      while (j < i && cum[i] - cum[j + 1] >= distM) j++;
      if (cum[i] - cum[j] >= distM) { let ok = true; for (let k = j + 1; k <= i; k++) if (gapAt.has(k)) { ok = false; break; } if (ok) { const f = distM / (cum[i] - cum[j]); const sec = ((pts[i][3] - pts[j][3]) / 1000) * f; if (best == null || sec < best) best = sec; } }
    }
    return best;
  },
  /* M-06 : records. tracks = méta { id, dist, gain, best1k, best5k, date }, steps = { date: n }, weeksAtGoal = nombre de semaines de suite */
  records(tracks, steps, streak) {
    const r = {}; const mx = (k, val, t) => { if (val != null && (r[k] == null || (k.startsWith('best') ? val < r[k].v : val > r[k].v))) r[k] = { v: val, id: t ? t.id : null, date: t ? t.date : null }; };
    (tracks || []).forEach(t => { mx('best1k', t.best1k, t); mx('best5k', t.best5k, t); mx('longest', t.dist, t); mx('gain', t.gain, t); });
    Object.keys(steps || {}).forEach(d => mx('steps', steps[d], { id: null, date: d }));
    if (streak) r.streak = { v: streak };
    return r;
  },
  /* Nouveaux records apportés par une trace (comparée aux autres) */
  newRecords(track, others, steps) {
    const before = Walk.records(others, {}, 0), out = [];
    [['best1k', 'meilleur kilomètre'], ['best5k', 'meilleurs 5 km'], ['longest', 'plus longue marche'], ['gain', 'plus de dénivelé']].forEach(([k, n]) => {
      const v = track[k === 'longest' ? 'dist' : k]; if (v == null) return; const b = before[k];
      if (!b) { if (others.length) out.push({ k, n, v }); return; }
      if (k.startsWith('best') ? v < b.v - 0.5 : v > b.v) out.push({ k, n, v, prev: b.v });
    });
    return out;
  },
  /* M-12 : zone privée (cercle autour du kot) */
  inZone(p, z) { return !!(z && z.on && z.lat != null && Track.dist(p, [z.lat, z.lon]) <= (z.r || 300)); },
  stripZone(pts, z) { return z && z.on ? pts.filter(p => !Walk.inZone(p, z)) : pts.slice(); },
  /* M-07 : tronçons répétés — morceaux de ~1 km identifiés par 3 cases (~110 m) : départ, milieu, arrivée */
  CELL: 0.001,
  cellOf(p) { return Math.round(p[0] / Walk.CELL) + ':' + Math.round(p[1] / Walk.CELL / Math.cos(p[0] * Math.PI / 180)); },
  chunks(pts, len) {
    len = len || 1000; const out = []; if (pts.length < 2 || !pts[0][3]) return out;
    const cum = Track.cumul(pts); const gapAt = new Set(Walk.gaps(pts).map(x => x.i)); let a = 0;
    for (let i = 1; i < pts.length; i++) {
      if (gapAt.has(i)) { a = i; continue; }
      if (cum[i] - cum[a] >= len) { const mid = pts[Math.floor((a + i) / 2)]; out.push({ sig: Walk.cellOf(pts[a]) + '>' + Walk.cellOf(mid) + '>' + Walk.cellOf(pts[i]), sec: (pts[i][3] - pts[a][3]) / 1000, dist: cum[i] - cum[a], a: pts[a], b: pts[i] }); a = i; }
    }
    return out;
  },
  /* tracks = [{ id, date, pts }] → tronçons parcourus au moins 2 fois, avec les temps (contre toi-même seulement) */
  segments(tracks) {
    const by = {};
    tracks.forEach(t => Walk.chunks(t.pts).forEach(c => { (by[c.sig] = by[c.sig] || []).push({ id: t.id, date: t.date, sec: c.sec, dist: c.dist, a: c.a, b: c.b }); }));
    return Object.keys(by).filter(k => new Set(by[k].map(x => x.id)).size >= 2).map(k => { const L = by[k].sort((x, y) => x.date < y.date ? -1 : 1); const best = Math.min.apply(null, L.map(x => x.sec)); return { sig: k, runs: L, best, last: L[L.length - 1].sec, dist: L[0].dist, a: L[0].a, b: L[0].b }; })
      .sort((x, y) => y.runs.length - x.runs.length);
  },
  /* M-08 : cases déjà parcourues (carte de chaleur, option « Explorer ») */
  visited(tracksPts) { const s = new Set(); tracksPts.forEach(pts => pts.forEach(p => s.add(Walk.cellOf(p)))); return s; },
  newShare(pts, set) { if (!pts.length) return 0; let n = 0; pts.forEach(p => { if (!set.has(Walk.cellOf(p))) n++; }); return n / pts.length; },
  /* M-11 : distance d'une boucle à partir d'une durée et de TON allure moyenne réelle (s/km) */
  distForMinutes(min, paceSecKm) { const pace = paceSecKm && paceSecKm > 360 && paceSecKm < 1200 ? paceSecKm : 600; return Math.round(min * 60 / pace * 1000); },
  avgPace(tracks) { const L = (tracks || []).filter(t => t.pace && t.dist >= 1500 && t.src !== 'gpx-untimed').slice(0, 10); if (!L.length) return null; const d = L.reduce((a, t) => a + t.dist, 0), s = L.reduce((a, t) => a + t.pace * t.dist / 1000, 0); return s / (d / 1000); },
  /* M-13 : suivi d'une boucle — point le plus proche, écart, distance restante, cap vers ~30 m plus loin */
  guide(route, me, fromIdx) {
    if (!route || route.length < 2 || !me) return null;
    let best = 1e12, bi = 0; const lo = Math.max(0, (fromIdx || 0) - 40);
    for (let i = lo; i < route.length; i++) { const d = Track.dist(route[i], me); if (d < best) { best = d; bi = i; } }
    const cum = Track.cumul(route); const rem = cum[cum.length - 1] - cum[bi];
    let k = bi; while (k < route.length - 1 && cum[k] - cum[bi] < 30) k++;
    return { idx: bi, off: best, remaining: rem, bearing: Walk.bearing(me, route[k]) };
  },
  bearing(a, b) { const toR = Math.PI / 180; const y = Math.sin((b[1] - a[1]) * toR) * Math.cos(b[0] * toR); const x = Math.cos(a[0] * toR) * Math.sin(b[0] * toR) - Math.sin(a[0] * toR) * Math.cos(b[0] * toR) * Math.cos((b[1] - a[1]) * toR); return (Math.atan2(y, x) / toR + 360) % 360; },
  /* M-14 : tuiles le long du tracé seulement (zooms 15 et 16, une tuile de marge) */
  tilesAlong(pts, zooms, max) {
    const out = new Set(); zooms = zooms || [15, 16];
    zooms.forEach(z => { const n = Math.pow(2, z); pts.forEach(p => { const x = Math.floor((p[1] + 180) / 360 * n), la = p[0] * Math.PI / 180, y = Math.floor((1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) out.add(z + '/' + (x + dx) + '/' + (y + dy)); }); });
    return Array.from(out).slice(0, max || 400);
  },
  /* M-04 : annonce vocale au passage d'un palier */
  announce(distM, sec, lastSplitSec, everyM) {
    const pace = distM > 0 ? sec / (distM / 1000) : 0; const mm = s => { s = Math.round(s); const m = Math.floor(s / 60), r = s % 60; return m + ' minute' + (m > 1 ? 's' : '') + (r ? ' ' + r : ''); };
    const km = distM / 1000; const kmTxt = (Math.round(km * 10) / 10).toString().replace('.', ',') + ' kilomètre' + (km >= 2 ? 's' : '');
    return kmTxt + '. Temps : ' + mm(sec) + '. Allure moyenne : ' + mm(pace) + ' au kilomètre.' + (lastSplitSec ? ' Dernier ' + (everyM === 500 ? 'demi-kilomètre' : 'kilomètre') + ' : ' + mm(lastSplitSec * (everyM === 500 ? 2 : 1)) + ' au kilomètre.' : '');
  },
  /* M-09 : semaines de suite à l'objectif (la semaine en cours compte si l'objectif est déjà atteint) */
  streakWeeks(kmByWeek, goalKm, curWeek) {
    let n = 0; const keys = Object.keys(kmByWeek).sort().reverse();
    let w = curWeek; if ((kmByWeek[w] || 0) < goalKm) w = Walk.prevWeek(w);
    while ((kmByWeek[w] || 0) >= goalKm) { n++; w = Walk.prevWeek(w); if (n > 520) break; }
    return n;
  },
  prevWeek(iso) { const p = iso.split('-').map(Number); const d = new Date(p[0], p[1] - 1, p[2] - 7, 12); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
};

if (typeof module !== 'undefined') module.exports = { Track, Loops, Walk };
