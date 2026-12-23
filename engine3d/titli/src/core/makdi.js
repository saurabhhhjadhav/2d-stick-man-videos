// "Spider in the nose" kit: a sculpted big-head sleeper on a pillow, a cute glossy spider, the nostril tunnel (macro),
// a web that grows, an egg cluster and a swarm of baby spiders. Everything is clay-sculpted with sdf.js or simple
// three.js shapes, so it matches the Deep Dive look.
import * as THREE from 'three';
import { mesh, sphere, ellipsoid, capsule, rbox, torus, smin, ssub, smax, noise3, rgb } from './sdf.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clay = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** merge simple geometries (positions + normals) into one, applying each one's matrix */
export function merge(list) {
  const gs = list.map(([g, m]) => { const n = g.index ? g.toNonIndexed() : g.clone(); if (m) n.applyMatrix4(m); return n; });
  let n = 0; gs.forEach((g) => (n += g.attributes.position.count));
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  gs.forEach((g) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
}
const M4 = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...s));

// ─────────────────────────────────────────────────────────── the head (local: face looks +z, nose tip ≈ (0,-0.11,0.56))
export const NOSTRIL = [V3(0.05, -0.205, 0.52), V3(-0.05, -0.205, 0.52)];
export function headSDF(p) {
  let d = ellipsoid(p, [0, 0.0, 0], [0.52, 0.55, 0.5]);
  d = smin(d, ellipsoid(p, [0, -0.2, 0.08], [0.43, 0.34, 0.4]), 0.14);
  d = smin(d, sphere(p, [0.24, -0.14, 0.24], 0.19), 0.12); d = smin(d, sphere(p, [-0.24, -0.14, 0.24], 0.19), 0.12);
  d = smin(d, sphere(p, [0, -0.42, 0.24], 0.12), 0.1);
  const wings = smin(sphere(p, [0.085, -0.135, 0.495], 0.066), sphere(p, [-0.085, -0.135, 0.495], 0.066), 0.05);
  d = smin(d, smin(capsule(p, [0, 0.07, 0.42], [0, -0.11, 0.56], 0.055, 0.105), wings, 0.06), 0.05);
  d = smin(d, ellipsoid(p, [0, -0.335, 0.425], [0.12, 0.032, 0.05]), 0.03); d = smin(d, ellipsoid(p, [0, -0.392, 0.415], [0.11, 0.036, 0.05]), 0.03);
  d = ssub(d, ellipsoid(p, [0, -0.362, 0.45], [0.1, 0.012, 0.06]), 0.012);                       // lips parting
  d = ssub(d, ellipsoid(p, [0.05, -0.205, 0.52], [0.033, 0.042, 0.036]), 0.014);                   // nostrils
  d = ssub(d, ellipsoid(p, [-0.05, -0.205, 0.52], [0.033, 0.042, 0.036]), 0.014);
  d = ssub(d, sphere(p, [0.17, 0.1, 0.44], 0.1), 0.035); d = ssub(d, sphere(p, [-0.17, 0.1, 0.44], 0.1), 0.035);   // eye sockets
  d = smin(d, ellipsoid(p, [0.49, -0.03, 0], [0.06, 0.13, 0.09]), 0.04); d = smin(d, ellipsoid(p, [-0.49, -0.03, 0], [0.06, 0.13, 0.09]), 0.04);
  d = ssub(d, sphere(p, [0.535, -0.04, 0.01], 0.04), 0.02); d = ssub(d, sphere(p, [-0.535, -0.04, 0.01], 0.04), 0.02);
  d = smin(d, capsule(p, [0, -0.5, -0.06], [0, -0.95, -0.08], 0.2), 0.1);
  return d;
}
export function makeHead() {
  const SK = rgb('#D29A78'), BL = rgb('#D27C6A'), LIP = rgb('#9E4A44'), IN = rgb('#2A0C0E'), SH = rgb('#B07A5C');
  const col = (p) => {
    let c = SK;
    const cheek = Math.max(sm(0.13, 0.02, Math.hypot(p[0] - 0.24, p[1] + 0.17, p[2] - 0.33)), sm(0.13, 0.02, Math.hypot(p[0] + 0.24, p[1] + 0.17, p[2] - 0.33)));
    c = mixc(c, BL, 0.45 * cheek);
    const lip = Math.min(ellipsoid(p, [0, -0.335, 0.425], [0.12, 0.032, 0.05]), ellipsoid(p, [0, -0.392, 0.415], [0.11, 0.036, 0.05]));
    c = mixc(c, LIP, 0.85 * sm(0.014, 0.0, lip));
    const nos = Math.min(Math.hypot(p[0] - 0.05, p[1] + 0.2, p[2] - 0.52), Math.hypot(p[0] + 0.05, p[1] + 0.2, p[2] - 0.52));
    c = mixc(c, IN, sm(0.05, 0.025, nos));
    c = mixc(c, SH, 0.35 * sm(0.13, 0.06, Math.min(Math.hypot(p[0] - 0.17, p[1] + 0.0, p[2] - 0.42), Math.hypot(p[0] + 0.17, p[1] + 0.0, p[2] - 0.42))));   // soft under-eye
    c = mixc(c, BL, 0.25 * sm(0.12, 0.0, Math.hypot(p[0], p[1] + 0.12, p[2] - 0.56)));                                                                      // warm nose tip
    const fr = noise3(p[0] * 60, p[1] * 60, p[2] * 60); c = mixc(c, SH, fr > 0.72 ? 0.35 : 0);                                                             // freckles / pores
    return c;
  };
  const g = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.5, sheenColor: new THREE.Color('#f2b49a') });
  const H = new THREE.Mesh(mesh(headSDF, [[-0.6, -0.97, -0.56], [0.6, 0.62, 0.68]], 0.0085, col), skin); H.castShadow = H.receiveShadow = true; g.add(H);
  // hair: a base cap + ~60 sculpted locks combed forward (clumpy, stylized), lighter tips
  const LOCKS = [];
  for (let i = 0; i < 64; i++) {
    const u = (i + 0.5) / 64, el = Math.acos(1 - 1.15 * u), az = i * 2.39996;                    // golden spiral over the crown
    const n = V3(Math.sin(el) * Math.cos(az), Math.cos(el), Math.sin(el) * Math.sin(az));
    if ((n.z > 0.62 && n.y < 0.55) || n.y < 0.22 || Math.abs(n.x) > 0.85) continue;
    const root = V3(n.x * 0.5, n.y * 0.56 + 0.04, n.z * 0.48), flow = V3(n.x * 0.35, -0.55, 1).normalize();
    const dir = flow.addScaledVector(n, -flow.dot(n)).normalize(), L = 0.16 + 0.07 * ((i * 0.618) % 1);
    LOCKS.push([[root.x, root.y, root.z], [root.x + dir.x * L + n.x * 0.012, root.y + dir.y * L + n.y * 0.012, root.z + dir.z * L + n.z * 0.012], 0.06, 0.02]);
  }
  for (let i = 0; i < 9; i++) { const x = -0.3 + i * 0.075; LOCKS.push([[x, 0.42, 0.3], [x + 0.03 * Math.sin(i * 2.1), 0.27 - 0.03 * (i % 2), 0.47], 0.055, 0.018]); }   // fringe
  const hair = (p) => {
    let d = ellipsoid(p, [0, 0.07, -0.02], [0.535, 0.6, 0.515]);
    d = smax(d, 0.255 - p[1] - 0.62 * Math.max(0, -p[2]) + 0.03 * Math.sin(p[0] * 9 + 1), 0.04);
    d = smin(d, capsule(p, [-0.14, 0.53, 0.04], [0.06, 0.48, 0.34], 0.13, 0.085), 0.14);                 // the quiff
    if (p[1] > 0.1) d += 0.007 * (1 - Math.abs(Math.sin((p[0] + 0.35 * p[1]) * 26))) * sm(0.1, 0.25, p[1]);   // combed grooves
    return smax(d, -ellipsoid(p, [0, 0.0, 0.0], [0.47, 0.52, 0.45]), 0.01);
  };
  const HC = rgb('#1C1411'), HT = rgb('#4A3226');
  const HR = new THREE.Mesh(mesh(hair, [[-0.64, -0.12, -0.62], [0.64, 0.74, 0.66]], 0.0085, (p) => mixc(HC, HT, Math.max(0, 0.5 + 0.5 * noise3(p[0] * 12, p[1] * 12, p[2] * 12)) * 0.55)),
    new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.6, sheenColor: new THREE.Color('#8a6a55') }));
  HR.castShadow = HR.receiveShadow = true; g.add(HR);
  // eyes, lids, brows, mouth
  const eyes = [], lids = [], brows = [], shuts = [], hls = [], lipsM = [], lashes = [];
  const lidMat = new THREE.MeshPhysicalMaterial({ color: '#CC9272', roughness: 0.4, clearcoat: 0.3, sheen: 0.4, sheenColor: new THREE.Color('#ffb59a'), side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    const e = new THREE.Group(); e.position.set(0.17 * s, 0.1, 0.4); g.add(e);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.092, 32, 24), clay('#F6F1EA', { roughness: 0.25 })); e.add(ball);
    const iris = new THREE.Group(); e.add(iris);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.052, 24, 16), clay('#5B341F', { roughness: 0.2 })); ir.position.z = 0.074; ir.scale.z = 0.5; iris.add(ir);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 12), clay('#0D0907', { roughness: 0.1 })); pu.position.z = 0.088; pu.scale.z = 0.5; iris.add(pu);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(0.02 * s, 0.022, 0.104); iris.add(hl); hls.push(hl);
    eyes.push(iris);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.109, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat); e.add(lid); lids.push(lid);
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.012, 8, 32, Math.PI * 0.9), clay('#120C0A', { roughness: 0.5 })); lash.rotation.set(Math.PI / 2, 0, Math.PI * 0.05); lid.add(lash); lashes.push(lash);
    const shut = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 28, Math.PI), clay('#2A1610')); shut.rotation.z = Math.PI; shut.position.set(0, 0.012, 0.11); shut.scale.set(1, 0.55, 1); e.add(shut); shuts.push(shut);
    const crease = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.0055, 6, 24, Math.PI), clay('#9A6448')); crease.position.set(0, 0.05, 0.095); crease.scale.set(1, 0.45, 1); e.add(crease); shuts.push(crease);
    const bg = new THREE.Group(); bg.position.set(0.17 * s, 0.232, 0.44); g.add(bg); brows.push(bg);
    { const cv = new THREE.QuadraticBezierCurve3(V3(-0.085 * s, -0.012, -0.01), V3(0.0, 0.03, 0.012), V3(0.085 * s, -0.022, -0.012)); const b = new THREE.Mesh(new THREE.TubeGeometry(cv, 24, 0.024, 10, false), clay('#1C1411', { roughness: 0.7 })); bg.add(b);
      for (const e of [0, 1]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), b.material); cap.position.copy(cv.getPoint(e)); bg.add(cap); } }
  }
  const lipMat = new THREE.MeshPhysicalMaterial({ color: '#A8524A', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  for (const [y, sx, sy] of [[-0.335, 0.122, 0.034], [-0.393, 0.112, 0.038]]) { const lp = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), lipMat); lp.position.set(0, y, 0.43); lp.scale.set(sx, sy, 0.05); g.add(lp); lipsM.push(lp); }
  const lipLine = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.006, 8, 40, Math.PI), clay('#3A1210')); lipLine.rotation.z = Math.PI; lipLine.position.set(0, -0.352, 0.462); lipLine.scale.set(1, 0.12, 0.5); g.add(lipLine);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), clay('#1A0607', { roughness: 0.6 })); mouth.position.set(0, -0.362, 0.435); mouth.scale.set(0.95, 0.02, 0.4); g.add(mouth);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), clay('#D9666A')); tongue.position.set(0, -0.4, 0.44); tongue.scale.set(1, 0.4, 0.6); tongue.visible = false; g.add(tongue);
  // body under the blanket (shoulders)
  const body = new THREE.Mesh(mesh((p) => smin(smin(ellipsoid(p, [0, -1.12, -0.15], [0.9, 0.42, 0.44]), capsule(p, [0, -0.8, -0.08], [0, -1.05, -0.1], 0.2), 0.12), torus([p[0], p[1] + 0.86, p[2] + 0.07], [0, 0, 0], 0.2, 0.035), 0.03), [[-1.05, -1.65, -0.7], [1.05, -0.62, 0.4]], 0.02), clay('#1E8F7A', { roughness: 0.7 }));
  body.receiveShadow = body.castShadow = true; g.add(body);
  const api = {
    group: g,
    /** k: lid 0 open … 1 closed (−0.4 wide), look [x, y] (−1..1), brow (−1 frown … 1 up), mouth 0 … 1 (O), angry 0..1 */
    face({ lid = 1, look = [0, 0], brow = 0, mouth: mo = 0, tongue: tg = false } = {}) {
      shuts.forEach((m) => (m.visible = lid > 0.85)); hls.forEach((h) => (h.visible = lid < 0.6)); lashes.forEach((l) => (l.visible = lid < 0.85));
      lipLine.visible = mo < 0.2; lipsM[0].position.y = -0.335 + 0.02 * mo; lipsM[1].position.y = -0.393 - 0.07 * mo;
      lids.forEach((l, i) => { l.rotation.x = -0.45 + (Math.PI / 2 + 0.45) * Math.max(-0.3, Math.min(1, lid)) + (lid < 0 ? lid * 0.6 : 0); });
      eyes.forEach((e) => { e.rotation.y = look[0] * 0.45; e.rotation.x = -look[1] * 0.35; });
      brows.forEach((b, i) => { b.position.y = 0.232 + 0.04 * brow; b.rotation.z = (i ? 1 : -1) * (brow < 0 ? brow * 0.35 : brow * 0.12); });
      mouth.scale.set(0.95 - 0.35 * mo, 0.02 + 0.6 * mo, 0.4); mouth.position.z = 0.435 - 0.03 * mo; tongue.visible = tg && mo > 0.4;
    },
  };
  api.face({});
  return api;
}

/** the bedroom: pillow, blanket, soft light. mood 'night' | 'morning'. Returns { scene, head, setMood } */
export function bedroom(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.3; scene.background = new THREE.Color('#1B4593');
  const head = makeHead(); head.group.rotation.x = -0.32; scene.add(head.group);
  const pillow = new THREE.Mesh(mesh((p) => rbox(p, [0, 0.05, -0.75], [1.5, 1.05, 0.28], 0.26) + 0.025 * noise3(p[0] * 3, p[1] * 3, p[2] * 3) + 0.006 * noise3(p[0] * 14, p[1] * 14, p[2] * 14), [[-1.9, -1.2, -1.2], [1.9, 1.3, -0.3]], 0.02), new THREE.MeshPhysicalMaterial({ color: '#2C62C9', roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#7fb0ff'), sheenRoughness: 0.5 }));
  pillow.receiveShadow = true; pillow.rotation.x = -0.32; scene.add(pillow);
  const blanket = new THREE.Mesh(mesh((p) => rbox(p, [0, -1.45, 0.05], [1.8, 0.35, 0.6], 0.3) + 0.04 * noise3(p[0] * 2, p[1] * 2, p[2] * 4), [[-2.3, -2.2, -0.8], [2.3, -0.8, 1]], 0.04), clay('#2453B0', { roughness: 0.9 }));
  blanket.receiveShadow = true; scene.add(blanket);
  const wood = clay('#5E3A22', { roughness: 0.6 });
  const headboard = new THREE.Mesh(mesh((p) => rbox(p, [0, 0.5, -1.45], [1.9, 1.1, 0.1], 0.08) + 0.004 * Math.sin(p[0] * 60 + 3 * noise3(p[0] * 2, p[1] * 8, 0)), [[-2.1, -0.7, -1.7], [2.1, 1.7, -1.2]], 0.03), wood); scene.add(headboard);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), clay('#173A7E', { roughness: 0.95 })); wall.position.set(0, 1, -2.6); scene.add(wall);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ color: '#BFD6FF' })); win.position.set(-1.9, 1.5, -2.55); scene.add(win);
  for (const [x, y, w, h] of [[-1.9, 1.5, 0.06, 1.5], [-1.9, 1.5, 1.1, 0.06]]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), clay('#22304A')); bar.position.set(x, y, -2.52); scene.add(bar); }
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.32, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#FFC27A', emissive: '#FFAA55', emissiveIntensity: 1.6, side: THREE.DoubleSide })); shade.position.set(1.85, 0.25, -1.1); scene.add(shade);
  const lampL = new THREE.PointLight('#FF9A4A', 7, 6, 1.5); lampL.position.set(1.5, 0.35, 1.0); scene.add(lampL);
  const key = new THREE.DirectionalLight('#ffffff', 2.5); key.position.set(1.6, 2.4, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 12 }); scene.add(key);
  const fill = new THREE.DirectionalLight('#9EC2FF', 0.8); fill.position.set(-2.5, 1, 2); scene.add(fill);
  const rim = new THREE.DirectionalLight('#FFD2A8', 1.2); rim.position.set(-1, 2, -2.5); scene.add(rim);
  const hemi = new THREE.HemisphereLight('#6E9BFF', '#2A1A20', 0.35); scene.add(hemi);
  const setMood = (m) => {
    shade.visible = m !== 'morning'; lampL.intensity = m === 'morning' ? 0 : 7; win.material.color.set(m === 'morning' ? '#FFF1D0' : '#9FBFFF');
    rim.position.set(-1.6, 1.4, -2.2); rim.color.set('#5C9DFF'); rim.intensity = 3.4;
    if (m === 'morning') { scene.background.set('#2E6ED6'); key.color.set('#FFD3A0'); key.intensity = 3.0; key.position.set(1.4, 1.8, 2.8); fill.intensity = 0.35; fill.color.set('#6F9CFF'); hemi.intensity = 0.35; }
    else { scene.background.set('#173E8C'); key.color.set('#FFB27A'); key.intensity = 2.5; key.position.set(1.4, 1.6, 2.8); fill.color.set('#3D6DFF'); fill.intensity = 0.6; hemi.intensity = 0.3; }
  };
  setMood('night');
  return { scene, head, setMood };
}

// ─────────────────────────────────────────────────────────── the spider (size ≈ 1 at scale 1, faces +z, feet at y 0)
export function makeSpider() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const dark = clay('#3A2318', { roughness: 0.32 }), orange = clay('#D9822F', { roughness: 0.4 }), gloss = clay('#0B0806', { roughness: 0.05, metalness: 0.1 });
  const ab = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), dark); ab.position.set(0, 0.52, -0.55); ab.scale.set(1.05, 0.85, 1.25); body.add(ab);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), orange); const a = -0.5 + i * 0.25; s.position.set(Math.sin(a) * 0.32, 0.95 - Math.abs(a) * 0.15, -0.62 + Math.cos(a) * 0.05 - 0.15 * (i % 2)); s.scale.set(1, 0.35, 1.4); body.add(s); }
  const ce = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 24), dark); ce.position.set(0, 0.45, 0.2); ce.scale.set(1, 0.78, 1.1); body.add(ce);
  const eyeM = (x, y, z, r) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), gloss); e.position.set(x, y, z); body.add(e); const h = new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); h.position.set(x + r * 0.3, y + r * 0.45, z + r * 0.75); body.add(h); };
  eyeM(0.11, 0.62, 0.52, 0.1); eyeM(-0.11, 0.62, 0.52, 0.1); eyeM(0.25, 0.66, 0.42, 0.055); eyeM(-0.25, 0.66, 0.42, 0.055); eyeM(0.07, 0.75, 0.45, 0.04); eyeM(-0.07, 0.75, 0.45, 0.04);
  const fangs = [];
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 12), orange); f.position.set(0.07 * s, 0.32, 0.52); f.rotation.x = Math.PI; body.add(f); fangs.push(f); }
  const bg = new THREE.ConeGeometry(0.012, 0.13, 4); bg.translate(0, 0.065, 0);
  const bri = new THREE.InstancedMesh(bg, clay('#5A3A28', { roughness: 0.6 }), 520), bm = new THREE.Matrix4(), bq = new THREE.Quaternion();
  for (let i = 0; i < 520; i++) { const ab2 = i < 360, u = ((i * 0.618) % 1) * 2 - 1, th = i * 2.39996, r = Math.sqrt(1 - u * u), n = V3(r * Math.cos(th), u, r * Math.sin(th));
    if (n.y < -0.35) n.y = Math.abs(n.y);
    const c = ab2 ? V3(0, 0.52, -0.55) : V3(0, 0.45, 0.2), sc = ab2 ? V3(0.525, 0.425, 0.625) : V3(0.36, 0.28, 0.4);
    bq.setFromUnitVectors(V3(0, 1, 0), n.clone().add(V3(0, 0.3, ab2 ? -0.6 : 0.2)).normalize()); bm.compose(c.clone().add(V3(n.x * sc.x, n.y * sc.y, n.z * sc.z)), bq, V3(1, 0.6 + 0.8 * ((i * 0.37) % 1), 1)); bri.setMatrixAt(i, bm); }
  body.add(bri);
  const legs = [];
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? 1 : -1, k = i % 4, hip = new THREE.Group(); hip.position.set(0.25 * s, 0.45, 0.42 - k * 0.2); body.add(hip);
    const up = new THREE.Group(); hip.add(up); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.55, 6, 10), dark); a.position.y = 0.3; up.add(a);
    const kn = new THREE.Group(); kn.position.y = 0.6; up.add(kn); const j = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), orange); kn.add(j);
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.7, 6, 10), dark); b.position.y = 0.37; kn.add(b);
    for (const [grp, y] of [[up, 0.18], [up, 0.42], [kn, 0.3], [kn, 0.6]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.018, 6, 16), orange); ring.rotation.x = Math.PI / 2; ring.position.y = y; grp.add(ring); }
    legs.push({ hip, up, kn, s, k });
  }
  const api = {
    group: g,
    /** walk phase (radians), amount 0..1, fang 0..1 open */
    pose(phase = 0, amt = 1, fang = 0) {
      legs.forEach(({ hip, up, kn, s, k }, i) => {
        const ph = phase + (k % 2 ? Math.PI : 0) + (s < 0 ? Math.PI : 0), sw = Math.sin(ph) * amt, lift = Math.max(0, Math.cos(ph)) * amt;
        hip.rotation.set(0, (0.9 - k * 0.6) * s + 0.3 * sw * s, 0);                         // fan the legs forward → back
        up.rotation.set(0, 0, -s * (1.05 + 0.25 * lift)); kn.rotation.set(0, 0, s * (2.0 - 0.2 * lift));
      });
      body.position.y = 0.02 * Math.sin(phase * 2) * amt; fangs.forEach((f, i) => (f.rotation.z = (i ? 1 : -1) * 0.5 * fang));
    },
  };
  api.pose(0, 0); return api;
}
/** a tiny spider as ONE geometry (for instanced swarms); size ≈ 1, faces +z */
export function babyGeometry() {
  const parts = [[new THREE.SphereGeometry(0.42, 14, 10), M4([0, 0.45, -0.38], [0, 0, 0], [1, 0.85, 1.2])], [new THREE.SphereGeometry(0.3, 12, 9), M4([0, 0.4, 0.18])]];
  for (let i = 0; i < 8; i++) { const s = i < 4 ? 1 : -1, k = i % 4, yaw = (0.9 - k * 0.6) * s;
    const dir = V3(Math.sin(yaw) * s * 0 + s * Math.cos(Math.abs(yaw) * 0.6), 0, Math.sin(yaw) * s).normalize();
    const a = V3(0.2 * s, 0.42, 0.25 - k * 0.15), b = a.clone().add(dir.clone().multiplyScalar(0.55)).add(V3(0, 0.25, 0)), c = b.clone().add(dir.clone().multiplyScalar(0.45)).add(V3(0, -0.68, 0));
    for (const [p, q] of [[a, b], [b, c]]) { const L = p.distanceTo(q), m = new THREE.Matrix4().lookAt(p, q, V3(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
      m.setPosition(p.clone().add(q).multiplyScalar(0.5)); parts.push([new THREE.CylinderGeometry(0.045, 0.035, L, 6), m]); } }
  return merge(parts);
}

// ─────────────────────────────────────────────────────────── inside the nose (macro): tunnel along −z
export const TR = (z) => 1.25 + 0.38 * Math.sin(z * 0.62 + 0.4) + 0.18 * Math.sin(z * 1.7 + 1.3) + (z < -4.6 && z > -6.6 ? 0.35 * Math.sin((z + 4.6) / -2 * Math.PI) : 0);
export const WEBZ = -5.6;
const R0 = (z) => TR(z);
export function tunnel(E, O = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1A0705'); scene.fog = new THREE.FogExp2('#1A0705', 0.12); scene.environment = E.envMap; scene.environmentIntensity = 0.25;
  const f = (p) => { const r = Math.hypot(p[0], p[1]), z = p[2]; return (TR(z) + 0.09 * noise3(p[0] * 2.2, p[1] * 2.2, z * 1.3) + 0.05 * Math.sin(Math.atan2(p[1], p[0]) * 7 + z * 2)) - r; };
  const red1 = rgb(O.c1 || '#D98A62'), red2 = rgb(O.c2 || '#8E3A2A'), vein = rgb(O.vein || '#7A2420'), wax = rgb(O.wax || '#8E3A2A');
  const col = (p) => { const n = noise3(p[0] * 3, p[1] * 3, p[2] * 2); let c = mixc(red1, red2, 0.5 + 0.5 * n); const v = Math.abs(noise3(p[0] * 6 + 9, p[1] * 6, p[2] * 4)); c = mixc(c, vein, v < 0.06 ? 0.7 : 0); const w = noise3(p[0] * 1.7 + 3, p[1] * 1.7, p[2] * 1.1); return O.wax ? mixc(c, wax, w > 0.35 ? 0.85 : 0) : c; };
  const wall = new THREE.Mesh(mesh(f, [[-2.3, -2.3, -11], [2.3, 2.3, 1.6]], 0.04, col), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide, emissive: '#3A140A', emissiveIntensity: 0.12 }));
  scene.add(wall);
  // hairs near the entrance
  const hg = new THREE.ConeGeometry(0.018, 0.75, 6); hg.translate(0, 0.375, 0);
  const hairs = new THREE.InstancedMesh(hg, clay('#3A2219', { roughness: 0.5 }), 140), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  for (let i = 0; i < 140; i++) { const a = (i * 2.399) % (Math.PI * 2), z = 1.4 - (i / 140) * 2.6, R = TR(z) - 0.02, dir = V3(Math.cos(a), Math.sin(a), 0);
    q.setFromUnitVectors(V3(0, 1, 0), dir.clone().multiplyScalar(-1).add(V3(0, 0, 0.6 + 0.4 * Math.sin(i))).normalize()); m.compose(V3(dir.x * R, dir.y * R, z), q, V3(1, 0.7 + 0.6 * ((i * 0.37) % 1), 1)); hairs.setMatrixAt(i, m); }
  scene.add(hairs);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#FFD9D9', roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.4 }), 260), dm = new THREE.Matrix4();
  for (let i = 0; i < 260; i++) { const a = (i * 2.399) % 6.2832, z = 1.2 - ((i * 0.618) % 1) * 11, R = TR(z) + 0.06 * noise3(Math.cos(a) * R0(z) * 2.2, Math.sin(a) * R0(z) * 2.2, z * 1.3) - 0.03, r = 0.01 + 0.022 * ((i * 0.37) % 1) ** 2;
    dm.compose(V3(Math.cos(a) * R, Math.sin(a) * R, z), new THREE.Quaternion(), V3(r, r, r * 1.3)); drops.setMatrixAt(i, dm); }
  scene.add(drops);
  const lamp = new THREE.PointLight('#FFD8C0', 4.2, 9, 1.6); scene.add(lamp);
  const back = new THREE.PointLight('#FF8A4A', 6, 10, 1.5); back.position.set(0, 0.4, -8); scene.add(back);
  scene.add(new THREE.HemisphereLight('#FFB08A', '#3A1008', 0.35));
  return { scene, lamp, back };
}
/** point on the tunnel wall at angle a (0 = +x, −π/2 = floor) and depth z, lifted h toward the axis; plus the inward normal */
export function wallPoint(a, z, h = 0) { const R = TR(z) - 0.06 - h, d = V3(Math.cos(a), Math.sin(a), 0); return { p: V3(d.x * R, d.y * R, z), n: d.clone().multiplyScalar(-1) }; }

/** the web at depth WEBZ: radial threads + a spiral, both "drawn" over time */
export function makeWeb() {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFF4E8', emissiveIntensity: 0.3, roughness: 0.3, transparent: true, opacity: 0.8 });
  const R = TR(WEBZ) - 0.12, radials = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.1, end = V3(Math.cos(a) * R, Math.sin(a) * R, 0.05 * Math.sin(i * 3));
    const geo = new THREE.TubeGeometry(new THREE.LineCurve3(V3(0, 0, 0), end), 8, 0.009, 5, false); const t = new THREE.Mesh(geo, mat); g.add(t); radials.push(t); }
  const pts = []; for (let i = 0; i <= 900; i++) { const u = i / 900, a = u * Math.PI * 2 * 9, r = 0.12 + u * (R - 0.25); pts.push(V3(Math.cos(a) * r, Math.sin(a) * r, 0.02 * Math.sin(a * 3))); }
  const sg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1800, 0.006, 4, false); const spiral = new THREE.Mesh(sg, mat); g.add(spiral);
  const total = sg.index.count;
  const dew = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.0, clearcoat: 1, emissive: '#bfe0ff', emissiveIntensity: 0.4, transparent: true, opacity: 0.85 }), 160), dmx = new THREE.Matrix4();
  for (let i = 0; i < 160; i++) { const p = pts[Math.floor(((i * 0.618) % 1) * 899)], r = 0.012 + 0.014 * ((i * 0.37) % 1); dmx.compose(p.clone().add(V3(0, -0.01, 0)), new THREE.Quaternion(), V3(r, r * 1.2, r)); dew.setMatrixAt(i, dmx); }
  g.add(dew);
  g.position.z = WEBZ;
  return { group: g, /** radial 0..1 (how many threads), spiral 0..1 */ grow(rk, sk) { radials.forEach((t, i) => { const k = Math.max(0, Math.min(1, rk * 14 - i)); t.visible = k > 0; t.scale.setScalar(Math.max(0.001, k)); }); spiral.visible = sk > 0; dew.visible = sk >= 1; sg.setDrawRange(0, Math.floor(total * Math.min(1, sk) / 6) * 6); } };
}
/** one thread across the tunnel (drawn 0..1) */
export function makeThread() {
  const a = wallPoint(2.6, WEBZ + 0.2, 0).p, b = wallPoint(-0.4, WEBZ - 0.1, 0).p, mid = a.clone().lerp(b, 0.5).add(V3(0, -0.15, 0));
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b), geo = new THREE.TubeGeometry(curve, 120, 0.012, 5, false);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.45, roughness: 0.3 }));
  const n = geo.index.count; return { mesh, curve, draw(k) { geo.setDrawRange(0, Math.floor(n * Math.max(0, Math.min(1, k)) / 6) * 6); } };
}
/** egg cluster on the floor next to the web: N packed eggs. place(count, hatch(i) → 0..1 crack) */
export function makeEggs(N = 300) {
  const c = wallPoint(-Math.PI / 2 + 0.35, WEBZ + 0.75, 0.17), pos = [];
  for (let i = 0; pos.length < N && i < 40000; i++) {
    const r = 0.62 * Math.cbrt(((i * 0.618) % 1)), th = i * 2.399, ph = Math.acos(1 - 2 * ((i * 0.381) % 1));
    const p = V3(r * Math.sin(ph) * Math.cos(th) * 1.3, Math.abs(r * Math.cos(ph)) * 0.75, r * Math.sin(ph) * Math.sin(th) * 1.1);
    if (pos.every((o) => o.distanceTo(p) > 0.105)) pos.push(p);
  }
  pos.sort((a, b) => a.length() - b.length());
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#E3D2B8', roughness: 0.35, clearcoat: 0.35, sheen: 0.2 }), pos.length);
  const g = new THREE.Group(); g.position.copy(c.p); g.quaternion.setFromUnitVectors(V3(0, 1, 0), c.n); g.add(im);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  return { group: g, im, pos, count: pos.length,
    /** shown(i) → scale 0..1 per egg */
    place(scaleOf) { pos.forEach((p, i) => { const s = scaleOf(i); m.compose(p, q, V3(s, s * 0.92, s)); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; },
    world(i) { return g.localToWorld(pos[i].clone()); } };
}
/** an instanced swarm of baby spiders; set(i, pos, up, fwd, scale) then commit() */
export function makeSwarm(N, color = '#3A2318') {
  const im = new THREE.InstancedMesh(babyGeometry(), clay(color, { roughness: 0.35 }), N); im.frustumCulled = false;
  const m = new THREE.Matrix4(), x = V3(0, 0, 0), y = V3(0, 0, 0), z = V3(0, 0, 0), Z = V3(0, 0, 0);
  return { im, N,
    set(i, p, up, fwd, s) {
      if (s <= 0) { m.makeScale(0, 0, 0); im.setMatrixAt(i, m); return; }
      y.copy(up).normalize(); z.copy(fwd).addScaledVector(y, -fwd.dot(y)).normalize(); x.crossVectors(y, z);
      m.makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z.multiplyScalar(s)); m.setPosition(p); im.setMatrixAt(i, m); x.set(0, 0, 0);
    },
    commit() { im.instanceMatrix.needsUpdate = true; } };
}
/** soft round sprite texture for mist / dust */
export function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); return t;
}
