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
      if (edges.length < 60) continue;
      const runs = [{ c: 0, w: edges[0] }];
      for (let k = 1; k < edges.length; k++) runs.push({ c: k % 2 === 1 ? 1 : 0, w: edges[k] - edges[k - 1] });
      runs.push({ c: edges.length % 2 === 1 ? 1 : 0, w: n - edges[edges.length - 1] });
      let code = decodeRuns(runs);
      if (code) return code;
      code = decodeRuns(runs.slice().reverse());
      if (code) return code;
    }
  }
  return null;
}

/* Analyse d'une image (ImageData) : plusieurs lignes dans la bande centrale */
function decodeImageData(img, band) {
  band = band || [0.3, 0.7];
  const { width, height, data } = img;
  const hits = {};
  const rows = 18;
  for (let r = 0; r < rows; r++) {
    const y = Math.floor(height * (band[0] + (band[1] - band[0]) * r / (rows - 1)));
    // moyenne de 5 lignes voisines : divise le bruit du capteur par ~2
    const lum = new Float32Array(width);
    let cnt = 0;
    for (let yy = Math.max(0, y - 2); yy <= Math.min(height - 1, y + 2); yy++) {
      let o = yy * width * 4; cnt++;
      for (let x = 0; x < width; x++, o += 4) lum[x] += 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
    }
    for (let x = 0; x < width; x++) lum[x] /= cnt;
    const code = decodeRow(lum);
    if (code) { hits[code] = (hits[code] || 0) + 1; if (hits[code] >= 2) return code; }
  }
  return null;
}

/* ---------- Caméra (navigateur uniquement) ---------- */
const Scanner = {
  stream: null, raf: null, detector: null, lastHits: {},
  async start(video, onCode, onError) {
    this.lastHits = {};
    try {
      if ('BarcodeDetector' in window) {
        try {
          const formats = await window.BarcodeDetector.getSupportedFormats();
          if (formats.indexOf('ean_13') >= 0) this.detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] });
        } catch (e) { this.detector = null; }
      }
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      video.srcObject = this.stream; video.setAttribute('playsinline', ''); video.muted = true;
      await video.play();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      let last = 0;
      const tick = async (ts) => {
        if (!this.stream) return;
        if (ts - last > 160 && video.videoWidth) {
          last = ts;
          let code = null;
          if (this.detector) {
            try { const r = await this.detector.detect(video); if (r && r[0]) code = r[0].rawValue; } catch (e) { /* on bascule sur le décodeur maison */ }
          }
          if (!code) {
            const w = video.videoWidth, h = video.videoHeight;
            canvas.width = w; canvas.height = h;
            ctx.drawImage(video, 0, 0, w, h);
            code = decodeImageData(ctx.getImageData(0, 0, w, h), [0.35, 0.65]);
            if (!code) { this.lastHits = {}; }
          }
          if (code) {
            if (code.length === 12) code = '0' + code; // UPC-A → EAN-13
            this.lastHits[code] = (this.lastHits[code] || 0) + 1;
            if (this.detector || this.lastHits[code] >= 1) { this.stop(); onCode(code); return; }
          }
        }
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    } catch (e) {
      this.stop();
      onError(e);
    }
  },
  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    this.stream = null;
  },
  /* Repli : décodage d'une photo du code-barres */
  async decodeFile(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d', { willReadFrequently: true });
      for (const rot of [0, 90]) {
        const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        canvas.width = rot ? h : w; canvas.height = rot ? w : h;
        ctx.save();
        if (rot) { ctx.translate(h, 0); ctx.rotate(Math.PI / 2); }
        ctx.drawImage(img, 0, 0, w, h); ctx.restore();
        const code = decodeImageData(ctx.getImageData(0, 0, canvas.width, canvas.height), [0.15, 0.85]);
        if (code) return code;
      }
      return null;
    } finally { URL.revokeObjectURL(url); }
  }
};

if (typeof module !== 'undefined') module.exports = { decodeRow, decodeImageData, eanChecksumOk };
