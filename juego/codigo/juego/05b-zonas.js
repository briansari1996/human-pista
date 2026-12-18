/* ---------- v14 · zonas del mundo (StudioHuman → Mundo → Zonas) ----------
   Una zona es un lugar con nombre: su forma (rectángulo o círculo), su suelo y su altura. Por ahora están "vacías":
   se ven en el juego (suelo y borde suave) y al entrar aparece su nombre. Después se llenan con objetos del mapa.
   Con altura, la zona es una meseta que se pisa y se trepa (como cualquier caja). Se arman antes de que las mascotas calculen sus caminos. */
const HM_ZONAS = (() => { try {
  let list = [];
  try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo && Array.isArray(p.mundo.zonas)) list = p.mundo.zonas.slice(0, 24); } catch (e) {}
  const W = WORLD, OUT = { n: 0, list: [] };
  const n = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const col = (v, d) => typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? parseInt(v.replace('#', ''), 16) : typeof v === 'number' && isFinite(v) ? v : d;
  const SUELO = { marca: 0xc9b4ff, pasto: 0x5d8f45, tierra: 0x7a5a3e, piedra: 0x8f8b84, arena: 0xd9c08a, nieve: 0xeef3f8, luz: 0x9ffff2 };
  const solid = (cx, cz, w, d, y0, h) => boxes.push({ min: new V3(cx - w / 2, y0, cz - d / 2), max: new V3(cx + w / 2, y0 + h, cz + d / 2), id: boxes.length });
  for (const z0 of list) {
    if (!z0 || typeof z0 !== 'object') continue;
    try {
      const x = n(z0.x, 0, -80, 80), z = n(z0.z, 0, -80, 80), circ = z0.f === 'circ', w = n(z0.w, 12, 2, 80), d = circ ? w : n(z0.d, 12, 2, 80), y = n(z0.y, 0, 0, 8);
      const s = SUELO[z0.s] !== undefined ? z0.s : 'pasto', c = col(z0.c, SUELO[s]), glow = s === 'luz';
      const mat = o => { const m = W.worldMat(c, Object.assign(glow ? { emissive: new THREE.Color(c).multiplyScalar(0.35).getHex() } : {}, o || {})); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; };
      if (y > 0.02) {                                                    // meseta: se sube trepando o con una rampa/escalera del mapa
        const g = circ ? new THREE.CylinderGeometry(w / 2, w / 2 * 1.02, y, 40) : new THREE.BoxGeometry(w, y, d), m = new THREE.Mesh(g, mat());
        m.position.set(x, y / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m); if (y > 0.3) W.outline(m, 0.006);
        if (circ) { const N = Math.max(6, Math.min(16, Math.round(w / 2))), sw = w / N; for (let i = 0; i < N; i++) { const xc = -w / 2 + sw * (i + 0.5), half = Math.sqrt(Math.max(0, (w / 2) ** 2 - xc * xc)); if (half > 0.1) solid(x + xc, z, sw, half * 2 * 0.98, 0, y); } }
        else solid(x, z, w, d, 0, y);
      } else if (s !== 'marca') {                                         // suelo plano
        const g = circ ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, d), m = new THREE.Mesh(g, mat()); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.035, z); m.receiveShadow = true; m.userData.drape = 1; scene.add(m);
      }
      if (z0.borde !== false) {                                            // borde suave que brilla un poco
        const top = Math.max(y, 0.04) + 0.03, bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.35), transparent: true, opacity: 0.55, depthWrite: false });
        if (circ) { const t = new THREE.Mesh(new THREE.TorusGeometry(w / 2, 0.05, 6, 64), bm); t.rotation.x = Math.PI / 2; t.position.set(x, top, z); scene.add(t); }
        else for (const [bx, bz, bw, bd] of [[x, z - d / 2, w, 0.1], [x, z + d / 2, w, 0.1], [x - w / 2, z, 0.1, d], [x + w / 2, z, 0.1, d]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.05, bd), bm); b.position.set(bx, top, bz); scene.add(b); }
      }
      OUT.list.push({ id: typeof z0.id === 'string' ? z0.id : '', n: String(z0.n || 'Zona').slice(0, 40), x, z, w, d, circ, ver: z0.ver !== false, c, v: { s: n(z0.ms, 1, 0, 2), k: n(z0.mc, 1, 0.6, 1.6), b: n(z0.mb, 1, 0.6, 1.5), t: typeof z0.mt === 'string' && /^#[0-9a-f]{6}$/i.test(z0.mt) ? z0.mt : '', tf: n(z0.mtf, 0, 0, 1) } });
    } catch (e) {}
  }
  OUT.n = OUT.list.length;
  OUT.at = (px, pz) => { for (let i = OUT.list.length - 1; i >= 0; i--) { const Z = OUT.list[i]; if (Z.circ ? Math.hypot(px - Z.x, pz - Z.z) <= Z.w / 2 : Math.abs(px - Z.x) <= Z.w / 2 && Math.abs(pz - Z.z) <= Z.d / 2) return Z; } return null; };
  if (OUT.n) {                                                           // al entrar: el nombre de la zona, arriba y suave
    const el = document.createElement('div'); el.id = 'zonaBan';
    el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translate(-50%,-8px);padding:7px 16px;border-radius:999px;background:rgba(13,11,20,.62);color:#f1ebe2;font:600 15px "Cormorant Garamond",serif;letter-spacing:.06em;pointer-events:none;opacity:0;transition:opacity .5s,transform .5s;z-index:30;white-space:nowrap';
    document.body.appendChild(el);
    let cur = null, hideT = 0;
    setInterval(() => {
      try {
        if (typeof pl === 'undefined' || document.hidden) return;
        const Z = OUT.at(pl.pos.x, pl.pos.z);
        if (Z !== cur) { cur = Z; OUT.cur = Z; try { dispatchEvent(new CustomEvent('hm-zona', { detail: Z })); } catch (e) {} if (Z && Z.ver) { el.textContent = '◇ ' + Z.n; el.style.borderBottom = '2px solid #' + Z.c.toString(16).padStart(6, '0'); el.style.opacity = '1'; el.style.transform = 'translate(-50%,0)'; hideT = 9; } }
        if (hideT > 0 && --hideT === 0) { el.style.opacity = '0'; el.style.transform = 'translate(-50%,-8px)'; }
      } catch (e) {}
    }, 300);
  }
  return OUT;
} catch (e) { console.error('StudioHuman zonas', e); return { n: 0, list: [], at: () => null }; } })();
