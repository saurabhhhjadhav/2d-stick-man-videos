// Procedural surface shading for MeshPhysicalMaterial (no UVs needed): everything is computed per pixel from the
// object-space position, so the pattern sticks to the character while it moves.
//   • procedural texture  — colour grain/mottling (fbm noise, or a woven/felt/stone pattern)
//   • normal map          — micro bump from the same height field (screen-space derivative bump, Mikkelsen)
//   • roughness map       — roughness varies with the pattern (fibres rougher, pores shinier, etc.)
//   • subsurface scatter  — cheap translucency: wrapped diffuse + light bleeding at grazing angles in `sss` colour
// Use: surface(material, { kind: 'felt' | 'cloth' | 'rubber' | 'stone' | 'skin', scale, bump, rough: [min, max], grain, sss, sssK })
import * as THREE from 'three';

export const NOISE = /* glsl */ `
float sf_h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sf_n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sf_h(i), sf_h(i + vec3(1,0,0)), f.x), mix(sf_h(i + vec3(0,1,0)), sf_h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(sf_h(i + vec3(0,0,1)), sf_h(i + vec3(1,0,1)), f.x), mix(sf_h(i + vec3(0,1,1)), sf_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float sf_fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * sf_n(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
// height field per material kind (0..1)
float sf_height(vec3 p, int kind){
  if (kind == 0) { // felt: dense fine fibres
    return 0.6 * sf_fbm(p * 1.0) + 0.4 * sf_n(p * 3.1 + vec3(0.0, p.x * 2.0, 0.0)); }
  if (kind == 1) { // cloth: plain weave + soft noise
    float w = 0.5 + 0.25 * sin(p.x * 6.2832) + 0.25 * sin(p.y * 6.2832); return mix(w, sf_fbm(p * 0.3), 0.35); }
  if (kind == 2) { // rubber: tiny pores
    return 1.0 - smoothstep(0.62, 0.78, sf_n(p * 1.3)) * 0.8 - 0.2 * sf_fbm(p * 0.25); }
  if (kind == 3) { // stone: grain + pits
    return 0.7 * sf_fbm(p * 0.5) + 0.3 * (1.0 - smoothstep(0.7, 0.85, sf_n(p * 1.7))); }
  return 0.75 * sf_fbm(p * 0.6) + 0.25 * sf_n(p * 2.2);  // skin: soft pores
}`;
const KINDS = { felt: 0, cloth: 1, rubber: 2, stone: 3, skin: 4 };

export function surface(m, { kind = 'skin', scale = 120, bump = 0.6, rough = null, grain = 0.12, sss = null, sssK = 0.35 } = {}) {
  const k = KINDS[kind] ?? 4, r0 = rough ? rough[0] : m.roughness, r1 = rough ? rough[1] : m.roughness;
  const sc = new THREE.Color(sss || '#000000');
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { sfScale: { value: scale }, sfBump: { value: bump }, sfR: { value: new THREE.Vector2(r0, r1) }, sfGrain: { value: grain }, sfSss: { value: sc }, sfSssK: { value: sss ? sssK : 0 } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSfPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSfPos = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSfPos;\nuniform float sfScale, sfBump, sfGrain, sfSssK; uniform vec2 sfR; uniform vec3 sfSss;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n  vec3 sfP = vSfPos * sfScale; float sfH = sf_height(sfP, ${k});\n  diffuseColor.rgb *= 1.0 + sfGrain * (sfH - 0.5) * 2.0 + sfGrain * 0.6 * (sf_fbm(vSfPos * sfScale * 0.08) - 0.5);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n  roughnessFactor = mix(sfR.x, sfR.y, clamp(sfH, 0.0, 1.0));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hh = sfH * sfBump * 0.0018;
    float dhx = dFdx(hh), dhy = dFdy(hh); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
    vec3 g = sign(det) * (dhx * r1 + dhy * r2); normal = normalize(abs(det) * normal - g); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { vec3 V = normalize(vViewPosition); float rim = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 2.0);
    reflectedLight.indirectDiffuse += sfSss * sfSssK * (0.35 + rim) * diffuseColor.rgb; }`);
  };
  m.customProgramCacheKey = () => `sf${k}_${scale}_${bump}_${!!sss}`;
  m.needsUpdate = true; return m;
}

/** baked SDF ambient occlusion for vertex colours: wrap a colour fn, darken creases / contact areas */
export function bakeAO(F, colr, { step = 0.012, k = 5, floor = 0.5 } = {}) {
  const e = 0.002;
  return (p) => {
    const c = colr ? colr(p) : [1, 1, 1];
    const n = [F([p[0] + e, p[1], p[2]]) - F([p[0] - e, p[1], p[2]]), F([p[0], p[1] + e, p[2]]) - F([p[0], p[1] - e, p[2]]), F([p[0], p[1], p[2] + e]) - F([p[0], p[1], p[2] - e])];
    const l = Math.hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l;
    let occ = 0, w = 0.5; for (let i = 1; i <= 5; i++) { const h = step * i; occ += w * (h - F([p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h])); w *= 0.5; }
    const ao = Math.max(0, Math.min(1, 1 - k * occ / step)); const f = floor + (1 - floor) * ao; return [c[0] * f, c[1] * f, c[2] * f];
  };
}
