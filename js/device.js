/* Outils appareil : photos (IndexedDB), écran allumé, bip sonore. */
const PhotoDB = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const rq = indexedDB.open('ma-seche', 1);
      rq.onupgradeneeded = () => { rq.result.createObjectStore('photos'); };
      rq.onsuccess = () => { this._db = rq.result; res(this._db); };
      rq.onerror = () => rej(rq.error);
    });
  },
  async put(id, blob) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').put(blob, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
  async get(id) { const db = await this.open(); return new Promise((res, rej) => { const rq = db.transaction('photos').objectStore('photos').get(id); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => rej(rq.error); }); },
  async del(id) { const db = await this.open(); return new Promise((res) => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').delete(id); tx.oncomplete = res; }); },
  async keys() { const db = await this.open(); return new Promise((res) => { const rq = db.transaction('photos').objectStore('photos').getAllKeys(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => res([]); }); },
  async clear() { const db = await this.open(); return new Promise((res) => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').clear(); tx.oncomplete = res; }); }
};

/* Réduit une photo (max 700 px, JPEG ~0,75) pour économiser la place */
async function compressImage(file, max) {
  max = max || 700;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.75));
  } finally { URL.revokeObjectURL(url); }
}
function blobToDataURL(blob) { return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); }); }
async function dataURLToBlob(d) { return (await fetch(d)).blob(); }

/* Écran allumé : API officielle, sinon micro-vidéo silencieuse en boucle */
const KeepAwake = {
  lock: null, video: null, wanted: false, mode: null,
  async on() {
    this.wanted = true;
    try {
      if ('wakeLock' in navigator) {
        this.lock = await navigator.wakeLock.request('screen');
        this.mode = 'api';
        this.lock.addEventListener('release', () => { this.lock = null; });
        return this.mode;
      }
    } catch (e) { /* repli vidéo */ }
    try {
      if (!this.video) {
        const v = document.createElement('video');
        v.src = 'assets/keepawake.mp4'; v.loop = true; v.muted = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
        v.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0.01;pointer-events:none;bottom:0;left:0';
        document.body.appendChild(v); this.video = v;
      }
      await this.video.play(); this.mode = 'video';
    } catch (e) { this.mode = null; }
    return this.mode;
  },
  off() {
    this.wanted = false;
    if (this.lock) { this.lock.release().catch(() => {}); this.lock = null; }
    if (this.video) { this.video.pause(); }
    this.mode = null;
  }
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && KeepAwake.wanted) KeepAwake.on(); });

/* Bip (WebAudio) — débloqué au premier toucher */
const Beep = {
  ctx: null,
  unlock() { try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) {} },
  play(times) {
    this.unlock(); if (!this.ctx) return;
    times = times || 3;
    for (let i = 0; i < times; i++) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.value = 880; o.type = 'sine';
      const t0 = this.ctx.currentTime + i * 0.32;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g).connect(this.ctx.destination); o.start(t0); o.stop(t0 + 0.25);
    }
  }
};
document.addEventListener('touchstart', () => Beep.unlock(), { once: true, passive: true });
document.addEventListener('click', () => Beep.unlock(), { once: true });

/* V5.5 — voix française (séances SP-06, marche M-04). Hors ligne : les voix de l'iPhone sont intégrées. */
const Speak = {
  voice: null,
  pick() {
    try {
      const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
      this.voice = vs.find(v => /fr[-_]BE/i.test(v.lang)) || vs.find(v => /fr[-_]FR/i.test(v.lang) && /Thomas|Amélie|Audrey|Marie/i.test(v.name)) || vs.find(v => /^fr/i.test(v.lang)) || null;
    } catch (e) { this.voice = null; }
  },
  unlock() { try { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} },
  say(text) {
    try {
      if (!window.speechSynthesis || !text) return false;
      if (!this.voice) this.pick();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = (this.voice && this.voice.lang) || 'fr-FR'; if (this.voice) u.voice = this.voice; u.rate = 1; u.pitch = 1;
      speechSynthesis.speak(u); this.last = text; return true;
    } catch (e) { return false; }
  }
};
try { if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => Speak.pick(); } catch (e) {}
