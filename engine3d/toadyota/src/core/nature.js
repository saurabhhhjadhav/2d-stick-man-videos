// Nature kit: every technique has one job (the lesson from the reference video: "give each keyword a job").
//  displacement mapping → breaks up rocks + cliffs           procedural texture  → wood grain on planks, bark on trunks
//  alpha mask           → leaf + fern shapes cut from cards   fractal tree        → branching trees with real canopies
//  soft shadows         → (engine) dappled light on the pier   planar reflection  → the lake mirrors the scene
//  flow-map distortion  → the lake surface drifts + ripples    particle system     → waterfall mist + spray, floating pollen
//  ambient occlusion    → (engine GTAO) cracks + contacts      volumetric light    → thin sun shafts through the trees
//  Poisson-disc scatter → ferns + rocks along the shore        texture splatting   → moss on stone, dirt paths in grass
//  turbulence texture   → waterfall breaks into strands        edge wear           → chipped plank edges, worn posts
//  subsurface scatter   → sunlight glows through leaves         global illumination → bounce light from grass + water
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise3 } from './sdf.js';
import { NOISE } from './surface.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const R = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const fbm = (x, y, z) => noise3(x, y, z) * 0.6 + noise3(x * 2.1 + 5, y * 2.1, z * 2.1) * 0.3 + noise3(x * 4.3, y * 4.3 + 9, z * 4.3) * 0.1;
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// shader helper: inject the shared noise + an object/world position varying
function inject(m, uniforms, frag, { world = false, cache = '' } = {}) {
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uniforms); m.userData.shader = sh;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNP; varying vec3 vNW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvNP = ${world ? '(modelMatrix * vec4(position, 1.0)).xyz' : 'position'}; vNW = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vNP; varying vec3 vNW;\n${Object.keys(uniforms).map((k) => `uniform ${uniforms[k].type} ${k};`).join('\n')}\n${NOISE}`);
    for (const [hook, code] of frag) sh.fragmentShader = sh.fragmentShader.replace(hook, hook + '\n' + code); };
  m.customProgramCacheKey = () => 'nat_' + cache; return m;
}
const BUMP = (h, amt) => `{ vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hh = (${h}) * ${amt};
  float dhx = dFdx(hh), dhy = dFdy(hh); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
  normal = normalize(abs(det) * normal - sign(det) * (dhx * r1 + dhy * r2)); }`;

// ── PROCEDURAL TEXTURE + EDGE WEAR: wood planks (grain along x; edges chipped lighter + rougher) ──
export function woodMat(half, { tone = '#8A5A34', seed = 0 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: tone, roughness: 0.75 });
  return inject(m, { uHalf: { type: 'vec3', value: new THREE.Vector3(...half) }, uSeed: { type: 'float', value: seed } }, [
    ['#include <color_fragment>', `vec3 wp = vNP + uSeed;
  float grain = sf_fbm(vec3(wp.x * 3.0, wp.y * 90.0, wp.z * 90.0)); float streak = sf_n(vec3(wp.x * 1.5, wp.y * 260.0, wp.z * 260.0));
  vec3 d = uHalf - abs(vNP); float e = d.x + d.y + d.z - max(d.x, max(d.y, d.z)) - min(d.x, min(d.y, d.z));
  float chip = sf_n(vNP * 260.0); float wear = 1.0 - smoothstep(0.0, 0.016, e - 0.008 * (chip - 0.5));
  diffuseColor.rgb *= mix(0.62, 1.18, grain) * mix(0.9, 1.05, streak);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.62, 0.44), wear * 0.75);   // worn raw wood at the edges
  float knot = smoothstep(0.82, 0.9, sf_n(wp * vec3(6.0, 30.0, 30.0))); diffuseColor.rgb *= 1.0 - knot * 0.45;
  float wpH = grain * 0.7 + streak * 0.3 - wear * 0.8;`],
    ['#include <roughnessmap_fragment>', 'roughnessFactor = mix(0.62, 0.95, wear + streak * 0.2);'],
    ['#include <normal_fragment_maps>', BUMP('wpH', '0.0025')],
  ], { cache: 'wood' });
}
// ── PROCEDURAL TEXTURE: bark (vertical fissures) ──
export function barkMat(tone = '#6A4A30') {
  return inject(new THREE.MeshPhysicalMaterial({ color: tone, roughness: 0.92 }), {}, [
    ['#include <color_fragment>', `float bk = sf_fbm(vec3(atan(vNP.x, vNP.z) * 3.0, vNP.y * 4.0, 0.0)); float fis = smoothstep(0.45, 0.75, sf_n(vec3(atan(vNP.x, vNP.z) * 6.0, vNP.y * 1.5, 1.0)));
  diffuseColor.rgb *= mix(1.15, 0.55, fis) * mix(0.85, 1.1, bk); float bH = 1.0 - fis;`],
    ['#include <normal_fragment_maps>', BUMP('bH', '0.006')],
  ], { cache: 'bark' });
}
// ── DISPLACEMENT MAPPING + TEXTURE SPLATTING: rocks/cliffs, moss splatted onto up-facing limestone ──
export function rockMat({ stone = '#9C9384', moss = '#4F7A2E', mossAmt = 0.55 } = {}) {
  return inject(new THREE.MeshPhysicalMaterial({ color: stone, roughness: 0.9 }), { uMoss: { type: 'vec3', value: new THREE.Color(moss) }, uAmt: { type: 'float', value: mossAmt } }, [
    ['#include <color_fragment>', `float rg = sf_fbm(vNP * 2.5), rf = sf_n(vNP * 18.0);
  float strata = 0.5 + 0.5 * sin(vNP.y * 9.0 + rg * 4.0);
  diffuseColor.rgb *= mix(0.82, 1.08, rg) * mix(0.95, 1.03, rf) * mix(0.93, 1.04, strata);
  float mossK = smoothstep(0.5, 0.75, vNW.y * 1.3 * uAmt + 0.35 * (sf_fbm(vNP * 1.3 + 4.0) - 0.5));
  float crack = smoothstep(0.035, 0.0, abs(sf_fbm(vNP * vec3(0.8, 2.5, 0.8)) - 0.5)); diffuseColor.rgb *= 1.0 - crack * 0.5;
  float fuzz = sf_n(vNP * 70.0); vec3 mossC = uMoss * mix(0.7, 1.2, fuzz);
  diffuseColor.rgb = mix(diffuseColor.rgb, mossC, mossK); float rH = rg * 0.6 + rf * 0.4 + mossK * fuzz * 0.6 - crack;`],
    ['#include <roughnessmap_fragment>', 'roughnessFactor = mix(0.82, 1.0, mossK);'],
    ['#include <normal_fragment_maps>', BUMP('rH', '0.01')],
  ], { world: true, cache: 'rock' });
}
export function rockGeo(r = 1, seed = 1, { detail = 5, flat = 0.35, rough = 0.28 } = {}) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const d = rough * fbm(n.x * 1.6 + seed, n.y * 1.6, n.z * 1.6) + 0.08 * fbm(n.x * 6 + seed, n.y * 6, n.z * 6) + 0.025 * noise3(n.x * 18, n.y * 18 + seed, n.z * 18);
    v.multiplyScalar(1 + d); if (v.y < -r * flat) v.y = -r * flat + (v.y + r * flat) * 0.15; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
/** a displaced cliff wall: a dense plane pushed out by layered noise (front faces +z) */
export function cliffGeo(w, h, seed = 3, depth = 1.2) {
  const g = new THREE.PlaneGeometry(w, h, 160, 120), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i);
    const ledge = Math.max(0, Math.sin(y * 2.2 + fbm(x * 0.3, y * 0.2, seed) * 3)) ** 4;
    p.setZ(i, depth * (fbm(x * 0.35 + seed, y * 0.35, 1) * 1.2 + 0.35 * fbm(x * 1.4, y * 1.4 + seed, 2) + 0.1 * noise3(x * 5, y * 5, seed)) + ledge * 0.9); }
  g.computeVertexNormals(); return g;
}
// ── ALPHA MASK + SUBSURFACE SCATTERING: leaf cards that glow when the sun is behind them ──
const leafTex = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#5E9E3A';
  g.beginPath(); g.moveTo(w / 2, h * 0.02); g.bezierCurveTo(w * 1.02, h * 0.3, w * 0.9, h * 0.75, w / 2, h * 0.98); g.bezierCurveTo(w * 0.1, h * 0.75, -w * 0.02, h * 0.3, w / 2, h * 0.02); g.fill();
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0.18)'); gr.addColorStop(0.5, 'rgba(255,255,200,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(220,240,160,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h * 0.04); g.lineTo(w / 2, h * 0.97); g.stroke(); g.lineWidth = 2;
  for (let i = 1; i < 9; i++) { const y = h * (0.1 + i * 0.095); g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.75, y - h * 0.04, w * 0.92, y - h * 0.09); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.25, y - h * 0.04, w * 0.08, y - h * 0.09); g.stroke(); } });
const fernTex = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#4C8A30'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke(); g.fillStyle = '#5FA03C';
  for (let i = 0; i < 22; i++) { const y = h * (0.97 - i * 0.043), L = w * 0.46 * Math.sin(Math.PI * (i + 1) / 24) + 6; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * L / 2, y - 6, L / 2, 7, s * -0.35, 0, Math.PI * 2); g.fill(); } } });
export function leafMat(tex = leafTex, tint = '#FFFFFF', sun = V3(1, 1.2, -0.6)) {
  const m = new THREE.MeshStandardMaterial({ map: tex, color: tint, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  return inject(m, { uSun: { type: 'vec3', value: sun.clone().normalize() } }, [
    ['#include <color_fragment>', 'float lvar = sf_n(vNP * 3.0 + 7.0); diffuseColor.rgb *= mix(0.75, 1.15, lvar);'],
    ['#include <lights_fragment_end>', `{ vec3 Lv = normalize((viewMatrix * vec4(uSun, 0.0)).xyz); vec3 Vv = normalize(vViewPosition);
    float back = pow(clamp(dot(Vv, -Lv), 0.0, 1.0), 2.0); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 1.15, 0.55) * (0.15 + 1.6 * back); }`],
  ], { world: true, cache: 'leaf' + tex.id });
}
// ── FRACTAL TREE: recursive branches, merged into 2 meshes (bark + leaves) ──
export function fractalTree(seed = 1, { height = 4, depth = 5, leafSize = 0.38, leafTint = '#FFFFFF', sun } = {}) {
  const bark = [], leaves = []; let k = seed * 17;
  const branch = (base, dir, len, rad, d) => {
    const end = base.clone().add(dir.clone().multiplyScalar(len)); const c = new THREE.CylinderGeometry(rad * 0.7, rad, len, 8, 1, true);
    c.translate(0, len / 2, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize())); c.translate(base.x, base.y, base.z); bark.push(c);
    if (d === 0 || len < 0.18) { for (let i = 0; i < 9; i++) { k++; const l = new THREE.PlaneGeometry(leafSize * 0.5, leafSize); l.translate(0, leafSize / 2, 0);
        l.rotateZ((R(k) - 0.5) * 2.4); l.rotateY(R(k + 1) * 6.28); l.rotateX((R(k + 2) - 0.5) * 1.6); l.translate(end.x + (R(k + 3) - 0.5) * 0.35, end.y + (R(k + 4) - 0.3) * 0.3, end.z + (R(k + 5) - 0.5) * 0.35); leaves.push(l); } return; }
    const n = d > 3 ? 2 : 3; for (let i = 0; i < n; i++) { k++; const ax = V3(R(k) - 0.5, 0, R(k + 1) - 0.5).normalize(); const nd = dir.clone().applyAxisAngle(ax, 0.35 + R(k + 2) * 0.45).applyAxisAngle(V3(0, 1, 0), (i / n) * 6.28 + R(k + 3));
      nd.y = Math.max(nd.y, 0.25); branch(end, nd.normalize(), len * (0.68 + R(k + 4) * 0.14), rad * 0.62, d - 1); } };
  branch(V3(0, 0, 0), V3(0, 1, 0), height * 0.36, height * 0.06, depth);
  const g = new THREE.Group(); const bm = new THREE.Mesh(mergeGeometries(bark), barkMat()); bm.castShadow = bm.receiveShadow = true; g.add(bm);
  const lm = new THREE.Mesh(mergeGeometries(leaves), leafMat(leafTex, leafTint, sun)); lm.castShadow = true; lm.receiveShadow = true; lm.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.5 }); g.add(lm); return g;
}
export function fern(seed = 1, size = 0.7, sun) {
  const fr = []; for (let i = 0; i < 9; i++) { const pl = new THREE.PlaneGeometry(size * 0.35, size, 1, 8), p = pl.attributes.position;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j) + size / 2; p.setY(j, y); p.setZ(j, -0.35 * (y / size) ** 2 * size); }
    pl.rotateX(-0.35 - R(seed * 9 + i) * 0.4); pl.rotateY((i / 9) * 6.28 + R(seed + i) * 0.4); fr.push(pl); }
  const m = new THREE.Mesh(mergeGeometries(fr), leafMat(fernTex, '#E8FFD8', sun)); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: fernTex, alphaTest: 0.5 }); return m;
}
// ── POISSON-DISC SAMPLING (Bridson): natural, non-overlapping scatter ──
export function poisson(w, h, r, seed = 1, keep = () => true, tries = 20) {
  const cell = r / Math.SQRT2, gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), grid = new Array(gw * gh).fill(-1), pts = [], act = []; let k = seed * 101;
  const add = (x, y) => { pts.push([x, y]); act.push(pts.length - 1); grid[Math.floor(y / cell) * gw + Math.floor(x / cell)] = pts.length - 1; };
  add(w * R(k++), h * R(k++));
  while (act.length) { const ai = Math.floor(R(k++) * act.length), [px, py] = pts[act[ai]]; let found = false;
    for (let t = 0; t < tries; t++) { const a = R(k++) * 6.283, d = r * (1 + R(k++)), x = px + Math.cos(a) * d, y = py + Math.sin(a) * d; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const gx = Math.floor(x / cell), gy = Math.floor(y / cell); let ok = true;
      for (let yy = Math.max(0, gy - 2); yy <= Math.min(gh - 1, gy + 2) && ok; yy++) for (let xx = Math.max(0, gx - 2); xx <= Math.min(gw - 1, gx + 2); xx++) { const j = grid[yy * gw + xx]; if (j >= 0 && Math.hypot(pts[j][0] - x, pts[j][1] - y) < r) { ok = false; break; } }
      if (ok) { add(x, y); found = true; break; } }
    if (!found) act.splice(ai, 1); }
  return pts.filter(([x, y]) => keep(x, y));
}
// ── PLANAR REFLECTION + FLOW-MAP DISTORTION: lake surface ──
export function lakeWater(w, h, { tint = '#2E8C86', deep = '#164E5A', flow = [0.05, 0.02] } = {}) {
  const shader = { name: 'LakeWater', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uTint: { value: new THREE.Color(tint) }, uDeep: { value: new THREE.Color(deep) }, uFlow: { value: new THREE.Vector2(...flow) } },
    vertexShader: Reflector.ReflectorShader.vertexShader.replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec3 vW;').replace('vUv = textureMatrix', 'vW = (modelMatrix * vec4(position, 1.0)).xyz; vUv = textureMatrix'),
    fragmentShader: /* glsl */`uniform vec3 color; uniform sampler2D tDiffuse; uniform float uTime; uniform vec3 uTint, uDeep; uniform vec2 uFlow; varying vec4 vUv; varying vec3 vW;
${NOISE}
      void main() {
        vec2 p = vW.xz; vec2 fl = uFlow * uTime;
        // flow map: two noise layers drift along the flow and cross-fade, so ripples move without stretching
        float ph = fract(uTime * 0.25), w1 = abs(ph * 2.0 - 1.0);
        vec2 n1 = vec2(sf_fbm(vec3(p * 2.2 - fl * (ph), 1.0)), sf_fbm(vec3(p * 2.2 - fl * ph + 7.0, 2.0))) - 0.5;
        vec2 n2 = vec2(sf_fbm(vec3(p * 2.2 - fl * (fract(ph + 0.5)) + 3.0, 1.0)), sf_fbm(vec3(p * 2.2 - fl * fract(ph + 0.5) + 9.0, 2.0))) - 0.5;
        vec2 dist = mix(n1, n2, w1) * 0.045 + vec2(sin(p.y * 14.0 + uTime * 2.0), cos(p.x * 11.0 + uTime * 1.7)) * 0.004;
        vec4 uv = vUv; uv.xy += dist * uv.w;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        float fres = 0.35 + 0.5 * smoothstep(0.0, 1.0, sf_n(vec3(p * 0.4, 3.0)));
        vec3 body = mix(uDeep, uTint, 0.5 + 0.5 * sf_fbm(vec3(p * 0.3, 5.0)));
        float spark = smoothstep(0.74, 0.8, sf_n(vec3(p * 9.0 + dist * 40.0, uTime * 0.5)));
        gl_FragColor = vec4(mix(body, refl, fres) + spark * 0.18, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` };
  const water = new Reflector(new THREE.PlaneGeometry(w, h), { shader, textureWidth: 1024, textureHeight: 1024, clipBias: 0.003 }); water.rotation.x = -Math.PI / 2;
  water.setTime = (t) => (water.material.uniforms.uTime.value = t); return water;
}
// ── TURBULENCE TEXTURE + PARTICLE SYSTEM: waterfall strands + mist + spray ──
export function waterfall(w, h, dot) {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv;\n${NOISE}\n void main(){ vec2 uv = vUv; float warp = sf_fbm(vec3(uv * vec2(4.0, 2.0), uTime * 0.6)) - 0.5; uv.x += warp * 0.08;
      float s1 = sf_fbm(vec3(uv.x * 26.0, uv.y * 1.6 + uTime * 2.2, 1.0)), s2 = sf_fbm(vec3(uv.x * 55.0, uv.y * 3.0 + uTime * 3.1, 4.0));
      float strands = smoothstep(0.42, 0.72, s1 * 0.65 + s2 * 0.45); float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
      float foam = smoothstep(0.25, 0.0, vUv.y) * 0.6; vec3 c = mix(vec3(0.55, 0.82, 0.86), vec3(0.97, 1.0, 1.0), strands + foam);
      gl_FragColor = vec4(c, edge * smoothstep(1.0, 0.9, vUv.y) * (0.25 + 0.75 * clamp(strands + foam, 0.0, 1.0))); }` });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 1), mat); sheet.position.y = h / 2; g.add(sheet);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.94), new THREE.MeshBasicMaterial({ color: '#2E6E78' })); back.position.set(0, h * 0.47, -0.05); g.add(back);
  const mk = (n, size, color, op) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: op, depthWrite: false }));
    p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.frustumCulled = false; g.add(p); return p; };
  const mist = mk(220, 0.6, '#F2FBFF', 0.18), spray = mk(260, 0.07, '#FFFFFF', 0.85);
  return { group: g, update(t) { mat.uniforms.uTime.value = t;
    const a = mist.geometry.attributes.position.array; for (let i = 0; i < 220; i++) { const life = (t * 0.22 + R(i)) % 1; a[i * 3] = (R(i + 3) - 0.5) * w * (1 + life * 2.5); a[i * 3 + 1] = 0.05 + life * 0.9 + R(i + 5) * 0.15; a[i * 3 + 2] = 0.2 + life * 1.4 * R(i + 7); } mist.geometry.attributes.position.needsUpdate = true;
    const b = spray.geometry.attributes.position.array; for (let i = 0; i < 260; i++) { const life = (t * 0.9 + R(i + 11)) % 1, an = R(i + 13) * 3.14, v = 1.2 + R(i + 17) * 1.5; b[i * 3] = (R(i + 19) - 0.5) * w + Math.cos(an) * v * life; b[i * 3 + 1] = 0.05 + Math.sin(an) * v * life * 0.9 - 2.2 * life * life; b[i * 3 + 2] = 0.15 + Math.abs(Math.sin(an * 2)) * v * life * 0.6; } spray.geometry.attributes.position.needsUpdate = true; } };
}
// ── VOLUMETRIC LIGHT (fake, subtle): additive light shafts along the sun direction ──
export function sunShafts(n = 5, { len = 14, color = '#FFF2C8', strength = 0.07, seed = 2 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(color) }, uS: { value: strength } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uC; uniform float uS; varying vec2 vUv; void main(){ float a = sin(vUv.x * 3.14159) * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.6, vUv.y); gl_FragColor = vec4(uC * a * uS, 1.0); }' });
  for (let i = 0; i < n; i++) { const w = 0.5 + R(seed + i) * 0.9, s = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat); s.position.set((i - n / 2) * 1.3 + R(seed + i * 3) * 0.8, 0, (R(seed + i * 5) - 0.5) * 2); s.rotation.y = R(seed + i * 7) * 0.6; g.add(s); }
  return g;
}
// ── GLOBAL ILLUMINATION (approximated): sky/ground bounce + coloured bounce from water and grass ──
export function bounceLights(scene, { sky = '#DDEFFF', ground = '#5E8A3A', water = '#3FA7A0', sunCol = '#FFE6B8', sunPos = [6, 9, -4], box = 9 } = {}) {
  scene.add(new THREE.HemisphereLight(sky, ground, 0.75));
  const sun = new THREE.DirectionalLight(sunCol, 3.0); sun.position.set(...sunPos); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 0.5, far: 60 }); scene.add(sun, sun.target);
  const up1 = new THREE.DirectionalLight(water, 0.35); up1.position.set(-2, -3, 4); scene.add(up1);          // light bouncing up off the lake
  const up2 = new THREE.DirectionalLight(ground, 0.25); up2.position.set(3, -2, -2); scene.add(up2);          // green bounce from the grass
  return sun;
}
// ── TEXTURE SPLATTING on the ground: grass / dirt path / moss, blended by noise + a path mask ──
export function groundMat({ path = (x, z) => 0 } = {}) {
  return inject(new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.95 }), {}, [
    ['#include <color_fragment>', `vec2 q = vNP.xz; float gN = sf_fbm(vec3(q * 1.4, 0.0)), fine = sf_n(vec3(q * 40.0, 1.0)), blades = sf_n(vec3(q.x * 90.0, q.y * 30.0, 2.0));
  vec3 grass = mix(vec3(0.28, 0.5, 0.17), vec3(0.45, 0.66, 0.24), gN) * mix(0.8, 1.15, blades);
  vec3 dirt = mix(vec3(0.42, 0.32, 0.22), vec3(0.55, 0.44, 0.31), fine);
  float pathK = smoothstep(0.55, 0.75, sf_fbm(vec3(q * 0.35, 9.0)) + 0.3 * exp(-pow(q.x - 0.6 * sin(q.y * 0.3), 2.0) * 1.5) - 0.2);
  float mossK = smoothstep(0.6, 0.8, sf_fbm(vec3(q * 0.9, 4.0)));
  diffuseColor.rgb = mix(mix(grass, vec3(0.22, 0.4, 0.15), mossK * 0.6), dirt, pathK); float gH = mix(blades, fine, pathK);`],
    ['#include <normal_fragment_maps>', BUMP('gH', '0.004')],
  ], { world: true, cache: 'ground' });
}
