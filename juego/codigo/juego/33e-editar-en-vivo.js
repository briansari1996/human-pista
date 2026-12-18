try {   // HumanCreator HC4 · editar dentro del juego en vivo (solo dentro del Creator: ?embed=1)
if (/[?&]embed=1/.test(location.search)) (() => {
  const REG = (typeof HM_PROPS === 'object' && HM_PROPS.reg) || {}, CH = new BroadcastChannel('hm-studio');
  const ED = { on: false, sel: null, drag: null, helper: null };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const css = document.createElement('style');
  css.textContent = `#hcEdBar{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:60;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:96vw;padding:8px;border-radius:16px;background:rgba(13,11,20,.86);border:1px solid rgba(255,210,122,.55)}
#hcEdBar[hidden],#hcEdTip[hidden]{display:none!important}#hcEdBar button{min-width:46px;min-height:44px;border-radius:11px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#f1ebe2;font:700 15px system-ui,sans-serif}#hcEdBar button.w{color:#ffb38a}#hcEdBar button.ok{background:#ffd27a;color:#1b1726}
#hcEdTip{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);z-index:60;padding:7px 14px;border-radius:999px;background:rgba(255,210,122,.95);color:#1b1726;font:800 14px system-ui,sans-serif;pointer-events:none}`;
  document.head.appendChild(css);
  const TIP = document.createElement('div'); TIP.id = 'hcEdTip'; TIP.hidden = true; TIP.textContent = '✥ Modo edición · toca un objeto tuyo'; document.body.appendChild(TIP);
  const BAR = document.createElement('div'); BAR.id = 'hcEdBar'; BAR.hidden = true;
  BAR.innerHTML = [['rl', '↺', 'Girar a la izquierda'], ['rr', '↻', 'Girar a la derecha'], ['up', '▲', 'Subir'], ['dn', '▼', 'Bajar'], ['sm', '−', 'Más chico'], ['bg', '+', 'Más grande'], ['del', '🗑', 'Borrar', 'w'], ['ok', '✓', 'Listo', 'ok']].map(([k, t, n, c]) => `<button type="button" data-e="${k}" title="${n}" aria-label="${n}"${c ? ` class="${c}"` : ''}>${t}</button>`).join('');
  document.body.appendChild(BAR);
  const owner = o => { while (o) { if (o.userData && o.userData.hcId) return o.userData.hcId; o = o.parent; } return null; };
  function bound(R) { const b = new THREE.Box3(); for (const o of R.objs) if (o.parent) b.expandByObject(o); return b; }
  function mark() {
    if (ED.helper) { scene.remove(ED.helper); ED.helper = null; }
    const R = ED.sel && REG[ED.sel]; if (!R) return; const b = bound(R); if (b.isEmpty()) return;
    ED.helper = new THREE.Box3Helper(b.expandByScalar(0.08), 0xffd27a); ED.helper.material.depthTest = false; ED.helper.renderOrder = 9; scene.add(ED.helper);
  }
  function select(id) { ED.sel = id; BAR.hidden = !id; TIP.hidden = !ED.on || !!id; mark(); if (id) CH.postMessage({ type: 'pick', id }); }
  /* ----- cambios locales (lo que se ve al tiro; el Creator guarda) ----- */
  const vivoMove = (R, dx, dz, dy) => { const V = R.vivo; if (!V) return; V.x += dx; V.z += dz; if (V.y0 !== undefined) V.y0 += dy; if (V.top !== undefined) V.top += dy; if (V.base !== undefined) V.base += dy; };
  function move(R, dx, dz, dy) {
    for (const o of R.objs) { o.position.x += dx; o.position.z += dz; o.position.y += dy; }
    for (const b of R.boxes) { b.min.x += dx; b.max.x += dx; b.min.z += dz; b.max.z += dz; b.min.y += dy; b.max.y += dy; }
    R.x += dx; R.z += dz; vivoMove(R, dx, dz, dy);
  }
  function turn(R, a) {
    const c = Math.cos(a), s = Math.sin(a);
    for (const o of R.objs) { const dx = o.position.x - R.x, dz = o.position.z - R.z; o.position.x = R.x + dx * c + dz * s; o.position.z = R.z - dx * s + dz * c; o.rotation.y += a; }
    for (const b of R.boxes) { const hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2, mx = (b.min.x + b.max.x) / 2 - R.x, mz = (b.min.z + b.max.z) / 2 - R.z, nx = R.x + mx * c + mz * s, nz = R.z - mx * s + mz * c;
      const ex = Math.abs(hx * c) + Math.abs(hz * s), ez = Math.abs(hx * s) + Math.abs(hz * c); b.min.x = nx - ex; b.max.x = nx + ex; b.min.z = nz - ez; b.max.z = nz + ez; }
  }
  function grow(R, k) {
    let base = Infinity; for (const b of R.boxes) base = Math.min(base, b.min.y); if (!isFinite(base)) base = 0;
    for (const o of R.objs) { o.position.x = R.x + (o.position.x - R.x) * k; o.position.z = R.z + (o.position.z - R.z) * k; o.position.y = base + (o.position.y - base) * k; o.scale.multiplyScalar(k); }
    for (const b of R.boxes) { const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, nx = R.x + (cx - R.x) * k, nz = R.z + (cz - R.z) * k, hx = (b.max.x - b.min.x) / 2 * k, hz = (b.max.z - b.min.z) / 2 * k;
      b.min.x = nx - hx; b.max.x = nx + hx; b.min.z = nz - hz; b.max.z = nz + hz; b.min.y = base + (b.min.y - base) * k; b.max.y = base + (b.max.y - base) * k; }
  }
  BAR.addEventListener('click', e => {
    const b = e.target.closest('[data-e]'); if (!b) return; e.stopPropagation(); const R = ED.sel && REG[ED.sel]; const k = b.dataset.e;
    if (k === 'ok') { select(null); return; } if (!R) return;
    if (k === 'rl' || k === 'rr') { const a = (k === 'rl' ? 15 : -15) * Math.PI / 180; turn(R, a); CH.postMessage({ type: 'edit', id: ED.sel, dry: k === 'rl' ? 15 : -15 }); }
    else if (k === 'up' || k === 'dn') { const dy = k === 'up' ? 0.25 : -0.25; move(R, 0, 0, dy); CH.postMessage({ type: 'edit', id: ED.sel, dy }); }
    else if (k === 'sm' || k === 'bg') { const f = k === 'bg' ? 1.1 : 1 / 1.1; grow(R, f); CH.postMessage({ type: 'edit', id: ED.sel, k: f }); }
    else if (k === 'del') { for (const o of R.objs) o.visible = false; for (const b of R.boxes) { b.min.y = -100; b.max.y = -99; } CH.postMessage({ type: 'del', id: ED.sel }); delete REG[ED.sel]; select(null); return; }
    mark();
  });
  /* ----- tocar y arrastrar en el juego ----- */
  const pick = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const list = []; for (const id in REG) for (const o of REG[id].objs) if (o.visible !== false) list.push(o);
    const h = ray.intersectObjects(list, true)[0]; return h ? { id: owner(h.object), p: h.point } : null; };
  canvas.addEventListener('pointerdown', e => {
    if (!ED.on) return; const h = pick(e); if (!h || !h.id) return;
    e.preventDefault(); e.stopImmediatePropagation(); try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    if (h.id !== ED.sel) select(h.id);
    plane.constant = -h.p.y; ED.drag = { id: e.pointerId, x: h.p.x, z: h.p.z, dx: 0, dz: 0 };
  }, true);
  canvas.addEventListener('pointermove', e => {
    const D = ED.drag; if (!D || D.id !== e.pointerId) return; e.preventDefault(); e.stopImmediatePropagation();
    const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return; const R = REG[ED.sel]; if (!R) return;
    const nx = hit.x - D.x, nz = hit.z - D.z; move(R, nx - D.dx, nz - D.dz, 0); D.dx = nx; D.dz = nz; mark();
  }, true);
  const up = e => { const D = ED.drag; if (!D || D.id !== e.pointerId) return; e.stopImmediatePropagation(); ED.drag = null; if (Math.hypot(D.dx, D.dz) > 0.02) CH.postMessage({ type: 'edit', id: ED.sel, dx: D.dx, dz: D.dz }); };
  canvas.addEventListener('pointerup', up, true); canvas.addEventListener('pointercancel', up, true);
  CH.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'editMode') { ED.on = !!d.on; TIP.hidden = !ED.on || !!ED.sel; if (!ED.on) select(null); } });
  self.HM_EDIT = ED;
})();
} catch (e) { console.error('HumanCreator editar en vivo', e); }
