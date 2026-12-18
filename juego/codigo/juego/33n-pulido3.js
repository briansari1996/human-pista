try {   // HumanCreator HC13 · Pulido III en el juego: traer la pose al Creator (A9), el niño con un modelo 3D con esqueleto (P6), lobo liviano en vivo (P7), modelos animados
const HC13 = (() => {
  const readPack = () => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' ? p : null; } catch (e) { return null; } };
  let PKG = readPack();
  /* ===== A9 · la última pose del niño (para mandarla al Creator) ===== */
  let LASTQ = null; const hp = self.HM_POSE; self.HM_POSE = function (q) { if (hp) hp.apply(this, arguments); LASTQ = q; };
  /* ===== P6 · el niño con un modelo 3D con esqueleto ===== */
  const KR = { head, chest, pelvis, neck, armL, armR, legL, legR };
  let ST = null, cfgSig = '', loading = 0, hid = [];
  const cfg = () => { if (self.HM_PISTA_SIN3D) return null; const G = PKG && PKG.look && PKG.look.nino && PKG.look.nino.glb; return G && G.id && G.on !== false && G.map ? G : null; };
  function hideKid(on) {
    if (on) { hid = []; model.traverse(o => { if (o.isMesh && o.visible && !(ST && isIn(o, ST.holder))) { o.visible = false; hid.push(o); } }); }
    else { for (const o of hid) o.visible = true; hid = []; }
  }
  const isIn = (o, p) => { for (let x = o; x; x = x.parent) if (x === p) return true; return false; };
  function detach() { if (!ST) return; hideKid(false); ST.holder.parent && ST.holder.parent.remove(ST.holder); ST = null; }
  function setup() {
    const G = cfg(), sig = JSON.stringify(G || null); if (sig === cfgSig) return; cfgSig = sig; detach(); if (!G || !self.HM_GLB || !HM_GLB.rig) return;
    const my = ++loading;
    HM_GLB.rig(G.id).then(Rg => {
      if (my !== loading) return; HM_GLB.toonize(Rg.root, G.est === 'original' ? 'original' : 'dibujo');
      const st = HM_RIG.attach(KR, model, Rg, G.map); if (!st) { flash('Ese modelo 3D no tiene cadera reconocible', '#ffb46a'); return; }
      st.k0 = typeof G.k === 'number' ? Math.max(0.6, Math.min(1.6, G.k)) : 1; Rg.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      ST = st; hideKid(true);
    }).catch(e => console.warn('[modelo del niño]', e));
  }
  /* ===== P7 · lobo liviano al vuelo ===== */
  let lvNow = self.HM_W3LV || 'normal'; const LVG = {};
  function liviano() {
    if (!self.HM_LIVIANO || !self.HM_W3BASE) return; const lv = HM_LIVIANO.level(PKG); if (lv === lvNow) return; lvNow = lv;
    const g = LVG[lv] || (LVG[lv] = HM_LIVIANO.apply(self.HM_W3BASE, lv));
    for (const P of PETS) if (P.g) P.g.traverse(o => { if (o.isSkinnedMesh && o.userData.hm3d && o.geometry !== g) o.geometry = g; });
  }
  /* ===== cada cuadro: después de posar y apoyar los pies, antes de dibujar ===== */
  { const r0 = renderer.render.bind(renderer); renderer.render = function (s, c) {
      if (ST && s === scene) { try { const H = self.HM_HC11; if (H && H.PF.need) { H.PF.need = false; H.feet(); } HM_RIG.update(ST, model); } catch (e) {} }
      return r0(s, c); }; }
  function tick(dt) { try { HM_GLB.tick(dt); } catch (e) {} }
  const prevX = self.HM_EXTRA3; self.HM_EXTRA3 = (p, why) => { if (prevX) prevX(p, why); if (why === 'fase') return; PKG = p || null; try { setup(); } catch (e) {} try { liviano(); } catch (e) {} };
  setTimeout(() => { try { setup(); } catch (e) {} }, 300);
  try { const ch = new BroadcastChannel('hm-studio'); ch.addEventListener('message', e => { const d = e.data || {}; if (d.type !== 'hc13pide') return; const q = LASTQ ? Object.assign({}, LASTQ) : null; for (const k in q) if (typeof q[k] !== 'number' || !isFinite(q[k])) delete q[k];
      ch.postMessage({ type: 'hc13pose', q, st: pl.state, ph: (() => { try { return PH.i | 0; } catch (er) { return 0; } })() }); try { flash('📸 Pose enviada al Creator', '#9ffff2'); } catch (er) {} }); } catch (e) {}
  return { tick, setup, get ST() { return ST; }, get LASTQ() { return LASTQ; } };
})();
self.HM_HC13 = HC13;
const prevF13 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF13) prevF13(dt, now); try { HC13.tick(dt); } catch (e) {} };
} catch (e) { console.error('HumanCreator pulido III', e); }
