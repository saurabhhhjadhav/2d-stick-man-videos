// "If a beetle ate only gold…" kit: a sunny cartoon garden, a cute glossy beetle that can show its x-ray cage
// and turn into a supercar, gold coins, a turbo engine, and a pedestal studio for the science part.
import * as THREE from 'three';
import { mesh, ellipsoid, sphere, capsule, smax, smin, noise3, rgb } from './sdf.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.3, ...o });
export const GOLD = new THREE.Color('#F4BE3A'), RED = new THREE.Color('#D9232E'), NORM = new THREE.Color('#2E5A2C');

export function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
function gradTex(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([k, col]) => g.addColorStop(k, col)); x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ─────────────────────────────── the garden
export function garden(E) {
  const scene = new THREE.Scene(); scene.background = gradTex([[0, '#2F86F0'], [0.55, '#6DBDF7'], [1, '#B9E2FA']]); scene.environment = E.envMap; scene.environmentIntensity = 0.4;
  scene.fog = new THREE.Fog('#A9D6F5', 40, 90);
  const sun = new THREE.DirectionalLight('#FFF1D6', 2.9); sun.position.set(4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 25 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);
  scene.add(new THREE.HemisphereLight('#CFE8FF', '#4E7A30', 0.55));
  const rim = new THREE.DirectionalLight('#FFFFFF', 1.2); rim.position.set(-4, 3, -4); scene.add(rim);
  // ground with soft colour variation
  const gg = new THREE.PlaneGeometry(80, 80, 160, 160); gg.rotateX(-Math.PI / 2); const cols = [], p = gg.attributes.position, A = rgb('#56B336'), B = rgb('#86D94F');
  for (let i = 0; i < p.count; i++) { const k = 0.5 + 0.5 * noise3(p.getX(i) * 0.35, 0, p.getZ(i) * 0.35); cols.push(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k); }
  gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);
  // grass tufts
  const tg = new THREE.ConeGeometry(0.025, 0.14, 4); tg.translate(0, 0.07, 0);
  const tufts = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: '#4FA82E', roughness: 0.9 }), 2600), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 2600; i++) { const r = 0.6 + 7 * Math.sqrt((i * 0.618) % 1), a = i * 2.399; q.setFromEuler(new THREE.Euler((Math.sin(i) * 0.3), 0, Math.cos(i * 1.7) * 0.3)); m.compose(V3(Math.cos(a) * r, 0, Math.sin(a) * r - 1), q, V3(1, 0.6 + ((i * 0.37) % 1), 1)); tufts.setMatrixAt(i, m); }
  scene.add(tufts);
  // pastel houses + a white picket fence + two palms in the back
  const houseCols = ['#F7C6D0', '#BDE7E2', '#FFE6A7', '#C9D7FF', '#FFD1B8'];
  for (let i = 0; i < 5; i++) {
    const h = new THREE.Group(), w = 2.6, x = -6.5 + i * 3.2, c = houseCols[i];
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.0, 2.2), mat(c, { roughness: 0.7, clearcoat: 0 })); body.position.y = 1; body.castShadow = true; h.add(body);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.85, 1.1, 4, 1), mat('#E8F4FF', { roughness: 0.6 })); roof.rotation.y = Math.PI / 4; roof.position.y = 2.55; roof.scale.set(1.05, 1, 0.9); h.add(roof);
    for (const dx of [-0.65, 0.65]) { const wdw = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.05), mat('#FFFFFF', { roughness: 0.3 })); wdw.position.set(dx, 1.15, 1.11); h.add(wdw); const gl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.47, 0.06), mat('#9FD3FF', { roughness: 0.1, metalness: 0.2 })); gl.position.set(dx, 1.15, 1.12); h.add(gl); }
    h.position.set(x, 0, -9.5 - (i % 2) * 0.8); scene.add(h);
  }
  const pk = new THREE.BoxGeometry(0.09, 0.6, 0.04); const fence = new THREE.InstancedMesh(pk, mat('#FFFFFF', { roughness: 0.5 }), 90);
  for (let i = 0; i < 90; i++) { m.compose(V3(-9 + i * 0.2, 0.3, -6), new THREE.Quaternion(), V3(1, 1, 1)); fence.setMatrixAt(i, m); } scene.add(fence);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.06, 0.04), mat('#FFFFFF')); rail.position.set(0, 0.42, -6.02); scene.add(rail);
  for (const [x, z, s] of [[-3.6, -4.6, 1], [4.2, -5.2, 1.2]]) {
    const pal = new THREE.Group(); let y = 0;
    for (let k = 0; k < 7; k++) { const sg = new THREE.Mesh(new THREE.CylinderGeometry(0.11 - k * 0.008, 0.13 - k * 0.008, 0.55, 10), mat('#A57A4E', { roughness: 0.8 })); sg.position.set(k * 0.04, y + 0.27, 0); pal.add(sg); y += 0.5; }
    for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), mat('#3FA34D', { roughness: 0.6 })); const a = k / 7 * Math.PI * 2; lf.scale.set(1.1, 0.08, 0.28); lf.position.set(0.3 + Math.cos(a) * 0.9, y + 0.05 - 0.25, Math.sin(a) * 0.9); lf.rotation.set(0, -a, -0.45); pal.add(lf); }
    pal.position.set(x, 0, z); pal.scale.setScalar(s); scene.add(pal);
  }
  for (let i = 0; i < 6; i++) { const cl = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, emissive: '#FFFFFF', emissiveIntensity: 0.25 })); b.position.set(k * 1.1 - 1.6, Math.sin(k * 2) * 0.3, 0); b.scale.setScalar(0.9 + (k % 2) * 0.4); cl.add(b); } cl.position.set(-14 + i * 6, 9 + (i % 3), -26); scene.add(cl); }
  return { scene, sun };
}

// ─────────────────────────────── the pedestal studio (science part)
export function studio(E) {
  const scene = new THREE.Scene(); scene.background = gradTex([[0, '#F59AC6'], [0.45, '#B4B3EC'], [0.62, '#3FC4DE'], [1, '#1FA3C4']]); scene.environment = E.envMap; scene.environmentIntensity = 0.45;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#36C2DA', roughness: 0.35, metalness: 0.1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(60, 90, '#D8F8FF', '#9DE8F5'); grid.position.y = 0.002; grid.material.transparent = true; grid.material.opacity = 0.55; scene.add(grid);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.16, 64), mat('#FFFFFF', { roughness: 0.35 })); top.position.y = 0.62; top.castShadow = top.receiveShadow = true; scene.add(top);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 64), mat('#F59BB8', { roughness: 0.4 })); band.position.y = 0.48; scene.add(band);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.12, 0.42, 64), mat('#FFFFFF', { roughness: 0.35 })); base.position.y = 0.21; base.castShadow = base.receiveShadow = true; scene.add(base);
  const key = new THREE.DirectionalLight('#FFFFFF', 2.2); key.position.set(2, 5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 15 }); key.shadow.bias = -0.0004; scene.add(key);
  scene.add(new THREE.HemisphereLight('#FFE6F2', '#3BBFD6', 0.6));
  const rim = new THREE.DirectionalLight('#FFD1E8', 1.6); rim.position.set(-3, 3, -3); scene.add(rim);
  return { scene, TOP: 0.7 };
}

// ─────────────────────────────── the beetle (≈1 long, faces +z, feet at y 0)
export function makeBeetle() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const shellM = new THREE.MeshPhysicalMaterial({ color: GOLD.clone(), metalness: 0.85, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.35, iridescenceIOR: 1.5 });
  const dark = mat('#2A1D14', { roughness: 0.35, clearcoat: 0.6 });
  const shellF = (p) => { let d = ellipsoid(p, [0, 0.44, -0.06], [0.46, 0.32, 0.56]); d = smax(d, 0.2 - p[1], 0.03); d = smin(d, ellipsoid(p, [0, 0.21, -0.06], [0.5, 0.05, 0.6]), 0.05); return d - 0.004 * Math.abs(Math.sin(p[2] * 18)) * (p[1] > 0.5 ? 1 : 0); };
  const shell = new THREE.Mesh(mesh(shellF, [[-0.55, 0.12, -0.7], [0.55, 0.8, 0.6]], 0.01), shellM); shell.castShadow = true; body.add(shell);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.008, 6, 64, Math.PI * 0.62), dark); seam.rotation.set(0, Math.PI / 2, Math.PI * 0.19); seam.position.set(0, 0.25, -0.06); seam.scale.set(1, 0.62, 1.1); body.add(seam);
  const prono = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0.36, 0.46], [0.31, 0.19, 0.18]), 0.22 - p[1], 0.03), [[-0.35, 0.15, 0.25], [0.35, 0.6, 0.68]], 0.01), shellM); prono.castShadow = true; body.add(prono);
  const head = new THREE.Group(); head.position.set(0, 0.3, 0.62); body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), dark));
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.085, 0.08, 0.1); head.add(e);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 18), mat('#FFFFFF', { roughness: 0.15 })));
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.048, 18, 12), mat('#0E0A08', { roughness: 0.05 })); pu.position.z = 0.055; e.add(pu);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(0.02, 0.03, 0.1); e.add(hl); eyes.push(e);
    const ant = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(s * 0.05, 0.13, 0.05), V3(s * 0.12, 0.35, 0.12), V3(s * 0.25, 0.42, 0.2)), 16, 0.012, 6), dark); head.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), dark); tip.position.set(s * 0.25, 0.42, 0.2); head.add(tip);
  }
  const mouthM = mat('#120A06'); const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), mouthM); mouth.position.set(0, -0.06, 0.15); mouth.scale.set(1.2, 0.25, 0.5); head.add(mouth);
  const legs = [];
  for (let i = 0; i < 6; i++) {
    const s = i < 3 ? 1 : -1, k = i % 3, hip = new THREE.Group(); hip.position.set(s * 0.3, 0.24, 0.28 - k * 0.3); body.add(hip);
    const up = new THREE.Group(); hip.add(up); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.22, 4, 8), dark); a.position.y = 0.13; up.add(a);
    const kn = new THREE.Group(); kn.position.y = 0.27; up.add(kn); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.26, 4, 8), dark); b.position.y = 0.15; kn.add(b);
    legs.push({ hip, up, kn, s, k });
  }
  const lump = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), shellM); lump.visible = false; body.add(lump);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 10), mat('#F06A7A', { roughness: 0.4 })); tongue.position.set(0, -0.12, 0.18); tongue.scale.set(1.5, 0.45, 0.9); tongue.visible = false; head.add(tongue);
  // x-ray: a lat-long wire cage over the shell + a glowing fluid layer just inside it
  const xray = new THREE.Group(); body.add(xray); xray.visible = false;
  const cageG = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62); const cage = new THREE.LineSegments(new THREE.WireframeGeometry(cageG), new THREE.LineBasicMaterial({ color: '#0A0A0A', linewidth: 2 }));
  cage.position.set(0, 0.22, -0.06); cage.scale.set(0.47, 0.34, 0.57); xray.add(cage);
  const glass = new THREE.Mesh(cageG, new THREE.MeshPhysicalMaterial({ color: '#DFF6FF', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false })); glass.position.copy(cage.position); glass.scale.copy(cage.scale); xray.add(glass);
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 256; const fx = fc.getContext('2d');
  for (let y = 0; y < 256; y++) { const v = 0.5 + 0.5 * Math.sin(y / 256 * Math.PI * 10); fx.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * v})`; fx.fillRect(0, y, 256, 1); }
  const ftex = new THREE.CanvasTexture(fc); ftex.wrapS = ftex.wrapT = THREE.RepeatWrapping; ftex.repeat.set(1, 2);
  const fluidM = new THREE.MeshStandardMaterial({ color: GOLD.clone(), emissive: GOLD.clone(), emissiveIntensity: 1.8, emissiveMap: ftex, map: ftex, transparent: true, opacity: 0.8, roughness: 0.3, depthWrite: false });
  const fluid = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.6), fluidM); fluid.position.copy(cage.position); fluid.scale.set(0.42, 0.29, 0.52); xray.add(fluid);
  // supercar parts (hidden until the transformation)
  const car = new THREE.Group(); body.add(car);
  const wheels = [];
  for (const [x, z] of [[0.47, 0.55], [-0.47, 0.55], [0.48, -0.58], [-0.48, -0.58]]) {
    const w = new THREE.Group(); w.position.set(x, 0.17, z); car.add(w);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.06, 16, 32), mat('#151515', { roughness: 0.7, clearcoat: 0 })); tyre.rotation.y = Math.PI / 2; w.add(tyre);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 24), new THREE.MeshPhysicalMaterial({ color: '#F4BE3A', metalness: 1, roughness: 0.2 })); rim.rotation.z = Math.PI / 2; w.add(rim);
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.16), mat('#222')); sp.rotation.x = k / 5 * Math.PI; sp.position.x = Math.sign(x) * 0.04; w.add(sp); }
    wheels.push(w);
  }
  const spoiler = new THREE.Group(); spoiler.position.set(0, 0.5, -0.8); car.add(spoiler);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.18), mat('#151515', { roughness: 0.4, clearcoat: 0.8 })); wing.position.y = 0.14; spoiler.add(wing);
  for (const x of [-0.25, 0.25]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.05), mat('#151515')); st.position.set(x, 0.06, 0); spoiler.add(st); }
  const flames = [], pipes = [];
  for (const x of [-0.14, 0.14]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 16, 1, true), new THREE.MeshPhysicalMaterial({ color: '#BBBBBB', metalness: 1, roughness: 0.25, side: THREE.DoubleSide })); pipe.rotation.x = Math.PI / 2; pipe.position.set(x, 0.18, -0.95); car.add(pipe); pipes.push(pipe);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#FF8A1E', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(x, 0.18, -1.15); car.add(fl); flames.push(fl);
  }
  // hypercar body: long low two-tone shell (gold top, gloss-black lower), dark glass canopy, side scoops, LED bars, diffuser
  const hyper = new THREE.Group(); car.add(hyper);
  const blackM = mat('#0D0D10', { roughness: 0.18, clearcoat: 1, metalness: 0.3 });
  const lowerF = (p) => { let d = ellipsoid(p, [0, 0.27, -0.02], [0.52, 0.17, 0.92]); d = smax(d, 0.11 - p[1], 0.03); d = smax(d, p[1] - 0.33, 0.03); return d; };
  const lower = new THREE.Mesh(mesh(lowerF, [[-0.56, 0.08, -0.98], [0.56, 0.38, 0.98]], 0.012), blackM); lower.castShadow = true; hyper.add(lower);
  const upperF = (p) => { let d = ellipsoid(p, [0, 0.3, -0.04], [0.51, 0.2, 0.9]); d = smax(d, 0.21 - p[1], 0.03); d = smin(d, ellipsoid(p, [0, 0.36, -0.55], [0.44, 0.13, 0.35]), 0.08);
    const scoop = ellipsoid([Math.abs(p[0]), p[1], p[2]], [0.56, 0.27, -0.1], [0.1, 0.08, 0.38]); return smax(d, -scoop, 0.04); };
  const upper = new THREE.Mesh(mesh(upperF, [[-0.55, 0.17, -0.98], [0.55, 0.56, 0.96]], 0.012), shellM); upper.castShadow = true; hyper.add(upper);
  const canopy = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0.44, -0.1], [0.3, 0.16, 0.46]), 0.4 - p[1], 0.02), [[-0.33, 0.38, -0.6], [0.33, 0.62, 0.4]], 0.01), new THREE.MeshPhysicalMaterial({ color: '#0A0C12', metalness: 0.4, roughness: 0.04, clearcoat: 1 })); hyper.add(canopy);
  const ledM = new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), tailM = new THREE.MeshBasicMaterial({ color: '#FF2A2A' });
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.02), ledM); b.position.set(sx * (0.2 + i * 0.055), 0.3, 0.9 - i * 0.025); b.rotation.y = -sx * 0.35; hyper.add(b); }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.022, 0.02), tailM); tail.position.set(0, 0.36, -0.93); hyper.add(tail);
  const diff = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.08), blackM); diff.position.set(0, 0.15, -0.9); hyper.add(diff);
  const split = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.08), blackM); split.position.set(0, 0.13, 0.86); 
  hyper.scale.setScalar(0.001);
  const lights = [];
  for (const x of [-0.18, 0.18]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFDE8' })); l.position.set(x, 0.24, 1.0); car.add(l); lights.push(l); }
  const api = {
    group: g, body, head, eyes, hyper, shellM, mouth, lump, fluidM, ftex, xray, car, wheels, spoiler, flames,
    /** walk phase, amt; chew 0..1 (head bob + mouth); look [x, y] */
    pose(phase = 0, amt = 1, chew = 0, look = [0, 0]) {
      legs.forEach(({ hip, up, kn, s, k }) => { const ph = phase + (k % 2 ? Math.PI : 0) + (s < 0 ? Math.PI : 0), sw = Math.sin(ph) * amt, lift = Math.max(0, Math.cos(ph)) * amt;
        hip.rotation.set(0, s * (0.5 - k * 0.5) + 0.35 * sw * s, 0); up.rotation.set(0, 0, -s * (1.25 + 0.3 * lift)); kn.rotation.set(0, 0, s * (1.9 - 0.25 * lift)); });
      body.position.y = 0.012 * Math.sin(phase * 2) * amt;
      head.rotation.set(0.25 * Math.max(0, Math.sin(chew * 14)) * (chew > 0 ? 1 : 0), look[0] * 0.5, 0); mouth.scale.y = 0.25 + 0.6 * Math.max(0, Math.sin(chew * 14)) * (chew > 0 ? 1 : 0);
      eyes.forEach((e) => (e.rotation.set(-look[1] * 0.4, look[0] * 0.5, 0)));
    },
    /** shell colour 0 gold … 1 red */
    tint(k) { api.shellM.color.copy(GOLD).lerp(RED, k); },
    /** mouth wide open 0..1 (dark-red inside, tongue) */
    open(k) { mouth.scale.set(1.2 + 1.3 * k, 0.25 + 1.55 * k, 0.5 + 0.2 * k); mouth.position.y = -0.06 - 0.02 * k; mouthM.color.set('#120A06').lerp(new THREE.Color('#2A0407'), k); mouthM.clearcoat = 0.3 * (1 - k); mouthM.roughness = 0.45 + 0.4 * k; tongue.visible = k > 0.25; },
    /** swallow lump travelling from the neck (0) to the belly (1); off when u < 0 */
    swallow(u) { lump.visible = u >= 0 && u <= 1; if (!lump.visible) return; const e = u * u * (3 - 2 * u);
      const z = 0.45 - 0.6 * e, q = (z + 0.06) / 0.56; lump.position.set(0, Math.max(0.5, 0.44 + 0.32 * Math.sqrt(Math.max(0, 1 - q * q)) - 0.07), z); lump.scale.setScalar(0.85 + 0.35 * Math.sin(Math.PI * u)); },
    /** 0 = a normal dark-green beetle … 1 = solid gold metal */
    gold(k) { const m = api.shellM; m.color.copy(NORM).lerp(GOLD, k); m.metalness = 0.25 + 0.6 * k; m.roughness = 0.32 - 0.14 * k; m.iridescence = 0.9 - 0.55 * k; },
    /** x-ray on/off, fluid colour 0..1 and flow time */
    setXray(on, k = 0, t = 0) { xray.visible = on; shell.visible = !on; prono.visible = !on; seam.visible = !on; fluidM.color.copy(GOLD).lerp(RED, k); fluidM.emissive.copy(fluidM.color); ftex.offset.y = -t * 0.6; },
    /** car 0..1 (wheels pop, legs tuck, spoiler rises), flame flicker, wheel spin */
    setCar(k, t = 0, spin = 0) {
      const pop = (i) => Math.max(0, Math.min(1, k * 5 - i * 0.6));
      wheels.forEach((w, i) => { const s = pop(i); w.scale.setScalar(Math.max(0.001, s < 1 ? s * (1 + 0.3 * Math.sin(s * Math.PI)) : 1)); w.rotation.x = spin; });
      spoiler.scale.setScalar(Math.max(0.001, pop(4))); spoiler.position.y = 0.62 - 0.2 * (1 - pop(4));
      pipes.forEach((q) => q.scale.setScalar(Math.max(0.001, pop(4)))); flames.forEach((f, i) => { const on = pop(4.5); f.visible = on > 0; f.scale.set(1, (0.6 + 0.5 * Math.abs(Math.sin(t * 40 + i))) * on, 1); });
      lights.forEach((l) => (l.visible = false));
      legs.forEach(({ hip }) => hip.scale.setScalar(Math.max(0.001, 1 - Math.min(1, k * 2.5))));
      const m = Math.max(0, Math.min(1, (k - 0.08) / 0.45)), mm = m * m * (3 - 2 * m);
      hyper.scale.setScalar(Math.max(0.001, mm)); shell.visible = prono.visible = seam.visible = mm < 0.98 && !xray.visible;
      shell.scale.set(1 - 0.4 * mm, 1 - 0.6 * mm, 1 - 0.4 * mm); prono.scale.copy(shell.scale);
      head.position.set(0, 0.3 + 0.02 * mm, 0.62 + 0.38 * mm); head.scale.setScalar(1 - 0.25 * mm);
      body.position.y = 0.06 * Math.min(1, k * 3);
    },
  };
  api.pose(0, 0); api.setCar(0); return api;
}

/** a heap of gold coins; eat(k) removes them from the top as k goes 0 → 1 */
export function makeCoins(N = 140) {
  const geo = new THREE.CylinderGeometry(0.07, 0.07, 0.016, 28); const im = new THREE.InstancedMesh(geo, new THREE.MeshPhysicalMaterial({ color: '#F6C443', metalness: 1, roughness: 0.18, clearcoat: 0.6 }), N);
  const pts = []; for (let i = 0; i < N; i++) { const r = 0.36 * Math.sqrt((i * 0.618) % 1), a = i * 2.399, h = 0.3 * (1 - r / 0.36) ** 1.3 * ((i * 0.37) % 1 + 0.3); pts.push([V3(Math.cos(a) * r, 0.01 + h, Math.sin(a) * r), new THREE.Euler(Math.sin(i) * 0.9, i, Math.cos(i * 1.3) * 0.9)]); }
  pts.sort((a, b) => b[0].y - a[0].y);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(); im.castShadow = true;
  return { mesh: im, eat(k) { pts.forEach(([p, e], i) => { const gone = i < k * N; q.setFromEuler(e); m.compose(p, q, gone ? V3(0, 0, 0) : V3(1, 1, 1)); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; } };
}

/** a turbocharger: snail housing, inlet with spinning blades, outlet pipe. size ≈ 0.45 */
export function makeTurbo() {
  const g = new THREE.Group(), steel = new THREE.MeshPhysicalMaterial({ color: '#C9CED6', metalness: 1, roughness: 0.22, clearcoat: 0.5 }), hot = new THREE.MeshPhysicalMaterial({ color: '#8A5A3C', metalness: 1, roughness: 0.35 });
  const housing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.075, 20, 40), steel); g.add(housing);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 32), hot); hub.rotation.x = Math.PI / 2; g.add(hub);
  const blades = new THREE.Group(); blades.position.z = 0.09; g.add(blades);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.085, 0.03), steel); b.position.y = 0.045; const p = new THREE.Group(); p.rotation.z = i / 9 * Math.PI * 2; b.rotation.y = 0.5; p.add(b); blades.add(p); }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 24, 1, true), steel); pipe.rotation.z = Math.PI / 2; pipe.position.set(0.22, 0.12, 0); g.add(pipe);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, spin(t) { blades.rotation.z = t * 25; } };
}
