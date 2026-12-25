// "Open wide and say AH" kit: chibi clay-style toon people (big round heads, glossy eyes, a mouth that opens HUGE with
// teeth rows and a tongue), a dentist (head mirror, round glasses, moustache, white coat, blue gloves) and a patient
// (curly hair, orange shirt, tooth bib); a dental office, a breakable ceiling, a rooftop terrace, and space with Earth.
import * as THREE from 'three';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let BUMP = null;
const bumpTex = () => { if (BUMP) return BUMP; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), im = x.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) { const px = i % 512, py = (i / 512) | 0; const v = 128 + 40 * (Math.sin(px * 0.9 + Math.sin(py * 0.7) * 2) * Math.sin(py * 1.1) * 0.3 + (Math.random() - 0.5)); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); BUMP = new THREE.CanvasTexture(c); BUMP.wrapS = BUMP.wrapT = THREE.RepeatWrapping; BUMP.repeat.set(3, 3); return BUMP; };
export const clay = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.18, clearcoatRoughness: 0.6, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff'), bumpMap: bumpTex(), bumpScale: 0.6, ...o });
const irisTex = (col) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, '#120804'); g.addColorStop(0.28, '#120804'); g.addColorStop(0.32, col); g.addColorStop(0.85, col); g.addColorStop(1, '#1A0C05'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2; x.strokeStyle = `rgba(${i % 2 ? '255,220,150' : '40,20,5'},0.25)`; x.lineWidth = 2; x.beginPath(); x.moveTo(128 + Math.cos(a) * 44, 128 + Math.sin(a) * 44); x.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const SPH = (r, m, s = [1, 1, 1], seg = 32) => { const x = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), m); x.scale.set(...s); x.castShadow = true; return x; };
const CAP = (r, l, m) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 20), m); x.castShadow = true; return x; };
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** a chibi toon. kind 'dentist' | 'patient'. Units: about 1.25 tall, head radius 0.36 */
export function makeToon(kind = 'patient') {
  const D = kind === 'dentist';
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const skinM = clay(D ? '#A8673F' : '#F1B48E'), hairM = clay(D ? '#1E1612' : '#B4492A', { roughness: 0.6 });
  const shirtM = clay(D ? '#F7F7F4' : '#E8692E'), pantsM = clay('#2C3E86'), shoeM = clay(D ? '#F2F2F2' : '#D8432A'), gloveM = clay(D ? '#8FD0F2' : '#F1B48E');
  // body
  const torso = SPH(0.27, shirtM, [1, 1.1, 0.85]); torso.position.y = 0.42; root.add(torso);
  if (D) { for (const s of [-1, 1]) { const lap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.02), clay('#2FA79A')); lap.position.set(s * 0.06, 0.55, 0.22); lap.rotation.z = s * 0.35; root.add(lap); }
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.015), clay('#2FA79A')); badge.position.set(0.14, 0.5, 0.215); badge.rotation.y = 0.3; root.add(badge);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.02), clay('#FFFFFF')); cross.position.set(0.14, 0.5, 0.224); cross.rotation.y = 0.3; root.add(cross); const cr2 = cross.clone(); cr2.rotation.z = Math.PI / 2; root.add(cr2);
    for (let i = 0; i < 3; i++) { const b = SPH(0.014, clay('#DADADA', { roughness: 0.3 }), [1, 1, 0.5], 10); b.position.set(0.0, 0.5 - i * 0.1, 0.235 - i * 0.004); root.add(b); }
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.015), clay('#EDEDEA')); pocket.position.set(-0.14, 0.5, 0.215); pocket.rotation.y = -0.3; root.add(pocket);
    for (const [x, c] of [[-0.16, '#2D6BE0'], [-0.13, '#E3262B']]) { const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), clay(c)); pen.position.set(x, 0.56, 0.215); root.add(pen); }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 10, 30), shirtM); collar.rotation.x = Math.PI / 2 - 0.3; collar.position.set(0, 0.7, 0.02); root.add(collar);
    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.2, 32, 1, true), clay('#F7F7F4', { side: THREE.DoubleSide })); coatSkirt.position.y = 0.2; root.add(coatSkirt); }
  else { const bib = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.02), clay('#2FA79A')); bib.position.set(0, 0.46, 0.235); bib.rotation.x = -0.08; root.add(bib);
    const tooth = SPH(0.055, clay('#FFFFFF'), [1, 1.1, 0.4], 16); tooth.position.set(0, 0.45, 0.25); root.add(tooth); }
  const hips = SPH(0.24, pantsM, [1, 0.6, 0.85]); hips.position.y = 0.22; root.add(hips);
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.12, 0.2, 0); root.add(hip); const l = CAP(0.075, 0.12, pantsM); l.position.y = -0.1; hip.add(l);
    const sh = SPH(0.09, shoeM, [1, 0.7, 1.4], 24); sh.position.set(0, -0.2, 0.04); hip.add(sh); const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 24), clay('#FFFFFF')); sole.scale.set(1, 1, 1.45); sole.position.set(0, -0.25, 0.04); hip.add(sole);
    if (!D) for (let k = 0; k < 3; k++) { const lc = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.008, 0.012), clay('#FFFFFF')); lc.position.set(0, -0.15 - k * 0.012, 0.11 - k * 0.02); lc.rotation.x = -0.6; hip.add(lc); }
    legs.push(hip);
    const shd = new THREE.Group(); shd.position.set(s * 0.26, 0.55, 0); root.add(shd); const a = CAP(0.065, 0.16, shirtM); a.position.y = -0.12; shd.add(a);
    const hand = SPH(0.078, gloveM, [1, 1.05, 0.8], 24); hand.position.y = -0.26; shd.add(hand); const th = SPH(0.032, gloveM, [1, 1.5, 1], 14); th.position.set(-s * 0.06, -0.23, 0.03); th.rotation.z = s * 0.6; shd.add(th); shd.rotation.z = s * 0.35; arms.push(shd);
  }
  // head
  const head = new THREE.Group(); head.position.y = 0.98; root.add(head);
  const skull = SPH(0.36, skinM, [1, 0.97, 0.95], 48); head.add(skull);
  for (const s of [-1, 1]) { const ear = SPH(0.07, skinM, [0.5, 1, 0.8], 20); ear.position.set(s * 0.35, -0.02, 0); head.add(ear); }
  const nose = SPH(0.07, clay(D ? '#C0503A' : '#F09C78'), [1.1, 0.95, 0.9], 24); nose.position.set(0, -0.04, 0.35); head.add(nose);
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.13, 0.08, 0.27); head.add(e);
    e.add(SPH(0.105, new THREE.MeshPhysicalMaterial({ color: '#FBFAF6', roughness: 0.25, clearcoat: 1, sheen: 0.3, sheenColor: new THREE.Color('#FFE8E0') }), [1, 1.1, 0.75], 40));
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.066, 48), new THREE.MeshPhysicalMaterial({ map: irisTex(D ? '#7A4520' : '#8A5A24'), roughness: 0.3 })); iris.position.z = 0.077; iris.scale.y = 1.05; e.add(iris);
    const pu = new THREE.Mesh(new THREE.CircleGeometry(0.001, 8), new THREE.MeshBasicMaterial({ color: '#000' })); pu.position.z = 0.078; e.add(pu);
    const corn = SPH(0.072, new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.0, transmission: 1, thickness: 0.02, clearcoat: 1, transparent: true, opacity: 0.25 }), [1, 1.05, 0.45], 32); corn.position.z = 0.062; e.add(corn);
    const hl = SPH(0.018, new THREE.MeshBasicMaterial({ color: '#fff' }), [1, 1, 0.5], 12); hl.position.set(0.028, 0.038, 0.095); e.add(hl);
    const hl2 = SPH(0.008, new THREE.MeshBasicMaterial({ color: '#fff' }), [1, 1, 0.5], 8); hl2.position.set(-0.025, -0.03, 0.092); e.add(hl2);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.112, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.32), skinM); lid.scale.set(1, 1.1, 0.8); lid.rotation.x = -0.35; e.add(lid); e.userData.lid = lid;
    const brow = CAP(0.026, 0.1, hairM); brow.rotation.z = Math.PI / 2 + s * 0.15; brow.position.set(s * 0.13, 0.255, 0.31); head.add(brow);
    const blush = SPH(0.07, new THREE.MeshBasicMaterial({ color: '#FF7A7A', transparent: true, opacity: 0.22, depthWrite: false }), [1.2, 0.7, 0.3], 20); blush.position.set(s * 0.21, -0.09, 0.29); head.add(blush);
    eyes.push(e);
  }
  // the mouth: dark cavity + top/bottom teeth rows + tongue, all inside a group that scales open
  const mouth = new THREE.Group(); mouth.position.set(0, -0.19, 0.3); head.add(mouth);
  const cav = SPH(0.12, clay('#13070A', { roughness: 0.8, clearcoat: 0, sheen: 0 }), [1.2, 1, 0.45], 32); mouth.add(cav);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.028, 16, 64), clay(D ? '#8C3B2E' : '#E07C68')); lip.scale.set(1.08, 0.92, 0.6); lip.position.z = 0.02; mouth.add(lip);
  const toothM = clay('#FFFFFF', { roughness: 0.2, clearcoat: 1 }), rows = [];
  for (const r of [1, -1]) { const row = new THREE.Group(); row.position.set(0, r * 0.085, 0.035); mouth.add(row); rows.push(row);
    for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 0.3, tth = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.04, 0.03), toothM); tth.position.set(Math.sin(a) * 0.12, -r * 0.004 * Math.abs(i - 3.5), Math.cos(a) * 0.02 - 0.01); tth.rotation.y = a; row.add(tth); } }
  const tongue = SPH(0.08, clay('#F26A86', { roughness: 0.35, clearcoat: 0.6 }), [1.1, 0.38, 0.7], 24); tongue.position.set(0, -0.07, 0.02); mouth.add(tongue);
  // hair
  if (D) { const cap = SPH(0.375, hairM, [1.04, 0.62, 1.0], 40); cap.position.set(0, 0.16, -0.03); head.add(cap);
    for (let i = 0; i < 22; i++) { const a = i * 0.9, y = 0.18 + 0.12 * Math.sin(i * 1.7); const c = SPH(0.08, hairM, [1, 1, 1], 14); c.position.set(Math.cos(a) * 0.33, y, Math.sin(a) * 0.3 - 0.04); if (c.position.z > 0.22) continue; head.add(c); }
    const must = SPH(0.08, hairM, [1.9, 0.5, 0.6], 20); must.position.set(0, -0.11, 0.37); head.add(must);
    const glassM = clay('#1A1A1A', { roughness: 0.3 }); for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 10, 40), glassM); ring.position.set(s * 0.13, 0.08, 0.36); head.add(ring); }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.014), glassM); bridge.position.set(0, 0.1, 0.37); head.add(bridge);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.03, 10, 48), clay('#2A8C86')); band.rotation.x = Math.PI / 2 - 0.25; band.position.y = 0.2; band.scale.set(1, 1, 0.95); head.add(band);
    const mir = new THREE.Group(); mir.position.set(0, 0.36, 0.3); mir.rotation.x = -0.5; head.add(mir);
    mir.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 40), clay('#E9EEF2', { roughness: 0.15, metalness: 0.6 })));
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.034, 40), new THREE.MeshPhysicalMaterial({ color: '#BFE9FF', metalness: 1, roughness: 0.05 })); mir.add(glass);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.036, 16), clay('#111')); mir.add(hole); mir.children.forEach((c) => (c.rotation.x = Math.PI / 2));
  } else { for (let i = 0; i < 90; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / 90); const x = Math.cos(a) * r * 0.36, z = Math.sin(a) * r * 0.36 - 0.04; const y = Math.sqrt(Math.max(0, 0.36 * 0.36 - x * x - z * z)) * 0.95 + 0.02;
      if (z > 0.17 && y < 0.3) continue; const c = SPH(0.075 + 0.02 * ((i * 0.37) % 1), hairM, [1, 0.85, 1], 16); c.position.set(x * 1.07, y + 0.03, z); head.add(c); }
    for (let i = 0; i < 7; i++) { const c = SPH(0.085, hairM, [1, 0.8, 1], 14); c.position.set((i - 3) * 0.08, 0.27 - Math.abs(i - 3) * 0.015, 0.22); head.add(c); } }
  // dentist's mouth mirror tool in the right hand
  let tool = null; if (D) { tool = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 10), clay('#C8D2DA', { metalness: 0.8, roughness: 0.25 })); st.position.y = 0.15; tool.add(st);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 24), new THREE.MeshPhysicalMaterial({ color: '#DDF3FF', metalness: 1, roughness: 0.05 })); disc.rotation.x = Math.PI / 2; disc.position.y = 0.31; tool.add(disc); tool.position.y = -0.28; arms[1].add(tool); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const api = {
    group: g, root, head, eyes, mouth, rows, tongue, arms, legs, tool,
    /** mouth open 0 … 1 normal … up to ~4 (giant AHHH) */
    open(k) { const s = 0.35 + 0.65 * Math.min(1, k) + 0.5 * Math.max(0, k - 1); mouth.scale.set(Math.max(0.4, s * 0.95), Math.max(0.12, k < 0.05 ? 0.12 : s * (0.25 + 0.75 * Math.min(1, k))), Math.max(0.5, Math.min(1.6, s)));
      rows.forEach((r, i) => (r.position.y = (i ? -1 : 1) * 0.085)); tongue.visible = k > 0.3; },
    look(x = 0, y = 0, wide = 1) { eyes.forEach((e) => { e.children[1].position.x = x * 0.03; e.children[1].position.y = y * 0.03; e.children[2].position.x = x * 0.035; e.children[2].position.y = y * 0.035; e.scale.setScalar(wide); }); },
    pose({ armL = [0, 0, 0.35], armR = [0, 0, -0.35], legL = 0, legR = 0, lean = 0, headTilt = 0 } = {}) {
      arms[0].rotation.set(...armL); arms[1].rotation.set(armR[0], armR[1], -armR[2]); legs[0].rotation.x = legL; legs[1].rotation.x = legR; root.rotation.x = lean; head.rotation.z = headTilt; },
  };
  api.open(0); api.look(0, 0); return api;
}

export function checkerTex() { return canvasTex(512, 512, (c, w, h) => { const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? '#F4E9DC' : '#E28A66'; c.fillRect(i * s, j * s, s, s); } }); }

/** the dental office (patient chair at the origin facing +z, dentist on the patient's right) */
export function office(E) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#BFEAE2'); scene.environment = E.envMap; scene.environmentIntensity = 0.28;
  const key = new THREE.DirectionalLight('#FFF3E2', 2.6); key.position.set(2.5, 5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); key.shadow.bias = -0.0004; key.shadow.radius = 4; scene.add(key);
  scene.add(new THREE.HemisphereLight('#E8FFF8', '#C98A6A', 0.4));
  const ft = checkerTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshPhysicalMaterial({ map: ft, roughness: 0.35, clearcoat: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wallM = clay('#9BDCCF', { roughness: 0.8, clearcoat: 0, sheen: 0 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.2), wallM); back.position.set(0, 2.1, -2.4); back.receiveShadow = true; scene.add(back);
  const side = back.clone(); side.rotation.y = Math.PI / 2; side.position.set(-3.6, 2.1, 0); scene.add(side);
  // cabinets + counter, upper cabinets, x-ray light box with teeth, jars and a plant
  const cabM = clay('#2FA79A', { roughness: 0.35, clearcoat: 0.6 }), topM = clay('#F2F2EE', { roughness: 0.3 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(6, 0.9, 0.6), cabM); base.position.set(0, 0.45, -2.1); base.castShadow = base.receiveShadow = true; scene.add(base);
  const top = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.06, 0.66), topM); top.position.set(0, 0.92, -2.1); scene.add(top);
  for (let i = 0; i < 8; i++) { const door = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.74, 0.02), clay('#38B8AA', { roughness: 0.35, clearcoat: 0.6 })); door.position.set(-2.62 + i * 0.75, 0.45, -1.79); scene.add(door);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.03), clay('#E6E6E6', { metalness: 0.8, roughness: 0.3 })); h.position.set(-2.62 + i * 0.75, 0.72, -1.77); scene.add(h); }
  for (let i = 0; i < 6; i++) { const up = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.75, 0.4), clay('#FFFFFF', { roughness: 0.4 })); up.position.set(-2.4 + i * 0.96, 2.7, -2.2); up.castShadow = true; scene.add(up); }
  const xt = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#16303A'; c.fillRect(0, 0, w, h); c.fillStyle = '#DDF6FF'; for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = 40 + i * 50, y = r ? 150 : 50; c.beginPath(); c.roundRect(x, y, 34, 56, 10); c.fill(); } });
  const xray = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.04), new THREE.MeshBasicMaterial({ map: xt })); xray.position.set(0.6, 1.75, -2.36); scene.add(xray);
  const jarCols = ['#FF8A3D', '#FFD43B', '#62C3FF', '#FF6FB5'];
  for (let i = 0; i < 6; i++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 20), new THREE.MeshPhysicalMaterial({ color: '#E8F8FF', transmission: 0.6, roughness: 0.05 })); j.position.set(-2.2 + i * 0.25, 1.05, -2.1); scene.add(j);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 20), clay(jarCols[i % 4])); fill.position.set(-2.2 + i * 0.25, 1.0, -2.1); scene.add(fill); }
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.16, 20), clay('#F4F4F4')); pot.position.set(2.4, 1.03, -2.1); scene.add(pot);
  for (let i = 0; i < 7; i++) { const lf = SPH(0.07, clay('#3FA34D'), [0.6, 1.4, 0.3], 12); lf.position.set(2.4 + Math.cos(i) * 0.06, 1.2 + (i % 3) * 0.04, -2.1 + Math.sin(i) * 0.06); lf.rotation.z = Math.cos(i * 2) * 0.6; scene.add(lf); }
  // dental chair
  const chairM = clay('#1E5F8C', { roughness: 0.35, clearcoat: 0.7 }), chrome = clay('#D8DEE4', { metalness: 0.9, roughness: 0.2 });
  const chair = new THREE.Group(); scene.add(chair);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.7), chairM); seat.position.y = 0.48; chair.add(seat);
  const backr = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.16), chairM); backr.position.set(0, 0.95, -0.36); backr.rotation.x = -0.12; chair.add(backr);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.4, 20), chrome); leg.position.y = 0.2; chair.add(leg);
  const footb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.5), chairM); footb.position.set(0, 0.22, 0.55); footb.rotation.x = 0.4; chair.add(footb);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.55), chairM); arm.position.set(s * 0.4, 0.68, 0); chair.add(arm); }
  chair.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // overhead lamp on an arm + ceiling with lights
  const lamp = new THREE.Group(); lamp.position.set(0.5, 2.3, 0.5); scene.add(lamp);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 12), chrome); lampArm.position.set(0, 0.65, -0.3); lampArm.rotation.x = 0.5; lamp.add(lampArm);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.12, 32), clay('#F2F2F2')); lamp.add(head);
  const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ color: '#FFF8E0' })); bulb.rotation.x = Math.PI / 2; bulb.position.y = -0.065; lamp.add(bulb);
  const ceilM = clay('#D7F3EE', { roughness: 0.9, clearcoat: 0, sheen: 0, side: THREE.DoubleSide });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), ceilM); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.2, 1.5); scene.add(ceil);
  const shp = new THREE.Shape(); shp.moveTo(-6, -4); shp.lineTo(6, -4); shp.lineTo(6, 4); shp.lineTo(-6, 4); shp.lineTo(-6, -4);
  const hl = new THREE.Path(); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, r = 0.62 + 0.12 * Math.sin(i * 2.7); const x = 0.3 + Math.cos(a) * r, y = (0.6 - 1.5) + Math.sin(a) * r; i ? hl.lineTo(x, y) : hl.moveTo(x, y); } shp.holes.push(hl);
  const ceilHole = new THREE.Mesh(new THREE.ShapeGeometry(shp), ceilM); ceilHole.rotation.x = Math.PI / 2; ceilHole.position.set(0, 4.2, 1.5); ceilHole.visible = false; scene.add(ceilHole);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 4.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#FFF6D0', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(0.3, 2.1, 0.6); beam.visible = false; scene.add(beam);
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.3), new THREE.MeshBasicMaterial({ color: '#FFFFF4' })); p.position.set(-1.5 + i * 1.5, 4.18, 0.5); scene.add(p); }
  const rim = new THREE.DirectionalLight('#BFE8FF', 1.4); rim.position.set(-3, 3, -2); scene.add(rim);
  const fill = new THREE.PointLight('#FFE2C2', 3, 8, 2); fill.position.set(1.5, 2.2, 2.5); scene.add(fill);
  // dental unit: post, tray with tools, spit basin, monitor on an arm
  const unit = new THREE.Group(); unit.position.set(-0.85, 0, 0.55); unit.rotation.y = 0.5; scene.add(unit);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 16), clay('#F2F2EE')); post.position.y = 0.55; unit.add(post);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), clay('#FFFFFF', { roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide })); bowl.position.set(0.05, 1.05, 0.1); unit.add(bowl);
  const trayArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.6), chrome); trayArm.position.set(0.1, 1.1, 0.35); unit.add(trayArm);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.3), clay('#E8EEF2', { metalness: 0.3, roughness: 0.3 })); tray.position.set(0.15, 1.13, 0.65); unit.add(tray);
  for (let i = 0; i < 5; i++) { const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), chrome); tl.rotation.z = Math.PI / 2; tl.position.set(0.15, 1.155, 0.55 + i * 0.045); unit.add(tl); }
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.08, 16), clay('#FF6FB5')); cup.position.set(0.32, 1.19, 0.72); unit.add(cup);
  const mon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.04), clay('#1E2A33', { roughness: 0.3 })); mon.position.set(0.0, 1.85, -0.1); unit.add(mon);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.26), new THREE.MeshBasicMaterial({ map: xt })); scr.position.set(0, 1.85, -0.077); unit.add(scr);
  const monArm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 10), chrome); monArm.position.set(0, 1.45, -0.1); unit.add(monArm);
  unit.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // wall poster (smiling tooth), clock, model of teeth on the counter
  const pt = canvasTex(256, 360, (c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); c.fillStyle = '#2FA79A'; c.fillRect(0, 0, w, 60); c.fillStyle = '#FFF'; c.font = '700 34px sans-serif'; c.textAlign = 'center'; c.fillText('SMILE!', w / 2, 44);
    c.fillStyle = '#F4F7FA'; c.strokeStyle = '#7FA8B8'; c.lineWidth = 8; c.beginPath(); c.moveTo(70, 120); c.bezierCurveTo(70, 80, 186, 80, 186, 120); c.lineTo(176, 260); c.lineTo(150, 300); c.lineTo(128, 220); c.lineTo(106, 300); c.lineTo(80, 260); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#222'; c.beginPath(); c.arc(104, 150, 9, 0, 7); c.arc(152, 150, 9, 0, 7); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 6; c.beginPath(); c.arc(128, 175, 24, 0.2, Math.PI - 0.2); c.stroke(); });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.84), new THREE.MeshStandardMaterial({ map: pt })); poster.position.set(-1.6, 1.75, -2.38); scene.add(poster);
  const clockT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#FFF'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.strokeStyle = '#2FA79A'; c.lineWidth = 14; c.stroke(); c.strokeStyle = '#222'; c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 60); c.moveTo(128, 128); c.lineTo(180, 140); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.fillStyle = '#222'; c.beginPath(); c.arc(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95, 6, 0, 7); c.fill(); } });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.22, 40), new THREE.MeshStandardMaterial({ map: clockT })); clock.position.set(2.0, 2.0, -2.38); scene.add(clock);
  const model = new THREE.Group(); model.position.set(1.4, 1.0, -2.0); scene.add(model);
  for (const r of [1, -1]) { const gum = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 24, Math.PI), clay('#F28AA0')); gum.rotation.x = Math.PI / 2; gum.position.y = r * 0.03; model.add(gum);
    for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI, th = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.03), clay('#FFFFFF', { roughness: 0.2 })); th.position.set(Math.cos(a) * 0.1, r * 0.055, Math.sin(a) * 0.1); model.add(th); } }
  return { scene, chair, lamp, ceil, ceilHole, beam, xray };
}

/** sound-wave rings that blast out of a mouth: concentric translucent torus rings along +z */
export function soundRings(n = 7, color = '#FFFFFF') {
  const g = new THREE.Group(), rings = [];
  for (let i = 0; i < n; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 10, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(r); rings.push(r); }
  return { group: g, rings, set(t, speed = 2.2, spread = 0.5) { rings.forEach((r, i) => { const ph = ((t * speed + i / n) % 1); r.position.z = ph * 3.2; r.scale.setScalar(0.15 + ph * 1.6 * spread * 2); r.material.opacity = 0.85 * (1 - ph) * Math.min(1, ph * 6); }); } };
}

/** debris chunks (ceiling tiles / concrete) */
export function debris(n = 40, color = '#E9EFEA') { const g = new THREE.Group(), list = []; for (let i = 0; i < n; i++) { const s = 0.06 + 0.12 * ((i * 0.618) % 1); const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.4, s * 0.8), clay(i % 3 ? color : '#BFC6C2', { roughness: 0.8, clearcoat: 0 })); b.castShadow = true; g.add(b); list.push(b); } return { group: g, list }; }

/** rooftop terrace: concrete roof, railing, water tank, clothesline, neighbouring buildings, a city below */
export function rooftop(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.5;
  scene.background = canvasTex(4, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2F7FEA'); g.addColorStop(0.6, '#7CC4FA'); g.addColorStop(1, '#D8F0FF'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const key = new THREE.DirectionalLight('#FFF1D6', 2.8); key.position.set(4, 7, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); key.shadow.bias = -0.0004; key.shadow.radius = 4; scene.add(key);
  scene.add(new THREE.HemisphereLight('#CFE8FF', '#8C8070', 0.6));
  const roofM = clay('#D9D2C3', { roughness: 0.9, clearcoat: 0, sheen: 0 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(7, 0.4, 7), roofM); roof.position.y = -0.2; roof.receiveShadow = true; scene.add(roof);
  const rail = clay('#5C6A78', { metalness: 0.5, roughness: 0.4 });
  for (let i = 0; i < 15; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), rail); p.position.set(-3.4 + i * 0.48, 0.35, 3.4); scene.add(p); const q = p.clone(); q.position.set(-3.4, 0.35, 3.4 - i * 0.48); scene.add(q); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(7, 0.05, 0.05), rail); bar.position.set(0, 0.7, 3.4); scene.add(bar); const bar2 = bar.clone(); bar2.rotation.y = Math.PI / 2; bar2.position.set(-3.4, 0.7, 0); scene.add(bar2);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.1, 32), clay('#1C1C1F', { roughness: 0.6 })); tank.position.set(2.2, 0.55, -1.8); tank.castShadow = true; scene.add(tank);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8), rail); p.position.set(s * 1.4 - 1.2, 0.75, -2.4); scene.add(p); }
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 2.8, 6), rail); line.rotation.z = Math.PI / 2; line.position.set(-1.2, 1.45, -2.4); scene.add(line);
  const cloth = ['#FF6FB5', '#FFD43B', '#62C3FF', '#FFFFFF']; for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), clay(cloth[i], { side: THREE.DoubleSide })); c.position.set(-2.2 + i * 0.65, 1.18, -2.4); scene.add(c); }
  const bcol = ['#F2C7A6', '#BFD9F2', '#F2E2A6', '#D9C2F2', '#C8E6C2', '#F2B8B8'];
  for (let i = 0; i < 24; i++) { const a = i * 0.7, r = 7 + (i % 5) * 2.5, h = 2 + ((i * 1.37) % 1) * 6; const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), clay(bcol[i % 6], { roughness: 0.7, clearcoat: 0 })); b.position.set(Math.cos(a) * r, h / 2 - 8 + (i % 3), Math.sin(a) * r - 4); b.castShadow = true; scene.add(b);
    for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.45), new THREE.MeshBasicMaterial({ color: '#5E7FA8' })); w.position.set(b.position.x + (k - 1.5) * 0.5, b.position.y + h / 2 - 0.6, b.position.z + 1.11); scene.add(w); } }
  return { scene, roof, tank };
}

/** space: stars, a big procedural Earth with clouds and an atmosphere glow */
export function space(E, dot) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.3;
  scene.background = canvasTex(512, 1024, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05061A'); g.addColorStop(0.5, '#1A1450'); g.addColorStop(1, '#2B1D6E'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const x = (i * 97.13) % w, y = (i * 53.71 * 1.3) % h, r = (i % 17 === 0 ? 1.6 : 0.7); c.fillStyle = `rgba(255,255,255,${0.3 + (i % 7) / 10})`; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    const n = c.createRadialGradient(w * 0.7, h * 0.3, 0, w * 0.7, h * 0.3, w * 0.6); n.addColorStop(0, 'rgba(160,80,200,0.35)'); n.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = n; c.fillRect(0, 0, w, h); });
  const sun = new THREE.DirectionalLight('#FFFFFF', 3.2); sun.position.set(-4, 3, 4); scene.add(sun); scene.add(new THREE.AmbientLight('#4050A0', 0.35));
  const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const W2 = 16; const h = (a, b) => hash(((a % W2) + W2) % W2, b); return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
  const fbm = (x, y) => { let s = 0, a = 0.5; for (let o = 0; o < 6; o++) { s += a * vn(x, y); x *= 2; y *= 2; a *= 0.5; } return s; };
  const earthT = canvasTex(1024, 512, (c, w, h) => { const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / w * 16 * 0.5, y / h * 8 * 0.5 + 3), lat = Math.abs(y / h - 0.5) * 2; let r, g, b;
      if (lat > 0.88) { r = 240; g = 246; b = 255; } else if (n > 0.53) { const k = (n - 0.53) * 4; const desert = lat < 0.35 && hash(Math.floor(x / 40), Math.floor(y / 40)) > 0.6; r = desert ? 200 - k * 40 : 70 + k * 60; g = desert ? 170 - k * 40 : 130 + k * 30; b = desert ? 110 : 60; }
      else { const k = n / 0.53; r = 20 + k * 20; g = 60 + k * 50; b = 140 + k * 60; }
      const i = (y * w + x) * 4; im.data[i] = r; im.data[i + 1] = g; im.data[i + 2] = b; im.data[i + 3] = 255; }
    c.putImageData(im, 0, 0); });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(6, 96, 64), new THREE.MeshPhysicalMaterial({ map: earthT, roughness: 0.6, clearcoat: 0.3 })); earth.position.set(0, -7.2, -2); earth.rotation.set(1.45, 0, 0.4); scene.add(earth);
  const cloudT = canvasTex(1024, 512, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / w * 24 + 40, y / h * 12 + 9); const a = Math.max(0, (n - 0.55) * 4); const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.min(230, a * 255); } c.putImageData(im, 0, 0); });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(6.06, 96, 64), new THREE.MeshStandardMaterial({ map: cloudT, transparent: true, depthWrite: false })); clouds.position.copy(earth.position); clouds.rotation.copy(earth.rotation); scene.add(clouds);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#3F7FD8', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 })); glow.scale.setScalar(13.8); glow.position.copy(earth.position).add(V3(0, 0, -1)); scene.add(glow);
  // a little satellite
  const sat = new THREE.Group(); const sb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.3), clay('#E8C25A', { metalness: 0.7, roughness: 0.3 })); sat.add(sb);
  for (const s of [-1, 1]) { const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.22), clay('#2B4FA8', { metalness: 0.5, roughness: 0.2 })); pnl.position.x = s * 0.36; sat.add(pnl); }
  sat.position.set(1.4, 1.8, -1.5); sat.rotation.set(0.4, 0.8, 0.2); scene.add(sat);
  return { scene, earth, clouds, sat };
}

export function makePigeon() { const g = new THREE.Group(), m = clay('#9AA3AE'); const b = SPH(0.09, m, [1, 0.85, 1.3], 16); g.add(b);
  const h = SPH(0.05, clay('#7E8A98'), [1, 1, 1], 14); h.position.set(0, 0.07, 0.1); g.add(h); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 8), clay('#F5A623')); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.065, 0.16); g.add(bk);
  const wl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), clay('#B9C1CB', { side: THREE.DoubleSide })); wl.scale.set(1.3, 0.5, 1); const wr = wl.clone(); wl.position.x = -0.1; wr.position.x = 0.1; g.add(wl, wr); g.userData.w = [wl, wr]; return g; }
export function flap(p, t) { const [l, r] = p.userData.w, f = Math.sin(t * 30) * 0.9; l.rotation.z = f; r.rotation.z = -f; }
export function makeCloud(seed = 0, s = 1) { const g = new THREE.Group(), m = clay('#FFFFFF', { roughness: 0.85, clearcoat: 0, sheen: 0.8, sheenColor: new THREE.Color('#DCEBFF') });
  for (let i = 0; i < 11; i++) { const r = (0.35 + 0.35 * Math.abs(Math.sin(seed * 9.1 + i * 3.7))) * s; const c = SPH(r, m, [1, 0.8, 1], 24); c.position.set((i - 5) * 0.32 * s + Math.sin(seed + i) * 0.2 * s, Math.abs(Math.sin(i * 1.3 + seed)) * 0.3 * s, Math.cos(seed * 3 + i) * 0.3 * s); c.castShadow = false; g.add(c); } return g; }
export function makePlane() { const g = new THREE.Group(), w = clay('#F6F7F9', { roughness: 0.3, clearcoat: 0.8 }), blue = clay('#2D6BE0');
  const fus = CAP(0.35, 3.2, w); fus.rotation.z = Math.PI / 2; g.add(fus); const nose = SPH(0.35, w, [1.3, 1, 1], 24); nose.position.x = 1.9; g.add(nose);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.352, 3.0, 32, 1, true), blue); stripe.rotation.z = Math.PI / 2; stripe.scale.set(1, 1, 1); stripe.position.y = -0.0; g.add(stripe); stripe.scale.set(1, 1, 0.3);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 4.2), w); wing.position.set(0.1, -0.1, 0); wing.rotation.y = 0.25; g.add(wing);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.06), blue); fin.position.set(-1.9, 0.5, 0); fin.rotation.z = -0.4; g.add(fin);
  const tw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 1.4), w); tw.position.set(-1.9, 0.05, 0); g.add(tw);
  for (const z of [-1.2, 1.2]) { const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.6, 20), clay('#C9CED6', { metalness: 0.6, roughness: 0.3 })); eng.rotation.z = Math.PI / 2; eng.position.set(0.35, -0.3, z); g.add(eng); }
  for (let i = 0; i < 9; i++) { const win = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), clay('#1E2A33', { roughness: 0.1 })); win.position.set(1.2 - i * 0.3, 0.1, 0.352); g.add(win); }
  const cock = SPH(0.2, new THREE.MeshPhysicalMaterial({ color: '#9FD8FF', roughness: 0.05, transmission: 0.5, transparent: true, opacity: 0.6 }), [1.3, 0.6, 1], 20); cock.position.set(2.0, 0.17, 0); g.add(cock);
  const pilot = new THREE.Group(); pilot.position.set(1.95, 0.15, 0.08); g.add(pilot); pilot.add(SPH(0.09, clay('#F1B48E'), [1, 1, 1], 16));
  for (const s of [-1, 1]) { const e = SPH(0.028, clay('#FFFFFF', { roughness: 0.1 }), [1, 1.2, 0.6], 10); e.position.set(0.07, 0.02, s * 0.035); pilot.add(e); const p = SPH(0.012, clay('#111'), [1, 1, 1], 8); p.position.set(0.09, 0.02, s * 0.035); pilot.add(p); }
  const mo = SPH(0.022, clay('#2A0A0A'), [1, 1.6, 0.5], 10); mo.position.set(0.085, -0.04, 0); pilot.add(mo); const cap = SPH(0.095, clay('#1E3A6E'), [1, 0.5, 1], 16); cap.position.y = 0.05; pilot.add(cap);
  return g; }
/** glowing ripple rings on a sphere surface around point dir (unit vector from center) */
export function surfaceRings(n = 4, color = '#FFB25A') { const g = new THREE.Group(), rs = [];
  for (let i = 0; i < n; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(r); rs.push(r); }
  return { group: g, set(center, R, dir, t, speed = 0.35) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    rs.forEach((r, i) => { const ph = (t * speed + i / n) % 1, ang = 0.05 + ph * 1.3, rr = R * 1.012 * Math.sin(ang); r.position.copy(center).addScaledVector(dir, R * 1.012 * Math.cos(ang)); r.quaternion.copy(q); r.scale.setScalar(rr); r.material.opacity = 0.9 * (1 - ph) * Math.min(1, ph * 8); }); } }; }

// ── Coughing Baby: chubby fighter baby — bonnet, onesie with a duck patch, diaper, pacifier, rattle, fierce glossy eyes
export function makeBaby() {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const skinM = clay('#F6C3A2'), oneM = clay('#FFE27A'), diaM = clay('#FFFFFF', { roughness: 0.6 }), bonM = clay('#6FB8E8', { sheen: 0.2 });
  const belly = SPH(0.3, oneM, [1, 0.95, 0.9], 40); belly.position.y = 0.36; root.add(belly);
  const dia = SPH(0.27, diaM, [1.08, 0.6, 0.95], 32); dia.position.y = 0.16; root.add(dia);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.02), clay('#8FD0F2')); tab.position.set(0, 0.24, 0.255); root.add(tab);
  const duck = SPH(0.06, clay('#FFFFFF'), [1, 0.9, 0.35], 20); duck.position.set(0.06, 0.42, 0.27); root.add(duck); const dh = SPH(0.035, clay('#FFFFFF'), [1, 1, 0.4], 14); dh.position.set(0.1, 0.48, 0.265); root.add(dh);
  const bk = SPH(0.015, clay('#FF8A3D'), [1.6, 0.7, 0.5], 10); bk.position.set(0.135, 0.475, 0.27); root.add(bk);
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.13, 0.12, 0.02); root.add(hip);
    const l = CAP(0.085, 0.08, skinM); l.position.y = -0.06; hip.add(l); const foot = SPH(0.08, skinM, [1, 0.65, 1.3], 20); foot.position.set(0, -0.12, 0.04); hip.add(foot);
    for (let k = 0; k < 4; k++) { const toe = SPH(0.018, skinM, [1, 1, 1], 8); toe.position.set((k - 1.5) * 0.028, -0.115, 0.14); hip.add(toe); } legs.push(hip);
    const sh = new THREE.Group(); sh.position.set(s * 0.29, 0.48, 0); root.add(sh); const a = CAP(0.07, 0.1, oneM); a.position.y = -0.08; sh.add(a);
    const hand = SPH(0.075, skinM, [1, 1, 0.9], 22); hand.position.y = -0.19; sh.add(hand); const th = SPH(0.03, skinM, [1, 1.4, 1], 12); th.position.set(-s * 0.055, -0.16, 0.03); sh.add(th); sh.rotation.z = s * 0.5; arms.push(sh);
  }
  const rattle = new THREE.Group(); const rh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 10), clay('#FF6FB5')); rh.position.y = 0.06; rattle.add(rh);
  const rb = SPH(0.07, clay('#FFD43B', { clearcoat: 1, roughness: 0.2 }), [1, 1, 1], 24); rb.position.y = 0.17; rattle.add(rb); for (let k = 0; k < 6; k++) { const d = SPH(0.015, clay('#FF6FB5'), [1, 1, 1], 8); const a = k * 1.05; d.position.set(Math.cos(a) * 0.068, 0.17 + Math.sin(a * 2) * 0.02, Math.sin(a) * 0.068); rattle.add(d); }
  rattle.position.y = -0.2; arms[1].add(rattle);
  const head = new THREE.Group(); head.position.y = 0.92; root.add(head);
  head.add(SPH(0.4, skinM, [1, 0.96, 0.95], 48));
  for (const s of [-1, 1]) { const ear = SPH(0.07, skinM, [0.5, 1, 0.8], 20); ear.position.set(s * 0.39, -0.03, 0); head.add(ear);
    const ch = SPH(0.09, skinM, [1, 0.8, 0.8], 24); ch.position.set(s * 0.2, -0.13, 0.27); head.add(ch); }
  const nose = SPH(0.05, clay('#F2A988'), [1.2, 0.9, 0.9], 20); nose.position.set(0, -0.05, 0.38); head.add(nose);
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.15, 0.06, 0.3); head.add(e);
    e.add(SPH(0.12, new THREE.MeshPhysicalMaterial({ color: '#FBFAF6', roughness: 0.25, clearcoat: 1 }), [1, 1.1, 0.75], 40));
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.08, 48), new THREE.MeshPhysicalMaterial({ map: irisTex('#3A7BD5'), roughness: 0.3 })); iris.position.z = 0.088; e.add(iris);
    const hl = SPH(0.022, new THREE.MeshBasicMaterial({ color: '#fff' }), [1, 1, 0.5], 12); hl.position.set(0.032, 0.045, 0.1); e.add(hl);
    const hl2 = SPH(0.01, new THREE.MeshBasicMaterial({ color: '#fff' }), [1, 1, 0.5], 8); hl2.position.set(-0.03, -0.035, 0.1); e.add(hl2);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.127, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.3), skinM); lid.scale.set(1, 1.1, 0.8); lid.rotation.x = -0.3; e.add(lid);
    const brow = CAP(0.018, 0.08, clay('#C98A5A')); brow.position.set(s * 0.15, 0.24, 0.33); brow.rotation.z = Math.PI / 2 + s * -0.35; head.add(brow); eyes.push(e);
    const bl = SPH(0.07, new THREE.MeshBasicMaterial({ color: '#FF7A7A', transparent: true, opacity: 0.28, depthWrite: false }), [1.2, 0.7, 0.3], 20); bl.position.set(s * 0.24, -0.1, 0.31); head.add(bl); }
  const mouth = new THREE.Group(); mouth.position.set(0, -0.2, 0.34); head.add(mouth);
  const cav = SPH(0.07, clay('#3A0A12', { roughness: 0.8, clearcoat: 0, sheen: 0 }), [1.3, 0.8, 0.45], 24); mouth.add(cav);
  const tg = SPH(0.04, clay('#F26A86'), [1.1, 0.4, 0.7], 16); tg.position.set(0, -0.03, 0.01); mouth.add(tg);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.02), clay('#FFFFFF', { roughness: 0.2 })); tooth.position.set(0.02, 0.035, 0.025); mouth.add(tooth);
  const paci = new THREE.Group(); paci.position.set(0, -0.2, 0.39); head.add(paci);
  paci.add(SPH(0.075, clay('#FF6FB5', { clearcoat: 1, roughness: 0.2 }), [1.3, 0.9, 0.3], 24)); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 28), clay('#FF6FB5', { clearcoat: 1 })); ring.position.z = 0.03; paci.add(ring);
  // bonnet + curl
  const bon = new THREE.Mesh(new THREE.SphereGeometry(0.43, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), bonM); bon.rotation.x = -1.05; bon.position.set(0, 0.03, -0.06); bon.scale.setScalar(0.98); head.add(bon);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 12, 48), clay('#FFFFFF')); brim.rotation.x = Math.PI / 2 - 0.55 - Math.PI / 2 + 1.0; brim.position.set(0, 0.26, 0.03); brim.rotation.set(0.52, 0, 0); brim.scale.setScalar(0.97); 
  const curl = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 20, Math.PI * 1.6), clay('#C98A5A')); curl.position.set(0.02, 0.36, 0.22); curl.rotation.set(-0.3, 0, 0.5); head.add(curl);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, root, head, eyes, mouth, paci, arms, legs, rattle,
    pose({ armL = [0, 0, 0.5], armR = [0, 0, -0.5], legL = 0, legR = 0, lean = 0 } = {}) { arms[0].rotation.set(...armL); arms[1].rotation.set(armR[0], armR[1], -armR[2]); legs[0].rotation.x = legL; legs[1].rotation.x = legR; root.rotation.x = lean; },
    look(x = 0, y = 0) { eyes.forEach((e) => { e.children[1].position.x = x * 0.03; e.children[1].position.y = y * 0.03; }); },
    cough(k) { paci.visible = k < 0.05; mouth.scale.set(1 + k * 0.6, 0.4 + k * 1.6, 1); }, };
}

// ── Hydrogen Bomb: a big olive-steel bomb with hazard stripes, tail fins, rivets, an angry face, beefy arms with boxing gloves, stubby legs
export function makeBomb() {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const steel = clay('#5B6B3A', { metalness: 0.55, roughness: 0.38, clearcoat: 0.5 }), dark = clay('#2E3420', { metalness: 0.5, roughness: 0.4 });
  const prof = []; for (let i = 0; i <= 40; i++) { const u = i / 40, y = 0.55 + u * 1.55; const q = (u - 0.62) / (u < 0.62 ? 0.72 : 0.38), r = 0.64 * Math.sqrt(Math.max(0, 1 - q * q)); prof.push(new THREE.Vector2(Math.max(0.02, r), y)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), steel); body.castShadow = true; root.add(body);
  for (const y of [0.95, 1.75]) { const uu = (y - 0.55) / 1.55, qq = (uu - 0.62) / (uu < 0.62 ? 0.72 : 0.38); const seam = new THREE.Mesh(new THREE.TorusGeometry(0.64 * Math.sqrt(Math.max(0, 1 - qq * qq)) + 0.006, 0.008, 8, 72), dark); seam.rotation.x = Math.PI / 2; seam.position.y = y; root.add(seam); }
  const stripeT = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#FFC21A'; c.fillRect(0, 0, w, h); c.fillStyle = '#151515'; for (let i = -2; i < 20; i++) { c.beginPath(); c.moveTo(i * 40, h); c.lineTo(i * 40 + 20, h); c.lineTo(i * 40 + 44, 0); c.lineTo(i * 40 + 24, 0); c.fill(); } });
  stripeT.wrapS = THREE.RepeatWrapping; stripeT.repeat.set(3, 1);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.505, 0.46, 0.16, 64, 1, true), new THREE.MeshPhysicalMaterial({ map: stripeT, roughness: 0.4, clearcoat: 0.6 })); band.position.y = 0.72; root.add(band);
  const lbl = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#E8E2C8'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.strokeStyle = '#151515'; c.lineWidth = 12; c.stroke(); c.fillStyle = '#C8231C'; c.font = '900 150px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', 128, 136); });
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.16, 48), new THREE.MeshPhysicalMaterial({ map: lbl, roughness: 0.4, clearcoat: 0.5 })); badge.visible = false;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = SPH(0.022, clay('#9AA584', { metalness: 0.7, roughness: 0.3 }), [1, 1, 0.5], 10); r.position.set(Math.cos(a) * 0.632, 1.5, Math.sin(a) * 0.632); r.lookAt(0, 1.5, 0); root.add(r); }
  
  const tail = new THREE.Group(); tail.position.y = 0.4; root.add(tail);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.14, 0.45, 32), steel); cone.position.y = -0.1; tail.add(cone);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.42), dark); const a = i * Math.PI / 2 + Math.PI / 4; f.position.set(Math.cos(a) * 0.32, -0.12, Math.sin(a) * 0.32); f.rotation.y = -a; tail.add(f); }
  const ringT = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 10, 48), dark); ringT.rotation.x = Math.PI / 2; ringT.position.y = -0.3; tail.add(ringT);
  // face
  const head = new THREE.Group(); head.position.set(0, 1.32, 0.56); root.add(head);
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.17, 0.08, 0.06); head.add(e);
    e.add(SPH(0.11, new THREE.MeshPhysicalMaterial({ color: '#FFF8E8', roughness: 0.2, clearcoat: 1 }), [1, 0.85, 0.6], 36));
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.06, 40), new THREE.MeshPhysicalMaterial({ map: irisTex('#C8231C'), roughness: 0.3, emissive: '#FF2A00', emissiveIntensity: 0.35 })); iris.position.z = 0.067; e.add(iris);
    const hl = SPH(0.018, new THREE.MeshBasicMaterial({ color: '#fff' }), [1, 1, 0.5], 10); hl.position.set(0.025, 0.03, 0.075); e.add(hl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.118, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.42), steel); lid.scale.set(1, 0.9, 0.7); lid.rotation.x = -0.15; lid.rotation.z = s * 0.35; e.add(lid);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), dark); brow.position.set(s * 0.17, 0.22, 0.12); brow.rotation.z = s * 0.45; head.add(brow); eyes.push(e); }
  const mouth = new THREE.Group(); mouth.position.set(0, -0.15, 0.1); head.add(mouth);
  mouth.add(SPH(0.16, clay('#1A0505', { roughness: 0.8, clearcoat: 0, sheen: 0 }), [1.3, 0.55, 0.35], 32));
  for (const r of [1, -1]) for (let i = 0; i < 7; i++) { const tt = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 6), clay('#F4F1E6', { roughness: 0.2 })); tt.position.set((i - 3) * 0.04, r * 0.06, 0.04); tt.rotation.z = r > 0 ? Math.PI : 0; mouth.add(tt); }
  // arms + boxing gloves, legs + boots
  const arms = [], legs = [];
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 0.7, 1.2, 0); root.add(sh); const up = CAP(0.09, 0.28, steel); up.position.y = -0.2; sh.add(up);
    const glove = SPH(0.2, clay('#D7261E', { clearcoat: 1, roughness: 0.25 }), [1, 1.05, 1.15], 32); glove.position.y = -0.48; sh.add(glove); const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.1, 20), clay('#FFFFFF')); cuff.position.y = -0.33; sh.add(cuff);
    sh.rotation.z = s * 0.4; arms.push(sh);
    const hp = new THREE.Group(); hp.position.set(s * 0.22, 0.32, 0); root.add(hp); const lg = CAP(0.1, 0.18, dark); lg.position.y = -0.15; hp.add(lg); const boot = SPH(0.14, clay('#151515', { roughness: 0.3 }), [1, 0.6, 1.4], 20); boot.position.set(0, -0.3, 0.06); hp.add(boot); legs.push(hp); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, root, head, eyes, mouth, arms, legs,
    pose({ armL = [0, 0, 0.4], armR = [0, 0, -0.4], legL = 0, legR = 0, lean = 0 } = {}) { arms[0].rotation.set(...armL); arms[1].rotation.set(armR[0], armR[1], -armR[2]); legs[0].rotation.x = legL; legs[1].rotation.x = legR; root.rotation.x = lean; } };
}

/** fighting-game arena: dusk sky, glowing rim lights, a stone ring with ropes, crowd silhouettes */
export function arena(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.35;
  scene.background = canvasTex(4, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1A0F3A'); g.addColorStop(0.45, '#7A2C6E'); g.addColorStop(0.75, '#F2733A'); g.addColorStop(1, '#FFC26A'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const key = new THREE.DirectionalLight('#FFD8A8', 2.6); key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); key.shadow.radius = 4; scene.add(key);
  const rimL = new THREE.DirectionalLight('#4FC3FF', 2.2); rimL.position.set(-5, 3, -4); scene.add(rimL); const rimR = new THREE.DirectionalLight('#FF4F7A', 2.2); rimR.position.set(5, 3, -4); scene.add(rimR);
  scene.add(new THREE.HemisphereLight('#B8A0FF', '#5A3020', 0.45));
  const floorT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#3A3A44'; c.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) { c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 3; c.strokeRect((i % 8) * 64, Math.floor(i / 8) * 64, 64, 64); } });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.2, 0.5, 64), new THREE.MeshPhysicalMaterial({ map: floorT, roughness: 0.6, clearcoat: 0.3 })); ring.position.y = -0.25; ring.receiveShadow = true; scene.add(ring);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(4.05, 0.06, 10, 96), new THREE.MeshBasicMaterial({ color: '#FFB25A' })); edge.rotation.x = Math.PI / 2; edge.position.y = 0.01; scene.add(edge);
  const crowdM = clay('#24163E', { roughness: 0.9, clearcoat: 0, sheen: 0 });
  for (let i = 0; i < 90; i++) { const a = Math.PI + (i / 90 - 0.5) * 2.6, r = 6 + (i % 3) * 0.8; const p = SPH(0.25, crowdM, [1, 1.3, 1], 10); p.position.set(Math.cos(a) * r * -1 + 0, 0.4 + (i % 3) * 0.5, -Math.abs(Math.sin(a)) * 0 - 4 - (i % 3) * 0.8 + Math.sin(i) * 0.3); p.position.x = (i / 90 - 0.5) * 16; scene.add(p);
    const hd = SPH(0.16, crowdM, [1, 1, 1], 10); hd.position.set(p.position.x, p.position.y + 0.42, p.position.z); scene.add(hd); }
  for (const x of [-3, 3]) { const spot = new THREE.SpotLight(x < 0 ? '#4FC3FF' : '#FF4F7A', 30, 14, 0.4, 0.6); spot.position.set(x, 6, 2); spot.target.position.set(x * 0.3, 0, 0); scene.add(spot, spot.target); }
  return { scene };
}

// ── realistic human baby, sitting (≈0.6 tall): natural proportions, small real eyes, wispy hair, fingers, onesie + socks
export function makeRealBaby() {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const skinM = new THREE.MeshPhysicalMaterial({ color: '#F3C6A8', roughness: 0.5, sheen: 1.0, sheenRoughness: 0.35, sheenColor: new THREE.Color('#FFB8A8'), clearcoat: 0.08, clearcoatRoughness: 0.6, emissive: '#3A0E08', emissiveIntensity: 0.25, bumpMap: bumpTex(), bumpScale: 0.12 });
  const foldT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = (i * 97) % w, g = c.createLinearGradient(x - 18, 0, x + 18, 0); g.addColorStop(0, '#808080'); g.addColorStop(0.5, i % 2 ? '#B0B0B0' : '#505050'); g.addColorStop(1, '#808080'); c.fillStyle = g; c.save(); c.translate(x, h / 2); c.rotate((i % 5 - 2) * 0.15); c.fillRect(-18, -h, 36, 2 * h); c.restore(); } });
  const oneM = clay('#E9EEF6', { roughness: 0.8, clearcoat: 0, bumpMap: foldT, bumpScale: 2.2 }), sockM = clay('#9CC8EE', { roughness: 0.85, clearcoat: 0 });
  const torso = SPH(0.16, oneM, [1, 1.15, 0.85], 40); torso.position.y = 0.2; root.add(torso);
  const hips = SPH(0.15, oneM, [1.1, 0.6, 1.0], 32); hips.position.y = 0.08; root.add(hips);
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const thigh = CAP(0.06, 0.09, oneM); thigh.rotation.x = Math.PI / 2; thigh.position.set(s * 0.08, 0.05, 0.1); root.add(thigh);
    const shin = CAP(0.05, 0.08, skinM); shin.rotation.x = Math.PI / 2 - 0.3; shin.position.set(s * 0.1, 0.04, 0.23); root.add(shin);
    const foot = SPH(0.05, sockM, [0.85, 0.7, 1.3], 20); foot.position.set(s * 0.11, 0.05, 0.31); foot.rotation.y = s * 0.4; root.add(foot); legs.push(shin);
    const sh = new THREE.Group(); sh.position.set(s * 0.15, 0.3, 0); root.add(sh);
    const up = CAP(0.042, 0.08, oneM); up.position.y = -0.06; sh.add(up); const fo = CAP(0.038, 0.06, skinM); fo.position.y = -0.15; sh.add(fo);
    const hand = SPH(0.04, skinM, [1, 0.9, 0.75], 20); hand.position.y = -0.21; sh.add(hand);
    for (let k = 0; k < 4; k++) { const fi = CAP(0.009, 0.018, skinM); fi.position.set((k - 1.5) * 0.016, -0.245, 0.01); sh.add(fi); }
    const th = CAP(0.01, 0.016, skinM); th.position.set(-s * 0.035, -0.215, 0.02); th.rotation.z = s * 0.9; sh.add(th); sh.rotation.set(-0.7, 0, s * 0.25); arms.push(sh);
  }
  const head = new THREE.Group(); head.position.y = 0.5; root.add(head);
  const skull = SPH(0.17, skinM, [0.95, 1.0, 1.0], 64); skull.position.set(0, 0.02, -0.01); head.add(skull);
  const face = SPH(0.15, skinM, [0.95, 0.85, 0.85], 48); face.position.set(0, -0.04, 0.04); head.add(face);
  for (const s of [-1, 1]) { const ch = SPH(0.06, skinM, [1, 0.8, 0.6], 32); ch.position.set(s * 0.075, -0.075, 0.095); head.add(ch);
    const ear = SPH(0.035, skinM, [0.45, 1, 0.75], 20); ear.position.set(s * 0.165, -0.01, 0); head.add(ear);
    const bl = SPH(0.04, new THREE.MeshBasicMaterial({ color: '#FF8A8A', transparent: true, opacity: 0.12, depthWrite: false }), [1.2, 0.8, 0.3], 16); bl.position.set(s * 0.085, -0.07, 0.14); head.add(bl); }
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.06, 0.005, 0.135); head.add(e);
    e.add(SPH(0.032, new THREE.MeshPhysicalMaterial({ color: '#F8F6F2', roughness: 0.2, clearcoat: 1 }), [1, 0.9, 0.7], 32));
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.021, 40), new THREE.MeshPhysicalMaterial({ map: irisTex('#5A7FA8'), roughness: 0.3 })); iris.position.z = 0.0226; e.add(iris);
    const hl = SPH(0.004, new THREE.MeshBasicMaterial({ color: '#fff' }), [1, 1, 0.5], 8); hl.position.set(0.008, 0.009, 0.025); e.add(hl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.034, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.26), skinM); lid.rotation.x = -0.4; e.add(lid);
    const low = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 6, 24, Math.PI), skinM); low.rotation.z = Math.PI; low.position.set(0, -0.006, 0.01); e.add(low);
    const brow = CAP(0.004, 0.03, clay('#C9A27A', { roughness: 0.8 })); brow.rotation.z = Math.PI / 2 + s * 0.12; brow.position.set(s * 0.062, 0.05, 0.155); head.add(brow); eyes.push(e); }
  const nose = SPH(0.022, skinM, [1.2, 0.85, 0.9], 24); nose.position.set(0, -0.045, 0.175); head.add(nose);
  for (const s of [-1, 1]) { const n = SPH(0.006, clay('#9A5A4A'), [1, 0.6, 0.6], 8); n.position.set(s * 0.01, -0.055, 0.188); head.add(n); }
  const mouth = new THREE.Group(); mouth.position.set(0, -0.1, 0.165); head.add(mouth);
  const lipU = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 8, 24, Math.PI), clay('#E79A92', { roughness: 0.4 })); mouth.add(lipU);
  const lipL = SPH(0.016, clay('#E79A92', { roughness: 0.4 }), [1.2, 0.55, 0.6], 16); lipL.position.y = -0.008; mouth.add(lipL);
  const cav = SPH(0.02, clay('#5A1A1E', { roughness: 0.9, clearcoat: 0, sheen: 0 }), [1.2, 0.8, 0.5], 16); cav.position.set(0, -0.004, -0.004); cav.visible = false; mouth.add(cav);
  // wispy hair: thin curved strands
  const hairM = clay('#B88A5A', { roughness: 0.75, clearcoat: 0, sheen: 0.6 }); const hairG = new THREE.Group(); head.add(hairG);
    for (let i = 0; i < 110; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / 110) * 0.85; const base = V3(Math.cos(a) * r * 0.15, 0.165 + (1 - r) * 0.02, Math.sin(a) * r * 0.14 - 0.02);
    const dir = base.clone().setY(0).normalize(); const tip = base.clone().add(dir.multiplyScalar(0.03)).add(V3(0, -0.006, 0)); const mid = base.clone().lerp(tip, 0.5).add(V3(0, 0.008, 0));
    hairG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(base, mid, tip), 6, 0.0018, 4), hairM)); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, root, head, eyes, mouth, cav, arms, hairG,
    blink(k) { eyes.forEach((e) => (e.scale.y = Math.max(0.08, 1 - k))); },
    wind(a) { hairG.children.forEach((h, i) => { h.rotation.set(a * (0.6 + (i % 3) * 0.2), 0, a * 0.3 * Math.sin(i)); }); },
    /** cough 0..1: mouth opens, eyes squeeze, head jerks */
    cough(k) { cav.visible = k > 0.05; mouth.scale.set(1 + 0.4 * k, 1 + 1.6 * k, 1); eyes.forEach((e) => e.scale.set(1, 1 - 0.7 * k, 1)); head.rotation.x = -0.25 * k; },
    look(x = 0, y = 0) { eyes.forEach((e) => { e.children[1].position.x = x * 0.006; e.children[1].position.y = y * 0.006; }); head.rotation.y = x * 0.2; } };
}

// ── realistic thermonuclear bomb / missile: long steel body, ogive nose, stencils, stripes, fins, ring tail, rocket engine + flame
export function makeHBomb() {
  const g = new THREE.Group();
  const skinT = canvasTex(2048, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#C9CCC8'); gr.addColorStop(1, '#A9AEA8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${i % 2 ? '40,40,40' : '255,255,255'},${0.03 + (i % 5) * 0.01})`; c.fillRect((i * 997) % w, (i * 613) % h, 2 + (i % 4), 1); }
    c.strokeStyle = 'rgba(30,30,30,0.5)'; c.lineWidth = 3; for (const x of [300, 760, 1240, 1700]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (const y of [128, 384]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(60,60,60,0.6)'; c.beginPath(); c.arc((i * 61) % w, ((i % 2) ? 120 : 392) + 0, 3, 0, 7); c.fill(); }
    c.fillStyle = '#B8231C'; c.fillRect(0, 230, w, 26); c.fillStyle = '#E8B21A'; c.fillRect(0, 262, w, 12);
    c.save(); c.fillStyle = '#1E1E1E'; c.font = '700 70px monospace'; c.fillText('THERMONUCLEAR  ·  MK-H1', 400, 210); c.font = '700 44px monospace'; c.fillText('DANGER  ·  HIGH YIELD  ·  DO NOT DROP', 420, 340); c.fillText('SER. 0451-H', 1500, 430); c.restore(); });
  const skinM = new THREE.MeshPhysicalMaterial({ map: skinT, metalness: 0.55, roughness: 0.42, clearcoat: 0.3, bumpMap: bumpTex(), bumpScale: 0.08 });
  const dark = new THREE.MeshPhysicalMaterial({ color: '#3A3D3E', metalness: 0.7, roughness: 0.35 });
  const prof = []; const R = 0.42, L = 3.4;
  for (let i = 0; i <= 60; i++) { const u = i / 60; let r; if (u < 0.12) r = R * (0.55 + 0.45 * Math.sin(u / 0.12 * Math.PI / 2)); else if (u < 0.72) r = R; else { const q = (u - 0.72) / 0.28; r = R * Math.sqrt(Math.max(0, 1 - q * q)) * (1 - 0.1 * q); } prof.push(new THREE.Vector2(Math.max(0.005, r), u * L)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), skinM); body.castShadow = true; g.add(body);
  const tip = SPH(0.06, dark, [1, 1, 1], 20); tip.position.y = L; g.add(tip);
  for (const y of [0.42, 1.8, 2.45]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.004, 0.012, 8, 96), dark); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring); }
  // tail: fins + ring shroud + nozzle
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.75, 0.55), dark); fin.position.set(Math.cos(a) * (R + 0.22), 0.4, Math.sin(a) * (R + 0.22)); fin.rotation.y = -a; g.add(fin); }
  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.5, R + 0.5, 0.25, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: '#4A4E50', metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide })); shroud.position.y = 0.2; g.add(shroud);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.3, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#2A2A2A', metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide })); nozzle.position.y = -0.12; g.add(nozzle);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.2, y = 0.75 + (i % 4) * 0.28; const gb = new THREE.Mesh(new THREE.BoxGeometry(0.07 + (i % 3) * 0.03, 0.05 + (i % 2) * 0.04, 0.03), dark); gb.position.set(Math.cos(a) * (R + 0.012), y, Math.sin(a) * (R + 0.012)); gb.lookAt(0, y, 0); g.add(gb); }
  const ventM = new THREE.MeshBasicMaterial({ color: '#FF7A1A' }); const vents = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const v = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.02), ventM); v.position.set(Math.cos(a) * (R * 0.72 + 0.01), 0.2, Math.sin(a) * (R * 0.72 + 0.01)); v.lookAt(0, 0.2, 0); g.add(v); vents.push(v); }
  const finG = new THREE.Group(); g.add(finG); g.children.filter((o) => o.geometry && o.geometry.type === 'BoxGeometry' && Math.abs(o.position.y - 0.4) < 0.01).forEach((f) => { g.remove(f); finG.add(f); });
  const haze = []; for (let i = 0; i < 3; i++) { const hz = new THREE.Mesh(new THREE.TorusGeometry(0.3 + i * 0.08, 0.02, 8, 48), new THREE.MeshBasicMaterial({ color: '#FFD8A8', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })); hz.rotation.x = Math.PI / 2; g.add(hz); haze.push(hz); }
  const flame = new THREE.Group(); flame.position.y = -0.3; g.add(flame);
  const fm = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.8, 24, 1, true), fm('#FF8A2A', 0.75)); f1.rotation.x = Math.PI; f1.position.y = -0.9; flame.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.1, 24, 1, true), fm('#FFF2B0', 0.95)); f2.rotation.x = Math.PI; f2.position.y = -0.55; flame.add(f2);
  const f3 = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.8, 24, 1, true), fm('#4FA8FF', 0.25)); f3.rotation.x = Math.PI; f3.position.y = -1.4; flame.add(f3);
  g.traverse((o) => { if (o.isMesh && o.material && !o.material.blending) o.castShadow = true; });
  return { group: g, flame, L, finG, burn(t, k = 1) { flame.visible = k > 0.01; flame.scale.set(k, k * (0.85 + 0.15 * Math.sin(t * 50)), k); ventM.color.setRGB(1, 0.35 + 0.25 * k, 0.05);
    haze.forEach((h, i) => { const ph = (t * 3 + i / 3) % 1; h.position.y = -0.35 - ph * 1.2; h.scale.setScalar(1 + ph * 1.5); h.material.opacity = 0.2 * k * (1 - ph); h.visible = k > 0.05; }); finG.rotation.y = t * 2.5 * k; } };
}

/** wide open grassland at golden hour: dense instanced grass, mountains, big lit clouds, low sun */
export function field(E, dot) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.4;
  scene.background = canvasTex(4, 1024, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2A4FA8'); gr.addColorStop(0.45, '#7FA8E0'); gr.addColorStop(0.62, '#FFC890'); gr.addColorStop(0.7, '#FF9A5A'); gr.addColorStop(1, '#6A5A4A'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#FFC8A0', 40, 140);
  const sun = new THREE.DirectionalLight('#FFD2A0', 3.0); sun.position.set(-10, 6, -12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 60 }); sun.shadow.radius = 3; scene.add(sun);
  const fill = new THREE.DirectionalLight('#9FC4FF', 0.9); fill.position.set(8, 5, 10); scene.add(fill); scene.add(new THREE.HemisphereLight('#BFD8FF', '#5A6A2A', 0.6));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 64), new THREE.MeshStandardMaterial({ color: '#6E8E34', roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const blade = new THREE.ConeGeometry(0.01, 0.11, 3); blade.translate(0, 0.055, 0);
  const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: '#7FA83A', roughness: 0.9 }), 26000); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  for (let i = 0; i < 26000; i++) { const r = 0.7 + Math.sqrt(Math.random()) * 8.3, a = Math.random() * 6.283; const x = Math.cos(a) * r, z = Math.sin(a) * r; q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.5, Math.random() * 3, (Math.random() - 0.5) * 0.5)); const s = 0.6 + Math.random() * 0.9;
    m.compose(V3(x, 0, z), q, V3(s, s * (0.7 + Math.random() * 0.8), s)); grass.setMatrixAt(i, m); grass.setColorAt(i, col.setHSL(0.22 + Math.random() * 0.06, 0.55, 0.3 + Math.random() * 0.15)); }
  grass.receiveShadow = true; scene.add(grass);
  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshStandardMaterial({ color: '#FFFFFF' }), 900);
  for (let i = 0; i < 900; i++) { const r = Math.sqrt(Math.random()) * 8, a = Math.random() * 6.283; m.compose(V3(Math.cos(a) * r, 0.14, Math.sin(a) * r), q.identity(), V3(1, 1, 1)); flowers.setMatrixAt(i, m); flowers.setColorAt(i, col.set(['#FFFFFF', '#FFD43B', '#FF8AB5', '#B07CFF'][i % 4])); } scene.add(flowers);
  const mtM = new THREE.MeshStandardMaterial({ color: '#6A7FA8', roughness: 1, flatShading: true });
  for (let i = 0; i < 9; i++) { const mt = new THREE.Mesh(new THREE.ConeGeometry(10 + (i % 3) * 5, 12 + (i % 4) * 5, 6), mtM); mt.position.set(-60 + i * 15, 4, -70 - (i % 2) * 10); mt.rotation.y = i; scene.add(mt); }
  const cm = clay('#FFF4EA', { roughness: 0.9, clearcoat: 0, sheen: 0.6, sheenColor: new THREE.Color('#FFD0B0') });
  for (let k = 0; k < 10; k++) { const cl = new THREE.Group(); for (let i = 0; i < 9; i++) { const b = SPH(1.5 + Math.abs(Math.sin(k * 3 + i)) * 1.8, cm, [1, 0.6, 1], 16); b.position.set((i - 4) * 1.7, Math.abs(Math.sin(i * 1.7 + k)) * 1.2, Math.cos(i + k) * 1.2); cl.add(b); } cl.position.set(-50 + k * 11, 18 + (k % 3) * 5, -55 - (k % 2) * 8); scene.add(cl); }
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#FFE2B0', blending: THREE.AdditiveBlending, depthWrite: false })); sunS.scale.setScalar(16); sunS.position.set(-35, 12, -60); scene.add(sunS);
  return { scene, sun };
}

export function animeField(E, dot) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.4;
  scene.background = canvasTex(4, 1024, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#040407'); gr.addColorStop(0.35, '#120A10'); gr.addColorStop(0.55, '#3A1210'); gr.addColorStop(0.64, '#8A3414'); gr.addColorStop(0.68, '#2A1A10'); gr.addColorStop(1, '#141008'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#1C0C0C', 40, 150);
  const sun = new THREE.DirectionalLight('#FF8A4A', 2.6); sun.position.set(7, 3.5, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -6, far: 60 }); sun.shadow.radius = 3; scene.add(sun);
  const rim = new THREE.DirectionalLight('#8FA8FF', 3.0); rim.position.set(-6, 5, -10); scene.add(rim);
  const bounce = new THREE.HemisphereLight('#4A3A58', '#1E1608', 0.7); scene.add(bounce);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 64), new THREE.MeshStandardMaterial({ color: '#151A0D', roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // layered jagged peaks (far → near), atmospheric colour falloff + rim-lit snow caps
  const hash = (x) => { const v = Math.sin(x * 127.1) * 43758.5453; return v - Math.floor(v); };
  [['#2A1418', -120, 34, 0], ['#1C0E12', -95, 26, 9], ['#10090B', -72, 18, 21]].forEach(([col, z, H, seed]) => {
    const n = 140, geo = new THREE.BufferGeometry(), pos = [], idx = [], W = 320;
    for (let i = 0; i <= n; i++) { const x = -W / 2 + W * i / n, u = i / n * 9 + seed; const peak = Math.abs(Math.sin(u * 1.3)) * 0.6 + Math.abs(Math.sin(u * 3.7 + 1)) * 0.3 + hash(i + seed) * 0.15; pos.push(x, -2, 0, x, H * peak, 0); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, fog: true })); m.position.z = z; scene.add(m);
    const capPos = []; for (let i = 0; i <= n; i++) { const top = pos[i * 6 + 4]; capPos.push(pos[i * 6], top - H * 0.12, 0.05, pos[i * 6], top, 0.05); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3)); cg.setIndex(idx);  });
  // grass: multi-height clusters, sway + shockwave bend
  const NB = 22000, blade = new THREE.ConeGeometry(0.011, 0.13, 3); blade.translate(0, 0.065, 0);
  const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: '#5A6E2E', roughness: 0.9 }), NB); const B = new Float32Array(NB * 6); const col = new THREE.Color();
  for (let i = 0; i < NB; i++) { const cl = Math.floor(i / 12), ca = hash(cl) * 6.283, cr = 0.7 + Math.sqrt(hash(cl + 7)) * 8.5; const x = Math.cos(ca) * cr + (hash(i) - 0.5) * 0.25, z = Math.sin(ca) * cr + (hash(i + 3) - 0.5) * 0.25;
    B.set([x, z, hash(i + 5) * 6.28, 0.55 + hash(i + 9) * 0.9, 0.6 + hash(cl + 2) * 1.2, hash(i + 11) * 6.28], i * 6); grass.setColorAt(i, col.setHSL(0.17 + hash(i + 13) * 0.06, 0.35, 0.12 + hash(i + 17) * 0.1)); }
  grass.receiveShadow = true; scene.add(grass);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qy = new THREE.Quaternion(), AX = new THREE.Vector3(), SC = new THREE.Vector3(), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const updateGrass = (t, wave = null) => { for (let i = 0; i < NB; i++) { const o = i * 6, x = B[o], z = B[o + 1]; let ax = 1, az = 0, ang = 0.12 * Math.sin(t * 2.2 + B[o + 5] + x * 0.4);
      if (wave && wave.s > 0) { const d = Math.hypot(x, z), f = d < wave.r ? Math.exp(-(wave.r - d) * 0.5) : Math.exp(-(d - wave.r) * 6); const bend = wave.s * f * 1.35; if (bend > 0.01) { ax = z / (d || 1); az = -x / (d || 1); ang = Math.min(1.45, bend + ang * 0.3); } }
      AX.set(ax, 0, az).normalize(); Q.setFromAxisAngle(AX, ang); Qy.setFromAxisAngle(UP, B[o + 2]); Q.multiply(Qy); SC.set(B[o + 3], B[o + 3] * B[o + 4], B[o + 3]); M.compose(P.set(x, 0, z), Q, SC); grass.setMatrixAt(i, M); }
    grass.instanceMatrix.needsUpdate = true; };
  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshStandardMaterial({ color: '#FFFFFF' }), 900); const Mf = new THREE.Matrix4();
  for (let i = 0; i < 900; i++) { const r = 0.8 + Math.sqrt(hash(i + 50)) * 7.5, a = hash(i + 60) * 6.283; Mf.makeTranslation(Math.cos(a) * r, 0.12 + hash(i) * 0.05, Math.sin(a) * r); flowers.setMatrixAt(i, Mf); flowers.setColorAt(i, col.set(['#6A5A50', '#7A5A20', '#5A2A30', '#3A2A50'][i % 4])); } scene.add(flowers);
  const cm = clay('#3A3238', { roughness: 0.95, clearcoat: 0, sheen: 0.15, sheenColor: new THREE.Color('#FF7A4A') }); cm.color.set('#2C2A30'); const clouds = [];
  for (let k = 0; k < 12; k++) { const cl = new THREE.Group(); for (let i = 0; i < 12; i++) { const b = SPH(1.4 + Math.abs(Math.sin(k * 3 + i)) * 1.9, cm, [1, 0.62, 1], 18); b.position.set((i - 6) * 1.5, Math.abs(Math.sin(i * 1.7 + k)) * 1.4, Math.cos(i + k) * 1.3); cl.add(b); }
    const home = V3(-60 + k * 11, 16 + (k % 3) * 6, -45 - (k % 2) * 12); cl.position.copy(home); scene.add(cl); clouds.push({ g: cl, home }); }
  return { scene, sun, rim, bounce, updateGrass, clouds };
}
