"""Soundtrack: narration + a dark cinematic score and trailer-style hits (default "cinema"), all made here with numpy.
No samples, no AI audio, no downloads.

  python3 tools/mix.py [project=.]          → data/mix.wav (48 kHz stereo)

Reads data/cues.json (node tools/capture.mjs cues), data/narration.wav if it exists (voice.py or words.py --audio),
and script.json "music": "bed" (the procedural score, default) · "none" · "audio/your-track.mp3" (your own royalty-free
track, any format ffmpeg reads). The music ducks under the voice.

Sound rules (STYLE.md): every effect is soft and rounded, nothing above ~5 kHz, no ticks / hats / glitches / beeps.
Cue types: whoosh slide pop plop gulp boing bubbles sizzle sparkle thud slam tock zip alarm  (+ gain, dur)
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

P = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SR = 48000
rng = np.random.default_rng(11)
cj = json.loads((P / 'data/cues.json').read_text())
script = json.loads((P / 'script.json').read_text())
DUR = float(cj['duration'])
N = int(DUR * SR) + SR // 10


def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def db(x): return 10 ** (x / 20)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    """attack a seconds then exponential release over the rest"""
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    rest = n - na; e[na:] = np.exp(-np.linspace(0, r or 5, rest)) if rest > 0 else 1; return e
def sweep(f0, f1, d, shape='exp'):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d) if shape == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(d): return rng.standard_normal(int(d * SR))


# ---------- the effects ----------
def whoosh(d=0.38, **_):
    n = noise(d); lo, hi = lp(n, 500), lp(n, 2200)
    k = np.sin(np.pi * np.linspace(0, 1, len(n))); x = (lo * (1 - k) + hi * k) * k ** 1.5
    return x / (np.abs(x).max() + 1e-9) * 0.5
def slide(d=1.0, **_):
    n = lp(noise(d), 700); e = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 2
    return n / (np.abs(n).max() + 1e-9) * e * 0.35 + sweep(260, 120, d) * e * 0.08
def pop(**_): x = sweep(560, 240, 0.11) * env(int(0.11 * SR), 0.002, 6); return lp(x, 3000) * 0.7
def plop(**_): x = sweep(700, 180, 0.14) * env(int(0.14 * SR), 0.002, 5); return lp(x, 2500) * 0.6
def gulp(**_):
    a = sweep(320, 140, 0.16) * env(int(0.16 * SR), 0.01, 4); b = sweep(240, 90, 0.2) * env(int(0.2 * SR), 0.01, 4)
    x = np.concatenate([a, np.zeros(int(0.04 * SR)), b]); return lp(x, 1800) * 0.8
def boing(**_):
    d = 0.42; t = tt(d); f = 200 * (1 + 0.6 * t / d) * (1 + 0.08 * np.sin(2 * np.pi * 18 * t))
    return lp(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.004, 4), 2000) * 0.55
def bubbles(d=2.0, **_):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 7)):
        st = rng.integers(0, max(1, len(x) - int(0.08 * SR))); f = rng.uniform(380, 900); b = sweep(f, f * 1.6, 0.06) * env(int(0.06 * SR), 0.003, 5)
        x[st:st + len(b)] += b * rng.uniform(0.2, 0.5)
    return lp(x, 2500) * 0.5
def sizzle(d=1.0, **_):
    n = bp(noise(d), 1800, 4500); crack = (rng.random(len(n)) < 0.002).astype(float); crack = lp(crack, 300) * 40
    e = np.minimum(1, np.linspace(0, 6, len(n))) * np.linspace(1, 0.2, len(n)); return n * (0.4 + crack) * e * 0.12
def sparkle(d=1.2, **_):
    notes = [784, 880, 1047, 1175, 1319, 1568]; x = np.zeros(int(d * SR) + SR // 2)
    for k, f in enumerate(notes):
        st = int(k * d / len(notes) * SR); n = int(0.4 * SR); t = tt(0.4)
        x[st:st + n] += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.004, 6) * 0.22
    return lp(x, 4500)
def thud(**_):
    d = 0.35; t = tt(d); x = np.sin(2 * np.pi * (70 + 40 * np.exp(-t * 30)) * t) * env(len(t), 0.002, 7)
    return x * 0.9 + lp(noise(d), 220) * env(len(t), 0.001, 12) * 0.3
def slam(**_):
    d = 0.5; t = tt(d); x = np.sin(2 * np.pi * (60 + 60 * np.exp(-t * 25)) * t) * env(len(t), 0.002, 6)
    return np.tanh(1.6 * (x + lp(noise(d), 1200) * env(len(t), 0.001, 10) * 0.6)) * 0.9
def tock(**_): d = 0.09; t = tt(d); return (np.sin(2 * np.pi * 420 * t) + 0.3 * np.sin(2 * np.pi * 840 * t)) * env(len(t), 0.001, 9) * 0.35
def zip_(**_):
    d = 0.32; n = bp(noise(d), 400, 3000); k = np.linspace(0, 1, len(n))
    return (n / (np.abs(n).max() + 1e-9) * 0.35 + sweep(300, 1100, d) * 0.12) * np.sin(np.pi * k) ** 1.2
def alarm(d=2.0, **_):
    x = np.zeros(int(d * SR)); one = np.sin(2 * np.pi * 150 * tt(0.22)) * env(int(0.22 * SR), 0.02, 5)
    for st in np.arange(0, d - 0.25, 0.5): i = int(st * SR); x[i:i + len(one)] += one
    return lp(x, 900) * 0.55

def ching(**_):
    """cash register: two bright bell partials + a soft drawer thump"""
    d = 0.9; t = tt(d); e = env(len(t), 0.002, 5)
    x = (np.sin(2 * np.pi * 1568 * t) + 0.5 * np.sin(2 * np.pi * 2349 * t)) * e
    x2 = np.zeros_like(x); k = int(0.07 * SR); x2[k:] = (np.sin(2 * np.pi * 2093 * t[:-k]) + 0.4 * np.sin(2 * np.pi * 3136 * t[:-k])) * env(len(t) - k, 0.002, 6)
    th = np.sin(2 * np.pi * (110 + 60 * np.exp(-t * 30)) * t) * env(len(t), 0.002, 10) * 0.5
    return lp(x * 0.5 + x2 * 0.45 + th, 4800)

def inhale(d=1.0, **_):
    n = bp(noise(d), 300, 2600); k = np.linspace(0, 1, len(n)); e = np.sin(np.pi * np.minimum(1, k * 1.15)) ** 1.5 * (0.6 + 0.4 * k)
    return n / (np.abs(n).max() + 1e-9) * e * 0.5
def heartbeat(**_):
    one = lambda d, f: np.sin(2 * np.pi * f * tt(d)) * env(int(d * SR), 0.004, 7)
    x = np.concatenate([one(0.16, 58), np.zeros(int(0.09 * SR)), one(0.2, 52) * 0.75]); return lp(x, 300) * 1.0

FX = dict(inhale=inhale, heartbeat=heartbeat, whoosh=whoosh, slide=slide, pop=pop, plop=plop, gulp=gulp, boing=boing, bubbles=bubbles, sizzle=sizzle,
          sparkle=sparkle, thud=thud, slam=slam, tock=tock, zip=zip_, alarm=alarm, ching=ching)
LEVEL = dict(inhale=-15, heartbeat=-8, whoosh=-17, slide=-19, pop=-14, plop=-15, gulp=-11, boing=-15, bubbles=-21, sizzle=-18, sparkle=-17,
             thud=-11, slam=-9, tock=-18, zip=-14, alarm=-17, ching=-13)


# ---------- the music bed: soft pad + plucked arpeggio, 100 BPM, I–vi–IV–V ----------
def music_bed():
    bpm = 100; beat = 60 / bpm; bar = beat * 4
    chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]]
    x = np.zeros(N)
    nb = int(np.ceil(DUR / bar)) + 1
    for b in range(nb):
        ch = chords[b % 4]; st = int(b * bar * SR); n = int(bar * SR)
        if st >= N: break
        t = tt(bar); e = np.minimum(1, t / 0.4) * np.minimum(1, (bar - t) / 0.4)
        pad = sum(np.sin(2 * np.pi * f / 2 * t) + 0.25 * np.sin(2 * np.pi * f * t) for f in ch) * e * 0.10
        x[st:st + n] += pad[:max(0, min(n, N - st))]
        for k in range(8):                                                       # eighth-note pluck arpeggio
            f = ch[[0, 1, 2, 1, 2, 0, 1, 2][k]] * (2 if k % 4 == 2 else 1); ps = st + int(k * beat / 2 * SR); pn = int(0.5 * SR)
            if ps + pn >= N: continue
            pt = tt(0.5); pl = (np.sin(2 * np.pi * f * pt) + 0.35 * np.sin(4 * np.pi * f * pt)) * env(pn, 0.003, 7) * 0.12
            x[ps:ps + pn] += pl
    x = lp(x, 3200)
    fade = np.ones(N); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_tension():
    """low drone + slow minor pulse, for mysterious / tense explainers (script.json "music": "tension")"""
    t = np.arange(N) / SR; x = np.zeros(N)
    for f, g in [(55, 0.5), (82.4, 0.3), (110, 0.2), (130.8, 0.12)]: x += np.sin(2 * np.pi * f * t + np.sin(t * 0.3) * 0.5) * g
    x *= 0.55 + 0.45 * np.sin(2 * np.pi * t / 8) ** 2
    beat = 60 / 84; ping = lambda f: (np.sin(2 * np.pi * f * tt(1.2)) + 0.3 * np.sin(4 * np.pi * f * tt(1.2))) * env(int(1.2 * SR), 0.01, 5)
    seq = [220.0, 261.6, 196.0, 174.6]
    for k in range(int(DUR / (beat * 2))):
        i = int(k * beat * 2 * SR); pg = ping(seq[(k // 2) % 4]) * 0.35
        if i + len(pg) < N: x[i:i + len(pg)] += pg
    x = lp(x, 2200); fade = np.ones(N); fo = int(1.5 * SR); fade[-fo:] = np.linspace(1, 0, fo); fi = int(0.8 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    return x / (np.abs(x).max() + 1e-9) * fade


# ---------- CINEMA mode (default): dark score + trailer-style hits. No pops, boings or chimes. ----------
def reverb(x, d=2.2, mix=0.35):
    """cheap hall: convolve with exponentially decaying filtered noise"""
    n = int(d * SR); ir = lp(rng.standard_normal(n), 3500) * np.exp(-np.linspace(0, 7, n)); ir /= np.abs(ir).sum() / 6
    dry = np.concatenate([x, np.zeros(n)]); wet = signal.fftconvolve(x, ir)[:len(dry)]; wet = np.pad(wet, (0, len(dry) - len(wet)))
    return dry * (1 - mix) + wet * mix
def boom(**_):
    """sub drop: pitched-down sine thump + low noise body, long tail"""
    d = 2.4; t = tt(d); x = np.sin(2 * np.pi * (38 + 70 * np.exp(-t * 9)) * t) * env(len(t), 0.003, 3.2)
    x += lp(noise(d), 160) * env(len(t), 0.002, 6) * 0.5; return np.tanh(1.8 * reverb(x, 2.5, 0.25))
def hit(**_):
    """cinematic impact: low tom + metallic-free noise burst into a hall"""
    d = 1.6; t = tt(d); x = np.sin(2 * np.pi * (90 + 120 * np.exp(-t * 22)) * t) * env(len(t), 0.002, 7)
    x += bp(noise(d), 120, 1800) * env(len(t), 0.001, 18) * 0.7; return np.tanh(1.5 * reverb(x, 2.0, 0.4))
def riser(d=1.4, **_):
    """reverse swell into a reveal: filtered noise + rising tone, ends abruptly on the beat"""
    n = noise(d); k = np.linspace(0, 1, len(n)); x = (lp(n, 350) * (1 - k) + lp(n, 2800) * k) * k ** 2.5
    x += sweep(110, 440, d) * k ** 3 * 0.4; return x / (np.abs(x).max() + 1e-9)
def cwhoosh(d=0.7, **_):
    """dark cinematic pass-by: slow low-mid noise sweep with a sub swell"""
    n = noise(d); k = np.sin(np.pi * np.linspace(0, 1, len(n))); x = bp(n, 150, 1200) * k ** 2
    x += np.sin(2 * np.pi * 55 * tt(d)) * k ** 2 * 0.5; return reverb(x / (np.abs(x).max() + 1e-9), 1.2, 0.3)
def scratch(**_):
    """record scratch (for 'just kidding' turns)"""
    d = 0.45; t = tt(d); f = 900 * (1 - t / d) + 200; x = bp(noise(d), 600, 3500) * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f / SR) * 0.02 * SR / 200))
    return x * env(len(t), 0.002, 4)
def heartbeat_c(**_):
    one = lambda d, f: np.sin(2 * np.pi * f * tt(d)) * env(int(d * SR), 0.004, 7)
    x = np.concatenate([one(0.18, 52), np.zeros(int(0.1 * SR)), one(0.22, 46) * 0.75]); return lp(reverb(x, 0.8, 0.2), 260)

# every soft/cartoon cue becomes a cinematic one
CINE_MAP = dict(pop='hit', plop='hit', boing='heartbeat_c', sparkle='riser', ching='boom', thud='hit', slam='boom', gulp='hit',
                tock='heartbeat_c', zip='cwhoosh', whoosh='cwhoosh', slide='cwhoosh', bubbles='riser', sizzle='riser', alarm='alarm', inhale='inhale', heartbeat='heartbeat_c')
FX.update(boom=boom, hit=hit, riser=riser, cwhoosh=cwhoosh, scratch=scratch, heartbeat_c=heartbeat_c)
LEVEL.update(boom=-7, hit=-12, riser=-16, cwhoosh=-16, scratch=-14, heartbeat_c=-9)

def music_cinema(hits):
    """A minor: sub drone + detuned string pad (Am F C E, 8 s per chord) + pulse that builds across the video.
    Swells into each big hit, drops out for a beat right after it (that 'silence before the boom' feel)."""
    t = np.arange(N) / SR; x = np.zeros(N)
    build = 0.45 + 0.55 * np.clip(t / max(1.0, DUR * 0.85), 0, 1)
    for f, g in [(55.0, 0.55), (82.41, 0.28)]: x += np.sin(2 * np.pi * f * t + 0.4 * np.sin(t * 0.21)) * g
    chords = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [130.81, 196.0, 261.63], [164.81, 207.65, 246.94]]
    seg = 8.0
    for k in range(int(DUR / seg) + 1):
        st = int(k * seg * SR); n = min(int(seg * SR), N - st)
        if n <= 0: break
        tt_ = np.arange(n) / SR; e = np.minimum(1, tt_ / 2.0) * np.minimum(1, (seg - tt_) / 2.0)
        pad = np.zeros(n)
        for f in chords[k % 4]:
            for dt in (-0.6, 0.0, 0.7):                                   # detuned voices ~ strings
                ph = 2 * np.pi * (f + dt) * tt_; pad += (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) / 9
        x[st:st + n] += lp(pad, 1400) * e * 0.55
    beat = 60 / 76                                                        # low pulse, like a slow heartbeat, gets stronger
    one = np.sin(2 * np.pi * 48 * tt(0.25)) * env(int(0.25 * SR), 0.003, 8)
    for k in range(int(DUR / beat)):
        i = int(k * beat * SR)
        if i + len(one) < N: x[i:i + len(one)] += one * 0.5 * build[i] ** 2
    x *= build
    for h in hits:                                                        # swell into hits, dip after
        i = int(h * SR); a = max(0, i - int(1.2 * SR)); x[a:i] *= np.linspace(1, 1.6, i - a)
        b = min(N, i + int(0.6 * SR)); x[i:b] *= np.linspace(0.15, 1, b - i)
    x = lp(x, 2400); fade = np.ones(N); fo = int(1.5 * SR); fade[-fo:] = np.linspace(1, 0, fo); fi = int(0.6 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    return x / (np.abs(x).max() + 1e-9) * fade

def load_audio(f):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64); return a


mix = np.zeros((N, 2))
# voice
vf = P / 'data/narration.wav'
voice = None
if vf.exists():
    v = load_audio(vf)[:N]; voice = np.zeros((N, 2)); voice[:len(v)] = v
    rms = np.sqrt(np.mean(voice ** 2) + 1e-12); voice *= db(-19) / rms
    mix += voice
# music
mus = script.get('music', 'cinema')
CINEMA = mus not in ('bed',)                                                    # cartoon sounds only with the old 'bed'
if CINEMA:                                                                      # remap cues; add risers before the big hits
    big = []
    for c in cj['cues']:
        c['type'] = CINE_MAP.get(c['type'], c['type'])
        if c['type'] == 'boom': big.append(c['t'])
    cj['cues'] += [{'t': max(0, h - 1.35), 'type': 'riser', 'dur': 1.35} for h in big]
    cuts = [c for c in cj['cues'] if c['type'] == 'cwhoosh']                  # a sub boom on every 3rd cut, like a trailer
    cj['cues'] += [{'t': c['t'] + 0.05, 'type': 'boom', 'gain': 0.7} for c in cuts[2::3]]
if mus and mus != 'none':
    hits = [c['t'] for c in cj['cues'] if c['type'] == 'boom']
    m = music_bed() if mus == 'bed' else music_tension() if mus == 'tension' else music_cinema(hits) if mus == 'cinema' else None
    if m is None:
        a = load_audio(P / mus)[:N]; m = np.zeros(N); m[:len(a)] = a.mean(1); m /= np.abs(m).max() + 1e-9
    m = np.stack([m, m], 1) * db((-21 if CINEMA else -24) if voice is not None else -18)
    if voice is not None:                                                        # duck under the voice
        lev = np.abs(voice.mean(1)); lev = signal.lfilter([1 - 0.9995], [1, -0.9995], lev); lev /= lev.max() + 1e-9
        m *= (1 - (0.4 if CINEMA else 0.55) * np.clip(lev * 3, 0, 1))[:, None]
    mix += m
# effects. Scene-aware: each scene's cue is voiced by a matching sound from the CC0 uisfx 'studio' pack (sfx/studio),
# e.g. emails 'receive', code 'typing', a wrong answer 'error'. 'ui:<name>' in a scene picks a pack sound directly.
# Anything not mapped (cut whooshes) stays procedural.
import os
PACK = os.environ.get('SFX_PACK', 'studio')
SCENE_SFX = {
 ('stick', 'pop'): 'reaction', ('stick', 'boing'): 'badge',
 ('welcome', 'pop'): 'start', ('welcome', 'sparkle'): 'achievement',
 ('endcard', 'zip'): 'forward', ('endcard', 'pop'): 'select',
 ('follow', 'pop'): 'press', ('follow', 'boing'): 'notification',
 ('breakdown', 'slide'): 'expand', ('breakdown', 'pop'): 'select',
 ('graph', 'slide'): 'processing', ('graph', 'pop'): 'complete',
 ('board', 'slide'): 'typing', ('board', 'slam'): 'delete', ('board', 'pop'): 'error',
 ('emailx', 'pop'): 'receive', ('emailx', 'slam'): 'blocked',
 ('loop', 'slide'): 'processing', ('loop', 'pop'): 'complete',
 ('filter', 'pop'): 'drop', ('stack', 'slide'): 'drop', ('stack', 'sparkle'): 'badge',
 ('hierarchy', 'pop'): 'progress-step', ('phones', 'pop'): 'unlock',
 ('netdiagram', 'pop'): 'select', ('netdiagram', 'slide'): 'streaming', ('netdiagram', 'sparkle'): 'connect',
 ('neurons', 'sparkle'): 'streaming', ('neuron', 'pop'): 'select', ('versus', 'pop'): 'snap',
 ('table', 'pop'): 'paste', ('route', 'pop'): 'notification', ('gallery', 'pop'): 'snap', ('gallery', 'slide'): 'drop', ('gallery', 'sparkle'): 'badge',
}
UI_LEVEL = {'typing': -19, 'processing': -20, 'streaming': -20, 'reaction': -16, 'paste': -17, 'snap': -16, 'select': -16, 'drop': -16}
_cache = {}
def pack_sound(name):
    f = P / 'sfx' / PACK / (name + '.mp3')
    if not f.exists(): return None
    if f not in _cache: _cache[f] = load_audio(f).mean(1)
    return _cache[f]
for c in cj['cues']:
    typ = c['type']; name = typ[3:] if typ.startswith('ui:') else SCENE_SFX.get((c.get('scene'), typ))
    x = pack_sound(name) if name else None
    if x is not None:
        if c.get('dur') and len(x) > c['dur'] * SR * 1.2:
            n0 = int(c['dur'] * SR * 1.2); x = x[:n0] * np.minimum(1, (n0 - np.arange(n0)) / (0.08 * SR))
        x = x * db(UI_LEVEL.get(name, -14)) * c.get('gain', 1.0) / (np.abs(x).max() + 1e-9)
    else:
        fn = FX.get(typ)
        if not fn: print('unknown cue type, skipped:', typ); continue
        x = fn(**({'d': c['dur']} if c.get('dur') else {}))
        x = lp(x, 5000 if not CINEMA else 9000) * db(LEVEL[typ]) * c.get('gain', 1.0) / (np.abs(x).max() + 1e-9) * 0.9
    i = int(c['t'] * SR); n = min(len(x), N - i)
    if n > 0 and i >= 0: pan = c.get('pan', 0.0); mix[i:i + n, 0] += x[:n] * (1 - max(0, pan)); mix[i:i + n, 1] += x[:n] * (1 + min(0, pan))
# master: gentle soft-clip, peak -1 dBFS
mix = np.tanh(mix * 1.2) / 1.2
mix *= db(-1) / (np.abs(mix).max() + 1e-9)
wavfile.write(P / 'data/mix.wav', SR, (mix * 32767).astype(np.int16))
if CINEMA:   # loud and punchy like the big shorts (about -14 LUFS)
    tmp = P / 'data/mix_ln.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(P / 'data/mix.wav'), '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', str(SR), str(tmp)], check=True)
    tmp.replace(P / 'data/mix.wav')
print(f"data/mix.wav: {DUR:.2f} s · voice: {'yes' if voice is not None else 'NO (captions-only)'} · music: {mus} · {len(cj['cues'])} cues")
