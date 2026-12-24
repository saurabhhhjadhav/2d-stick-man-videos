# Blueprint A: "What if a ___ crawled into your ___?" (3D creature invades the body)

Reference episode: **ep-006 spider in the nose** (`engine3d/makdi`), **ep-007 caterpillar in the ear** (`engine3d/titli`).
Engine: Deep Dive 3D (three.js, SDF sculpting) · English · 9:16 · 35–45 s · Brian voice (`nPczCjzI2devNBz1zQrb`).

## 1. The idea in one line
A cartoon guy is asleep. A small creature crawls into one opening of his body (nose, ear, mouth). We follow it inside
in x-ray / tunnel shots, it does something that escalates (lays eggs, builds a cocoon, multiplies), and it ends with a
funny payoff and a "send this to a friend" CTA. Tag it **FICTION**.

## 2. Script shape (14–16 lines, ~100 words, one line = one cut)
| # | Beat | Example (spider) |
|---|------|------------------|
| 1 | Hook question | "What if a spider crawled into your nose while you sleep?" |
| 2–3 | Setup: the night, the creature arrives | it climbs the pillow, reaches the nostril |
| 4–5 | It goes in | it squeezes **into** the nose, the guy twitches |
| 6–8 | Inside (x-ray / tunnel) | it explores, spins a **web** |
| 9–11 | Escalation | it lays **eggs**, one, **two**, **three**… |
| 12–13 | Twist | they start **hatching**, tickle, the guy sneezes |
| 14 | Payoff | creatures shoot out of his nose |
| 15 | CTA | "Send this to that friend who sneezes the loudest… now you know **why**." |
Rules: numbers spelled out, one yellow word per caption chunk (`*word`), `|` splits chunks, no digits.

## 3. Shots and CAMERA RULES (the spider video's main mistake: far too many close-ups)
- **Wide or medium shots in at least 60 % of the video.** Viewers must see the whole guy, the bed and the creature
  relative to his face. A close-up only when something tiny must be read (entering the nostril, an egg hatching).
- **Never two close-ups in a row.** Pattern: wide → medium → close → wide → x-ray medium → close → wide …
- Opening shot is always wide: whole bedroom, guy asleep, creature small but visible (moving, so the eye finds it).
- X-ray / inside shots: show the whole head in x-ray (skull outline + nasal or ear canal), with the creature inside
  as a glowing dot, *then* cut to the tunnel. Don't stay in the tunnel for more than about 2 shots in a row.
- Keep faces and key props out of the caption band (y 1250–1550 of 1920) and away from frame edges.
- Camera always drifts slowly (push-in or orbit); hard cuts on caption beats.
- After any camera change, render a contact sheet (`sheet … 0.75 8`) and look for: camera inside walls, objects too
  big, heads cut off, too many close-ups.

## 4. Look (same grading as the caterpillar video, which the user approved)
`exposure 0.92–0.95 · con 1.06–1.1 · sat 1.06–1.1 · lift −0.01…−0.015 · bloom ≤ 0.3 (threshold ≥ 0.8) · vignette 0.45–0.5 · grain 0.01`.
Natural skin tone, round head (Deep Dive head, not blocky Zack-style), lip line for mouth contrast.
**No glow and no haze**: if a frame looks milky, cut bloom, fog and hemisphere light first.

## 5. Sound
Calm voice throughout, quiet creepy music bed (`music: 'creep'`), soft SFX (scuttle, squish, sneeze). Loudness −14 LUFS.

## 6. Build and post
1. Write `episodes/ep-NNN.json` (engine `3d`, project folder, lines with caps, `post` title/description/tags).
2. Test with the free voice: `RENDER_TO=10 python3 pipeline/run_episode.py --ep NNN --kokoro --no-upload`.
3. Contact sheet QA (section 3 checklist), then push. The pipeline uses ElevenLabs for the voice only, renders, uploads to Drive, and Zapier posts.
