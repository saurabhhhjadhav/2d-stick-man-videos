# Directed sound for the BLIP clip (clip time 0 = film t 5.0): hits on every contact, silence before the jump.
import numpy as np, soundfile as sf
from scipy.signal import lfilter
SR = 44100; D = 6.0; N = int(D * SR); rng = np.random.default_rng(3)
def put(b, x, t, g=1): i = int(t * SR); x = x[:max(0, N - i)]; b[i:i + len(x)] += x * g
def lp(x, a): return lfilter([a], [1, a - 1], x)
def tone(f, d, dec=6, kind='sin'): t = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * f * t) if kind == 'sin' else np.sign(np.sin(2 * np.pi * f * t))) * np.exp(-t * dec)
def knock(f=180): t = np.arange(int(0.12 * SR)) / SR; return (np.sin(2 * np.pi * f * t) * 0.8 + lp(rng.standard_normal(len(t)), 0.3) * 0.5) * np.exp(-t * 45)
music, sfx, amb = np.zeros(N), np.zeros(N), np.zeros(N)
amb += lp(rng.standard_normal(N), 0.02) * 0.6 + lp(rng.standard_normal(N), 0.2) * 0.03       # lake + waterfall air
for k in range(14): put(sfx, lp(rng.standard_normal(int(0.03 * SR)), 0.5) * np.hanning(int(0.03 * SR)), 0.4 + k * 0.41 + rng.random() * 0.1, 0.05)   # water lapping
# music: a gentle plucked loop that STOPS for a beat of silence before the jump, then returns on the landing
notes = [523, 659, 784, 988, 784, 659, 587, 740]; B = 0.35
t = 0.1; i = 0
while t < 1.7: put(music, tone(notes[i % 8], 0.5, 7) * 0.5 + tone(notes[i % 8] / 2, 0.5, 5) * 0.2, t); t += B; i += 1
for k, f in enumerate([523, 659, 784, 1046]): put(music, tone(f, 1.6, 2.2) * 0.35, 2.88 + k * 0.04)      # landing chord
t = 3.4
while t < D - 0.3: put(music, tone(notes[i % 8], 0.5, 7) * 0.45, t); t += B; i += 1
# hits: every footstep on the planks (steps every ~0.35 s while walking 0.2–1.4), the stop, the takeoff, the landing
step = np.pi / 9; s = 0.2 + step / 2
while s < 1.4: put(sfx, knock(170 + rng.random() * 40), s, 0.55); s += step
put(sfx, knock(140), 1.42, 0.7)                                                                    # stops at the edge
put(sfx, lp(rng.standard_normal(int(0.25 * SR)), 0.12) * np.hanning(int(0.25 * SR)), 1.48, 0.25)   # turns to look
put(sfx, tone(1568, 0.6, 5) * 0.3 + tone(2093, 0.6, 6) * 0.15, 1.62, 0.35)                        # bulb "ping": idea!
# 1.75 → 2.28: silence (crouch). Then: takeoff spring + whoosh, landing thud + splash + antenna boing
tk, tl = 2.28, 2.83
n = int(0.25 * SR); put(sfx, np.sin(2 * np.pi * np.cumsum(np.geomspace(180, 520, n)) / SR) * np.exp(-np.arange(n) / SR * 6), tk, 0.45)
n = int(0.5 * SR); put(sfx, lp(rng.standard_normal(n), 0.15) * np.hanning(n), tk, 0.35)
put(sfx, (tone(70, 0.4, 9) + lp(rng.standard_normal(int(0.4 * SR)), 0.05) * np.exp(-np.arange(int(0.4 * SR)) / SR * 10) * 2), tl, 0.9)
n = int(0.9 * SR); x = rng.standard_normal(n); x = x - lp(x, 0.08); put(sfx, x * np.exp(-np.arange(n) / SR * 4.5) * (1 - np.exp(-np.arange(n) / SR * 50)), tl + 0.01, 0.35)
n = int(0.6 * SR); tt = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * np.cumsum(300 + 250 * np.sin(tt * 30) * np.exp(-tt * 5)) / SR) * np.exp(-tt * 5), tl + 0.05, 0.25)
music[int(1.75 * SR):int(2.85 * SR)] = 0                                                           # the beat of silence
mix = amb * 0.25 + music * 0.5 + sfx
mix[: int(0.15 * SR)] *= np.linspace(0, 1, int(0.15 * SR)); mix[-int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR))
mix = mix / np.abs(mix).max() * 0.9; sf.write('clip_mix.wav', mix.astype(np.float32), SR); print('ok')
