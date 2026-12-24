# Blueprint B: "If an animal eats ___… it becomes a [CAR-PUN]!" (animal → supercar)

Reference episode: **ep-008 "If a beetle ate only gold… BUGATTI!"** (`engine3d/bugatti`, prebuilt video).
Format inspired by the COWASAKI / FLAMBORGHINI reels (original script and visuals; never copy theirs).
9:16 · 22–25 s · English.

## 1. The idea in one line
A cute animal + a **real, surprising fact** about it, told calmly like a science video, then one absurd "So if it eats
a turbo engine…" line, and the voice SCREAMS a pun of a supercar brand while the animal transforms into a car and
launches away ("STUTUTUTU!").
Pun examples: cow → COWASAKI, flamingo → FLAMBORGHINI, beetle → BUGATTI, pig → PIGGATI / PORKSCHE, llama → LLAMBORGHINI,
ferret → FERRARI, mustang horse → MUSTANG, jaguar → JAGUAR.

## 2. Script (6 lines, exact structure of ep-008)
| t (s) | Line | Delivery |
|---|---|---|
| 0–2 | "If a beetle ate only gold, would it turn into gold?" | calm, curious |
| 2.4–7.4 | "You see, the golden tortoise beetle can already change colour." | calm, informative |
| 7.9–12.2 | Real fact, the mechanism: "It moves fluid under its shell… from shiny gold… to bright red." | calm |
| 12.4–16.5 | "So if a beetle eats a turbo engine… it becomes a…" | slows down, tension |
| 16.7–18.7 | **"BUGATTI!"** | SCREAMED, about 2–3× louder than the dialogue |
| 19–22 | **"STUTUTUTU!"** (mouth engine) + real engine sound | screamed, as loud as the pun |
The fact must be true and checked. Lines 5–6 have no normal captions: big custom pun text (gold gradient, shake).

## 3. Shot list (one shot per beat)
1. **Wide garden:** the animal in its NORMAL colour walks up to the thing it eats (gold coins).
2. **Macro eating**, then the **first transformation on "turn"**: normal colour → gold with shimmer + sparkles (it must
   visibly change; never show it already gold from frame 1).
3. **Studio pedestal** (pink/cyan gradient, white pedestal) for the science part: turntable, whole animal in frame.
4. **X-ray / cutaway** showing the mechanism (wire cage + flowing fluid layer, label pill "FLUID LAYER").
5. **Colour change** gold → red with a label pill ("GOLD → RED") and sparkles.
6. **Back in the garden: the GULP.** Mouth opens wide (dark inside + tongue), the turbo flies in spinning, the head bobs,
   a lump slides over the back into the belly, the belly bounces and glows. Never just make the object disappear.
7. **Anticipation** on "it becomes a…": the animal trembles and glows orange, eyes widen.
8. **TRANSFORMATION on the scream:** white flash, wheels pop out one by one, the body morphs into a long, low
   two-tone hypercar (brand-like silhouette: gold top / black bottom, glass canopy, side scoops, LED strips, rear wing,
   exhaust flames). The face stays on the front. No real logos or the exact signature grille.
   **NO GAP after the transformation** (the user's note on ep-008: there was a 2-3 s wait before the launch, which killed the
   intensity). The transformation is done in about 0.4 s, it revs for about 0.3 s, and the burnout starts while the scream is still going.
   The car must already be launching by the end of the pun word (e.g. scream 16.67 → morph done 17.05 → burnout 17.35 →
   launch 17.6). Never hold a still car on screen for more than about 0.5 s.
9. **LAUNCH (starts during the scream, carries on through "STUTUTU"):** short burnout (wheel smoke, screech), then it rockets out of the frame in under 2 s, leaving a
   thick white smoke trail that lingers. **2 small bystander animals** (not more) get blasted spinning into the air.

## 4. Sound design (all in numpy on top of the voice; ElevenLabs for voice only)
| When | SFX |
|---|---|
| object flies to the mouth | short whoosh |
| swallow | metal crunch + metallic ping + "glunk" gulp, gurgle while the lump slides, "glomp" when it lands |
| after the gulp → scream (**pace change**) | turbo-spool whine + rumble + heartbeat speeding up, then about 0.1 s of SILENCE just before the scream |
| scream | low boom, a metal clank per wheel / wing pop, a flame whoosh |
| launch | tyre screech in the burnout, a big air whoosh |
Levels (RMS): calm dialogue ≈ −21.5 dB · gulp/build-up ≈ −17 dB · **scream ≈ −7 dB** · **STUTUTU ≈ −10 dB**.
Don't loudnorm-compress the master (it squashes the scream); use a soft peak limiter at 0.9.
Voice: ElevenLabs `eleven_v4` with [excited]/[shouting] tags, or the user's approved take. Never clone another creator's voice.

## 5. Look
Same clean grading as the caterpillar video: `exposure 0.92 · con 1.1 · sat 1.1 · lift −0.015 · bloom 0.08 (thr 0.95) ·
vignette 0.45`, deep-blue sky, no fog/haze, studio `exposure 0.86`. Gold = metalness 0.85 / roughness 0.18.
Cameras: the whole animal on screen in studio shots; pull back for the long car (≈ 2.6, 0.85, 4.3).

## 6. Build and post (prebuilt path)
1. Approve the audio first (mix.wav with voice + engine), then animate against it: `data/words.json` + `lines.json` hand-timed.
2. QA: contact sheet + 3–4 full-HD stills to the user **before** the full render (~20–25 min for 23 s).
3. Change only one part? Render just that segment (`capture.mjs video seg.mp4 START END`) and splice it by frame number.
4. Post: put the final mp4 at `engine3d/<project>/renders/ep-NNN.mp4` (`git add -f`), add an `episodes/ep-NNN.json` with
   `"engine": "prebuilt", "video": …, "thumb_at": <time of the car frame>`, then dispatch the workflow with `ep=NNN`
   (REST: `gh api -X POST …/actions/workflows/daily.yml/dispatches -f ref=main -f 'inputs[ep]=NNN'`).
