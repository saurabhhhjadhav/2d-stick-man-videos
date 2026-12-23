// Caterpillar → cocoon → butterfly kit (same clay look as makdi.js).
import * as THREE from 'three';
import { mesh, ellipsoid, smax, noise3, rgb } from './sdf.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clay = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.35, ...o });

/** a cute caterpillar, size ≈ 1 unit nose-to-tail along −z, faces +z, belly at y 0. pose(phase, amt, look) */
export function makeCaterpillar() {
  const g = new THREE.Group(), segs = [], N = 9;
  const green = clay('#7CC242'), green2 = clay('#5FA331'), yellow = clay('#F4C430'), black = clay('#151210', { roughness: 0.1 }), pink = clay('#F28FA0');
  for (let i = 0; i < N; i++) {
    const r = 0.13 - i * 0.006, s = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), i % 2 ? green2 : green); s.add(body);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.93, r * 0.16, 8, 28), yellow); band.rotation.y = Math.PI / 2; band.rotation.z = Math.PI / 2; band.position.y = 0.01; s.add(band);
    for (const sd of [-1, 1]) { const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 12, 8), black); dot.position.set(sd * r * 0.62, r * 0.6, 0); s.add(dot);
      const leg = new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 10, 8), green2); leg.position.set(sd * r * 0.55, -r * 0.75, 0); leg.scale.y = 0.7; s.add(leg); }
    s.userData.r = r; g.add(s); segs.push(s);
  }
  // head
  const head = new THREE.Group(); g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 24), green));
  for (const sd of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 16), clay('#FFFFFF', { roughness: 0.15 })); eye.position.set(sd * 0.065, 0.05, 0.13); head.add(eye);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), black); pu.position.set(sd * 0.065, 0.05, 0.178); head.add(pu);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(sd * 0.065 + 0.012, 0.064, 0.205); head.add(hl);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), pink); cheek.position.set(sd * 0.1, -0.02, 0.12); cheek.scale.z = 0.4; head.add(cheek);
    const ant = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.14, 4, 8), black); ant.position.set(sd * 0.06, 0.2, 0.02); ant.rotation.z = -sd * 0.35; head.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), yellow); tip.position.set(sd * 0.09, 0.28, 0.02); head.add(tip);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 16, Math.PI), black); smile.rotation.z = Math.PI; smile.position.set(0, -0.035, 0.155); head.add(smile);
  const api = {
    group: g, head,
    /** phase: crawl wave; amt 0..1; look: head yaw (radians); curl 0..1 rolls the body into a C */
    pose(phase = 0, amt = 1, look = 0, curl = 0) {
      let x = 0, z = 0, a = Math.PI;                                                  // walk back from the head along −z
      segs.forEach((s, i) => {
        a += curl * 0.55; x += Math.sin(a) * 0.2; z += Math.cos(a) * 0.2;
        const hump = Math.max(0, Math.sin(phase - i * 0.75)) * 0.09 * amt;
        s.position.set(x, s.userData.r + hump, z - 0.05);
      });
      head.position.set(0, 0.17 + Math.max(0, Math.sin(phase + 0.75)) * 0.05 * amt, 0.12); head.rotation.set(-0.1, look, 0);
    },
  };
  api.pose(0, 0); return api;
}

/** silk strands wrapping around a centre (helix), drawn 0..1 */
export function makeSilk() {
  const pts = []; for (let i = 0; i <= 600; i++) { const u = i / 600, a = u * Math.PI * 2 * 16; pts.push(V3(Math.cos(a) * (0.32 + 0.05 * Math.sin(u * 30)), -0.05 + u * 0.9 - 0.45 + 0.45, Math.sin(a) * (0.32 + 0.05 * Math.sin(u * 30)))); }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1500, 0.008, 4, false), n = geo.index.count;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFF6E0', emissiveIntensity: 0.5, roughness: 0.3, transparent: true, opacity: 0.9 }));
  return { mesh: m, draw(k) { geo.setDrawRange(0, Math.floor(n * Math.max(0, Math.min(1, k)) / 6) * 6); } };
}

/** cocoon: two halves (so it can split), silky stripes, an inner glow light. size ≈ 0.9 tall */
export function makeCocoon() {
  const g = new THREE.Group(), C1 = rgb('#C9B98A'), C2 = rgb('#8C9A55');
  const f = (p) => ellipsoid(p, [0, 0, 0], [0.33, 0.48, 0.33]) - 0.012 * Math.abs(Math.sin(p[1] * 60 + 4 * noise3(p[0] * 4, p[1] * 2, p[2] * 4)));
  const col = (p) => { const k = 0.5 + 0.5 * noise3(p[0] * 6, p[1] * 3, p[2] * 6); return [C1[0] + (C2[0] - C1[0]) * k, C1[1] + (C2[1] - C1[1]) * k, C1[2] + (C2[2] - C1[2]) * k]; };
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#fff4d8'), side: THREE.DoubleSide, emissive: '#FFB040', emissiveIntensity: 0 });
  const halves = [];
  for (const sd of [1, -1]) {
    const h = new THREE.Mesh(mesh((p) => smax(smax(f(p), -(ellipsoid(p, [0, 0, 0], [0.29, 0.44, 0.29])), 0.005), -sd * p[0] + 0.004 * Math.sin(p[1] * 40), 0.004), [[-0.4, -0.55, -0.4], [0.4, 0.55, 0.4]], 0.012, col), mat);
    const piv = new THREE.Group(); piv.position.set(0, -0.45, 0); h.position.set(0, 0.45, 0); piv.add(h); g.add(piv); halves.push(piv);
  }
  const glow = new THREE.PointLight('#FFB45A', 0, 2.5, 1.6); g.add(glow);
  return { group: g, mat, glow, halves,
    /** split 0..1 opens the halves; light 0..1 glows from inside */
    set(split = 0, light = 0) { halves.forEach((h, i) => (h.rotation.z = (i ? 1 : -1) * 0.9 * split)); mat.emissiveIntensity = 0.5 * light; glow.intensity = 4 * light; } };
}

function wingTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const g = x.createRadialGradient(80, 256, 20, 160, 256, 420); g.addColorStop(0, '#FFE08A'); g.addColorStop(0.35, '#FF9A2E'); g.addColorStop(0.75, '#E2561E'); g.addColorStop(1, '#1A120E');
  x.fillStyle = g; x.beginPath(); x.moveTo(20, 256); x.bezierCurveTo(140, -40, 520, -10, 500, 200); x.bezierCurveTo(490, 330, 380, 520, 20, 256); x.fill();
  x.strokeStyle = 'rgba(20,12,8,0.85)'; x.lineWidth = 10; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(24, 256); x.quadraticCurveTo(200, 120 + i * 50, 480, 90 + i * 60); x.stroke(); }
  x.lineWidth = 26; x.beginPath(); x.moveTo(20, 256); x.bezierCurveTo(140, -40, 520, -10, 500, 200); x.bezierCurveTo(490, 330, 380, 520, 20, 256); x.stroke();
  x.fillStyle = '#FFFFFF'; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(430 - i * 12, 120 + i * 42, 11 - i * 0.6, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** butterfly, wingspan ≈ 1.2, body along z, faces +z. set(open 0..1 unfold, flap phase) */
export function makeButterfly() {
  const g = new THREE.Group(), tex = wingTexture();
  const wm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.55, emissive: '#FF7A20', emissiveIntensity: 0.12, emissiveMap: tex });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.38, 6, 12), clay('#1C1410')); body.rotation.x = Math.PI / 2; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), clay('#1C1410')); head.position.z = 0.26; g.add(head);
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), clay('#000', { roughness: 0.05 })); e.position.set(sd * 0.035, 0.02, 0.3); g.add(e);
    const an = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.22, 3, 6), clay('#1C1410')); an.position.set(sd * 0.05, 0.08, 0.38); an.rotation.set(-0.9, 0, -sd * 0.3); g.add(an); }
  const wings = [];
  for (const sd of [-1, 1]) for (const back of [0, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(0, 0, back ? -0.08 : 0.06); g.add(hinge);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), wm); w.rotation.x = -Math.PI / 2; w.rotation.z = back ? (sd > 0 ? -0.75 : Math.PI + 0.75) : (sd > 0 ? 0.55 : Math.PI - 0.55);
    w.position.set(sd * 0.3, 0, back ? -0.16 : 0.14); w.scale.set(1, back ? 0.8 : 1, 1); hinge.add(w); wings.push({ hinge, sd, back });
  }
  return { group: g, set(open = 1, flap = 0) {
    wings.forEach(({ hinge, sd, back }) => { const fold = (1 - open) * 1.45, fl = Math.sin(flap) * 0.85 * open; hinge.rotation.z = sd * (fold + fl * (back ? 0.85 : 1)); hinge.scale.setScalar(0.35 + 0.65 * open); });
  } };
}
