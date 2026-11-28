/* Décodage des codes-barres hors du fil principal (l'écran reste fluide). */
self.window = self;
importScripts('scanner.js');
self.onmessage = (ev) => {
  const { w, h, buf } = ev.data;
  try {
    const r = decodeImageData({ width: w, height: h, data: new Uint8ClampedArray(buf) }, [0.08, 0.92], { rows: 22, candidates: true });
    if (r && typeof r === 'string') self.postMessage({ code: r });
    else if (r && r.candidate) self.postMessage({ candidate: r.candidate });
    else self.postMessage(null);
  } catch (e) { self.postMessage(null); }
};
