# DUCKATI sound: free Kokoro voice + numpy SFX + four different short "songs" (one per scene), cut hard on the scene changes.
# The toll-booth scream is the loudest moment: everything else drops out for it.
import numpy as np, soundfile as sf, sys
from scipy.signal import lfilter
from kokoro_onnx import Kokoro
SR = 44100; DUR = 16.8;
import soundfile as _sf
def EL(n, tempo=1.0):
    a, _ = _sf.read(f'/home/claude/bb/el/{n}_t.wav')
    if tempo != 1.0: a = np.interp(np.arange(0, len(a), tempo), np.arange(len(a)), a)
    return a / (np.abs(a).max() + 1e-9)
N = int(SR * DUR)
TL = dict(GULP=1.4, BUILD=3.0, SCREAM=4.2, BURN=4.9, LAUNCH=5.2, OUT=5.45, CITY=7.0, HWY=9.0, TOLL=11.0, RAMP=12.2, SPACE=14.0, END=16.8)
rng = np.random.default_rng(5)
voice = np.zeros(N); music = np.zeros(N); sfx = np.zeros(N)
def put(buf, x, t, g=1.0):
    i = int(t * SR); x = x[: max(0, N - i)]; buf[i:i + len(x)] += x * g
def lp(x, a): return lfilter([a], [1, a - 1], x)
def hp(x, a): return x - lp(x, a)
def noise(d): return rng.standard_normal(int(d * SR))
def env(n, a, r):
    e = np.ones(n); a, r = int(a * SR), int(r * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if r: e[-r:] *= np.linspace(1, 0, r) ** 2
    return e
def tone(f0, f1, d, kind='sin'):
    n = int(d * SR); f = np.geomspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) if kind == 'sin' else (2 * ((ph / (2 * np.pi)) % 1) - 1)
def boom(d=1.5, sub=50, bright=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    return np.tanh((np.sin(2 * np.pi * (sub + 70 * np.exp(-t * 9)) * t) * np.exp(-t * 2) + lp(noise(d), 0.04) * np.exp(-t * 2.5) * 3 + hp(noise(d), 0.3) * np.exp(-t * 12) * bright) * 1.6)
def whoosh(d, up=True):
    n = int(d * SR); return lp(noise(d), 0.15) * (np.linspace(0, 1, n) ** 2 if up else np.hanning(n))
k = Kokoro('/home/claude/kokoro/kokoro-v1.0.onnx', '/home/claude/kokoro/voices-v1.0.bin')
def say(text, v, speed=1.0, pitch=1.0):
    a, sr = k.create(text, voice=v, speed=speed, lang='en-us'); a = np.asarray(a, float)
    a = np.interp(np.arange(0, len(a), pitch * sr / SR), np.arange(len(a)), a); return a / (np.abs(a).max() + 1e-9)
def loud(a, drive=2.2): return np.tanh(a * drive) / np.tanh(drive)
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
def to_db(x, db): return x * (10 ** (db / 20) / (np.sqrt(np.mean(x[np.abs(x) > 1e-3] ** 2)) + 1e-12))

# ── intro: garage hum, quack, waddle, gulp, build-up ──
put(sfx, lp(noise(TL['SCREAM']), 0.01) * 2, 0, 0.12)
q = say('quack!', 'am_puck', 1.1, 1.5)[: int(0.5 * SR)]; put(voice, q, 0.35, 0.5)
for i in range(6): put(sfx, lp(noise(0.05), 0.3) * np.hanning(int(0.05 * SR)), 0.1 + i * 0.2, 0.15)
put(sfx, whoosh(0.35), TL['GULP'] + 0.15, 0.5)
gulp = np.sin(2 * np.pi * np.cumsum(np.geomspace(260, 70, int(0.35 * SR))) / SR) * np.hanning(int(0.35 * SR))
put(sfx, gulp, TL['GULP'] + 0.55, 0.8); put(sfx, hp(noise(0.12), 0.4) * np.exp(-np.arange(int(0.12 * SR)) / 900) + tone(2400, 2300, 0.12) * 0.3, TL['GULP'] + 0.52, 0.5)
put(sfx, lp(noise(0.6), 0.05) * np.hanning(int(0.6 * SR)) * 2, TL['GULP'] + 0.8, 0.35); put(sfx, boom(0.4, 90, 0.1), TL['GULP'] + 1.4, 0.4)
d = TL['SCREAM'] - TL['BUILD'] - 0.1; n = int(d * SR); put(sfx, (tone(300, 1500, d) * 0.4 + lp(noise(d), 0.02) * 3) * np.linspace(0.1, 1, n) ** 2, TL['BUILD'], 0.5)
for i, tb in enumerate(np.cumsum([0.32, 0.26, 0.2, 0.15, 0.1])): put(sfx, boom(0.2, 55, 0), TL['BUILD'] + tb, 0.5)
# ── DUCKATI! scream (loudest voice line) + transformation clanks + rev ──
duck = EL('dAS'); duck = loud(duck, 3.6); DK = len(duck) / SR; put(voice, to_db(duck, -1.0), TL['SCREAM'])
put(sfx, boom(1.2, 45, 0.8), TL['SCREAM'], 0.9)
for i in range(4): put(sfx, hp(noise(0.08), 0.3) * np.exp(-np.arange(int(0.08 * SR)) / 800) + tone(900 - 100 * i, 700, 0.08) * 0.4, TL['SCREAM'] + 0.05 + i * 0.09, 0.6)
put(sfx, tone(80, 260, 0.35, 'saw') * env(int(0.35 * SR), 0.02, 0.05), TL['SCREAM'] + 0.4, 0.4)
# ── four SONGS (placeholders until the user sends his), one per scene, each cut hard on the scene change ──
B = 60 / 175
def kick():
    t = np.arange(int(0.3 * SR)) / SR; return np.sin(2 * np.pi * (45 + 120 * np.exp(-t * 30)) * t) * np.exp(-t * 10)
def snare(): x = noise(0.18); return hp(x, 0.3) * np.exp(-np.arange(len(x)) / (0.04 * SR))
def hat(): x = noise(0.04); return hp(x, 0.6) * np.exp(-np.arange(len(x)) / (0.008 * SR))
def song(t0, t1, chant, voice_id, pitch, pattern, bass_f, gain):
    out = np.zeros(N); b = 0
    while t0 + b * B / 2 < t1 - 0.05:
        t = t0 + b * B / 2
        if pattern[b % len(pattern)] == 'k': put(out, kick(), t, 1.0)
        if pattern[b % len(pattern)] == 's': put(out, snare(), t, 0.7)
        put(out, hat(), t, 0.25)
        bl = int(B / 2 * SR); put(out, tone(bass_f, bass_f, B / 2, 'saw') * env(bl, 0.005, 0.05) * 0.35, t)
        b += 1
    c = EL(chant); fit = len(c) / SR / (t1 - t0 - 0.05)
    c = loud(c, 3.6); fit = 1.0
    c = loud(c if fit <= 1 else np.interp(np.arange(0, len(c), fit), np.arange(len(c)), c), 1.6)[: int((t1 - t0) * SR)]
    s0, s1 = int(t0 * SR), int(t1 * SR); seg = out[s0:s1].copy(); out[:] = 0; out[s0:s1] = to_db(seg, -14)
    put(out, to_db(c, -2.0), t0); out[s1 - int(0.02 * SR):s1] *= np.linspace(1, 0, int(0.02 * SR)); out[s1:] = 0
    return out * gain
S1 = TL['SCREAM'] + DK - 0.05
music += song(S1, TL['CITY'] + 0.8, 'sBS2', 'am_puck', 1.0, 'k.k.k.k.', 55, 1.0)
music += song(TL['CITY'] + 0.8, TL['HWY'], 'c2S2', 'am_michael', 1.05, 'k.s.k.s.', 73, 1.0)
music += song(TL['HWY'], TL['TOLL'], 'c3S', 'bm_george', 0.95, 'kks.kks.', 49, 1.0)
music += song(TL['RAMP'], TL['SPACE'], 'c4S', 'am_puck', 1.0, 'k.k.k.k.', 62, 1.0)
# ── scene SFX ──
put(sfx, boom(1.0, 60, 1.0), TL['OUT'] + 0.05, 1.0); put(sfx, hp(noise(0.8), 0.25) * np.exp(-np.arange(int(0.8 * SR)) / 9000), TL['OUT'] + 0.05, 0.6)   # door burst
put(sfx, tone(2600, 600, 0.5) * env(int(0.5 * SR), 0.01, 0.2), TL['BURN'], 0.15)                                                                     # tyre screech
put(sfx, whoosh(0.6, False), 7.6, 0.8); put(sfx, boom(0.3, 120, 0.3), 7.81, 0.5)                                                                        # pass + spin
put(sfx, boom(0.5, 80, 0.6), 9.55, 0.6); put(sfx, hp(noise(0.55), 0.5) * 0.6, 9.75, 0.35); put(sfx, whoosh(0.45), 10.3, 0.7); put(sfx, boom(0.4, 80, 0.4), 10.75, 0.6)
put(sfx, boom(0.4, 100, 0.8), TL['TOLL'] + 0.25, 0.8)                                                                                                  # barrier smash
# THE SCREAM: the loudest moment. Everything else drops out for it.
scr = loud(EL('scream'), 2.0)[: int(1.0 * SR)]; scr *= env(len(scr), 0.01, 0.15)
ST = TL['TOLL'] + 0.3
d = 1.8; n = int(d * SR); put(sfx, (tone(200, 900, d) * 0.3 + lp(noise(d), 0.2)) * np.linspace(0.3, 1, n), TL['RAMP'], 0.6)
put(sfx, boom(2.2, 38, 1.2), 13.2, 1.3)                                                                                                                # sonic boom
put(sfx, lp(noise(1.2), 0.02) * 2 * env(int(1.2 * SR), 0.2, 0.6), TL['SPACE'], 0.3)
music += song(TL['SPACE'], TL['SPACE'] + 1.4, 'c5S', 'am_puck', 1.0, 'k.k.k.k.', 58, 1.0)
music += song(TL['SPACE'] + 1.4, TL['END'], 'c6S', 'am_puck', 1.0, 'kkkkkkkk', 65, 1.0)
put(sfx, whoosh(1.3), TL['SPACE'] + 1.45, 1.0); put(sfx, boom(1.2, 40, 1.0), TL['END'] - 0.2, 1.2)

# drop everything else under the scream
duckr = np.ones(N)
a2, b3 = int((TL['SCREAM'] - 0.01) * SR), int((TL['SCREAM'] + DK) * SR); duckr[a2:b3] = np.minimum(duckr[a2:b3], 0.3)
music *= duckr; sfx *= duckr
sfx = to_db(sfx, -17) if False else sfx
out = voice + music + sfx * 0.8
out = np.where(np.abs(out) > 0.9, np.sign(out) * (0.9 + 0.09 * np.tanh((np.abs(out) - 0.9) / 0.09)), out)
sf.write(sys.argv[1], out.astype(np.float32), SR)
seg = lambda t0, t1: rms_db(out[int(t0 * SR):int(t1 * SR)])
print('RMS dB  scream %.1f | DUCKATI %.1f | songs %.1f %.1f %.1f %.1f' % (seg(ST, ST + 0.8), seg(4.2, 4.9), seg(5, 7), seg(7, 9), seg(9, 11), seg(12.2, 14)))
