/* Ce qui est gardé, uniquement sur l'appareil : le profil (localStorage) et quelques prises (IndexedDB). */
import { neuf } from './cerveau/eleve.js';
const CLE = 'luette.eleve.1';
export function charge() { try { const s = localStorage.getItem(CLE); if (s) { const e = JSON.parse(s), n = neuf(); return { ...n, ...e, reglages: { ...n.reglages, ...e.reglages }, comp: { ...n.comp, ...e.comp } }; } } catch { /* stockage refusé */ } return neuf(); }
export function garde(el) { try { localStorage.setItem(CLE, JSON.stringify(el)); } catch { /* idem */ } }
let base; const memoire = new Map();
const ouvre = () => (base ||= new Promise((ok) => { try { const r = indexedDB.open('luette', 1); r.onupgradeneeded = () => r.result.createObjectStore('prises'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } }));
export async function range(cle, pcm, sr, plus = {}) {
  const q = new Int16Array(pcm.length); for (let i = 0; i < q.length; i++) q[i] = Math.max(-1, Math.min(1, pcm[i])) * 32767;
  const v = { sr, q, t: Date.now(), ...plus }; memoire.set(cle, v); const b = await ouvre(); if (!b) return; await new Promise((ok) => { try { const t = b.transaction('prises', 'readwrite'); t.objectStore('prises').put(v, cle); t.oncomplete = t.onerror = t.onabort = () => ok(); } catch { ok(); } });
}
export async function reprend(cle) {
  let v = memoire.get(cle); if (!v) { const b = await ouvre(); if (b) v = await new Promise((ok) => { const r = b.transaction('prises').objectStore('prises').get(cle); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); }
  if (!v) return null; const pcm = new Float32Array(v.q.length); for (let i = 0; i < pcm.length; i++) pcm[i] = v.q[i] / 32767; return { ...v, pcm };
}
export async function vide() { try { localStorage.removeItem(CLE); } catch { /* rien */ } memoire.clear(); const b = await ouvre(); if (b) await new Promise((ok) => { const t = b.transaction('prises', 'readwrite'); t.objectStore('prises').clear(); t.oncomplete = t.onerror = () => ok(); }); }

export function wav(pcm, sr) {
  const b = new DataView(new ArrayBuffer(44 + pcm.length * 2)), s = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); b.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true); return new Blob([b], { type: 'audio/wav' });
}
export async function partage(blob, nom, titre) {
  const f = new File([blob], nom, { type: blob.type }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: titre }); return 'partage'; } catch (e) { if (e.name === 'AbortError') return 'annule'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); return 'fichier';
}
