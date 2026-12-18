/* Niño 3D oficial: su material (el mismo en el juego y en el Creator). HM_N3DMAT.create() da uniformes propios y los materiales.
   Lo usan juego/33p-nino3d.js y studio/18s-nino3d.js. */
self.HM_N3DMAT = (() => {
  const ELEM = { todo: ['Todo', '#f2c14e'], espiritu: ['Espíritu', '#c48bff'], fuego: ['Fuego', '#ff6a2a'], agua: ['Agua', '#38c6ff'], tierra: ['Tierra', '#8fd14f'], aire: ['Aire', '#dff6ff'] };
  /* Expresiones: parámetros de la cara dibujada (párpado, ceño, sonrisa, boca abierta, pupila). El juego las elige solo
     (pelea, golpe, meditar, cansado, caída…) y el Creator → Escultor → Cara deja retocarlas y esculpirles una forma propia. */
  const EXPR = {
    neutral: { n: 'Neutral', lid: 0, brow: 0, smile: 0, open: 0, pup: 1 },
    alegre: { n: 'Alegre', lid: 0.18, brow: -0.1, smile: 1, open: 0.25, pup: 1 },
    determinado: { n: 'Determinado', lid: 0.22, brow: 0.55, smile: -0.15, open: 0, pup: 0.95 },
    enojado: { n: 'Enojado', lid: 0.28, brow: 1, smile: -0.6, open: 0.12, pup: 0.85 },
    triste: { n: 'Triste', lid: 0.3, brow: -0.85, smile: -0.8, open: 0, pup: 1.05 },
    sorpresa: { n: 'Sorpresa', lid: -0.35, brow: -0.35, smile: 0, open: 0.6, pup: 0.75 },
    dolor: { n: 'Dolor', lid: 0.6, brow: 0.8, smile: -0.7, open: 0.35, pup: 0.9 },
    cansado: { n: 'Cansado', lid: 0.5, brow: -0.3, smile: -0.25, open: 0.08, pup: 1 },
    calma: { n: 'Calma', lid: 1.05, brow: -0.15, smile: 0.35, open: 0, pup: 1 }
  };
  const EKEYS = ['lid', 'brow', 'smile', 'open', 'pup'];
  // mezcla de a poco los uniformes hacia una expresión (k = 0…1 de este cuadro)
  function face(U, P, k) { const T = { lid: U.uLid, brow: U.uBrow, smile: U.uSmile, open: U.uOpen, pup: U.uPup }; for (const e of EKEYS) { const v = P && P[e] !== undefined ? P[e] : EXPR.neutral[e]; T[e].value += (v - T[e].value) * Math.min(1, k); } }
  function create() {
    const U = {
      uTime: { value: 0 }, uN3Light: { value: new THREE.Vector3(0.5, 0.8, 0.6) }, uLk: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) },
      uElem: { value: new THREE.Color(ELEM.todo[1]) }, uEnergy: { value: 0.6 }, uBurst: { value: 0 }, uShadow: { value: 0 }, uSplit: { value: 0 },
      uL: { value: 1 }, uFlexO: { value: new THREE.Vector3() }, uFlexW: { value: 0.3 }, uRune: { value: new THREE.Vector3() }, uEyeR: { value: new THREE.Vector3() }, uEyeL: { value: new THREE.Vector3() }, uMouth: { value: new THREE.Vector3() }, uEyeS: { value: 0 }, uBlink: { value: 0 },
      uLid: { value: 0 }, uBrow: { value: 0 }, uSmile: { value: 0 }, uOpen: { value: 0 }, uPup: { value: 1 }   // expresión de la cara (EXPR)
    };
    const VERT = `#include <common>
  #include <skinning_pars_vertex>
  #include <morphtarget_pars_vertex>
  #include <fog_pars_vertex>
  attribute vec3 acol; attribute float _ao; attribute float _glow; attribute float _face; attribute float _flex; uniform vec3 uFlexO; uniform float uFlexW, uTime;
  varying vec3 vN; varying vec3 vPos; varying vec3 vW; varying vec3 vCol; varying float vAO; varying float vGlow; varying float vFace;
  void main(){
    vPos = position; vCol = acol; vAO = _ao; vGlow = _glow; vFace = _face;
    #include <skinbase_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    { float fx = _flex * _flex; transformed += (uFlexO + vec3(sin(uTime * 2.7 + position.y * 25.0), 0.0, cos(uTime * 2.1 + position.x * 25.0)) * 0.006 * uFlexW) * fx; }   // pelo y telas con inercia
    #include <project_vertex>
    #include <fog_vertex>
    vN = normalize(mat3(modelMatrix) * objectNormal); vW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  }`;
    const FRAG = `uniform float uTime, uEnergy, uShadow, uSplit, uBurst, uGadget, uEyeS, uLk, uBlink, uL, uLid, uBrow, uSmile, uOpen, uPup; uniform vec3 uN3Light, uElem, uRune, uEyeR, uEyeL, uMouth, uTint;
  varying vec3 vN; varying vec3 vPos; varying vec3 vW; varying vec3 vCol; varying float vAO; varying float vGlow; varying float vFace;
  #include <common>
  #include <fog_pars_fragment>
  vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
  float fill(float d, float e){ float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(e - w, e + w, d); }
  vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1,311.7,74.7)), dot(p, vec3(269.5,183.3,246.1)), dot(p, vec3(113.5,271.9,124.6))); return fract(sin(p) * 43758.5453); }
  float voro(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 8.0, b = 8.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)); vec3 r = g + h3(i + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return sqrt(b) - sqrt(a); }
  vec3 ojo(vec3 c, vec2 p, vec3 e, float cx, inout vec2 fx){
    float sg = sign(e.x - cx); vec2 q = vec2((p.x - e.x) * sg, p.y - e.y) / uEyeS;
    if (dot(q, q) > 4.0) return c;
    float E = length(vec2(q.x, (q.y + 0.05) / 0.72)); float lid = 0.46 - 0.28 * q.x * q.x + 0.1 * q.x - uBlink * 1.1 - uLid * 0.9 + uBrow * 0.32 * q.x;   // párpado: parpadeo, entrecerrar y ceño (adentro baja = enojo, sube = pena)
    float scl = fill(E, 1.0) * fill(q.y - lid, 0.0);
    float ir = fill(length(vec2((q.x + 0.05) / 0.5, (q.y + 0.05) / 0.62)), 1.0) * scl;
    float pu = fill(length(vec2((q.x + 0.05) / (0.24 * uPup), q.y / (0.32 * uPup))), 1.0) * scl;
    float hl = max(fill(length(q - vec2(-0.25, 0.25)), 0.16), fill(length(q - vec2(0.12, -0.28)), 0.07)) * scl;
    float lash = max(fill(abs(E - 1.0), 0.14) * step(-0.05, q.y) * step(uBlink, 0.5), fill(E, 1.12) * fill(abs(q.y - lid), 0.11));
    lash = max(lash, step(0.75, q.x) * step(q.x, 1.2) * fill(abs(q.y - (0.1 + 0.5 * (q.x - 0.75))), 0.07));
    float low = fill(abs(E - 1.0), 0.04) * step(q.y, -0.3) * step(abs(q.x), 0.6);
    float t = clamp(-q.y * 0.8 + 0.4, 0.0, 1.0);
    c = mix(c, lin(vec3(0.95, 0.93, 0.9)), scl); c = mix(c, lin(vec3(0.16, 0.08, 0.03) + t * vec3(0.29, 0.17, 0.09)), ir);
    c = mix(c, lin(vec3(0.08, 0.04, 0.02)), pu); c = mix(c, lin(vec3(0.45, 0.25, 0.18)), low); c = mix(c, lin(vec3(0.1, 0.06, 0.05)), lash);
    fx = max(fx, vec2(hl, scl)); return c;
  }
  void main(){
    vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
    vec3 alb = vCol; vec2 fx = vec2(0.0);
    if (vFace > 0.05 && uEyeS > 0.0) { float fm = smoothstep(0.35, 0.65, vFace); float cx = (uEyeR.x + uEyeL.x) * 0.5;
      vec3 fc = ojo(alb, vPos.xy, uEyeR, cx, fx); fc = ojo(fc, vPos.xy, uEyeL, cx, fx);
      vec2 m = (vPos.xy - uMouth.xy) / uEyeS;
      // boca: sonrisa (puntas arriba) o pena (abajo) y abierta (interior oscuro con labio de abajo)
      float mw = 0.5 + 0.12 * uOpen, yt = (-0.12 + 0.42 * uSmile) * m.x * m.x + 0.03 - 0.03 * uSmile, hg = uOpen * 0.5 * max(0.0, 1.0 - (m.x / mw) * (m.x / mw));
      float inM = step(abs(m.x), mw) * step(m.y, yt) * step(yt - hg, m.y) * step(0.02, uOpen);
      fc = mix(fc, lin(vec3(0.4, 0.1, 0.1)), inM);
      float lip = max(fill(abs(m.y - yt), 0.06), fill(abs(m.y - (yt - hg)), 0.05) * step(0.02, uOpen)) * step(abs(m.x), mw);
      fc = mix(fc, lin(vec3(0.35, 0.15, 0.12)), lip);
      alb = mix(alb, fc, fm); fx *= fm; }
    float ndl = dot(N, normalize(uN3Light)) * 0.5 + 0.5; float ao = vAO;
    float lit = ndl * mix(1.0, ao, 0.65);
    vec3 band = mix(vec3(0.56, 0.5, 0.68), vec3(0.85, 0.8, 0.86), smoothstep(0.40, 0.44, lit)); band = mix(band, vec3(1.0, 0.97, 0.92), smoothstep(0.68, 0.71, lit));
    vec3 base = alb * band * mix(1.0, ao, 0.5) * uTint * uLk;
    base = mix(base, vec3(1.0), fx.x * 0.9);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    base += smoothstep(0.2, 0.35, rim) * smoothstep(0.5, 0.6, ndl) * 0.22 * vec3(1.0, 0.92, 0.8) * uLk;
    // luz y sombra de la historia: lo mismo que el niño de piezas (CUk.uLight: 0 = todo sombra, 0,5 = mitad, 1 = todo luz)
    float edgeS = (0.5 - uL) * 4.0;
    float sdS = vPos.x + 0.022 * sin(vPos.y * 18.0 + uTime * 3.0) + 0.012 * sin(vPos.z * 31.0 - uTime * 5.0);
    float sm = max(uShadow, 1.0 - smoothstep(edgeS - 0.012, edgeS + 0.012, sdS));
    float seamS = exp(-abs(sdS - edgeS) * 55.0) * step(0.02, uL) * step(uL, 0.98);
    vec3 shadowCol = vec3(0.035, 0.028, 0.05) * (0.55 + 0.45 * ndl) + smoothstep(0.15, 0.6, rim) * vec3(0.42, 0.14, 0.66) * (0.7 + 0.3 * sin(uTime * 2.0 + vPos.y * 9.0));
    vec3 col = mix(base, shadowCol, sm);
    vec3 em = vec3(0.0); float energy = clamp(uEnergy + uBurst * 0.9, 0.0, 1.6);
    if (vGlow > 0.02 && energy > 0.01) {
      vec3 p = vPos * vec3(13.0, 6.5, 13.0); p += 0.35 * sin(p.yzx * 1.7);
      float e = voro(p); float l = 1.0 - smoothstep(0.015, 0.075, e); float l2 = 1.0 - smoothstep(0.01, 0.05, voro(p * 2.2 + 3.1)); l = max(l, l2 * 0.55);
      float flow = 0.5 + 0.5 * sin(uTime * 2.6 - vPos.y * 11.0 + e * 7.0);
      float ripple = smoothstep(0.09, 0.0, abs(vPos.y - (1.0 - uBurst) * 1.5)) * uBurst * 2.0;
      em += uElem * l * vGlow * energy * (0.45 + 0.75 * flow + ripple) * 2.2;
      float d = distance(vPos, uRune);
      float rune = (smoothstep(0.006, 0.001, abs(d - 0.034)) + smoothstep(0.013, 0.006, d) + smoothstep(0.004, 0.0, abs(d - 0.022)) * 0.6) * step(d, 0.05);
      em += uElem * rune * energy * (1.4 + 0.6 * sin(uTime * 3.0));
    }
    if (uGadget > 0.5) em += vec3(0.12, 0.85, 1.0) * (0.9 + 0.5 * sin(uTime * 4.0)) * 1.4;
    em *= 1.0 - sm * 0.9; em += vec3(0.8, 0.6, 1.0) * fx.y * sm * 1.6;
    gl_FragColor = vec4(col + em + vec3(1.0, 0.86, 0.55) * seamS, 1.0);
    #include <encodings_fragment>
    #include <fog_fragment>
  }`;
    const OVERT = `#include <common>
  #include <skinning_pars_vertex>
  #include <morphtarget_pars_vertex>
  #include <fog_pars_vertex>
  uniform float uW; attribute float _flex; uniform vec3 uFlexO; uniform float uFlexW, uTime;
  void main(){
    #include <skinbase_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    transformed += normalize(objectNormal) * uW;
    #include <skinning_vertex>
    { float fx = _flex * _flex; transformed += (uFlexO + vec3(sin(uTime * 2.7 + position.y * 25.0), 0.0, cos(uTime * 2.1 + position.x * 25.0)) * 0.006 * uFlexW) * fx; }
    #include <project_vertex>
    #include <fog_vertex>
  }`;
    const OFRAG = `uniform vec3 uOC; uniform float uShadow, uSplit, uL;
  #include <common>
  #include <fog_pars_fragment>
  void main(){ gl_FragColor = vec4(mix(uOC, vec3(0.2, 0.06, 0.3), max(uShadow, 1.0 - uL) * 0.7), 1.0);
    #include <encodings_fragment>
    #include <fog_fragment>
  }`;
    const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
    const mkMat = gadget => new THREE.ShaderMaterial({ uniforms: Object.assign(fogU(), U, { uGadget: { value: gadget ? 1 : 0 } }), vertexShader: VERT, fragmentShader: FRAG, fog: true, side: THREE.DoubleSide, extensions: { derivatives: true } });
    const mkOl = () => new THREE.ShaderMaterial({ uniforms: Object.assign(fogU(), { uW: { value: 0.006 }, uOC: { value: new THREE.Color(0x140d0a) }, uShadow: U.uShadow, uSplit: U.uSplit, uL: U.uL, uFlexO: U.uFlexO, uFlexW: U.uFlexW, uTime: U.uTime }), vertexShader: OVERT, fragmentShader: OFRAG, fog: true, side: THREE.BackSide });
    return { U, mkMat, mkOl, ELEM, VERT, FRAG };
  }
  // los datos de la cara y la runa (extras del nodo «Nino_Protagonista») leyendo solo el comienzo del archivo
  function meta(buf) { try { const dv = new DataView(buf), len = dv.getUint32(12, true), js = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len))); const nd = (js.nodes || []).find(n => n.name === 'Nino_Protagonista'); return (nd && nd.extras) || null; } catch (e) { return null; } }
  // prepara las piezas con piel del modelo: atributos que el material necesita, material, contorno
  function prepare(Rg, M, mt) {
    const U = M.U; if (mt) { const cara = mt.cara, runa = mt.runa_hombro; if (runa) U.uRune.value.fromArray(runa); if (cara) { U.uEyeR.value.fromArray(cara.ojo_der); U.uEyeL.value.fromArray(cara.ojo_izq); U.uMouth.value.fromArray(cara.boca); U.uEyeS.value = 0.026 * (cara.escala || 1); } }
    const skins = []; Rg.root.traverse(o => { if (o.isSkinnedMesh) skins.push(o); });
    for (const m of skins) {
      const g = m.geometry, n = g.attributes.position.count;
      g.setAttribute('acol', g.attributes.color || new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.8), 3));
      for (const a of ['_ao', '_glow', '_face', '_flex']) if (!g.attributes[a]) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n).fill(a === '_ao' ? 1 : 0), 1));
      let gad = !g.attributes.color; if (!gad && n < 3000) { const C = g.attributes.color.array; let r = 0, b = 0; for (let i = 0; i < C.length; i += 3) { r += C[i]; b += C[i + 2]; } gad = b > r * 2; }   // la pulsera brillante (cian)
      m.material = M.mkMat(gad); m.material.userData.noSplit = true; m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;
      const ol = new THREE.SkinnedMesh(g, M.mkOl()); ol.frustumCulled = false; ol.castShadow = false; ol.material.userData.noSplit = true; ol.userData.n3dOl = 1; m.parent.add(ol); ol.bind(m.skeleton, m.bindMatrix);
    }
    return skins;
  }
  return { ELEM, EXPR, EKEYS, face, create, meta, prepare };
})();
