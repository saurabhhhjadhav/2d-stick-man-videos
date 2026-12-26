# what__the_fact original cast (v1, 26 Dec 2026)

Our own characters, designed from scratch for the channel (not based on any other creator's characters).
Code: `engine3d/toadyota/src/core/cast.js` · sheet: `docs/cast/cast-sheet.jpg` · stills page: `?mod=caststills`.

| Character | Look | Role in videos |
|---|---|---|
| **BLIP** `makeBlip()` | teal felt gumdrop, big indigo eyes, blush, orange sneakers, curly antenna with a glowing fact-bulb | channel mascot / host: opens videos ("Did you know…?"), the bulb lights up on every fact |
| **DR. ZAP** `makeDrZap()` | lanky inventor, wild white hair, brass goggles, cotton lab coat, teal shirt, red tie, glowing green test tube | explains the science, x-ray / lab scenes |
| **GULP** `makeGulp()` | round purple rubber blob, huge mouth, two buck teeth, gold horns, stubby feet | the swallower in "if X swallows Y" formats |
| **PEBBO** `makePebbo()` | tiny blue stone pebble, giant screaming mouth, sweat drops, yellow feet | the face of the screamed chants / reactions |

API: every builder returns `{ group, body, eyes, expr(angry, lid, surprise) }`; BLIP `pose(wave, bulb, t)`, DR. ZAP `pose(raise, t)`.
Look rules: matte materials (felt / cotton / rubber / stone / skin) via `surface()`; NO sculpted bumps (they read as pimples); eyes stay glossy.

## Render features (engine3d/toadyota)
- `src/core/surface.js` → `surface(mat, { kind, scale, bump, rough, grain, sss, sssK })`: procedural texture + normal (bump) + roughness variation + fake subsurface scattering, all per pixel from object-space position.
- `bakeAO(F, colourFn)`: SDF ambient occlusion baked into vertex colours.
- `engine.js`: ACES tone mapping, PCF soft shadows, environment reflections, bloom, DOF, GTAO pass (`look.ao`, 0.6–0.8; radius 0.07).
- `main.js`: motion blur `?mb=3` (3 sub-frames over a 180° shutter, ~3× render time; use for chase scenes / final renders).

## Nature kit + directing (from two reference videos, 26 Dec 2026)
`engine3d/toadyota/src/core/nature.js`: every technique has one job:
displacement → rocks/cliffs (`rockGeo`, `cliffGeo`) · procedural texture + edge wear → planks (`woodMat`), bark (`barkMat`) · alpha mask + SSS → leaves/ferns (`leafMat`) ·
fractal tree (`fractalTree`) · Poisson-disc scatter (`poisson`) · planar reflection + flow-map distortion → lakes (`lakeWater`) · turbulence + particles → waterfalls (`waterfall`) ·
texture splatting → moss on stone ledges (`rockMat`), grass/dirt/moss ground (`groundMat`) · thin sun shafts (`sunShafts`, keep subtle) · bounce lights as cheap GI (`bounceLights`).
`src/core/direct.js` — directing: `jump()` (crouch → leap → land squash → settle), `follow()` (damped follow-through for antennas/ears/bells), `focusLight()` (one warm key on the hero, the world a bit dimmer).
Sound rule: a hit on every contact (steps, takeoff, landing) and a beat of silence right before the big moment. Example: `?mod=naturedemo` (5 stills at t 0–5, directed clip t 5–11) + `bb/clip_mix.py` pattern.
Camera rule: the camera follows the hero (eased look target); never let the hero leave the frame.
