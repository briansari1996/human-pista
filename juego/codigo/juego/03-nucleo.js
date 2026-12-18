(() => {

/* v15 · «Usar en el juego» (Studio → Guardar): si fijaste una versión, el juego la usa en lugar de lo último que editaste */
(() => { try { const S = Storage.prototype, gi = S.getItem; self.HM_FIJA = !!gi.call(localStorage, 'hm-studio-fija');
  S.getItem = function (k) { if (this === localStorage && k === 'hm-studio-pack') { const f = gi.call(this, 'hm-studio-fija'); self.HM_FIJA = !!f; if (f) return f; } return gi.call(this, k); };
} catch (e) {} })();
const $STUB = {}; const $ = s => document.querySelector(s) || $STUB[s] || ($STUB[s] = Object.assign(document.createElement('div'), { hidden: true }));   // lo que se quitó (editor, notas, reinicio) queda como pieza suelta e invisible
// cada versión nueva empieza de cero la experiencia y las mascotas (salvajes y sin cariño); el resto (récord, ajustes, notas) se conserva
const SAVE_VER = '2026-11-16-accesorios3d';
try { if (localStorage.getItem('pk-ver') !== SAVE_VER) { localStorage.removeItem('pk-xp'); localStorage.removeItem('pk-pets'); localStorage.removeItem('pk-energy'); localStorage.removeItem('pk-phase'); localStorage.setItem('pk-ver', SAVE_VER); } } catch (e) {}
const V3 = THREE.Vector3;
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.documentElement.classList.add('touch');

/* ---------- parámetros ajustables ---------- */
const DEF = { speed: 7.6, jump: 11.2, grav: 31, wr: 1.2, sens: 1 };
const P = Object.assign({}, DEF);
try { Object.assign(P, JSON.parse(localStorage.getItem('pk-params3') || '{}')); } catch (e) {}
const PS = Object.assign({}, P);
const MJ_DEF = { camDist: 1, camFight: 1, fov: 0, dogDist: 1, dogSpeed: 1, dogVoice: 1, monkDmg: 1, monkHurt: 1, waves: 6, extraFoes: 0 };   // ajustes de «Mejorar con palabras»
const MJ = Object.assign({}, MJ_DEF);                                   // lo que eligió el jugador; P es lo efectivo según la fase del personaje

/* ---------- render ---------- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.3 : 2));   // rendimiento: en táctil arranca en 1,3 y la calidad automática sube si sobra
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = isTouch ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;   // rendimiento: sombra más liviana en el teléfono
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;   // colores más ricos y luces más suaves
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xe0a081, 70, 210);
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 900);

const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x23305e) }, mid: { value: new THREE.Color(0xc4786c) }, bot: { value: new THREE.Color(0xf0b184) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = mix(mid, top, smoothstep(0.02, 0.6, h)); c = mix(bot, c, smoothstep(-0.04, 0.14, h)); gl_FragColor = vec4(c, 1.0); }'
}));
scene.add(sky);

scene.add(new THREE.HemisphereLight(0xc6d4ff, 0x5b4636, 0.75));
const sun = new THREE.DirectionalLight(0xffdcc0, 1.25);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 });
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xa9bcff, 0.5); scene.add(rim, rim.target);   // luz de contorno desde atrás: separa al monje del fondo
