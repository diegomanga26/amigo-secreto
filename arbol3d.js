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

/* Forma del árbol estilizado: niveles limpios con borde en ondas */
const E = .33, S = .85, TOPY = 4.7, D = .1;
const TIER_Y = [.6, 1.4, 2.2, 3.0, 3.8];
// cada nivel sube hasta bien dentro del siguiente: no queda ningún hueco entre niveles
const TIERS = TIER_Y.map((y0, k) => { const R = E * (TOPY - y0); return { y0, R, h: k === 4 ? .84 : Math.max(R / S, TIER_Y[k + 1] - y0 + .3) }; });
const ORN_TIER = [1, 3, 2, 2, 1, 3, 2, 2]; // nivel del que cuelga cada esfera (esfera i a i*45°); la copa queda libre
const phaseOf = k => { const i = ORN_TIER.indexOf(k); return i >= 0 ? i / 8 * TAU : 0; };
const nOf = k => k === 2 ? 8 : 2 * Math.max(3, Math.round(TIERS[k].R * 6)); // el nivel 2 lleva ondas cada 45° para sus cuatro esferas
const lobe = (k, a) => .5 + .5 * Math.cos(nOf(k) * (a - phaseOf(k)));
const yAt = (k, a, t) => { const T = TIERS[k]; return T.y0 + t * T.h - D * Math.pow(1 - t, 5) * Math.pow(lobe(k, a), 1.3); };
const rAt = (k, a, t) => { const T = TIERS[k], b = Math.pow(1 - t, 7); return T.R * (1 - t) * (1 + .045 * b * lobe(k, a)); };
const surfR = (k, a, y) => { if (y <= yAt(k, a, 0)) return rAt(k, a, 0); if (y >= yAt(k, a, 1)) return 0; let lo = 0, hi = 1; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (yAt(k, a, m) < y) lo = m; else hi = m; } return rAt(k, a, (lo + hi) / 2); };
const COL = { dark: new THREE.Color('#283115'), mid: new THREE.Color('#4f5c2d'), light: new THREE.Color('#7c8a4c'), tip: new THREE.Color('#99a666') };
function needleTexture(rnd) {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  x.fillStyle = '#a9a9a9'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const px = rnd() * N, py = rnd() * N, len = 9 + rnd() * 16, ang = Math.PI / 2 + (rnd() - .5) * .9, g = Math.floor(120 + rnd() * 135);
    x.strokeStyle = `rgb(${g},${g},${g})`; x.lineWidth = 1.6 + rnd() * 1.8;
    for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(ang) * len, py + oy + Math.sin(ang) * len); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function tierGeometry(k, rnd) {
  const T = TIERS[k], n = nOf(k), g = new THREE.ConeGeometry(T.R, T.h, n * 16, 28, true);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = clamp((y + T.h / 2) / T.h, 0, 1), a = Math.atan2(x, z), r = rAt(k, a, t);
    pos.setXYZ(i, Math.sin(a) * r, yAt(k, a, t), Math.cos(a) * r);
    const lb = lobe(k, a), bot = Math.pow(1 - t, 4);
    c.copy(COL.dark).lerp(COL.mid, clamp(.25 + .7 * t + .25 * lb * bot, 0, 1));
    if (t > .55) c.lerp(COL.light, (t - .55) * .9);
    if (lb > .7 && t < .25) c.lerp(COL.tip, (lb - .7) * 1.2 * (1 - t * 4));
    c.multiplyScalar(1 + (rnd() - .5) * .04);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(T.R * 2 * Math.PI * 2.2), uv.getY(i) * T.h * 2.4);
  return g;
}
// dónde cuelga cada esfera: de la punta de una onda, sin tocar el nivel de abajo
function placeOrnament(i) {
  const k = ORN_TIER[i], a = i / 8 * TAU, str = .045;
  const ra = rAt(k, a, .02) * .985, ya = yAt(k, a, .02);
  let r = lerp(.155, .125, (k - 1) / 2);
  for (; r > .08; r -= .004) {
    const yc = ya - str - r, cx = Math.sin(a) * ra, cz = Math.cos(a) * ra;
    let dmin = 9;
    for (let yy = yc - .45; yy < yc + .45; yy += .01) { const rl = surfR(k - 1, a, yy); for (let da = -.5; da <= .5; da += .03) { const d = Math.hypot(Math.sin(a + da) * rl - cx, yy - yc, Math.cos(a + da) * rl - cz); if (d < dmin) dmin = d; } }
    for (let t = 0; t < .3; t += .015) for (let da = -.5; da <= .5; da += .03) { const rr = rAt(k, a + da, t), d = Math.hypot(Math.sin(a + da) * rr - cx, yAt(k, a + da, t) - yc, Math.cos(a + da) * rr - cz); if (d < dmin) dmin = d; }
    if (dmin >= r + .012) break;
  }
  const P = new THREE.Vector3(Math.sin(a) * ra, ya, Math.cos(a) * ra);
  return { a, r, str, P, center: new THREE.Vector3(Math.sin(a) * ra, ya - str - r, Math.cos(a) * ra) };
}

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
  const HOME = { pos: new THREE.Vector3(0, 3.55, 10.9), look: new THREE.Vector3(0, 2.36, 0) };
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

  // tronco y falda
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 1.0, 20), new THREE.MeshStandardMaterial({ color: '#5b3b22', roughness: .95 }));
  trunk.position.y = .5; trunk.castShadow = true; turn.add(trunk);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, .05, 96), new THREE.MeshStandardMaterial({ color: '#e2d2ae', roughness: .95 }));
  skirt.position.y = .025; skirt.receiveShadow = true; turn.add(skirt);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.77, .022, 8, 160), gold); trim.rotation.x = Math.PI / 2; trim.position.y = .05; turn.add(trim);

  // niveles del árbol, acabado aterciopelado
  const ntex = needleTexture(seeded(11));
  const velvet = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: ntex, bumpMap: ntex, bumpScale: 2.2, roughness: .88, metalness: 0, sheen: .3, sheenRoughness: .8, sheenColor: new THREE.Color('#b5bf84'), side: THREE.FrontSide });
  const innerMat = new THREE.MeshStandardMaterial({ color: '#4a5628', map: ntex, roughness: 1, side: THREE.BackSide, emissive: '#2a3216', emissiveIntensity: 1 });
  const under = new THREE.MeshStandardMaterial({ color: '#46522a', map: ntex, roughness: 1, emissive: '#2c3417', emissiveIntensity: 1 });
  TIERS.forEach((T, k) => {
    const geo = tierGeometry(k, rnd), m = new THREE.Mesh(geo, velvet); m.castShadow = true; m.receiveShadow = true; turn.add(m);
    turn.add(new THREE.Mesh(geo, innerMat));
    const cap = new THREE.Mesh(new THREE.CircleGeometry(T.R * .96, 64), under); cap.rotation.x = Math.PI / 2; cap.position.y = T.y0 + .02; turn.add(cap);
  });

  // esferas: posiciones verificadas para no tocar el árbol
  const hangs = colors.map((_, i) => placeOrnament(i));
  const nearOrn = p => hangs.some(h => p.distanceTo(h.center) < h.r + .07 || (Math.hypot(p.x - h.P.x, p.z - h.P.z) < .05 && p.y < h.P.y + .02 && p.y > h.center.y));

  // guirnalda de perlas doradas apoyada sobre cada nivel
  const swagY = [], beads = [];
  for (let k = 0; k < 4; k++) {
    const T = TIERS[k], yc = T.y0 + (TIERS[k + 1].y0 - T.y0) * .45, m = nOf(k) / 2;
    swagY.push(yc);
    let prev = null;
    for (let j = 0; j < 4000; j++) {
      const a = j / 4000 * TAU, y = yc - .06 * Math.pow(Math.sin(m * (a - phaseOf(k)) / 2), 2), r = surfR(k, a, y) + .017;
      const p = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
      if (!prev || p.distanceTo(prev) >= .036) { if (!nearOrn(p)) beads.push(p); prev = p; }
    }
  }
  const beadMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.0165, 12, 10), new THREE.MeshStandardMaterial({ color: '#dcbd6e', metalness: 1, roughness: .22 }), beads.length);
  { const m4 = new THREE.Matrix4(); beads.forEach((p, j) => { m4.makeTranslation(p.x, p.y, p.z); beadMesh.setMatrixAt(j, m4); }); }
  beadMesh.castShadow = true; turn.add(beadMesh);

  // luces cálidas sobre la superficie
  const bulbs = [];
  TIERS.forEach((T, k) => {
    const top = k < TIERS.length - 1 ? Math.min(TIERS[k + 1].y0 - .16, T.y0 + T.h - .12) : T.y0 + T.h - .15;
    const nb = Math.round(17 * T.R) + 3, off = rnd() * TAU;
    for (let j = 0, q = 0; j < nb && q < nb * 6; q++) {
      const a = off + q * 2.39996, y = lerp(T.y0 + .12, top, ((q * .618034) % 1) * .9 + .05);
      if (swagY.some(sy => Math.abs(y - sy + .03) < .045)) continue;
      const r = surfR(k, a, y) + .006, p = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
      if (nearOrn(p)) continue; bulbs.push(p); j++;
    }
  });
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.019, 12, 10), new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, bulbs.length));
  const mtx = new THREE.Matrix4(), bcol = new THREE.Color(), WARM = new THREE.Color(1, .74, .38);
  bulbs.forEach((p, j) => { mtx.makeTranslation(p.x, p.y, p.z); bulbMesh.setMatrixAt(j, mtx); bulbMesh.setColorAt(j, WARM); });
  bulbMesh.count = bulbs.length; turn.add(bulbMesh);
  const glowTex = glowTexture();
  const haloGeo = new THREE.BufferGeometry().setFromPoints(bulbs);
  const haloCol = new Float32Array(bulbs.length * 3); haloGeo.setAttribute('color', new THREE.BufferAttribute(haloCol, 3));
  const halos = new THREE.Points(haloGeo, new THREE.PointsMaterial({ size: .15, map: glowTex, transparent: true, depthWrite: false, vertexColors: true, toneMapped: false, opacity: .55, blending: THREE.AdditiveBlending }));
  turn.add(halos);
  const tw = bulbs.map(() => ({ sp: 1.1 + rnd() * 2.2, ph: rnd() * TAU }));

  // estrella sobre la punta (fija, mirando al frente)
  const sh = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? .13 : .31, a = k / 10 * TAU, x = Math.sin(a) * r, y = Math.cos(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  sh.closePath();
  const sg = new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: true, bevelThickness: .03, bevelSize: .028, bevelSegments: 3 }); sg.center();
  const star = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#f2d27f', metalness: .85, roughness: .24, emissive: '#9a7426', emissiveIntensity: .6 }));
  const STAR_Y = TIERS[4].y0 + TIERS[4].h + .1; star.position.y = STAR_Y; star.castShadow = true; scene.add(star);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffe3a0', transparent: true, opacity: .7, depthWrite: false, toneMapped: false }));
  starGlow.scale.setScalar(1.5); starGlow.position.set(0, STAR_Y, -.08); scene.add(starGlow);

  // esferas colgando de sus ramas
  const orns = colors.map((kind, i) => {
    const h = hangs[i];
    const anchor = new THREE.Group(); anchor.position.copy(h.P); anchor.rotation.y = h.a; turn.add(anchor);
    const swing = new THREE.Group(); anchor.add(swing);
    const mat = ornamentMaterial(kind), r = h.r, drop = -(h.str + r);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), mat); sphere.position.y = drop; sphere.castShadow = true; swing.add(sphere);
    const capM = new THREE.Mesh(new THREE.CylinderGeometry(r * .24, r * .28, r * .3, 18), gold); capM.position.y = drop + r * 1.0; swing.add(capM);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(r * .11, r * .028, 6, 16), gold); loop.position.y = drop + r * 1.24; swing.add(loop);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, .01, 0), new THREE.Vector3(0, drop + r * 1.32, 0)]), new THREE.LineBasicMaterial({ color: '#9c7a31' })); swing.add(line);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffdf94', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    glow.position.y = drop; glow.scale.setScalar(r * 6.5); swing.add(glow);
    const [bc, rb] = GIFT_STYLE[i % GIFT_STYLE.length];
    const w = .36 + (i * 37 % 5) * .03, gh = .22 + (i * 53 % 4) * .03, d = .32 + (i * 29 % 3) * .04;
    const gift = makeGift(w, gh, d, bc, rb);
    const ga = h.a + Math.PI / count * (i % 2 ? .65 : -.65), gr = 1.1 + (i % 3) * .17;
    gift.position.set(Math.sin(ga) * gr, .05, Math.cos(ga) * gr); gift.rotation.y = ga + (i % 2 ? .4 : -.3); gift.scale.setScalar(.0001); gift.visible = !!done[i]; turn.add(gift);
    if (done[i]) gift.scale.setScalar(1);
    return { i, a: h.a, h, anchor, swing, sphere, mat, glow, gift, done: !!done[i], phi: 0, dphi: 0, psi: 0, giftT: done[i] ? 1 : 0, giftAnim: false };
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
    return { pos: new THREE.Vector3(0, c.y + .75, rc + 4.6 * distScale), look: new THREE.Vector3(0, c.y + .05, rc * .4) };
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
    else if (fps < 30) { renderer.shadowMap.enabled = false; key.castShadow = false; perf.level = 2; }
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
      o.dphi += (-38 * o.phi - 2.6 * o.dphi - accel * .04) * dt; o.phi = clamp(o.phi + o.dphi * dt, -.3, .3);
      const psiT = -clamp(omega * omega * .004, 0, .32); o.psi += (psiT - o.psi) * Math.min(1, dt * 6);
      o.swing.rotation.set(o.psi, 0, o.phi);
      const sel = selected === o.i, pulse = .5 + .5 * Math.sin(t * 3.2 + o.i);
      o.sphere.scale.setScalar(1 + (sel ? .06 + .03 * pulse : 0));
      o.glow.material.opacity = sel ? .7 + .3 * pulse : o.done ? .3 + .1 * pulse : 0;
      o.mat.emissive.set('#c79a3c'); o.mat.emissiveIntensity = sel ? .2 + .15 * pulse : o.done ? .06 : 0;
      if (o.giftAnim) { o.giftT = Math.min(1, o.giftT + dt / .8); o.gift.scale.setScalar(Math.max(.0001, easeOutBack(o.giftT))); if (o.giftT >= 1) o.giftAnim = false; }
    });
    const boost = spinning ? 2.6 : 1;
    tw.forEach((w, j) => { const b = .72 + .28 * (.5 + .5 * Math.sin(t * w.sp * boost + w.ph)); bcol.copy(WARM).multiplyScalar(b); bulbMesh.setColorAt(j, bcol); haloCol[j * 3] = bcol.r * .9; haloCol[j * 3 + 1] = bcol.g * .78; haloCol[j * 3 + 2] = bcol.b * .55; });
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
    stats: () => ({ bulbs: bulbs.length, radii: hangs.map(h => +h.r.toFixed(3)), quality: perf.level, pixelRatio: renderer.getPixelRatio(), shadows: renderer.shadowMap.enabled })
  };
}
