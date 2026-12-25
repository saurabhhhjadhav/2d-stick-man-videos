# Blueprint C: "Fact intro → SCREAMED car pun → chant escalation" (ep-013 DUCKATI)

The user's favourite format, approved on 26 Dec 2026. Use it for every new car-pun short unless told otherwise.
Reference project: `engine3d/duckati/` (shots in `src/shots.js`, characters in `src/core/duck.js`, set dressing in
`src/core/detail.js`, meme-part mix in `audio/mix_meme.py`). Final: `renders/ep-013.mp4`, 26 s, 24 fps, 1080x1920.

When the user says **"make it louder"**, **"scream format"**, **"DUCKATI format"** or **"like the duck video"**, they mean this file.

## 1. Structure (about 26 s)
| part | time | what happens | audio |
|---|---|---|---|
| A. Real fact intro | 0 – ~11.5 s | 3 calm shots that teach one TRUE fact about the animal (duck: swallows a clam whole → studio "NO TEETH" pill → cyan x-ray of the gizzard with TINY STONES and CRUSH! labels) | calm narration (ElevenLabs Brian), soft ambience + plucks |
| B. Lead-in | ~11.5 – 14.5 s | animal finds the engine, gulps it (lump slides down) | "So if a duck swallows an engine… it becomes a…" (pauses squeezed, tempo 1.2) |
| C. Transformation | NO GAP after the gulp | body morphs into the vehicle on screen in ~0.4 s, launch while the pun is still being screamed | **pun SCREAMED once** ("DUCKATIII!") |
| D. Chant escalation | rest | one new scene per chant, each faster/crazier: launch through garage door → city (bystander spun / coffee flies) → highway over truck roofs → ramp + sonic-boom ring → space past the Moon → loop and smash into the camera + flash | one chant per scene, see 2 |

Removed on user request (never put back): the toll-booth man screaming scene and his scream, and the slow feather-falling ending.
End on the hardest hit (into the lens + white flash + boom), never on a calm beat.

## 2. The scream rules (the user repeated these many times)
- **Same voice for everything**: the pun and every chant use the SAME ElevenLabs voice as the narration (Brian `nPczCjzI2devNBz1zQrb`, eleven_v4). Never a different voice or a synth voice for chants.
- **Each chant said ONCE**, not repeated or looped. Stretch the vowel instead ("SUUU-TU-TUUUUU", "RAAAAAAA", "NYOOOOOM").
- **Scream as loud as possible**: prompt ElevenLabs with `[screaming at the top of his lungs]` and lots of capital letters/vowels; then in the mix `loud(c, 3.6)` (tanh saturation) and `to_db(c, -2)` RMS. Pun: `loud 3.6`, `to_db -1`. Narration sits at -13 dB RMS, so the screams are ~11 dB louder.
- **Fast and aggressive right after "it becomes a…"**: no pause, the pun starts on the cut; chants fitted to their scene window with pitch-preserving `atempo` (keep tempo ≤ ~2; if a take needs more, trim it instead).
- Under the pun, music and SFX duck to 0.3. A beat (B = 60/175) with kick + bass under each chant at -14 dB.
- Chant order used: DUCKATI! → SU-TU-TU → RA-PA-PA → PONG-PONG → SUUU → RAAAAAAA → NYOOOOOM.

## 3. Picture rules
- Mostly wide/medium shots, whole character in frame; camera far plane 1600 so mountains show.
- Lots of detail on every set (shop facades, trees, benches, trucks, signs, clouds, ridges far away); the user calls bare sets "dull".
- Animal keeps its face on the vehicle (duck head on the bike front), angry brows during the chants.
- Clean grade, no haze or glow. No real logos (made-up "DUCK CITY" signs only).

## 4. Build steps
1. Script + 3–4 full-HD stills first, then render (skill rule).
2. Copy `engine3d/duckati` to a new folder, swap the animal builder and the vehicle.
3. Voice: ElevenLabs flow, generations_count 1, download the preview_url with curl, trim silence (`|a|>0.02`).
4. Render with `SOFTWARE_GL=1 FPS=24 QS='&res=1&aa=4&shadow=2048' node tools/capture.mjs video …` — ONE render at a time; re-render only the shots that changed and splice frame-exactly with ffmpeg `trim=start_frame/end_frame` + `concat`.
5. Mix in numpy (`audio/mix_meme.py` for part B–D, narration added on top), soft limiter at 0.9, mux AAC 320k.
6. Post: `episodes/ep-NNN.json` with `"engine": "prebuilt"`, commit, run the workflow (upload to Drive = it posts).
