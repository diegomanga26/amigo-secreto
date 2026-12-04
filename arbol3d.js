// Árbol 3D de Amigo Navideño. Necesita three.module.min.js (r170) en la misma carpeta.
import * as THREE from './three.module.min.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const MIXT = (() => { const n = 400, a = [0]; let acc = 0; for (let i = 1; i <= n; i++) { const p = (i - .5) / n; acc += Math.pow(Math.sin(Math.PI * p), 1.3) / n; a.push(acc); } return a; })();
const mixInt = p => { const f = clamp(p, 0, 1) * 400, i = Math.floor(f); return i >= 400 ? MIXT[400] : lerp(MIXT[i], MIXT[i + 1], f - i); };
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = t => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
// giro tipo ruleta: arranque suave muy corto y frenado largo
const spinEase = p => { const a = .07, k = 3.4, v = k / (1 - a + k * a / 2); if (p < a) return v * p * p / (2 * a); const u = (p - a) / (1 - a); return v * a / 2 + (1 - v * a / 2) * (1 - Math.pow(1 - u, k)); };

/* Entorno de reflejos (adaptado de RoomEnvironment de three.js, licencia MIT) */
function roomEnvironment() {
  const scene = new THREE.Scene();
  const geometry = new THREE.BoxGeometry(); geometry.deleteAttribute('uv');
  const roomMaterial = new THREE.MeshStandardMaterial({ side: THREE.BackSide });
  const boxMaterial = new THREE.MeshStandardMaterial();
  const mainLight = new THREE.PointLight(0xffffff, 900, 28, 2); mainLight.position.set(.418, 16.199, .3); scene.add(mainLight);
  const add = (m, p, r, s) => { const o = new THREE.Mesh(geometry, m); o.position.set(...p); if (r) o.rotation.set(0, r, 0); o.scale.set(...s); scene.add(o); };
  add(roomMaterial, [-.757, 13.219, .717], 0, [31.713, 28.305, 28.591]);
  add(boxMaterial, [-10.906, 2.009, 1.846], -.195, [2.328, 7.905, 4.651]);
  add(boxMaterial, [-5.607, -.754, -.758], .994, [1.97, 1.534, 3.955]);
  add(boxMaterial, [6.167, .857, 7.803], .561, [3.927, 6.285, 3.687]);
  add(boxMaterial, [-2.017, .018, 6.124], .333, [2.002, 4.566, 2.064]);
  add(boxMaterial, [2.291, -.756, -2.621], -.286, [1.546, 1.552, 1.496]);
  add(boxMaterial, [-2.193, -.369, -5.547], .516, [3.875, 3.487, 2.986]);
  const area = i => { const m = new THREE.MeshBasicMaterial(); m.color.setScalar(i); return m; };
  add(area(50), [-16.116, 14.37, 8.208], 0, [.1, 2.428, 2.739]);
  add(area(50), [-16.109, 18.021, -8.207], 0, [.1, 2.425, 2.751]);
  add(area(17), [14.904, 12.198, -1.832], 0, [.15, 4.265, 6.331]);
  add(area(43), [-.462, 8.89, 14.52], 0, [4.38, 5.441, .088]);
  add(area(20), [3.235, 11.486, -12.541], 0, [2.5, 2, .1]);
  add(area(100), [0, 20, 0], 0, [1, .1, 1]);
  return scene;
}

/* Forma del árbol: niveles [base y, alto, radio] */
const TIERS = [[.5, 1.4, 1.95], [1.08, 1.3, 1.64], [1.62, 1.2, 1.34], [2.14, 1.1, 1.06], [2.64, 1, .8], [3.1, .92, .54], [3.52, .8, .3]];
const tierR = (k, y) => { const [y0, h, R] = TIERS[k]; return R * (1 - (y - y0) / h); };
function envR(y) { let r = 0; for (let k = 0; k < TIERS.length; k++) { const [y0, h] = TIERS[k]; if (y >= y0 - .06 && y <= y0 + h) r = Math.max(r, tierR(k, Math.max(y, y0))); } return r; }

const COL = { dark: new THREE.Color('#1f2810'), mid: new THREE.Color('#465226'), light: new THREE.Color('#6f7d40'), tip: new THREE.Color('#8f9c58') };
function tierGeometry(R, h, seed) {
  const n = Math.max(7, Math.round(R * 9));
  const g = new THREE.ConeGeometry(R, h, n * 12, 14, true);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = clamp((y + h / 2) / h, 0, 1), a = Math.atan2(x, z), r0 = Math.hypot(x, z);
    const ridge = Math.cos(a * n + seed);
    const fine = .5 * Math.sin(a * n * 3 + seed * 2 + t * 9) + .5 * Math.sin(a * n * 7 - seed + t * 17);
    const bot = Math.pow(1 - t, 2.2);
    const s = r0 > 1e-4 ? 1 + .04 * ridge * bot + .03 * fine * (1 - t * .6) : 1;
    const droop = bot * bot * (.08 + .05 * ridge) * h * .5;
    pos.setXYZ(i, x * s, y - droop, z * s);
    const k = clamp(.5 + .5 * ridge * bot + .15 * fine, 0, 1);
    c.copy(COL.dark).lerp(COL.mid, clamp(.3 + .6 * t + .35 * k, 0, 1));
    if (k > .62) c.lerp(COL.light, (k - .62) * 1.6 * (1 - t * .4));
    if (k > .9 && bot > .2) c.lerp(COL.tip, .35);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* Etiqueta de regalo con el nombre */
const TAG_W = 560, TAG_H = 300, TAG_SIZE = 1.18;
function drawTag(cv, name, done, font) {
  const x = cv.getContext('2d'), W = TAG_W, H = TAG_H;
  x.clearRect(0, 0, W, H);
  const path = () => { x.beginPath(); x.moveTo(84, 22); x.lineTo(W - 84, 22); x.lineTo(W - 22, 82); x.lineTo(W - 22, H - 40); x.quadraticCurveTo(W - 22, H - 22, W - 40, H - 22); x.lineTo(40, H - 22); x.quadraticCurveTo(22, H - 22, 22, H - 40); x.lineTo(22, 82); x.closePath(); };
  x.save(); x.shadowColor = 'rgba(60,40,20,.28)'; x.shadowBlur = 16; x.shadowOffsetY = 6; path();
  const g = x.createLinearGradient(0, 22, 0, H - 22); g.addColorStop(0, '#fffdf7'); g.addColorStop(1, done ? '#efe5cf' : '#f7efdd'); x.fillStyle = g; x.fill(); x.restore();
  path(); x.lineWidth = 4; x.strokeStyle = '#b48c3c'; x.stroke();
  x.save(); x.translate(W / 2, H / 2); x.scale(.93, .89); x.translate(-W / 2, -H / 2); path(); x.lineWidth = 1.6; x.strokeStyle = 'rgba(180,140,60,.65)'; x.stroke(); x.restore();
  x.beginPath(); x.arc(W / 2, 58, 13, 0, TAU); x.fillStyle = '#e9dcc0'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#b48c3c'; x.stroke();
  let size = 104, maxW = done ? W - 190 : W - 100;
  x.font = `700 ${size}px ${font}`;
  while (x.measureText(name).width > maxW && size > 46) { size -= 4; x.font = `700 ${size}px ${font}`; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = done ? '#7d6a54' : '#3c4622';
  const cx = done ? W / 2 - 42 : W / 2;
  x.fillText(name, cx, 182);
  if (done) {
    const sx = W - 92, sy = 182;
    x.beginPath(); for (let k = 0; k <= 36; k++) { const a = k / 36 * TAU, r = k % 2 ? 40 : 45; x[k ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
    const sg = x.createRadialGradient(sx - 12, sy - 14, 4, sx, sy, 46); sg.addColorStop(0, '#a87650'); sg.addColorStop(.6, '#6e4729'); sg.addColorStop(1, '#43291a');
    x.fillStyle = sg; x.fill();
    x.beginPath(); x.arc(sx, sy, 28, 0, TAU); x.lineWidth = 2; x.strokeStyle = 'rgba(58,36,22,.6)'; x.stroke();
    x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k / 10 * TAU, r = k % 2 ? 9 : 21; x[k ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * r, sy + Math.sin(a) * r); } x.closePath(); x.fillStyle = '#d7b26a'; x.fill();
  }
}

function ornamentMaterial(kind) {
  switch (kind) {
    case 'gold': return new THREE.MeshPhysicalMaterial({ color: '#d8b05a', metalness: 1, roughness: .17, clearcoat: .5, clearcoatRoughness: .1 });
    case 'ivory': return new THREE.MeshPhysicalMaterial({ color: '#f6efe0', metalness: 0, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, sheen: .6, sheenColor: new THREE.Color('#fff2d2') });
    case 'brown': return new THREE.MeshPhysicalMaterial({ color: '#7b4d2c', metalness: .35, roughness: .24, clearcoat: 1, clearcoatRoughness: .1 });
    default: return new THREE.MeshPhysicalMaterial({ color: '#e8cf96', metalness: .9, roughness: .26, clearcoat: .4 });
  }
}

const GIFT_STYLE = [['#5b6735', '#dcc07a'], ['#fbf7ee', '#b48c3c'], ['#7a5434', '#e9d9b0'], ['#d6b56a', '#fbf7ee'], ['#efe3c6', '#5b6735'], ['#5b6735', '#fbf7ee'], ['#c9a250', '#5b6735'], ['#7a5434', '#dcc07a']];
function makeGift(w, h, d, body, ribbon) {
  const g = new THREE.Group();
  const mb = new THREE.MeshStandardMaterial({ color: body, roughness: .55, metalness: 0 });
  const mr = new THREE.MeshStandardMaterial({ color: ribbon, roughness: .32, metalness: ribbon === '#dcc07a' || ribbon === '#b48c3c' ? .75 : .1 });
  const box = (W, H, D, m, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), m); o.position.y = y; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  box(w, h * .84, d, mb, h * .42);
  box(w * 1.06, h * .18, d * 1.06, mb, h * .84 + h * .07);
  box(w * .14, h * 1.005, d * 1.075, mr, h * .5);
  box(w * 1.075, h * 1.005, d * .14, mr, h * .5);
  const tor = new THREE.TorusGeometry(Math.min(w, d) * .17, Math.min(w, d) * .05, 10, 24);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(tor, mr); t.position.set(s * Math.min(w, d) * .14, h + Math.min(w, d) * .12, 0); t.rotation.set(0, Math.PI / 2, s * .7); t.castShadow = true; g.add(t); }
  const k = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * .07, 12, 10), mr); k.position.y = h + .02; g.add(k);
  return g;
}

export async function createTree3D(host, opts) {
  const { names, colors, done = [], canPick = () => true, onPick = () => {}, onTick = () => {} } = opts;
  const canvas = document.createElement('canvas');
  canvas.className = 'tree3d';
  canvas.setAttribute('aria-label', 'Árbol de Navidad en 3D con una esfera por participante');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('sin WebGL');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(roomEnvironment(), .04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = .4;

  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const HOME = { pos: new THREE.Vector3(0, 2.35, 11.2), look: new THREE.Vector3(0, 1.98, 0) };
  const cam = { pos: HOME.pos.clone(), look: HOME.look.clone(), from: null, to: null, t: 0, dur: 1 };
  let distScale = 1;

  scene.add(new THREE.HemisphereLight(0xfff3dc, 0x5a4a2e, .55));
  const key = new THREE.DirectionalLight(0xffeccc, 2.1); key.position.set(3.5, 8, 6.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 5.2, bottom: -1, near: 1, far: 22 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .03; scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe2b8, .45); fill.position.set(-6, 3, 2); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xfff1d6, .9); rim.position.set(0, 5, -7); scene.add(rim);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.ShadowMaterial({ opacity: .16 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const turn = new THREE.Group(); scene.add(turn);

  // tronco y falda
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.17, .24, .75, 20), new THREE.MeshStandardMaterial({ color: '#6b4528', roughness: .9 }));
  trunk.position.y = .37; trunk.castShadow = true; turn.add(trunk);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.32, .05, 96), new THREE.MeshStandardMaterial({ color: '#e2d2ae', roughness: .95 }));
  skirt.position.y = .025; skirt.receiveShadow = true; turn.add(skirt);
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a250', metalness: .9, roughness: .3 });
  const trim = new THREE.Mesh(new THREE.TorusGeometry(2.29, .024, 8, 160), gold); trim.rotation.x = Math.PI / 2; trim.position.y = .05; turn.add(trim);

  // follaje
  const foliage = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0, side: THREE.DoubleSide });
  const under = new THREE.MeshStandardMaterial({ color: '#28301a', roughness: 1 });
  TIERS.forEach(([y0, h, R], k) => {
    const m = new THREE.Mesh(tierGeometry(R, h, k * 1.7), foliage); m.position.y = y0 + h / 2; m.castShadow = true; turn.add(m);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(R * .96, 64), under); cap.rotation.x = Math.PI / 2; cap.position.y = y0 + .03; turn.add(cap);
  });

  // mechones de ramas
  const tuftGeo = new THREE.ConeGeometry(.045, .3, 6, 1); tuftGeo.translate(0, .15, 0);
  const tuftList = [];
  TIERS.forEach(([y0, h, R], k) => {
    const N = Math.round(70 + R * R * 125);
    for (let j = 0; j < N; j++) { const t = Math.min(.93, 1 - Math.sqrt(Math.random())); tuftList.push({ k, t, y: y0 + t * h, a: Math.random() * TAU }); }
  });
  const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0 }), tuftList.length);
  { const UP = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), sc = new THREE.Vector3(), m4 = new THREE.Matrix4(), cc = new THREE.Color();
    tuftList.forEach((f, j) => {
      const r = tierR(f.k, f.y) * (.84 + .08 * Math.random()), phi = .25 + Math.random() * .5, len = (.7 + Math.random() * .5) * (1 + (1 - f.t) * .4);
      d.set(Math.sin(f.a) * Math.cos(phi), -Math.sin(phi), Math.cos(f.a) * Math.cos(phi)).normalize(); q.setFromUnitVectors(UP, d);
      pp.set(Math.sin(f.a) * r, f.y, Math.cos(f.a) * r); sc.set(.9 + Math.random() * .4, len, .9 + Math.random() * .4);
      m4.compose(pp, q, sc); tufts.setMatrixAt(j, m4);
      const v = Math.random(); cc.copy(COL.dark).lerp(COL.mid, .45 + .4 * v + .15 * f.t); if (v > .78) cc.lerp(COL.tip, (v - .78) * 2.2);
      tufts.setColorAt(j, cc);
    }); }
  tufts.castShadow = true; turn.add(tufts);

  // guirnaldas beige que cuelgan en ondas
  const ribbonMat = new THREE.MeshStandardMaterial({ color: '#e6d3a8', roughness: .38, metalness: .25 });
  [0, 1, 2, 3, 4].forEach(k => {
    const [y0, h, R] = TIERS[k], yc = y0 + h * .34, m = Math.max(5, Math.round(R * 4.5)), pts = [];
    for (let j = 0; j < 160; j++) { const a = j / 160 * TAU, y = yc - .085 * Math.pow(Math.sin(a * m / 2), 2), r = tierR(k, y) * 1.04 + .17; pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 320, .019, 8, true), ribbonMat);
    tube.castShadow = true; turn.add(tube);
  });

  // luces cálidas
  const bulbs = [];
  [0, 1, 2, 3, 4, 5].forEach(k => {
    const [y0, h, R] = TIERS[k], n = Math.round(R * 13);
    for (let j = 0; j < n; j++) { const a = (j + .5) / n * TAU + k * .4, y = y0 + h * (.6 + .06 * Math.sin(a * 3)), r = tierR(k, y) * 1.05 + .17; bulbs.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)); }
  });
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.032, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbs.length);
  const mtx = new THREE.Matrix4(), bcol = new THREE.Color(), WARM = new THREE.Color(1, .86, .6);
  bulbs.forEach((p, j) => { mtx.makeTranslation(p.x, p.y, p.z); bulbMesh.setMatrixAt(j, mtx); bulbMesh.setColorAt(j, WARM); });
  turn.add(bulbMesh);
  const glowTex = glowTexture();
  const haloGeo = new THREE.BufferGeometry().setFromPoints(bulbs);
  const haloCol = new Float32Array(bulbs.length * 3); haloGeo.setAttribute('color', new THREE.BufferAttribute(haloCol, 3));
  const halos = new THREE.Points(haloGeo, new THREE.PointsMaterial({ size: .3, map: glowTex, transparent: true, depthWrite: false, vertexColors: true, toneMapped: false, opacity: .75 }));
  turn.add(halos);
  const tw = bulbs.map(() => ({ sp: 1.2 + Math.random() * 2.2, ph: Math.random() * TAU }));

  // estrella (fija, mirando al frente)
  const sh = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? .135 : .33, a = k / 10 * TAU, x = Math.sin(a) * r, y = Math.cos(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  sh.closePath();
  const sg = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 3 }); sg.center();
  const star = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#e0bd68', metalness: 1, roughness: .2, emissive: '#6b5220', emissiveIntensity: .35 }));
  star.position.y = 4.5; star.castShadow = true; scene.add(star);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffe3a0', transparent: true, opacity: .75, depthWrite: false, toneMapped: false }));
  starGlow.scale.setScalar(1.7); starGlow.position.set(0, 4.5, -.08); scene.add(starGlow);

  // esferas con nombre
  const FONT = '"Cormorant Garamond", Georgia, serif';
  const YS = [1.1, 2.45, 1.6, 3.08, 1.04, 2.02, 1.42, 2.76];
  const orns = names.map((name, i) => {
    const a = i / names.length * TAU, y = YS[i % YS.length], r = lerp(.25, .19, clamp((y - 1) / 2.1, 0, 1));
    const rc = envR(y) + r * .9 + .14;
    const anchor = new THREE.Group(); anchor.position.set(Math.sin(a) * rc, y + .25, Math.cos(a) * rc); anchor.rotation.y = a; turn.add(anchor);
    const swing = new THREE.Group(); anchor.add(swing);
    const mat = ornamentMaterial(colors[i]);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), mat); sphere.position.y = -.25; sphere.castShadow = true; sphere.userData.i = i; swing.add(sphere);
    const capM = new THREE.Mesh(new THREE.CylinderGeometry(r * .26, r * .3, r * .32, 16), gold); capM.position.y = -.25 + r * 1.02; swing.add(capM);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(r * .12, r * .03, 6, 16), gold); loop.position.y = -.25 + r * 1.27; swing.add(loop);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -.25 + r * 1.35, 0)]), new THREE.LineBasicMaterial({ color: '#9c7a31' })); swing.add(line);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffdf94', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    glow.position.y = -.25; glow.scale.setScalar(r * 6); swing.add(glow);
    const tagCanvas = document.createElement('canvas'); tagCanvas.width = TAG_W; tagCanvas.height = TAG_H;
    const tagTex = new THREE.CanvasTexture(tagCanvas); tagTex.colorSpace = THREE.SRGBColorSpace; tagTex.anisotropy = 4;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    tag.center.set(.5, 1); const tw0 = TAG_SIZE; tag.scale.set(tw0, tw0 * TAG_H / TAG_W, 1); tag.position.set(0, -.25 - r - .06, 0); tag.renderOrder = 10; tag.userData.i = i; swing.add(tag);
    const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -.25 - r, 0), new THREE.Vector3(0, -.25 - r - .06 - tw0 * TAG_H / TAG_W * .17, 0)]), new THREE.LineBasicMaterial({ color: '#b48c3c', transparent: true, depthTest: false })); string.renderOrder = 9; swing.add(string);
    // regalo bajo el árbol
    const [bc, rb] = GIFT_STYLE[i % GIFT_STYLE.length];
    const w = .42 + (i * 37 % 5) * .035, h = .3 + (i * 53 % 4) * .06, d = .38 + (i * 29 % 3) * .05;
    const gift = makeGift(w, h, d, bc, rb);
    const ga = a + Math.PI / names.length * (i % 2 ? .7 : -.7), gr = 1.45 + (i % 3) * .22;
    gift.position.set(Math.sin(ga) * gr, .05, Math.cos(ga) * gr); gift.rotation.y = ga + (i % 2 ? .4 : -.3); gift.scale.setScalar(.0001); gift.visible = false; turn.add(gift);
    return { i, a, name, y, r, anchor, swing, sphere, mat, glow, tag, tagCanvas, tagTex, string, gift, done: !!done[i], phi: 0, dphi: 0, psi: 0, hover: 0, giftT: done[i] ? 1 : 0, giftAnim: false };
  });

  async function drawTags() {
    try { await Promise.race([document.fonts.load(`700 100px ${FONT}`), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
    orns.forEach(o => { drawTag(o.tagCanvas, o.name, o.done, FONT); o.tagTex.needsUpdate = true; });
  }
  orns.forEach(o => { drawTag(o.tagCanvas, o.name, o.done, FONT); o.tagTex.needsUpdate = true; if (o.done) { o.gift.visible = true; o.gift.scale.setScalar(1); } });
  drawTags();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => orns.forEach(o => { drawTag(o.tagCanvas, o.name, o.done, FONT); o.tagTex.needsUpdate = true; }));

  // estado de giro
  let theta = 0, omega = 0, prevTheta = 0, prevOmega = 0, mode = 'idle', spin = null, mix = null, selected = null, tickIdx = 0;
  const IDLE = .16;
  let drag = null, inertia = 0;

  // tamaño
  function resize() {
    const w = host.clientWidth || 600, h = host.clientHeight || 600;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    distScale = Math.max(1, .82 / camera.aspect); camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  host.appendChild(canvas);

  // selección con el puntero
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pickables = orns.flatMap(o => [o.sphere, o.tag]);
  function hit(e) {
    const b = canvas.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hs = ray.intersectObjects(pickables, false).filter(h => { const o = orns[h.object.userData.i]; return h.object.isSprite ? o.tag.material.opacity > .5 : true; });
    return hs.length ? orns[hs[0].object.userData.i] : null;
  }
  let hovered = null;
  canvas.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag.x; drag.moved = drag.moved || Math.abs(dx) > 6; if (drag.moved && mode === 'idle') { const d = dx * .008; theta += d; inertia = clamp(d / Math.max(1 / 120, (performance.now() - drag.t) / 1000), -6, 6); drag.x = e.clientX; drag.t = performance.now(); } return; }
    const o = canPick() ? hit(e) : null; hovered = o; canvas.style.cursor = o ? 'pointer' : (mode === 'idle' ? 'grab' : 'default');
  });
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, t: performance.now(), moved: false, x0: e.clientX }; inertia = 0; });
  const endDrag = e => {
    if (!drag) return; const wasDrag = drag.moved; drag = null;
    if (!wasDrag && e.type === 'pointerup' && canPick()) { const o = hit(e); if (o) onPick(o.i); }
  };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointerleave', e => { if (drag) { drag = null; } hovered = null; });

  function camTo(pos, look, dur) { cam.from = { pos: cam.pos.clone(), look: cam.look.clone() }; cam.to = { pos, look }; cam.t0 = performance.now() / 1000; cam.dur = dur; }
  function focusPose(o) {
    const wy = o.y, rc = Math.hypot(o.anchor.position.x, o.anchor.position.z);
    return { pos: new THREE.Vector3(0, wy + .25, rc + 6.4 * distScale), look: new THREE.Vector3(0, wy - .3, rc * .4) };
  }

  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), 1 / 20), t = clock.elapsedTime, now = performance.now() / 1000;
    prevTheta = theta;
    if (mode === 'spin' && spin) {
      const p = clamp((now - spin.t0) / spin.dur, 0, 1);
      theta = spin.from + (spin.to - spin.from) * spinEase(p);
      if (p >= 1) { theta = spin.to; mode = 'hold'; const r = spin.resolve; spin = null; r(); }
    } else if (mode === 'mix' && mix) {
      const p = clamp((now - mix.t0) / mix.dur, 0, 1);
      theta = mix.from + IDLE * (now - mix.t0) + 8.5 * mix.dur * mixInt(p);
      if (p >= 1) { mode = 'idle'; const r = mix.resolve; mix = null; r(); }
    } else if (mode === 'idle') {
      if (!drag) { theta += (IDLE + inertia) * dt; inertia *= Math.pow(.04, dt); }
    }
    omega = (theta - prevTheta) / Math.max(dt, 1e-4);
    const accel = clamp((omega - prevOmega) / Math.max(dt, 1e-4), -60, 60); prevOmega = omega;
    turn.rotation.y = theta;
    // tic al pasar cada esfera por el frente
    const ti = Math.floor((theta + Math.PI / names.length) / (TAU / names.length));
    if (ti !== tickIdx) { if (mode === 'spin' || mode === 'mix') onTick(Math.abs(omega)); tickIdx = ti; }

    const spinning = mode === 'spin' || mode === 'mix';
    orns.forEach(o => {
      // vaivén de cada esfera
      o.dphi += (-38 * o.phi - 2.6 * o.dphi - accel * .045) * dt; o.phi = clamp(o.phi + o.dphi * dt, -.7, .7);
      const psiT = -clamp(omega * omega * .0055, 0, .5); o.psi += (psiT - o.psi) * Math.min(1, dt * 6);
      o.swing.rotation.set(o.psi, 0, o.phi);
      const wa = o.a + theta, c = Math.cos(wa);
      let op = smooth(-.05, .5, c);
      if (selected !== null && selected !== o.i) op *= .07;
      if (spinning && mode === 'mix') op *= .9;
      o.tag.material.opacity = op; o.string.material.opacity = op;
      o.hover += ((hovered === o ? 1 : 0) - o.hover) * Math.min(1, dt * 10);
      const sel = selected === o.i;
      const ts = TAG_SIZE * (1 + .08 * o.hover + (sel ? .2 : 0));
      o.tag.scale.set(ts, ts * TAG_H / TAG_W, 1);
      o.sphere.scale.setScalar(1 + .08 * o.hover + (sel ? .1 : 0));
      const pulse = .5 + .5 * Math.sin(t * 3.2 + o.i);
      o.glow.material.opacity = sel ? .75 + .25 * pulse : o.done ? .38 + .12 * pulse : o.hover * .35;
      o.mat.emissive.set('#c79a3c'); o.mat.emissiveIntensity = sel ? .18 + .14 * pulse : o.done ? .06 : 0;
      if (o.giftAnim) { o.giftT = Math.min(1, o.giftT + dt / .8); o.gift.scale.setScalar(Math.max(.0001, easeOutBack(o.giftT))); if (o.giftT >= 1) o.giftAnim = false; }
    });
    // luces titilando
    const boost = spinning ? 2.6 : 1;
    tw.forEach((w, j) => { const b = .55 + .45 * (.5 + .5 * Math.sin(t * w.sp * boost + w.ph)); bcol.copy(WARM).multiplyScalar(b); bulbMesh.setColorAt(j, bcol); haloCol[j * 3] = bcol.r * .9; haloCol[j * 3 + 1] = bcol.g * .8; haloCol[j * 3 + 2] = bcol.b * .6; });
    bulbMesh.instanceColor.needsUpdate = true; haloGeo.attributes.color.needsUpdate = true;
    star.rotation.y = Math.sin(t * .6) * .35; starGlow.material.opacity = .62 + .14 * Math.sin(t * 1.4); starGlow.scale.setScalar(1.6 + .12 * Math.sin(t * 1.1));
    // cámara
    if (cam.to) { const p = easeInOut(clamp((now - cam.t0) / cam.dur, 0, 1)); cam.pos.lerpVectors(cam.from.pos, cam.to.pos, p); cam.look.lerpVectors(cam.from.look, cam.to.look, p); if (p >= 1) cam.to = null; }
    else if (selected === null) { cam.pos.set(HOME.pos.x, HOME.pos.y, HOME.pos.z * distScale); cam.look.copy(HOME.look); }
    camera.position.copy(cam.pos); camera.lookAt(cam.look);
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  const norm = x => ((x % TAU) + TAU) % TAU;
  return {
    canvas,
    spinTo(i, { turns = 1, dur = 2.4 } = {}) {
      return new Promise(resolve => {
        if (spin) spin.resolve();
        const o = orns[i]; const base = norm(-o.a - theta); // giro extra hasta dejarla al frente
        const to = theta + base + TAU * turns;
        selected = null; inertia = 0; mode = 'spin'; spin = { from: theta, to, t0: performance.now() / 1000, dur, resolve };
        camTo(new THREE.Vector3(HOME.pos.x, HOME.pos.y, HOME.pos.z * distScale), HOME.look.clone(), .6);
      });
    },
    mix(dur = 2.7) { return new Promise(resolve => { if (spin) { const r = spin.resolve; spin = null; r(); } selected = null; mode = 'mix'; mix = { t0: performance.now() / 1000, from: theta, dur, resolve }; }); },
    focus(i) { selected = i; mode = 'hold'; const f = focusPose(orns[i]); camTo(f.pos, f.look, 1.1); },
    unfocus() { if (selected === null && mode !== 'hold') return; selected = null; if (mode === 'hold') mode = 'idle'; camTo(new THREE.Vector3(HOME.pos.x, HOME.pos.y, HOME.pos.z * distScale), HOME.look.clone(), 1.1); },
    setDone(i, v, animate) {
      const o = orns[i]; o.done = !!v; drawTag(o.tagCanvas, o.name, o.done, FONT); o.tagTex.needsUpdate = true;
      if (v) { o.gift.visible = true; if (animate) { o.giftT = 0; o.giftAnim = true; } else { o.giftT = 1; o.gift.scale.setScalar(1); } }
      else { o.giftAnim = false; o.giftT = 0; o.gift.scale.setScalar(.0001); o.gift.visible = false; }
    },
    get busy() { return mode === 'spin' || mode === 'mix'; }
  };
}
