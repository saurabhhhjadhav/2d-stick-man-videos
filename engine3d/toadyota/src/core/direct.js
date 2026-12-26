// Director helpers: the "100 choices a prompt doesn't make". Pure functions of t, so any frame can be rendered alone.
//  TIMING — anticipation before every action, follow-through after it, easing (never linear motion).
//  LIGHT  — one warm motivated key on the hero, everything else falls into soft shadow (you know where to look).
//  SOUND  — (mix side) a hit on every contact, and a beat of silence before the big moment. Export the hit times as cues.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const easeInOut = (k) => k * k * (3 - 2 * k);
export const easeOutBack = (k, s = 1.7) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;
export const seg = (t, a, b) => clamp((t - a) / (b - a));

/** damped spring kick that starts at t0: use for antennas, ears, bells, tails, cloth (follow-through / overlap). */
export const follow = (t, t0, { amp = 1, freq = 14, damp = 5 } = {}) => (t < t0 ? 0 : amp * Math.exp(-(t - t0) * damp) * Math.sin((t - t0) * freq));

/**
 * A directed jump: crouch (anticipation) → launch stretch → hang → land squash → settle with overshoot.
 * Returns { y, squash (x/z scale), stretch (y scale), tilt, phase, contacts: [takeoff, landing] }
 * j = { t0, crouch = 0.28, air = 0.55, height = 0.8, dist = 1.2 }
 */
export function jump(t, { t0, crouch = 0.28, air = 0.55, height = 0.8, dist = 1.2 }) {
  const tTake = t0 + crouch, tLand = tTake + air;
  let y = 0, sy = 1, x = 0, tilt = 0, phase = 'idle';
  if (t >= t0 && t < tTake) { const k = easeInOut(seg(t, t0, tTake)); sy = 1 - 0.28 * k; tilt = -0.15 * k; phase = 'crouch'; }
  else if (t >= tTake && t < tLand) { const k = seg(t, tTake, tLand); y = height * 4 * k * (1 - k); x = dist * easeInOut(k); sy = 1 + 0.22 * Math.exp(-k * 6) - 0.06 * k * k; tilt = 0.25 * (k - 0.5); phase = 'air'; }
  else if (t >= tLand) { const k = t - tLand; x = dist; sy = 1 - 0.3 * Math.exp(-k * 9) * Math.cos(k * 18) * (k < 0.6 ? 1 : 0); phase = k < 0.6 ? 'land' : 'idle'; }
  return { y, x, stretch: sy, squash: 1 / Math.sqrt(Math.max(0.5, sy)), tilt, phase, contacts: [tTake, tLand] };
}

/** One warm key spot on the hero + a dimmed world: returns { spot, setTarget(v3), set(k) } */
export function focusLight(scene, { color = '#FFC78A', intensity = 55, angle = 0.32, penumbra = 0.85, pos = [2.5, 5, 4] } = {}) {
  const spot = new THREE.SpotLight(color, intensity, 30, angle, penumbra, 1.6); spot.position.set(...pos); spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0003; spot.shadow.radius = 6; scene.add(spot, spot.target);
  const glow = new THREE.PointLight(color, 1.2, 4, 2); scene.add(glow);
  return { spot, glow, setTarget(v) { spot.target.position.copy(v); glow.position.copy(v).add(new THREE.Vector3(0.4, 0.9, 0.8)); }, set(k) { spot.intensity = intensity * k; glow.intensity = 1.2 * k; } };
}
