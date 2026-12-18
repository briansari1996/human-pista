/* ---------- HumanCreator HC6 · tus sonidos (mp3, ogg, wav, m4a) ----------
   Se guardan en este aparato (IndexedDB 'hm-audio'), igual que los modelos 3D: el paquete solo lleva su id.
   El juego y el Creator usan el mismo código. */
const HM_AUD = (() => {
  const DBN = 'hm-audio', ST = 'f'; let DB = null;
  const idb = () => DB || (DB = new Promise((res, rej) => {
    try { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST, { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }
    catch (e) { rej(e); }
  }));
  const tx = (mode, fn) => idb().then(db => new Promise((res, rej) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q ? q.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort')); }));
  const URLS = {};
  async function put(file) {
    const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    let dur = 0; try { dur = await new Promise(r => { const a = new Audio(); a.preload = 'metadata'; const u = URL.createObjectURL(file); a.onloadedmetadata = () => { r(a.duration || 0); URL.revokeObjectURL(u); }; a.onerror = () => { r(0); URL.revokeObjectURL(u); }; a.src = u; setTimeout(() => r(0), 4000); }); } catch (e) {}
    const rec = { id, n: String(file.name || 'sonido').replace(/\.[a-z0-9]+$/i, '').slice(0, 40), size: file.size, dur: Math.round(dur * 10) / 10, type: file.type || 'audio/mpeg', blob: file };
    await tx('readwrite', s => s.put(rec)); return { id, n: rec.n, size: rec.size, dur: rec.dur };
  }
  const get = id => { const E = self.HM_EMB && HM_EMB.aud && HM_EMB.aud[id]; if (E) { if (!E.blob) { const b = atob(E.b), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); E.blob = new Blob([u], { type: E.t || 'audio/mpeg' }); } return Promise.resolve({ id, n: E.n, blob: E.blob, type: E.t }); } return tx('readonly', s => s.get(id)).then(r => r || null); };   // HC14: un juego compartido trae sus sonidos adentro
  async function url(id) { if (URLS[id]) return URLS[id]; const r = await get(id); if (!r || !r.blob) return null; return (URLS[id] = URL.createObjectURL(r.blob)); }
  const list = () => tx('readonly', s => s.getAll()).then(L => (L || []).map(r => ({ id: r.id, n: r.n, size: r.size, dur: r.dur })));
  const del = id => tx('readwrite', s => s.delete(id)).then(() => { if (URLS[id]) { URL.revokeObjectURL(URLS[id]); delete URLS[id]; } });
  const rename = (id, n) => tx('readwrite', s => { const q = s.get(id); q.onsuccess = () => { if (q.result) { q.result.n = String(n).slice(0, 40); s.put(q.result); } }; return null; });
  return { put, get, url, list, del, rename };
})();
self.HM_AUD = HM_AUD;
