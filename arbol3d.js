// Árbol 3D de Amigo Navideño. Necesita three.module.min.js (r170) en la misma carpeta.
import * as THREE from './three.module.min.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = t => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
// giro tipo ruleta: arranque suave muy corto y frenado largo
const spinEase = p => { const a = .07, k = 3.4, v = k / (1 - a + k * a / 2); if (p < a) return v * p * p / (2 * a); const u = (p - a) / (1 - a); return v * a / 2 + (1 - v * a / 2) * (1 - Math.pow(1 - u, k)); };
const MIXT = (() => { const n = 400, a = [0]; let acc = 0; for (let i = 1; i <= n; i++) { const p = (i - .5) / n; acc += Math.pow(Math.sin(Math.PI * p), 1.3) / n; a.push(acc); } return a; })();
const mixInt = p => { const f = clamp(p, 0, 1) * 400, i = Math.floor(f); return i >= 400 ? MIXT[400] : lerp(MIXT[i], MIXT[i + 1], f - i); };

// aleatorio con semilla: el árbol sale igual en cada carga
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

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

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* Ramita de abeto dibujada: tallo con agujas a ambos lados */
function sprigTexture(rnd) {
  const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.lineCap = 'round';
  const back = ['#1d2610', '#253014', '#2d3a18', '#33421c'], front = ['#33421b', '#3c4c21', '#465827', '#51642d', '#5c7135', '#687d3c'];
  const stem = t => [W / 2 + Math.sin(t * 2.4) * 7, H - 6 - (H - 20) * t];
  const layer = (cols, n, wid, lenMul) => {
    for (let k = 0; k < n; k++) {
      const t = k / n, [sx, sy] = stem(t), base = (104 - 66 * t) * lenMul;
      for (const side of [-1, 1]) {
        const len = base * (.82 + rnd() * .3), a = -Math.PI / 2 + side * (.82 + rnd() * .36);
        const ex = sx + Math.cos(a) * len, ey = sy + Math.sin(a) * len;
        x.strokeStyle = cols[Math.floor(rnd() * cols.length)]; x.lineWidth = wid * (1 - t * .35);
        x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo((sx + ex) / 2 + side * 3, (sy + ey) / 2 + 5, ex, ey); x.stroke();
      }
    }
  };
  layer(back, 64, 9, 1);
  layer(front, 80, 6.5, .95);
  x.strokeStyle = '#4a3a22'; x.lineWidth = 6; x.beginPath();
  for (let k = 0; k <= 24; k++) { const [sx, sy] = stem(k / 24); k ? x.lineTo(sx, sy) : x.moveTo(sx, sy); } x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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
  const metal = ribbon === '#dcc07a' || ribbon === '#b48c3c';
  const mr = new THREE.MeshStandardMaterial({ color: ribbon, roughness: .32, metalness: metal ? .75 : .1 });
  const box = (W, H, D, m, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), m); o.position.y = y; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  box(w, h * .84, d, mb, h * .42);
  box(w * 1.06, h * .18, d * 1.06, mb, h * .84 + h * .07);
  box(w * .14, h * 1.005, d * 1.075, mr, h * .5);
  box(w * 1.075, h * 1.005, d * .14, mr, h * .5);
  const m = Math.min(w, d), tor = new THREE.TorusGeometry(m * .17, m * .05, 10, 24);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(tor, mr); t.position.set(s * m * .14, h + m * .12, 0); t.rotation.set(0, Math.PI / 2, s * .7); t.castShadow = true; g.add(t); }
  const k = new THREE.Mesh(new THREE.SphereGeometry(m * .07, 12, 10), mr); k.position.y = h + .02; g.add(k);
  return g;
}

/* Forma del abeto */
const YB = 1.0, YT = 4.55, R0 = 2.02;
const envR = y => R0 * Math.pow(clamp((YT - y) / (YT - YB), 0, 1), .92);
const YS = [1.18, 2.62, 1.72, 3.36, 1.12, 2.2, 1.46, 2.92];

export async function createTree3D(host, opts) {
  const { colors, done = [], onTick = () => {} } = opts;
  const count = colors.length;
  const rnd = seeded(20261224);

  const canvas = document.createElement('canvas');
  canvas.className = 'tree3d';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('sin WebGL');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(roomEnvironment(), .04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = .45;

  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const HOME = { pos: new THREE.Vector3(0, 2.55, 11.6), look: new THREE.Vector3(0, 2.28, 0) };
  const cam = { pos: HOME.pos.clone(), look: HOME.look.clone(), from: null, to: null, t0: 0, dur: 1 };
  let distScale = 1;

  scene.add(new THREE.HemisphereLight(0xfff1d8, 0x3e3220, .55));
  const key = new THREE.DirectionalLight(0xffebc8, 2.8); key.position.set(3.2, 8, 6.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 5.4, bottom: -1, near: 1, far: 22 });
  key.shadow.bias = -.0005; key.shadow.normalBias = .04; scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe0b4, .5); fill.position.set(-6, 3, 3); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xfff1d6, 1.1); rim.position.set(-1, 6, -7); scene.add(rim);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.ShadowMaterial({ opacity: .17 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const turn = new THREE.Group(); scene.add(turn);
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a250', metalness: .9, roughness: .3 });

  // tronco, interior oscuro y falda
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.045, .2, YT - .1, 20), new THREE.MeshStandardMaterial({ color: '#5b3b22', roughness: .95 }));
  trunk.position.y = (YT - .1) / 2; trunk.castShadow = true; turn.add(trunk);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(R0 * .6, YT - YB + .1, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#141b0b', roughness: 1, side: THREE.DoubleSide }));
  inner.position.y = YB + (YT - YB + .1) / 2 - .12; turn.add(inner);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.32, .05, 96), new THREE.MeshStandardMaterial({ color: '#e2d2ae', roughness: .95 }));
  skirt.position.y = .025; skirt.receiveShadow = true; turn.add(skirt);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(2.29, .024, 8, 160), gold); trim.rotation.x = Math.PI / 2; trim.position.y = .05; turn.add(trim);

  /* ramas */
  const whorls = [];
  for (let y = YB; y < YT - .2; y += lerp(.21, .15, (y - YB) / (YT - YB)) + rnd() * .025) whorls.push(y);
  const branches = [];
  const mkBranch = (y, az, L, orn) => { const yn = clamp((y - YB) / (YT - YB), 0, 1); return { y, az, yn, L, r0: .06 + .1 * (1 - yn), up: orn >= 0 ? .05 : lerp(.2, .45, yn), droop: orn >= 0 ? .12 : lerp(.24, .1, yn), orn }; };
  whorls.forEach(y => {
    const Lb = envR(y), N = Math.max(4, Math.round(5 + Lb * 5)), az0 = rnd() * TAU;
    for (let j = 0; j < N; j++) branches.push(mkBranch(y, az0 + j / N * TAU + (rnd() - .5) * .3, Lb * (.88 + rnd() * .16), -1));
  });
  const bp = (b, t, out) => { const d = b.r0 + b.L * t, h = b.y + b.up * b.L * t * (1 - t) - b.droop * b.L * t * t; return out.set(Math.sin(b.az) * d, h, Math.cos(b.az) * d); };

  // ramitas (tarjetas de agujas): primero se generan, luego se recortan alrededor de las esferas
  const raw = [], bulbSpots = [];
  const UP = new THREE.Vector3(0, 1, 0);
  const jitter = (f, a) => f.clone().add(new THREE.Vector3((rnd() - .5) * a, (rnd() - .5) * a, (rnd() - .5) * a)).normalize();
  const tintFor = (t, yn) => { let b = .52 + rnd() * .34; if (t > .78) b += .14; if (t < .35) b *= .62; b *= lerp(.9, 1.05, yn); return new THREE.Color(b * .98, b, b * .82); };
  const card = (p, f, w, l, tint, roll, br) => raw.push({ p: p.clone(), f, w, l, tint, roll, br });
  function grow(b, tipFree) {
    const P = new THREE.Vector3(), P2 = new THREE.Vector3();
    const scale = lerp(.62, 1, clamp(b.L / 2, 0, 1)), W = .4 * scale, Lc = .46 * scale;
    const tMax = tipFree ? .82 : 1, nMain = Math.max(2, Math.round(b.L * tMax / .085));
    for (let k = 0; k <= nMain; k++) {
      const t = k / nMain * tMax; bp(b, t, P);
      const f = new THREE.Vector3();
      if (t < .99) { bp(b, t + .02, P2); f.copy(P2).sub(P).normalize(); } else { bp(b, .98, P2); f.copy(P).sub(P2).normalize(); }
      const r1 = .3 + rnd() * .75;
      card(P, jitter(f, .42), W * (.8 + .4 * t), Lc, tintFor(t, b.yn), r1, b);
      card(P, jitter(f, .42), W * (.8 + .4 * t), Lc, tintFor(t, b.yn), -(.3 + rnd() * .75), b);
      if (!tipFree && t > .82 && rnd() < .55) bulbSpots.push({ p: P.clone(), az: b.az });
    }
    const radial = new THREE.Vector3(Math.sin(b.az), 0, Math.cos(b.az)), side0 = new THREE.Vector3(Math.cos(b.az), 0, -Math.sin(b.az));
    const step = .13 / Math.max(b.L, .3); let sd = rnd() < .5 ? -1 : 1;
    for (let ts = .16; ts < (tipFree ? .6 : .93); ts += step) {
      sd = -sd; bp(b, ts, P);
      const ls = Math.min(.58, .42 * b.L * (1 - ts * .55) + .07);
      const dir = radial.clone().multiplyScalar(Math.cos(.95)).addScaledVector(side0, sd * Math.sin(.95)).add(new THREE.Vector3(0, -.08, 0)).normalize();
      const ns = Math.max(1, Math.round(ls / .1));
      for (let k = 0; k <= ns; k++) {
        const sv = k / ns, Q = P.clone().addScaledVector(dir, ls * sv).add(new THREE.Vector3(0, -.07 * ls * sv * sv, 0)), r1 = .3 + rnd() * .75;
        card(Q, jitter(dir, .45), W * .85, Lc * .85, tintFor(ts + sv * .3, b.yn), r1, b);
        if (rnd() < .6) card(Q, jitter(dir, .45), W * .85, Lc * .85, tintFor(ts + sv * .3, b.yn), -(.3 + rnd() * .75), b);
        if (!tipFree && k === ns && rnd() < .16) bulbSpots.push({ p: Q.clone().addScaledVector(dir, Lc * .6), az: b.az });
      }
    }
  }
  branches.forEach(b => grow(b, false));

  // superficie exterior real del follaje en una dirección y altura
  const outerR = (az, y0, y1) => {
    let best = 0; const e = new THREE.Vector3();
    raw.forEach(c => { e.copy(c.p).addScaledVector(c.f, c.l * .85); if (e.y < y0 || e.y > y1) return; const ra = Math.hypot(e.x, e.z); if (ra < .2) return; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(e.x, e.z) - az), Math.cos(Math.atan2(e.x, e.z) - az))); if (da * ra < .16 && ra > best) best = ra; });
    return best || envR((y0 + y1) / 2) + .3;
  };
  // cada esfera: en la superficie, colgando de su propia rama
  const hangs = [];
  YS.slice(0, count).forEach((yc, i) => {
    const az = i / count * TAU, r = lerp(.22, .17, clamp((yc - 1.1) / 2.3, 0, 1)), str = .07;
    const rc = outerR(az, yc - r, yc + r * .6) - r * .42;
    const center = new THREE.Vector3(Math.sin(az) * rc, yc, Math.cos(az) * rc);
    const P = new THREE.Vector3(Math.sin(az) * rc, yc + r + str, Math.cos(az) * rc);
    const b = mkBranch(0, az, 1, i); b.L = rc - b.r0; b.y = P.y + b.droop * b.L;
    branches.push(b); grow(b, true);
    hangs[i] = { b, r, P, center, str };
  });
  const clash = (p, pad) => hangs.some(h => p.distanceTo(h.center) < h.r + pad || (Math.hypot(p.x - h.P.x, p.z - h.P.z) < .06 && p.y < h.P.y + .01 && p.y > h.center.y));
  const cards = [];
  raw.forEach(c => {
    const mid = c.p.clone().addScaledVector(c.f, c.l * .5), end = c.p.clone().addScaledVector(c.f, c.l);
    const own = c.br.orn >= 0;
    if (clash(c.p, own ? .02 : .05) || clash(mid, own ? .04 : .09) || clash(end, own ? .03 : .07)) return;
    const s = new THREE.Vector3().crossVectors(c.f, UP); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize();
    const n = new THREE.Vector3().crossVectors(s, c.f).normalize(), co = Math.cos(c.roll), si = Math.sin(c.roll);
    const s2 = s.clone().multiplyScalar(co).addScaledVector(n, si), n2 = n.clone().multiplyScalar(co).addScaledVector(s, -si);
    const m = new THREE.Matrix4().makeBasis(s2, c.f.clone(), n2); m.scale(new THREE.Vector3(c.w, c.l, 1)); m.setPosition(c.p);
    cards.push({ m, tint: c.tint });
  });
  const nearOrn = p => clash(p, .06);
  const sprig = sprigTexture(seeded(7));
  const addTop = (p, f, w, l, roll) => { const s = new THREE.Vector3().crossVectors(f, UP); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize(); const n = new THREE.Vector3().crossVectors(s, f).normalize(), co = Math.cos(roll), si = Math.sin(roll); const m = new THREE.Matrix4().makeBasis(s.clone().multiplyScalar(co).addScaledVector(n, si), f.clone(), n.clone().multiplyScalar(co).addScaledVector(s, -si)); m.scale(new THREE.Vector3(w, l, 1)); m.setPosition(p); cards.push({ m, tint: tintFor(.95, 1) }); };
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; addTop(new THREE.Vector3(0, YT - .38 + (k % 3) * .06, 0), new THREE.Vector3(Math.sin(a) * .35, 1, Math.cos(a) * .35).normalize(), .26, .42, rnd() * TAU); }
  addTop(new THREE.Vector3(0, YT - .3, 0), UP.clone(), .2, .4, 0); addTop(new THREE.Vector3(0, YT - .3, 0), UP.clone(), .2, .4, Math.PI / 2);

  const plane = new THREE.PlaneGeometry(1, 1); plane.translate(0, .5, 0);
  const needleMat = new THREE.MeshStandardMaterial({ map: sprig, alphaTest: .42, side: THREE.DoubleSide, roughness: .82, metalness: 0 });
  needleMat.alphaToCoverage = true;
  const needles = new THREE.InstancedMesh(plane, needleMat, cards.length);
  cards.forEach((c, j) => { needles.setMatrixAt(j, c.m); needles.setColorAt(j, c.tint); });
  needles.instanceMatrix.needsUpdate = true; needles.instanceColor.needsUpdate = true;
  needles.castShadow = true; needles.receiveShadow = true;
  needles.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: sprig, alphaTest: .42, side: THREE.DoubleSide });
  turn.add(needles);

  // tallos visibles entre las capas
  { const segs = []; const A = new THREE.Vector3(), B = new THREE.Vector3();
    branches.forEach(b => { for (let k = 0; k < 4; k++) { bp(b, k / 4, A); bp(b, (k + 1) / 4, B); segs.push([A.clone(), B.clone(), lerp(.022, .008, k / 4) * (.6 + .4 * b.L / 2)]); } });
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1); cyl.translate(0, .5, 0);
    const stems = new THREE.InstancedMesh(cyl, new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: .95 }), segs.length);
    const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), d = new THREE.Vector3();
    segs.forEach(([a, c, r], j) => { d.copy(c).sub(a); const len = d.length(); q.setFromUnitVectors(UP, d.normalize()); m4.compose(a, q, new THREE.Vector3(r, len, r)); stems.setMatrixAt(j, m4); });
    stems.castShadow = true; turn.add(stems); }

  // luces cálidas sobre las ramas
  const bulbs = [];
  bulbSpots.sort(() => rnd() - .5).forEach(s => { if (bulbs.length >= 190) return; const out = new THREE.Vector3(Math.sin(s.az), 0, Math.cos(s.az)); const p = s.p.clone().addScaledVector(out, .05).add(new THREE.Vector3(0, .035, 0)); if (!nearOrn(p)) bulbs.push(p); });
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.034, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, bulbs.length));
  const mtx = new THREE.Matrix4(), bcol = new THREE.Color(), WARM = new THREE.Color(1, .85, .58);
  bulbs.forEach((p, j) => { mtx.makeTranslation(p.x, p.y, p.z); bulbMesh.setMatrixAt(j, mtx); bulbMesh.setColorAt(j, WARM); });
  bulbMesh.count = bulbs.length; turn.add(bulbMesh);
  const glowTex = glowTexture();
  const haloGeo = new THREE.BufferGeometry().setFromPoints(bulbs);
  const haloCol = new Float32Array(bulbs.length * 3); haloGeo.setAttribute('color', new THREE.BufferAttribute(haloCol, 3));
  const halos = new THREE.Points(haloGeo, new THREE.PointsMaterial({ size: .34, map: glowTex, transparent: true, depthWrite: false, vertexColors: true, toneMapped: false, opacity: .8 }));
  turn.add(halos);
  const tw = bulbs.map(() => ({ sp: 1.1 + rnd() * 2.2, ph: rnd() * TAU }));

  // estrella sobre la punta (fija, mirando al frente)
  const sh = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? .13 : .31, a = k / 10 * TAU, x = Math.sin(a) * r, y = Math.cos(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  sh.closePath();
  const sg = new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: true, bevelThickness: .03, bevelSize: .028, bevelSegments: 3 }); sg.center();
  const star = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#e0bd68', metalness: 1, roughness: .2, emissive: '#6b5220', emissiveIntensity: .35 }));
  const STAR_Y = YT + .22; star.position.y = STAR_Y; star.castShadow = true; scene.add(star);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffe3a0', transparent: true, opacity: .7, depthWrite: false, toneMapped: false }));
  starGlow.scale.setScalar(1.5); starGlow.position.set(0, STAR_Y, -.08); scene.add(starGlow);

  // esferas colgando de sus ramas
  const orns = colors.map((kind, i) => {
    const h = hangs[i];
    const anchor = new THREE.Group(); anchor.position.copy(h.P); anchor.rotation.y = h.b.az; turn.add(anchor);
    const swing = new THREE.Group(); anchor.add(swing);
    const mat = ornamentMaterial(kind), r = h.r, drop = -(h.str + r);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), mat); sphere.position.y = drop; sphere.castShadow = true; swing.add(sphere);
    const capM = new THREE.Mesh(new THREE.CylinderGeometry(r * .24, r * .28, r * .3, 18), gold); capM.position.y = drop + r * 1.0; swing.add(capM);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(r * .11, r * .028, 6, 16), gold); loop.position.y = drop + r * 1.24; swing.add(loop);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, .01, 0), new THREE.Vector3(0, drop + r * 1.32, 0)]), new THREE.LineBasicMaterial({ color: '#9c7a31' })); swing.add(line);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffdf94', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    glow.position.y = drop; glow.scale.setScalar(r * 6.5); swing.add(glow);
    const [bc, rb] = GIFT_STYLE[i % GIFT_STYLE.length];
    const w = .4 + (i * 37 % 5) * .035, gh = .28 + (i * 53 % 4) * .05, d = .36 + (i * 29 % 3) * .05;
    const gift = makeGift(w, gh, d, bc, rb);
    const ga = h.b.az + Math.PI / count * (i % 2 ? .65 : -.65), gr = 1.25 + (i % 3) * .2;
    gift.position.set(Math.sin(ga) * gr, .05, Math.cos(ga) * gr); gift.rotation.y = ga + (i % 2 ? .4 : -.3); gift.scale.setScalar(.0001); gift.visible = !!done[i]; turn.add(gift);
    if (done[i]) gift.scale.setScalar(1);
    return { i, a: h.b.az, h, anchor, swing, sphere, mat, glow, gift, done: !!done[i], phi: 0, dphi: 0, psi: 0, giftT: done[i] ? 1 : 0, giftAnim: false };
  });

  let theta = 0, prevTheta = 0, prevOmega = 0, omega = 0, mode = 'idle', spin = null, mix = null, selected = null, tickIdx = 0;
  const IDLE = .15;

  function resize() {
    const w = host.clientWidth || 600, h = host.clientHeight || 600;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    distScale = Math.max(1, .82 / camera.aspect); camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  host.appendChild(canvas);

  const homePos = () => new THREE.Vector3(HOME.pos.x, HOME.pos.y, HOME.pos.z * distScale);
  function camTo(pos, look, dur) { cam.from = { pos: cam.pos.clone(), look: cam.look.clone() }; cam.to = { pos, look }; cam.t0 = performance.now() / 1000; cam.dur = dur; }
  function focusPose(o) {
    const c = o.h.center, rc = Math.hypot(c.x, c.z);
    return { pos: new THREE.Vector3(0, c.y + .45, rc + 6.2 * distScale), look: new THREE.Vector3(0, c.y + .05, rc * .35) };
  }

  // calidad automática: si el equipo va lento, baja resolución y luego sombras
  const perf = { n: 0, t0: 0, level: 0 };
  function governor(now) {
    if (perf.level >= 2) return;
    if (!perf.t0) { perf.t0 = now; perf.n = 0; return; }
    perf.n++;
    const el = now - perf.t0;
    if (el < 2.5) return;
    const fps = perf.n / el; perf.t0 = now; perf.n = 0;
    if (fps >= 40) { perf.level = 2; return; }
    if (perf.level === 0) { renderer.setPixelRatio(1); resize(); perf.level = 1; }
    else if (fps < 30) { renderer.shadowMap.enabled = false; key.castShadow = false; needleMat.alphaToCoverage = false; needleMat.needsUpdate = true; perf.level = 2; }
    else perf.level = 2;
  }
  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), 1 / 20), t = clock.elapsedTime, now = performance.now() / 1000;
    governor(now);
    prevTheta = theta;
    if (mode === 'spin' && spin) {
      const p = clamp((now - spin.t0) / spin.dur, 0, 1);
      theta = spin.from + (spin.to - spin.from) * spinEase(p);
      if (p >= 1) { theta = spin.to; mode = 'hold'; const r = spin.resolve; spin = null; r(); }
    } else if (mode === 'mix' && mix) {
      const p = clamp((now - mix.t0) / mix.dur, 0, 1);
      theta = mix.from + IDLE * (now - mix.t0) + 8.5 * mix.dur * mixInt(p);
      if (p >= 1) { mode = 'idle'; const r = mix.resolve; mix = null; r(); }
    } else if (mode === 'idle') theta += IDLE * dt;
    omega = (theta - prevTheta) / Math.max(dt, 1e-4);
    const accel = clamp((omega - prevOmega) / Math.max(dt, 1e-4), -60, 60); prevOmega = omega;
    turn.rotation.y = theta;
    const ti = Math.floor((theta + Math.PI / count) / (TAU / count));
    if (ti !== tickIdx) { if (mode === 'spin' || mode === 'mix') onTick(Math.abs(omega)); tickIdx = ti; }
    const spinning = mode === 'spin' || mode === 'mix';
    orns.forEach(o => {
      o.dphi += (-38 * o.phi - 2.6 * o.dphi - accel * .04) * dt; o.phi = clamp(o.phi + o.dphi * dt, -.45, .45);
      const psiT = -clamp(omega * omega * .004, 0, .32); o.psi += (psiT - o.psi) * Math.min(1, dt * 6);
      o.swing.rotation.set(o.psi, 0, o.phi);
      const sel = selected === o.i, pulse = .5 + .5 * Math.sin(t * 3.2 + o.i);
      o.sphere.scale.setScalar(1 + (sel ? .06 + .03 * pulse : 0));
      o.glow.material.opacity = sel ? .7 + .3 * pulse : o.done ? .3 + .1 * pulse : 0;
      o.mat.emissive.set('#c79a3c'); o.mat.emissiveIntensity = sel ? .2 + .15 * pulse : o.done ? .06 : 0;
      if (o.giftAnim) { o.giftT = Math.min(1, o.giftT + dt / .8); o.gift.scale.setScalar(Math.max(.0001, easeOutBack(o.giftT))); if (o.giftT >= 1) o.giftAnim = false; }
    });
    const boost = spinning ? 2.6 : 1;
    tw.forEach((w, j) => { const b = .5 + .5 * (.5 + .5 * Math.sin(t * w.sp * boost + w.ph)); bcol.copy(WARM).multiplyScalar(b); bulbMesh.setColorAt(j, bcol); haloCol[j * 3] = bcol.r * .9; haloCol[j * 3 + 1] = bcol.g * .78; haloCol[j * 3 + 2] = bcol.b * .55; });
    if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true; haloGeo.attributes.color.needsUpdate = true;
    star.rotation.y = Math.sin(t * .6) * .3; starGlow.material.opacity = .58 + .14 * Math.sin(t * 1.4); starGlow.scale.setScalar(1.45 + .1 * Math.sin(t * 1.1));
    if (cam.to) { const p = easeInOut(clamp((now - cam.t0) / cam.dur, 0, 1)); cam.pos.lerpVectors(cam.from.pos, cam.to.pos, p); cam.look.lerpVectors(cam.from.look, cam.to.look, p); if (p >= 1) cam.to = null; }
    else if (selected === null) { cam.pos.copy(homePos()); cam.look.copy(HOME.look); }
    camera.position.copy(cam.pos); camera.lookAt(cam.look);
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  const norm = x => ((x % TAU) + TAU) % TAU;
  return {
    canvas,
    spinTo(i, { turns = 1, dur = 2.4 } = {}) {
      return new Promise(resolve => {
        if (spin) { const r = spin.resolve; spin = null; r(); }
        const to = theta + norm(-orns[i].a - theta) + TAU * turns;
        selected = null; mode = 'spin'; spin = { from: theta, to, t0: performance.now() / 1000, dur, resolve };
        camTo(homePos(), HOME.look.clone(), .6);
      });
    },
    mix(dur = 2.7) { return new Promise(resolve => { if (spin) { const r = spin.resolve; spin = null; r(); } selected = null; mode = 'mix'; mix = { t0: performance.now() / 1000, from: theta, dur, resolve }; }); },
    focus(i) { selected = i; mode = 'hold'; const f = focusPose(orns[i]); camTo(f.pos, f.look, 1.1); },
    unfocus() { if (selected === null && mode !== 'hold') return; selected = null; if (mode === 'hold') mode = 'idle'; camTo(homePos(), HOME.look.clone(), 1.1); },
    setDone(i, v, animate) {
      const o = orns[i]; o.done = !!v;
      if (v) { o.gift.visible = true; if (animate) { o.giftT = 0; o.giftAnim = true; } else { o.giftT = 1; o.gift.scale.setScalar(1); } }
      else { o.giftAnim = false; o.giftT = 0; o.gift.scale.setScalar(.0001); o.gift.visible = false; }
    },
    stats: () => ({ cards: cards.length, bulbs: bulbs.length, branches: branches.length, quality: perf.level, pixelRatio: renderer.getPixelRatio(), shadows: renderer.shadowMap.enabled })
  };
}
