// DUCKATI detail pass: painted canvas textures (asphalt with cracks/patches/stains, concrete, sidewalk tiles, detailed
// building facades with framed windows, balconies, shop awnings + signs), street furniture, layered rocky mountains with
// snow caps, desert props, road signs, garage clutter. Everything is drawn in code.
import * as THREE from 'three';
import { tyre } from './goat.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, clearcoat: 0.1, ...o });
const box = (w, h, d, m, x, y, z, parent) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const speckle = (g, w, h, n, cols, rmax = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(R() * cols.length) | 0]; const r = 0.5 + R() * rmax; g.fillRect(R() * w, R() * h, r, r); } };
export function asphaltMat(rx, ry, base = '#3A3D43') {
  const map = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, 60000, ['#2E3136', '#45484F', '#4F535A', '#33363B', '#5A5D63'], 2.5);
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(25,26,30,0.35)'; g.beginPath(); g.ellipse(R() * w, R() * h, 40 + R() * 90, 20 + R() * 50, R() * 3, 0, 6.28); g.fill(); }   // oil / wet patches
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(70,72,78,0.6)'; const x = R() * w, y = R() * h; g.fillRect(x, y, 80 + R() * 160, 60 + R() * 120); }               // repaired patches
    g.strokeStyle = 'rgba(18,18,20,0.75)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } }, rx, ry);
  const bump = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); speckle(g, w, h, 30000, ['#6A6A6A', '#999', '#777', '#8C8C8C'], 2); }, rx, ry);
  return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: 0.92 });
}
export function concreteMat(rx, ry, base = '#9A9DA3', tiles = 0) {
  const map = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, 40000, ['#8E9197', '#A6A9AE', '#B0B2B6', '#878A90'], 2);
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(40,35,30,0.28)'; g.beginPath(); g.ellipse(R() * w, R() * h, 30 + R() * 70, 20 + R() * 40, R() * 3, 0, 6.28); g.fill(); }
    if (tiles) { g.strokeStyle = 'rgba(60,60,60,0.55)'; g.lineWidth = 3; for (let i = 0; i <= tiles; i++) { g.beginPath(); g.moveTo(i * w / tiles, 0); g.lineTo(i * w / tiles, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / tiles); g.lineTo(w, i * h / tiles); g.stroke(); } } }, rx, ry);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
}
const SHOPS = [['CAFÉ', '#2F7D5B'], ['PIZZA', '#C9302C'], ['BAKERY', '#C77D2E'], ['BOOKS', '#2F5FA8'], ['FLOWERS', '#C2407A'], ['GYM', '#333A44'], ['TOYS', '#E0A030'], ['TACOS', '#D9622B']];
export function facadeTex(wall, floors, cols, shop, seedN) {
  seed = 100 + seedN * 31;
  return canvasTex(512, 512 * floors / 3, (g, w, h) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, h); speckle(g, w, h, 4000, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.06)'], 2);
    const fh = h / floors; const brick = seedN % 3 === 0;
    if (brick) { g.strokeStyle = 'rgba(80,40,30,0.25)'; g.lineWidth = 1; for (let y = 0; y < h; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = ((y / 12) % 2) * 14; x < w; x += 28) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 12); g.stroke(); } } }
    for (let f = 1; f < floors; f++) { const y0 = h - (f + 1) * fh; g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y0 + fh - 6, w, 6);
      for (let c = 0; c < cols; c++) { const ww = w / cols * 0.55, x = (c + 0.5) * w / cols - ww / 2, y = y0 + fh * 0.22, hh = fh * 0.55;
        g.fillStyle = '#EDEDED'; g.fillRect(x - 6, y - 6, ww + 12, hh + 14);                                         // frame
        const lit = R() < 0.3; const gr = g.createLinearGradient(x, y, x + ww, y + hh); gr.addColorStop(0, lit ? '#FFE9B0' : '#8EC9EE'); gr.addColorStop(1, lit ? '#F4C76A' : '#4E86B5'); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x, y + hh * 0.7); g.lineTo(x + ww * 0.5, y); g.lineTo(x + ww * 0.7, y); g.lineTo(x, y + hh); g.fill();   // reflection
        g.fillStyle = '#EDEDED'; g.fillRect(x + ww / 2 - 2, y, 4, hh); g.fillRect(x - 10, y + hh + 6, ww + 20, 6);    // mullion + sill
        if (R() < 0.35) { g.fillStyle = R() < 0.5 ? '#C94F4F' : '#4F7FC9'; g.fillRect(x, y, ww * 0.25, hh); g.fillRect(x + ww * 0.75, y, ww * 0.25, hh); }   // curtains
        if (R() < 0.25) { g.fillStyle = '#5A5F66'; g.fillRect(x - 14, y + hh + 10, ww + 28, 4); for (let k = 0; k < 7; k++) g.fillRect(x - 12 + k * (ww + 24) / 6, y + hh * 0.7, 3, hh * 0.32 + 10); }  // balcony rail
        if (R() < 0.15) { g.fillStyle = '#D9D9D9'; g.fillRect(x + ww * 0.6, y + hh + 14, ww * 0.35, fh * 0.12); }  // AC unit
        if (R() < 0.3) { g.fillStyle = '#4FA34A'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + 8 + k * ww / 4, y + hh + 2, 7, 0, 6.28); g.fill(); } } } }   // flower box
    // ground floor shop: awning, big window, door, sign
    const y0 = h - fh; g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y0, w, 8);
    g.fillStyle = '#2A2F38'; g.fillRect(w * 0.08, y0 + fh * 0.38, w * 0.56, fh * 0.55); g.fillStyle = '#9FD3F5'; g.fillRect(w * 0.1, y0 + fh * 0.4, w * 0.52, fh * 0.5);
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(w * 0.12, y0 + fh * 0.42, w * 0.1, fh * 0.46);
    g.fillStyle = '#5A3A26'; g.fillRect(w * 0.7, y0 + fh * 0.34, w * 0.2, fh * 0.66); g.fillStyle = '#F2C230'; g.beginPath(); g.arc(w * 0.86, y0 + fh * 0.68, 4, 0, 6.28); g.fill();
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#FFFFFF' : shop[1]; g.beginPath(); g.moveTo(w * 0.06 + k * w * 0.075, y0 + fh * 0.2); g.lineTo(w * 0.06 + (k + 1) * w * 0.075, y0 + fh * 0.2); g.lineTo(w * 0.06 + (k + 1) * w * 0.075, y0 + fh * 0.34); g.lineTo(w * 0.06 + k * w * 0.075, y0 + fh * 0.34); g.fill(); }
    g.fillStyle = shop[1]; g.fillRect(w * 0.1, y0 + fh * 0.03, w * 0.55, fh * 0.15); g.fillStyle = '#FFFFFF'; g.font = `900 ${fh * 0.11}px Poppins`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(shop[0], w * 0.375, y0 + fh * 0.105);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, w, 10);   // parapet shadow
  });
}

export function cityDetails(scene) {
  // replace the plain road/sidewalk/building materials
  scene.traverse((o) => { if (!o.isMesh || !o.geometry.parameters) return; const p = o.geometry.parameters;
    if (p.width === 200 && p.depth === 7) o.material = asphaltMat(40, 1.4);
    if (p.width === 200 && p.depth === 1.6) o.material = concreteMat(100, 1, '#BDB9B0', 1); });
  const bld = []; scene.traverse((o) => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 3.6 && o.position.z === -6.8) bld.push(o); });
  const winBoxes = []; scene.traverse((o) => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 0.55 && o.geometry.parameters.height === 0.7) winBoxes.push(o); }); winBoxes.forEach((b) => b.parent.remove(b));
  bld.forEach((b, i) => { const h = b.geometry.parameters.height, floors = Math.max(3, Math.round(h / 1.3)), wall = b.material.color.getStyle();
    const front = new THREE.MeshStandardMaterial({ map: facadeTex(wall, floors, 3, SHOPS[i % SHOPS.length], i), roughness: 0.8 }), side = new THREE.MeshStandardMaterial({ color: b.material.color.clone().multiplyScalar(0.88), roughness: 0.85 });
    b.material = [side, side, side, side, front, side];
    const roof = box(3.7, 0.25, 3.1, mat('#D6D2C8'), b.position.x, h + 0.12, b.position.z, scene); if (i % 2 === 0) box(0.7, 0.5, 0.6, mat('#B8BEC6', { metalness: 0.5 }), b.position.x + 0.8, h + 0.5, b.position.z, scene);
    if (i % 3 === 1) { const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.8, 16), mat('#8A6A4A')); tank.position.set(b.position.x - 0.8, h + 0.65, b.position.z); scene.add(tank); }
    // awning in 3D over the shop
    const aw = box(2.2, 0.06, 0.7, mat(SHOPS[i % SHOPS.length][1], { roughness: 0.7 }), b.position.x - 0.45, 1.25, -5.0, scene); aw.rotation.x = 0.25; });
  // trees in planters, hydrants, benches, bins, traffic light, manholes, road arrows
  for (let i = -12; i < 14; i++) { const x = i * 4 + 2, tr = new THREE.Group(); box(0.9, 0.3, 0.9, mat('#8C8C8C'), 0, 0.33, 0, tr);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.6, 8), mat('#6B4A2E')); trunk.position.y = 1.2; tr.add(trunk);
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 - k * 0.06, 1), mat(['#3F9A3A', '#4FAE46', '#378A34'][k % 3], { roughness: 0.8, flatShading: true })); f.position.set((k % 2 - 0.5) * 0.35, 2.1 + k * 0.22, (k > 1 ? 0.2 : -0.2)); f.castShadow = true; tr.add(f); }
    tr.position.set(x, 0, -4.4); scene.add(tr);
    if (i % 3 === 0) { const hy = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.45, 12), mat('#D3121B', { clearcoat: 0.8 })); c.position.y = 0.4; hy.add(c); const tp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat('#D3121B')); tp.position.y = 0.63; hy.add(tp); hy.position.set(x + 1.6, 0, 3.6); scene.add(hy); }
    if (i % 4 === 1) { const be = new THREE.Group(); box(1.2, 0.06, 0.4, mat('#7A5434'), 0, 0.6, 0, be); box(1.2, 0.35, 0.05, mat('#7A5434'), 0, 0.85, -0.18, be); for (const s of [-0.5, 0.5]) box(0.05, 0.45, 0.35, mat('#333'), s, 0.4, 0, be); be.position.set(x + 1.2, 0, -3.9); scene.add(be); }
    if (i % 4 === 3) { const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.7, 14), mat('#2F6F4A')); bin.position.set(x + 1.4, 0.53, 3.9); bin.castShadow = true; scene.add(bin); }
    if (i % 2 === 0) { const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.015, 24), mat('#4A4C50', { metalness: 0.6, roughness: 0.5 })); mh.position.set(x + 0.5, 0.008, -1.6); scene.add(mh); } }
  const tl = new THREE.Group(); box(0.1, 3.4, 0.1, mat('#3A3D44', { metalness: 0.6 }), 0, 1.7, 0, tl); const head = box(0.35, 0.95, 0.3, mat('#2A2D33'), 0, 3.2, 0.12, tl);
  ['#FF3A2A', '#F2C230', '#3FD06A'].forEach((c, i) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: i === 0 ? c : new THREE.Color(c).multiplyScalar(0.25) })); l.position.set(0, 3.5 - i * 0.29, 0.28); tl.add(l); });
  tl.position.set(5.4, 0.18, 3.6); scene.add(tl);
  const arrowM = new THREE.MeshBasicMaterial({ color: '#E9E6DC' }); for (const x of [-6, 18]) { const s = new THREE.Shape(); s.moveTo(0, -0.12); s.lineTo(0.9, -0.12); s.lineTo(0.9, -0.3); s.lineTo(1.4, 0); s.lineTo(0.9, 0.3); s.lineTo(0.9, 0.12); s.lineTo(0, 0.12); const a = new THREE.Mesh(new THREE.ShapeGeometry(s), arrowM); a.rotation.x = -Math.PI / 2; a.position.set(x, 0.012, -1.7); scene.add(a); }
  // background towers above the row for depth
  for (let i = -8; i < 9; i++) { const h = 10 + (i * 53 % 7); const t = box(5, h, 4, mat(['#B9C7D8', '#C8D2DE', '#A9B9CC'][(i + 9) % 3], { roughness: 0.6 }), i * 7, h / 2, -16, scene); }
}

export function ridge(color, z, H, xs, seedN, snow = true) {
  // a jagged mountain ridge strip with optional snow caps
  seed = 300 + seedN; const n = 120, W = 1400, pos = [], idx = [], cpos = [];
  for (let i = 0; i <= n; i++) { const x = -W / 2 + W * i / n, u = i / n * xs; const y = H * (0.45 + 0.35 * Math.abs(Math.sin(u * 1.3 + seedN)) + 0.2 * Math.abs(Math.sin(u * 3.9 + seedN * 2)) + 0.08 * R()); pos.push(x, -2, 0, x, y, 0); cpos.push(x, y); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const g = new THREE.Group(); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, fog: true })); g.add(m);
  if (snow) { const sp = [], si = []; let k = 0; for (let i = 1; i < n; i++) { const [x, y] = [cpos[i * 2], cpos[i * 2 + 1]]; if (y > H * 0.82) { sp.push(x - 2.2, y - H * 0.1, 0.05, x, y + 0.02, 0.05, x + 2.2, y - H * 0.1, 0.05); si.push(k, k + 1, k + 2); k += 3; } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si); g.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: '#F6F8FF', fog: true, side: THREE.DoubleSide }))); }
  g.position.z = z; return g;
}

export function highwayDetails(scene, signText = 'DUCK CITY') {
  scene.traverse((o) => { if (!o.isMesh || !o.geometry.parameters) return; const p = o.geometry.parameters;
    if (p.width === 9 && p.depth === 400) o.material = asphaltMat(2, 90, '#36393F');
    if (p.width === 400 && p.depth === 400) o.material = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#D6B37A'; g.fillRect(0, 0, w, h); speckle(g, w, h, 50000, ['#C9A56C', '#E0C08A', '#B8955E', '#D9BC86'], 3);
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(150,110,60,0.25)'; g.beginPath(); g.ellipse(R() * w, R() * h, 20 + R() * 60, 8 + R() * 20, R() * 3, 0, 6.28); g.fill(); } }, 40, 40), roughness: 1 });
    if (o.geometry.type === 'ConeGeometry' && o.geometry.parameters.radialSegments === 6) o.visible = false; });   // the old cone mountains
  scene.fog = new THREE.Fog('#EAD7B8', 200, 900);
  scene.add(ridge('#A3B0CE', -560, 160, 9, 1)); scene.add(ridge('#B59A8C', -470, 110, 12, 2)); scene.add(ridge('#C79470', -380, 70, 16, 3, false));
  // rumble strips + edge lines
  for (const x of [-4.1, 4.1]) box(0.18, 0.012, 400, new THREE.MeshBasicMaterial({ color: '#F2C230' }), x, 0.02, 0, scene);
  // cacti, rocks, telephone poles with wires, an overhead sign gantry, clouds
  const cactM = mat('#4C8A3A', { roughness: 0.7 }), rockM = mat('#9A7A5A', { roughness: 0.95, flatShading: true });
  seed = 900;
  for (let i = 0; i < 70; i++) { const side = R() < 0.5 ? -1 : 1, x = side * (7 + R() * 30), z = 40 - R() * 240;
    if (R() < 0.5) { const c = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.6, 4, 10), cactM); tr.position.y = 1.0; c.add(tr);
      for (const s of [-1, 1]) if (R() < 0.8) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.5, 4, 8), cactM); a.position.set(s * 0.38, 1.0 + R() * 0.5, 0); c.add(a); const j = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.22, 4, 8), cactM); j.rotation.z = Math.PI / 2; j.position.set(s * 0.24, 0.75 + R() * 0.3, 0); c.add(j); }
      c.position.set(x, 0, z); c.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(c); }
    else { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + R() * 1.2, 0), rockM); r.position.set(x, 0.2, z); r.rotation.set(R() * 3, R() * 3, 0); r.scale.y = 0.6; r.castShadow = true; scene.add(r); } }
  const poleM = mat('#6B4A2E'), wireM = new THREE.LineBasicMaterial({ color: '#222' }); const tops = [];
  for (let i = 0; i < 40; i++) { const z = 30 - i * 9, p = new THREE.Group(); box(0.18, 6, 0.18, poleM, 0, 3, 0, p); box(1.4, 0.1, 0.12, poleM, 0, 5.6, 0, p); p.position.set(7.5, 0, z); scene.add(p); tops.push(V3(7.5, 5.6, z)); }
  for (const dx of [-0.6, 0.6]) { const pts = []; for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k <= 8; k++) { const a = tops[i], b = tops[i + 1], u = k / 8; pts.push(V3(a.x + dx, a.y - 0.5 * Math.sin(u * Math.PI), a.z + (b.z - a.z) * u)); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM)); }
  for (const z of [-30, -95]) { const gt = new THREE.Group(); const gm = mat('#B8BEC6', { metalness: 0.7, roughness: 0.35 }); for (const x of [-5, 5]) box(0.25, 6.2, 0.25, gm, x, 3.1, 0, gt); box(10.4, 0.25, 0.25, gm, 0, 6.1, 0, gt);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 0.1), [mat('#1E7A3E'), mat('#1E7A3E'), mat('#1E7A3E'), mat('#1E7A3E'), new THREE.MeshStandardMaterial({ map: canvasTex(512, 196, (g, w, h) => { g.fillStyle = '#1E7A3E'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#fff'; g.font = '900 64px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(z === -30 ? signText + '  ↑' : 'EXIT 7  →', w / 2, h / 2); }) }), mat('#1E7A3E')]);
    sign.position.set(-1.5, 5.2, 0.15); gt.add(sign); gt.position.set(0, 0, z); scene.add(gt); }
  for (let i = 0; i < 10; i++) { const cl = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, emissive: '#FFFFFF', emissiveIntensity: 0.25 })); b.scale.set(3 + k % 2, 1.8, 2); b.position.set(k * 3, Math.sin(k) * 0.6, 0); cl.add(b); }
    cl.position.set(-80 + i * 18, 34 + (i % 3) * 6, -180 - (i % 2) * 30); scene.add(cl); }
}

export function garageDetails(scene) {
  scene.traverse((o) => { if (!o.isMesh || !o.geometry.parameters) return; const p = o.geometry.parameters;
    if (p.width === 12 && p.depth === 8) o.material = concreteMat(3, 2, '#8D9096', 0);
    if ((p.width === 12 && p.height === 4) || (p.width === 0.1 && p.depth === 8)) o.material = new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#CFC7B8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.08)'], 2);
      g.fillStyle = '#8A3A2A'; g.fillRect(0, h * 0.72, w, h * 0.04); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, h * 0.76, w, h * 0.24); }, 2, 1), roughness: 0.9 }); });
  // shelves with paint cans + boxes, a poster, a hanging lamp cord, a broom, oil stain, a spare wheel on the wall
  const sh = new THREE.Group(); const wood = mat('#8A6440'); for (let k = 0; k < 3; k++) { box(1.8, 0.05, 0.4, wood, 0, 0.6 + k * 0.7, 0, sh); for (let c = 0; c < 5; c++) { const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 14), mat(['#D3121B', '#2F6FC9', '#F2C230', '#3FBF7A', '#EEEEEE'][(c + k) % 5], { clearcoat: 0.6 })); can.position.set(-0.7 + c * 0.32, 0.73 + k * 0.7, 0); can.castShadow = true; sh.add(can); } }
  for (const x of [-0.88, 0.88]) box(0.05, 2.2, 0.4, wood, x, 1.1, 0, sh); sh.position.set(0.9, 0, -1.95); scene.add(sh);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), new THREE.MeshStandardMaterial({ map: canvasTex(256, 352, (g, w, h) => { g.fillStyle = '#1B2A4A'; g.fillRect(0, 0, w, h); g.fillStyle = '#F2C230'; g.beginPath(); g.arc(w / 2, h * 0.4, 70, 0, 6.28); g.fill(); g.fillStyle = '#D3121B'; g.fillRect(30, h * 0.72, w - 60, 40); g.fillStyle = '#fff'; g.font = '900 30px Poppins'; g.textAlign = 'center'; g.fillText('SPEED', w / 2, h * 0.72 + 30); g.font = '700 18px Poppins'; g.fillText('MOTOR CLUB', w / 2, h * 0.9); }) }));
  poster.position.set(-3.54, 2.0, 0.2); poster.rotation.y = Math.PI / 2; scene.add(poster);
  const wheel = tyre(0.3); wheel.position.set(-3.5, 2.0, 1.6); wheel.rotation.y = Math.PI / 2; scene.add(wheel);
  const cord = box(0.015, 0.7, 0.015, mat('#222'), 0, 3.65, 0.5, scene); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 20, 1, true), mat('#2F6F4A', { side: THREE.DoubleSide })); shade.position.set(0, 3.35, 0.5); scene.add(shade);
  const broom = new THREE.Group(); box(0.03, 1.4, 0.03, mat('#B98E5F'), 0, 0.85, 0, broom); box(0.35, 0.15, 0.08, mat('#C9302C'), 0, 0.1, 0, broom); broom.position.set(-3.3, 0, -1.6); broom.rotation.z = 0.15; scene.add(broom);
  const stain = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: '#1A1A1A', transparent: true, opacity: 0.35 })); stain.rotation.x = -Math.PI / 2; stain.position.set(1.4, 0.004, 0.8); scene.add(stain);
}

export function frontDetails(scene) {
  // driveway → textured asphalt street, grass gets colour variation, a row of houses, trees, picket fence, parked car, lamp posts, clouds
  scene.traverse((o) => { if (!o.isMesh || !o.geometry.parameters) return; const p = o.geometry.parameters;
    if (p.width === 3.2 && p.depth === 30) o.material = asphaltMat(1, 8, '#45484F');
    if (p.width === 60 && p.depth === 60) o.material = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#62B241'; g.fillRect(0, 0, w, h); speckle(g, w, h, 60000, ['#57A238', '#6FC24A', '#4E9632', '#7ACB55'], 3); }, 12, 12), roughness: 1 }); });
  seed = 1234;
  const houseCols = ['#F7C6D0', '#BDE7E2', '#FFE6A7', '#C9D7FF', '#FFD1B8', '#D8F0C2'];
  for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, z = 4 + Math.floor(i / 2) * 7, h = new THREE.Group();
    const fl = 2; const front = new THREE.MeshStandardMaterial({ map: facadeTex(houseCols[i % 6], 3, 2, ['', '#ffffff'], i + 40), roughness: 0.8 }), sideM = mat(houseCols[i % 6]);
    const b = new THREE.Mesh(new THREE.BoxGeometry(4, 3.4, 3.6), [front, sideM, sideM, sideM, sideM, sideM]); b.position.y = 1.7; b.castShadow = b.receiveShadow = true; h.add(b);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.1, 1.2, 4, 1), mat(['#B5523B', '#5A6E8A', '#7A5A3A'][i % 3])); roof.rotation.y = Math.PI / 4; roof.position.y = 4.0; roof.scale.set(1, 1, 0.9); h.add(roof);
    h.position.set(side * 7.5, 0, z); h.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(h);
    for (let k = 0; k < 14; k++) box(0.08, 0.6, 0.04, mat('#FFFFFF'), side * 4.2, 0.3, z - 3 + k * 0.42, scene);
    box(0.04, 0.06, 5.8, mat('#FFFFFF'), side * 4.2, 0.45, z, scene);
    const tr = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.8, 8), mat('#6B4A2E')); trunk.position.y = 0.9; tr.add(trunk);
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 - k * 0.08, 1), mat(['#3F9A3A', '#4FAE46', '#378A34'][k % 3], { flatShading: true })); f.position.set((k % 2 - 0.5) * 0.5, 1.9 + k * 0.3, (k > 1 ? 0.25 : -0.25)); f.castShadow = true; tr.add(f); }
    tr.position.set(side * 5.6, 0, z + 2.5); scene.add(tr);
    const lp = new THREE.Group(); box(0.08, 3, 0.08, mat('#444A52', { metalness: 0.6 }), 0, 1.5, 0, lp); box(0.5, 0.06, 0.1, mat('#444A52'), -side * 0.22, 3, 0, lp); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFF4D0' })); bulb.position.set(-side * 0.44, 2.92, 0); lp.add(bulb); lp.position.set(side * 2.0, 0, z - 1); scene.add(lp); }
  for (const z of [-0.5, 0.0]) { }
  const car = new THREE.Group(); box(1.8, 0.55, 3.6, mat('#2F6FC9', { roughness: 0.2, clearcoat: 1 }), 0, 0.5, 0, car); box(1.6, 0.5, 1.9, mat('#16202C', { roughness: 0.05 }), 0, 0.98, -0.2, car);
  for (const [x, z] of [[0.85, 1.2], [-0.85, 1.2], [0.85, -1.2], [-0.85, -1.2]]) { const w = tyre(0.3); w.rotation.y = Math.PI / 2; w.position.set(x, 0.3, z); car.add(w); } car.position.set(-2.6, 0, 9); scene.add(car);
  for (let i = 0; i < 8; i++) { const cl = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, emissive: '#FFFFFF', emissiveIntensity: 0.25 })); b.scale.set(2.2, 1.3, 1.5); b.position.set(k * 2.1, Math.sin(k) * 0.5, 0); cl.add(b); }
    cl.position.set(-30 + i * 9, 14 + (i % 3) * 4, 30 + (i % 2) * 10); scene.add(cl); }
}

export function pond(E, gradTex) {
  const scene = new THREE.Scene(); scene.background = gradTex([[0, '#2F86F0'], [0.55, '#6DBDF7'], [1, '#C9E8FA']]); scene.environment = E.envMap; scene.environmentIntensity = 0.45;
  const g = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshStandardMaterial({ map: canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#62B241'; c.fillRect(0, 0, w, h); speckle(c, w, h, 60000, ['#57A238', '#6FC24A', '#4E9632', '#7ACB55'], 3); }, 16, 16), roughness: 1 }));
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  const shore = new THREE.Mesh(new THREE.CircleGeometry(3.6, 64), mat('#C9B48A', { roughness: 1 })); shore.rotation.x = -Math.PI / 2; shore.position.set(0.6, 0.006, -3.4); shore.receiveShadow = true; scene.add(shore);
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64), new THREE.MeshPhysicalMaterial({ color: '#2F8FC9', roughness: 0.05, metalness: 0.1, clearcoat: 1, transmission: 0, envMapIntensity: 1.2 })); water.rotation.x = -Math.PI / 2; water.position.set(0.6, 0.012, -3.4); scene.add(water);
  seed = 77; for (let i = 0; i < 7; i++) { const lp = new THREE.Mesh(new THREE.CircleGeometry(0.22 + R() * 0.12, 20, 0.3, 5.8), mat('#3FA04A', { roughness: 0.5 })); lp.rotation.x = -Math.PI / 2; lp.position.set(0.6 + (R() - 0.5) * 4.0, 0.018, -3.4 + (R() - 0.5) * 3.0); scene.add(lp);
    if (i % 3 === 0) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat('#FF8AB5')); fl.position.copy(lp.position).add(V3(0.05, 0.04, 0)); scene.add(fl); } }
  for (let i = 0; i < 22; i++) { const a = -0.6 + i * 0.12 + R() * 0.05, r = 3.3 + R() * 0.4; const reed = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.9 + R() * 0.5, 6), mat('#4E8A34')); st.position.y = st.geometry.parameters.height / 2; reed.add(st);
    if (i % 2 === 0) { const cat = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), mat('#7A4A2A')); cat.position.y = st.geometry.parameters.height + 0.02; reed.add(cat); } reed.position.set(0.6 + Math.sin(a) * r, 0, -3.4 - Math.cos(a) * r); reed.rotation.z = (R() - 0.5) * 0.2; scene.add(reed); }
  const rockM = mat('#9A9890', { roughness: 0.9, flatShading: true }); for (let i = 0; i < 12; i++) { const a = R() * 6.28; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + R() * 0.18, 0), rockM); r.position.set(0.6 + Math.cos(a) * 3.35, 0.05, -3.4 + Math.sin(a) * 3.35); r.castShadow = true; scene.add(r); }
  for (const [x, z, s] of [[-4, -7, 1.3], [4.5, -8, 1.5], [-6.5, -3, 1.1], [6.5, -4, 1.2]]) { const tr = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 8), mat('#6B4A2E')); trunk.position.y = 1.1; tr.add(trunk);
    for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 - k * 0.1, 1), mat(['#3F9A3A', '#4FAE46', '#378A34'][k % 3], { flatShading: true })); f.position.set((k % 2 - 0.5) * 0.7, 2.4 + k * 0.35, (k > 2 ? 0.3 : -0.3)); f.castShadow = true; tr.add(f); } tr.position.set(x, 0, z); tr.scale.setScalar(s); scene.add(tr); }
  for (let i = 0; i < 6; i++) { const cl = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, emissive: '#FFFFFF', emissiveIntensity: 0.25 })); b.scale.set(2.2, 1.3, 1.5); b.position.set(k * 2.1, Math.sin(k) * 0.5, 0); cl.add(b); } cl.position.set(-20 + i * 8, 12 + (i % 3) * 3, -30); scene.add(cl); }
  scene.add(new THREE.HemisphereLight('#CFE8FF', '#4E7A30', 0.55)); const sun = new THREE.DirectionalLight('#FFF1D6', 2.9); sun.position.set(4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 }); sun.shadow.bias = -0.0004; scene.add(sun);
  return { scene };
}
export function makeClam() {
  const g = new THREE.Group(); const tex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#E8D7B5'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? '#B98E5F' : '#D6BA8C'; c.lineWidth = 6; c.beginPath(); c.arc(w / 2, h, 20 + i * 13, Math.PI, 2 * Math.PI); c.stroke(); } });
  const sm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }); const halves = [];
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), sm); h.scale.set(1.2, 0.45, 1); h.rotation.x = s < 0 ? Math.PI : 0; h.position.y = 0.01 * s; h.castShadow = true; g.add(h); halves.push(h); }
  const bits = []; for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.TetrahedronGeometry(0.025 + (i % 3) * 0.008, 0), sm); b.visible = false; g.add(b); bits.push(b); }
  return { group: g, halves, bits, sm };
}
