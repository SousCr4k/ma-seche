/* Lecteur de codes-barres EAN-13 / UPC-A maison (Safari iPhone n'active pas BarcodeDetector).
 * Principe : on lit plusieurs lignes horizontales de l'image, on binarise, on mesure les largeurs
 * de barres, on reconnaît chaque chiffre au plus proche des motifs EAN, puis on vérifie la clé de contrôle.
 * Un code n'est accepté que s'il est lu au moins 2 fois (deux lignes ou deux images).
 */
const EAN_L = [[3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2], [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]];
const EAN_G = EAN_L.map(p => p.slice().reverse());
const EAN_FIRST = { LLLLLL: 0, LLGLGG: 1, LLGGLG: 2, LLGGGL: 3, LGLLGG: 4, LGGLLG: 5, LGGGLL: 6, LGLGLG: 7, LGLGGL: 8, LGGLGL: 9 };

function eanChecksumOk(code) {
  if (!/^\d{13}$/.test(code)) return false;
  let s = 0;
  for (let i = 0; i < 12; i++) s += (+code[i]) * (i % 2 ? 3 : 1);
  return (10 - (s % 10)) % 10 === +code[12];
}

/* Signature « bord à bord » (somme de deux largeurs voisines) : insensible à l'étalement de l'encre et au flou.
 * Les paires ambiguës 1/7 et 2/8 sont départagées par la largeur totale des barres. */
function sig(p) { return [p[0] + p[1], p[1] + p[2], p[2] + p[3]]; }
const SIG_L = EAN_L.map(sig), SIG_G = EAN_G.map(sig);
function matchDigit(w, patterns, sigs, barIdx) {
  const sum = w[0] + w[1] + w[2] + w[3];
  const u = sum / 7;
  const e = [(w[0] + w[1]) / u, (w[1] + w[2]) / u, (w[2] + w[3]) / u];
  const bars = (w[barIdx[0]] + w[barIdx[1]]) / u;
  let best = -1, bestErr = 1e9;
  for (let d = 0; d < 10; d++) {
    const ps = sigs[d], p = patterns[d];
    const pb = p[barIdx[0]] + p[barIdx[1]];
    const err = Math.abs(e[0] - ps[0]) + Math.abs(e[1] - ps[1]) + Math.abs(e[2] - ps[2]) + 0.35 * Math.abs(bars - pb);
    if (err < bestErr) { bestErr = err; best = d; }
  }
  return { d: best, err: bestErr };
}

function decodeRuns(runs) {
  for (let i = 1; i + 58 < runs.length; i++) {
    if (runs[i].c !== 1) continue;
    const g0 = runs[i].w, g1 = runs[i + 1].w, g2 = runs[i + 2].w;
    const m = (g0 + g1 + g2) / 3;
    if (Math.max(g0, g1, g2) > 2.6 * Math.min(g0, g1, g2)) continue;
    if (runs[i - 1].w < 2.5 * m && i - 1 !== 0) continue; // zone blanche avant le code
    let total = 0; for (let k = 0; k < 59; k++) total += runs[i + k].w;
    const mod = total / 95;
    if (m < 0.4 * mod || m > 2 * mod) continue;
    if (runs[i + 59] && runs[i + 59].w < 2 * mod && i + 59 < runs.length - 1) continue; // zone blanche après
    const mid = [27, 28, 29, 30, 31].map(k => runs[i + k].w);
    if (mid.some(w => w < 0.25 * mod || w > 2.3 * mod)) continue;
    let parity = '', digits = [], ok = true;
    for (let k = 0; k < 6; k++) {
      const w = [runs[i + 3 + 4 * k].w, runs[i + 4 + 4 * k].w, runs[i + 5 + 4 * k].w, runs[i + 6 + 4 * k].w];
      // chiffres de gauche : espace, barre, espace, barre
      const l = matchDigit(w, EAN_L, SIG_L, [1, 3]), g = matchDigit(w, EAN_G, SIG_G, [1, 3]);
      const pick = l.err <= g.err ? l : g;
      if (pick.err > 1.8) { ok = false; break; }
      parity += l.err <= g.err ? 'L' : 'G'; digits.push(pick.d);
    }
    if (!ok) continue;
    for (let k = 0; k < 6; k++) {
      const w = [runs[i + 32 + 4 * k].w, runs[i + 33 + 4 * k].w, runs[i + 34 + 4 * k].w, runs[i + 35 + 4 * k].w];
      // chiffres de droite : barre, espace, barre, espace
      const r = matchDigit(w, EAN_L, SIG_L, [0, 2]);
      if (r.err > 1.8) { ok = false; break; }
      digits.push(r.d);
    }
    if (!ok) continue;
    const first = EAN_FIRST[parity];
    if (first === undefined) continue;
    const code = String(first) + digits.join('');
    if (eanChecksumOk(code)) return code;
  }
  return null;
}

function ean8ChecksumOk(code) {
  if (!/^\d{8}$/.test(code)) return false;
  let s = 0;
  for (let i = 0; i < 7; i++) s += (+code[i]) * (i % 2 ? 1 : 3);
  return (10 - (s % 10)) % 10 === +code[7];
}
/* EAN-8 : garde (3) + 4 chiffres L + garde centrale (5) + 4 chiffres R + garde (3) = 43 largeurs, 67 modules */
function decodeRuns8(runs) {
  for (let i = 1; i + 42 < runs.length; i++) {
    if (runs[i].c !== 1) continue;
    const g0 = runs[i].w, g1 = runs[i + 1].w, g2 = runs[i + 2].w;
    const m = (g0 + g1 + g2) / 3;
    if (Math.max(g0, g1, g2) > 2.6 * Math.min(g0, g1, g2)) continue;
    let total = 0; for (let k = 0; k < 43; k++) total += runs[i + k].w;
    const mod = total / 67;
    if (m < 0.5 * mod || m > 1.8 * mod) continue;
    // EAN-8 : vraies marges blanches des deux côtés (sinon on risque de « voir » un EAN-8 dans un EAN-13)
    if (i - 1 !== 0 && runs[i - 1].w < 5 * mod) continue;
    if (i + 43 < runs.length - 1 && runs[i + 43].w < 5 * mod) continue;
    const mid = [19, 20, 21, 22, 23].map(k => runs[i + k].w);
    if (mid.some(w => w < 0.25 * mod || w > 2.3 * mod)) continue;
    let digits = [], ok = true, prevW = null;
    // EAN-8 plus strict : chaque chiffre fait ~7 modules et ressemble à son voisin (pas de « faux » EAN-8)
    const digitOk = (w) => { const sw = w[0] + w[1] + w[2] + w[3]; if (sw < 7 * mod * 0.65 || sw > 7 * mod * 1.45) return false; if (prevW && (sw / prevW > 1.35 || sw / prevW < 0.74)) return false; prevW = sw; return true; };
    for (let k = 0; k < 4; k++) {
      const w = [runs[i + 3 + 4 * k].w, runs[i + 4 + 4 * k].w, runs[i + 5 + 4 * k].w, runs[i + 6 + 4 * k].w];
      const l = matchDigit(w, EAN_L, SIG_L, [1, 3]);
      if (l.err > 1.25 || !digitOk(w)) { ok = false; break; }
      digits.push(l.d);
    }
    if (!ok) continue;
    for (let k = 0; k < 4; k++) {
      const w = [runs[i + 24 + 4 * k].w, runs[i + 25 + 4 * k].w, runs[i + 26 + 4 * k].w, runs[i + 27 + 4 * k].w];
      const r = matchDigit(w, EAN_L, SIG_L, [0, 2]);
      if (r.err > 1.25 || !digitOk(w)) { ok = false; break; }
      digits.push(r.d);
    }
    if (!ok) continue;
    const code = digits.join('');
    if (ean8ChecksumOk(code)) return code;
  }
  return null;
}

/* lum : luminances (0–255) d'une ligne. Bords mesurés au 1/10 de pixel (interpolation linéaire). */
function decodeRow(lum) {
  const n = lum.length; if (n < 120) return null;
  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) sm[i] = (lum[Math.max(0, i - 1)] + 2 * lum[i] + lum[Math.min(n - 1, i + 1)]) / 4;
  let mn = 255, mx = 0;
  for (let i = 0; i < n; i++) { if (sm[i] < mn) mn = sm[i]; if (sm[i] > mx) mx = sm[i]; }
  if (mx - mn < 35) return null;
  const pre = new Float32Array(n + 1);
  for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + sm[i];
  const strategies = [];
  strategies.push(() => (mn + mx) / 2);
  for (const div of [10, 24]) {
    const win = Math.max(12, Math.round(n / div));
    strategies.push(i => { const a = Math.max(0, i - win), b = Math.min(n, i + win); return (pre[b] - pre[a]) / (b - a); });
  }
  for (const hy of [0.06, 0.02]) {
    const h = (mx - mn) * hy;
    for (const thr of strategies) {
      // transitions avec hystérésis, position du bord interpolée sur le seuil
      const edges = []; let state = 0; let firstState = null;
      for (let i = 0; i < n; i++) {
        const t = thr(i);
        let ns = state;
        if (state === 0 && sm[i] < t - h) ns = 1; else if (state === 1 && sm[i] > t + h) ns = 0;
        if (firstState === null) firstState = ns;
        if (ns !== state && i > 0) {
          // recherche du passage exact du seuil entre j-1 et j (en remontant)
          let j = i; while (j > 1 && ((ns === 1) ? sm[j - 1] < t : sm[j - 1] > t)) j--;
          const a = sm[j - 1], b = sm[j];
          const f = (a === b) ? 0.5 : Math.min(1, Math.max(0, (a - t) / (a - b)));
          edges.push(j - 1 + f);
          state = ns;
        } else state = ns;
      }
      if (edges.length < 42) continue;
      const runs = [{ c: 0, w: edges[0] }];
      for (let k = 1; k < edges.length; k++) runs.push({ c: k % 2 === 1 ? 1 : 0, w: edges[k] - edges[k - 1] });
      runs.push({ c: edges.length % 2 === 1 ? 1 : 0, w: n - edges[edges.length - 1] });
      const rev = runs.slice().reverse();
      const code = decodeRuns(runs) || decodeRuns(rev) || decodeRuns8(runs) || decodeRuns8(rev);
      if (code) return code;
    }
  }
  return null;
}

/* Analyse d'une image (ImageData) : lignes horizontales (moyennées sur 5 px) puis lignes inclinées (±3°, ±7°).
 * Un code n'est rendu que s'il est lu sur au moins 2 lignes (aucune lecture « au hasard »). */
function sampleLine(img, y0, angle) {
  const { width, height, data } = img;
  const lum = new Float32Array(width);
  const t = Math.tan(angle);
  for (let x = 0; x < width; x++) {
    let acc = 0, cnt = 0;
    for (let dy = -2; dy <= 2; dy++) {
      const y = y0 + (x - width / 2) * t + dy;
      const yi = Math.floor(y); if (yi < 0 || yi >= height - 1) continue;
      const f = y - yi, o1 = (yi * width + x) * 4, o2 = o1 + width * 4;
      const a = 0.299 * data[o1] + 0.587 * data[o1 + 1] + 0.114 * data[o1 + 2];
      const b = 0.299 * data[o2] + 0.587 * data[o2 + 1] + 0.114 * data[o2 + 2];
      acc += a * (1 - f) + b * f; cnt++;
    }
    lum[x] = cnt ? acc / cnt : 255;
  }
  return lum;
}
function decodeImageData(img, band, opts) {
  band = band || [0.3, 0.7]; opts = opts || {};
  const { height } = img;
  const hits = {};
  const need = opts.need || 2;
  const tryLine = (y, ang) => {
    const code = decodeRow(sampleLine(img, y, ang));
    if (code) { hits[code] = (hits[code] || 0) + 1; if (hits[code] >= need + (code.length === 8 ? 1 : 0)) return code; }
    return null;
  };
  const rows = opts.rows || 24;
  // ordre « du centre vers les bords » : le code est en général au milieu du cadre
  const order = [];
  for (let r = 0; r < rows; r++) { const k = r % 2 ? (rows / 2 + (r + 1) / 2) : (rows / 2 - r / 2); order.push(Math.max(0, Math.min(rows - 1, Math.round(k)))); }
  for (const r of order) {
    const y = Math.floor(height * (band[0] + (band[1] - band[0]) * r / (rows - 1)));
    const c = tryLine(y, 0); if (c) return c;
  }
  for (const ang of [0.052, -0.052, 0.122, -0.122]) {
    for (let r = 2; r < rows - 2; r += 3) {
      const y = Math.floor(height * (band[0] + (band[1] - band[0]) * r / (rows - 1)));
      const c = tryLine(y, ang); if (c) return c;
    }
  }
  // une seule lecture valide (clé de contrôle OK) : on la renvoie comme « candidate » pour confirmation sur l'image suivante
  if (opts.candidates) { const k = Object.keys(hits); if (k.length === 1) return { candidate: k[0] }; }
  return null;
}

/* ---------- Caméra (navigateur uniquement) ----------
 * - n'analyse QUE la zone du cadre de visée (recalée sur l'affichage « cover » de la vidéo)
 * - calcul dans un Web Worker : l'écran reste fluide
 * - EAN-13/EAN-8 ; confirmation sur 2 lignes de la même image OU sur 2 images de suite
 * - BarcodeDetector natif utilisé en plus s'il existe
 * - lampe torche et zoom si l'iPhone les expose
 */
const Scanner = {
  stream: null, track: null, running: false, worker: null, busy: false, detector: null, lastCand: null, torchOn: false, zoomed: false,
  caps() { try { return this.track && this.track.getCapabilities ? this.track.getCapabilities() : {}; } catch (e) { return {}; } },
  async start(video, frameEl, onCode, onError, onReady) {
    this.stop();
    this.running = true; this.lastCand = null;
    try {
      if ('BarcodeDetector' in window) {
        try { const f = await window.BarcodeDetector.getSupportedFormats(); if (f.indexOf('ean_13') >= 0) this.detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }); } catch (e) { this.detector = null; }
      }
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } });
      this.track = this.stream.getVideoTracks()[0];
      const c = this.caps();
      try { if (c.focusMode && c.focusMode.indexOf('continuous') >= 0) await this.track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) {}
      video.srcObject = this.stream; video.setAttribute('playsinline', ''); video.muted = true;
      await video.play();
      if (onReady) onReady({ torch: !!c.torch, zoom: !!(c.zoom && c.zoom.max >= 1.8) });
      try { this.worker = new Worker('js/scan-worker.js'); } catch (e) { this.worker = null; }
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      // V5.7 (ST-10) : mode continu — la caméra reste ouverte ; un même code n'est relu qu'après 2,5 s
      const found = (code) => {
        if (!this.running) return true;
        if (code.length === 12) code = '0' + code;
        if (this.continuous) {
          const now = Date.now();
          if (now < (this.pauseUntil || 0) || (code === this.lastCode && now - (this.lastAt || 0) < 2500)) return false;
          this.lastCode = code; this.lastAt = now; this.pauseUntil = now + 900; this.lastCand = null;
          onCode(code); return false;
        }
        this.running = false; this.stop(); onCode(code); return true;
      };
      if (this.worker) {
        this.worker.onmessage = (ev) => {
          this.busy = false;
          const r = ev.data;
          if (!r) { this.lastCand = null; return; }
          if (r.code) { found(r.code); return; }
          if (r.candidate) { if (this.lastCand === r.candidate) found(r.candidate); else this.lastCand = r.candidate; }
        };
      }
      const grab = () => {
        // zone du cadre → coordonnées dans la vidéo (object-fit: cover)
        const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return null;
        const vr = video.getBoundingClientRect(), fr = frameEl.getBoundingClientRect();
        const scale = Math.max(vr.width / vw, vr.height / vh);
        const offX = (vr.width - vw * scale) / 2, offY = (vr.height - vh * scale) / 2;
        // horizontalement : TOUTE la largeur visible (un code tenu trop près dépasse du cadre) ;
        // verticalement : la bande du cadre + 20 % de marge
        let sx = (0 - offX) / scale, sw = vr.width / scale;
        let sy = (fr.top - vr.top - offY) / scale, sh = fr.height / scale;
        sy -= sh * 0.2; sh *= 1.4;
        sx = Math.max(0, sx); sy = Math.max(0, sy); sw = Math.min(vw - sx, sw); sh = Math.min(vh - sy, sh);
        const outW = Math.min(1100, Math.round(sw)); const outH = Math.max(60, Math.round(sh * outW / sw));
        canvas.width = outW; canvas.height = outH;
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
        return ctx.getImageData(0, 0, outW, outH);
      };
      const loop = async () => {
        if (!this.running) return;
        try {
          if (this.detector) {
            const r = await this.detector.detect(video);
            if (r && r[0] && r[0].rawValue) { if (found(r[0].rawValue)) return; }
          }
          if (!this.busy && !(this.continuous && Date.now() < (this.pauseUntil || 0))) {
            const img = grab();
            if (img) {
              if (this.worker) { this.busy = true; this.worker.postMessage({ w: img.width, h: img.height, buf: img.data.buffer }, [img.data.buffer]); }
              else {
                const r = decodeImageData(img, [0.08, 0.92], { rows: 22, candidates: true });
                if (r && typeof r === 'string') { if (found(r)) return; }
                else if (r && r.candidate) { if (this.lastCand === r.candidate) { if (found(r.candidate)) return; } else this.lastCand = r.candidate; } else this.lastCand = null;
              }
            }
          }
        } catch (e) { /* image suivante */ }
        if (!this.running) return;
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(loop); else requestAnimationFrame(loop);
      };
      loop();
    } catch (e) {
      this.stop();
      onError(e);
    }
  },
  async torch() {
    const c = this.caps(); if (!c.torch) return false;
    this.torchOn = !this.torchOn;
    try { await this.track.applyConstraints({ advanced: [{ torch: this.torchOn }] }); } catch (e) { this.torchOn = false; }
    return this.torchOn;
  },
  async zoom() {
    const c = this.caps(); if (!c.zoom) return false;
    this.zoomed = !this.zoomed;
    try { await this.track.applyConstraints({ advanced: [{ zoom: this.zoomed ? Math.min(2, c.zoom.max) : Math.max(1, c.zoom.min) }] }); } catch (e) { this.zoomed = false; }
    return this.zoomed;
  },
  stop() {
    this.running = false;
    if (this.worker) { this.worker.terminate(); this.worker = null; }
    this.busy = false;
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    this.stream = null; this.track = null; this.torchOn = false; this.zoomed = false;
  },
  /* Repli : décodage d'une photo du code-barres (plusieurs tailles et 2 orientations) */
  async decodeFile(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d', { willReadFrequently: true });
      for (const size of [1400, 900, 2000]) {
        for (const rot of [0, 90]) {
          const scale = Math.min(1, size / Math.max(img.width, img.height));
          const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
          canvas.width = rot ? h : w; canvas.height = rot ? w : h;
          ctx.save(); if (rot) { ctx.translate(h, 0); ctx.rotate(Math.PI / 2); } ctx.drawImage(img, 0, 0, w, h); ctx.restore();
          const code = decodeImageData(ctx.getImageData(0, 0, canvas.width, canvas.height), [0.1, 0.9], { rows: 40 });
          if (code && typeof code === 'string') return code;
        }
      }
      return null;
    } finally { URL.revokeObjectURL(url); }
  }
};

if (typeof module !== 'undefined') module.exports = { decodeRow, decodeImageData, eanChecksumOk, ean8ChecksumOk };
