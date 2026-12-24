"""Make (and optionally publish) one What-If episode.

  python pipeline/run_episode.py                     next episode from state/progress.json, ElevenLabs voice, upload to Drive
  python pipeline/run_episode.py --ep 3              a specific episode
  python pipeline/run_episode.py --ep 1 --audio my.mp3   your own recorded voice instead of ElevenLabs (word times estimated)
  python pipeline/run_episode.py --ep 1 --estimate   no voice at all (free silent test render, word times estimated)
  python pipeline/run_episode.py --no-upload         render only (renders/ep-XXX.mp4)
  python pipeline/run_episode.py --ep 1 --check      validate the episode file only (money adds up, scenes exist, words found)

Env (GitHub secrets): ELEVENLABS_API_KEY · ELEVENLABS_VOICE_ID · ELEVENLABS_MODEL (default eleven_multilingual_v2)
                      GOOGLE_CLIENT_ID · GOOGLE_CLIENT_SECRET · GOOGLE_REFRESH_TOKEN (Drive upload, see README)
"""
import argparse, base64, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE, BUILD, RENDERS, STATE = ROOT / 'engine', ROOT / 'build', ROOT / 'renders', ROOT / 'state' / 'progress.json'
OUTRO = 0.9
SR_V = 44100


def log(*a): print('[run_episode]', *a, flush=True)
def sh(*cmd, cwd=None, env=None):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, env=env)
    out = (r.stdout or '') + (r.stderr or '')
    if r.returncode: raise SystemExit(f'FAILED: {" ".join(map(str, cmd))}\n{out[-3000:]}')
    return out
def duration(f): return float(sh('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)).strip())
def fmt(n):
    s = str(int(n)); head, tail = s[:-3], s[-3:]
    while len(head) > 2: tail = head[-2:] + ',' + tail; head = head[:-2]
    return '₹' + (head + ',' + tail if head else tail)


# Words the voice tends to get wrong, written the way they should SOUND (an episode can add more with "say": {"word": "spoken form"}).
SAY = {'फॉलो': 'फ़ॉलो', 'मैसेज': 'मेसेज', 'लाइट': 'लाइट', 'ओके': 'ओके'}


def tts_text(t, say=None):
    """What the voice reads. A pause "…" inside a line becomes a comma-pause (a full stop there makes Hindi drop its pitch
    as if the sentence ended); at the end of a line it becomes "।". Pronunciation fixes from SAY + the episode's "say"."""
    t = re.sub(r'\s*(…|\.\.\.)\s*$', '।', t.strip())
    t = re.sub(r'\s*(…|\.\.\.)\s*', ', ', t)
    t = re.sub(r',\s*([।?!])', r'\1', t)
    fix = {**SAY, **(say or {})}
    t = ' '.join(fix.get(w, w) if w in fix else next((w.replace(k, v, 1) for k, v in fix.items() if w.startswith(k) and not w[len(k):].strip('।?!,.')), w) for w in t.split())
    return re.sub(r'\s+', ' ', t).strip()


def validate(ep):
    assert ep.get('lines'), 'episode has no lines'
    for i, ln in enumerate(ep['lines']):
        assert not re.search(r'[0-9०-९]', ln['tts']), f'line {i}: write numbers as Hindi words in "tts" (सात, तीस, दस) so they are said naturally; digits are fine in "caps"'
    spent = 0
    for i, ln in enumerate(ep['lines']):
        assert ln.get('tts'), f'line {i} missing "tts" (what the voice says)'
        for chunk in (ln.get('caps') or '').split('|'):
            if chunk.strip(): assert chunk.count('*') == 1, f'line {i} caption chunk "{chunk.strip()}" needs exactly one *yellow word'
        for sc in ln.get('scenes', []):
            assert 'type' in sc, f'line {i}: a scene without "type"'
            for k in ('at', 'from', 'coin_at'):
                if sc.get(k): assert sc[k].lower() in tts_text(ln['tts']).lower(), f'line {i}: "{k}": "{sc[k]}" is not a spoken word of this line'
            spent += int(sc.get('spend', 0))
    if ep.get('balance') is not None and ep.get('must_spend_all', True):
        bal = int(ep['balance'])
        assert spent == bal, f'money does not add up: balance {fmt(bal)} but the scenes spend {fmt(spent)} (difference {fmt(abs(bal - spent))})'
    return spent


# ---------- voice (ElevenLabs with per-character timestamps) ----------
def _decode(mp3_bytes):
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', str(SR_V), '-f', 'f32le', 'pipe:1'], input=mp3_bytes, capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def _tts_line(text, prev, nxt, key, voice, model, vs):
    import requests
    body = {'text': text, 'model_id': model, 'voice_settings': vs}
    if prev: body['previous_text'] = prev
    if nxt: body['next_text'] = nxt
    for attempt in range(3):
        r = requests.post(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128',
                          headers={'xi-api-key': key, 'Content-Type': 'application/json'}, json=body, timeout=120)
        if r.ok: break
        log(f'ElevenLabs error {r.status_code}: {r.text[:300]}')
        if r.status_code in (400, 401, 402, 403, 404, 422) and attempt == 2 or r.status_code in (401, 402): raise SystemExit(f'ElevenLabs refused the request ({r.status_code}); fix the key, voice or plan, then re-run')
        time.sleep(5 * (attempt + 1))
    else: raise SystemExit('ElevenLabs failed 3 times')
    j = r.json(); audio = _decode(base64.b64decode(j['audio_base64']))
    al = j['alignment']; cs, ce, ch = al['character_start_times_seconds'], al['character_end_times_seconds'], al['characters']
    words, cur = [], None
    for i, c in enumerate(ch):
        if c.strip():
            if cur is None: cur = [cs[i], ce[i]]
            else: cur[1] = ce[i]
        elif cur is not None: words.append(tuple(cur)); cur = None
    if cur is not None: words.append(tuple(cur))
    return audio, words


def voice_speed(ep):
    """Speaking speed, applied inside the voice engine (natural), never by speeding the audio up afterwards."""
    return float(ep.get('speed', os.environ.get('VOICE_SPEED', '1.1')))


def voice_for(ep, ln, engine):
    """A line's "voice" names a character in ep["voices"]; returns that character's settings (or {})."""
    return (ep.get('voices') or {}).get(ln.get('voice', 'narrator'), {})


def elevenlabs(ep, out_mp3):
    import numpy as np
    key, voice = os.environ['ELEVENLABS_API_KEY'], os.environ.get('ELEVENLABS_VOICE_ID')
    if not voice: raise SystemExit('ELEVENLABS_VOICE_ID is not set')
    model = os.environ.get('ELEVENLABS_MODEL', 'eleven_multilingual_v2')
    base = {'stability': 0.42, 'similarity_boost': 0.8, 'style': 0.35, 'use_speaker_boost': True, **ep.get('voice_settings', {})}
    texts = [tts_text(ln['tts'], ep.get('say')) for ln in ep['lines']]
    sp = voice_speed(ep)
    parts, lines, t = [], [], 0.0
    for i, tx in enumerate(texts):
        prev = ' '.join(texts[max(0, i - 2):i]); nxt = texts[i + 1] if i + 1 < len(texts) else ''
        cv = voice_for(ep, ep['lines'][i], 'elevenlabs'); vid = cv.get('elevenlabs') or voice
        vs = {**base, **cv.get('settings', {}), 'speed': round(max(0.7, min(1.2, sp * float(cv.get('slow', 1.0)))), 3)}   # ElevenLabs' own speed: no squashed vowels
        try: a, w = _tts_line(tx, prev, nxt, key, vid, model, vs)
        except SystemExit as ex:
            if vid == voice: raise
            log(f'  line {i}: character voice {vid} failed ({ex}); using the default voice'); a, w = _tts_line(tx, prev, nxt, key, voice, model, vs)
        a = character_fx(a, {'drama': cv.get('drama', 0)}, natural=True)                     # real voices: no pitch shifting, only a little room
        s0 = max(0.0, (w[0][0] if w else 0) - 0.04); e0 = min(len(a) / SR_V, (w[-1][1] if w else len(a) / SR_V) + 0.08)
        a = a[int(s0 * SR_V):int(e0 * SR_V)]; w = [(s - s0, e - s0) for s, e in w]          # trim silence at both ends
        lines.append([(s + t, e + t) for s, e in w])
        gap = 0.28 if re.search(r'[.?!।]$', tx) else 0.12
        parts += [a, np.zeros(int(gap * SR_V), np.float32)]; t += len(a) / SR_V + gap
        log(f'  line {i}: {len(a) / SR_V:.1f}s')
    full = np.concatenate(parts)
    raw = out_mp3.with_suffix('.raw.f32'); raw.write_bytes(full.astype(np.float32).tobytes())
    sh('ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR_V), '-ac', '1', '-i', str(raw),
       '-af', 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=90,loudnorm=I=-16:TP=-1.5:LRA=7',
       '-ar', str(SR_V), '-b:a', '192k', str(out_mp3))
    raw.unlink()
    return lines


def character_fx(a, v, natural=False):
    """Per-character colour: "pitch" < 1 = older/deeper (tempo kept), "drama" adds a little room and weight."""
    import numpy as np
    pitch = float(v.get('pitch', 1.0)); slow = float(v.get('slow', 1.0)); drama = float(v.get('drama', 0.0 if natural else 0.25))
    if abs(pitch - 1) < 0.005 and abs(slow - 1) < 0.005 and drama <= 0: return a
    chain = []
    if abs(pitch - 1) >= 0.005: chain += [f'asetrate={int(SR_V * pitch)}', f'aresample={SR_V}', f'atempo={1 / pitch:.4f}']
    if abs(slow - 1) >= 0.005: chain += [f'atempo={slow:.4f}']
    if drama > 0: chain += [f'aecho=0.8:0.6:{int(40 + 30 * drama)}|{int(90 + 60 * drama)}:{0.18 * drama:.2f}|{0.12 * drama:.2f}', 'bass=g=3:f=120', 'acompressor=threshold=-18dB:ratio=3:attack=4:release=80']
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR_V), '-ac', '1', '-i', 'pipe:0', '-af', ','.join(chain), '-f', 'f32le', '-ar', str(SR_V), '-ac', '1', 'pipe:1'],
                       input=a.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def kokoro(ep, out_mp3):
    """Free offline voices (Kokoro, Hindi: hm_omega hm_psi hf_alpha hf_beta). Word times are spread over each line's real audio.
    Needs: pip install kokoro-onnx soundfile + KOKORO_DIR with kokoro-v1.0.onnx and voices-v1.0.bin (github.com/thewh1teagle/kokoro-onnx releases)."""
    import numpy as np
    from kokoro_onnx import Kokoro
    d = Path(os.environ.get('KOKORO_DIR', ROOT / 'models' / 'kokoro'))
    k = Kokoro(str(d / 'kokoro-v1.0.onnx'), str(d / 'voices-v1.0.bin'))
    parts, lines, t = [], [], 0.0
    for i, ln in enumerate(ep['lines']):
        v = voice_for(ep, ln, 'kokoro'); tx = tts_text(ln['tts'], ep.get('say'))
        a, sr = k.create(tx, voice=v.get('kokoro', 'hm_omega'), speed=voice_speed(ep) * float(v.get('kokoro_speed', 1.0)) * float(v.get('slow', 1.0)), lang={'en': 'en-us'}.get(ep.get('language', 'hi'), ep.get('language', 'hi')))
        a = np.asarray(a, dtype=np.float32)
        if sr != SR_V:
            r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', 'pipe:0', '-f', 'f32le', '-ar', str(SR_V), '-ac', '1', 'pipe:1'], input=a.tobytes(), capture_output=True, check=True)
            a = np.frombuffer(r.stdout, dtype=np.float32).copy()
        a = character_fx(a, {**v, 'slow': 1.0})
        lvl = np.abs(a); on = np.where(lvl > 0.02 * lvl.max())[0]
        if len(on): a = a[max(0, on[0] - int(0.03 * SR_V)):on[-1] + int(0.08 * SR_V)]
        dur = len(a) / SR_V; toks = tx.split(); wts = [len(w) + 2 for w in toks]; tot = sum(wts); acc = 0; tw = []
        for w in wts: s0 = t + dur * acc / tot; acc += w; tw.append((s0, t + dur * acc / tot - 0.02))
        lines.append(tw)
        gap = float(ln.get('pause', 0.35 if re.search(r'[.?!।]$', tx) else 0.15))
        parts += [a, np.zeros(int(gap * SR_V), np.float32)]; t += dur + gap
        log(f'  line {i} [{ln.get("voice", "narrator")}]: {dur:.1f}s')
    full = np.concatenate(parts); raw = out_mp3.with_suffix('.raw.f32'); raw.write_bytes(full.astype(np.float32).tobytes())
    sh('ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR_V), '-ac', '1', '-i', str(raw), '-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', str(SR_V), '-b:a', '192k', str(out_mp3))
    raw.unlink(); return lines


def estimate(ep, gap=0.32, t0=0.3):
    """Word times without a voice: ~0.12 s + 0.06 s per letter (Hindi pace)."""
    t, res = t0, []
    for ln in ep['lines']:
        tw = []
        for w in tts_text(ln['tts']).split():
            d = 0.12 + len(w) * 0.06; tw.append((t, t + d * 0.9)); t += d + (0.16 if re.search(r'[,:]$', w) else 0.28 if re.search(r'[.?!।]$', w) else 0)
        res.append(tw); t += gap
    # calibrate to the real ElevenLabs Hindi pace (~8 characters a second before the speed-up), so test renders match real ones
    sp = voice_speed(ep)
    target = t0 + sum(len(ln['tts']) for ln in ep['lines']) / (8.0 * sp)
    f = target / t
    return [[(s * f, e * f) for s, e in tw] for tw in res], target


def word_list(ep, tts_times):
    words, out_lines = [], []
    for i, (ln, tw) in enumerate(zip(ep['lines'], tts_times)):
        toks = tts_text(ln['tts']).split()
        if len(tw) != len(toks): log(f'note: line {i} has {len(toks)} words but {len(tw)} timings; matching by position')
        for k, w in enumerate(toks):
            s, e = tw[min(k, len(tw) - 1)] if tw else (0, 0.1)
            words.append({'w': w, 'line': i, 's': round(s, 3), 'e': round(e, 3)})
        lw = [w for w in words if w['line'] == i]
        for a, b in zip(lw, lw[1:]):
            if b['s'] <= a['s']: b['s'] = round(a['s'] + 0.06, 3)
        out_lines.append({'i': i, 'text': ln['tts'], 'start': lw[0]['s'], 'end': max(tw[-1][1] if tw else 0, lw[-1]['s'] + 0.1)})
    return words, out_lines


# ---------- 3D episodes (engine3d/<project>: three.js, rendered in software WebGL) ----------
def validate_3d(ep):
    assert ep.get('lines'), 'episode has no lines'
    for i, ln in enumerate(ep['lines']):
        assert not re.search(r'[0-9०-९]', ln['text']), f'line {i}: write numbers as words in "text" (seven, three hundred)'
        for ch in ln['caps'].split('|'): assert ch.count('*') == 1, f'line {i}: caption chunk "{ch.strip()}" needs exactly one *yellow word'


def run_3d(ep, n, state, a):
    validate_3d(ep)
    B = ROOT / 'build3d'
    if B.exists(): shutil.rmtree(B)
    shutil.copytree(ROOT / ep['project'], B); (B / 'data').mkdir(exist_ok=True)
    ep2 = {**ep, 'lines': [{**ln, 'tts': ln['text']} for ln in ep['lines']]}
    mp3 = B / 'data' / 'voice.mp3'; lead, outro = float(ep.get('lead', 0.35)), float(ep.get('outro', 1.2))
    tts_times = kokoro(ep2, mp3) if (a.kokoro or os.environ.get('VOICE_ENGINE') == 'kokoro') else elevenlabs(ep2, mp3)
    vd0 = duration(mp3); chars = sum(len(l['text']) for l in ep['lines']); exp = chars / (11.0 if a.kokoro else float(ep.get('cps', 8.0))) / voice_speed(ep)
    log(f'voice {vd0:.1f}s (expected ~{exp:.0f}s)')
    if not (0.45 * exp < vd0 < 2.2 * exp): raise SystemExit('voice length looks wrong: refusing to publish')
    sh('ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-af', f'adelay={int(lead * 1000)}:all=1', '-ar', '48000', '-ac', '2', str(B / 'data' / 'narration.wav'))
    words, lines = [], []
    for i, (ln, tw) in enumerate(zip(ep['lines'], tts_times)):
        toks = ln['text'].split()
        if len(tw) != len(toks): log(f'note: line {i} has {len(toks)} words but {len(tw)} timings; matching by position')
        lw = []
        for k, w in enumerate(toks):
            s0, e0 = tw[min(k, len(tw) - 1)] if tw else (0, 0.1); s0 += lead; e0 += lead
            if lw and s0 <= lw[-1]['s']: s0 = lw[-1]['s'] + 0.06
            lw.append({'w': w, 'line': i, 's': round(s0, 3), 'e': round(max(e0, s0 + 0.05), 3)})
        words += lw; lines.append({'i': i, 'text': ln['text'], 'start': lw[0]['s'], 'end': lw[-1]['e']})
    dur = round(max(vd0 + lead, lines[-1]['end']) + outro, 3)
    (B / 'data' / 'words.json').write_text(json.dumps(words, ensure_ascii=False, indent=1))
    (B / 'data' / 'lines.json').write_text(json.dumps({'duration': dur, 'lines': lines}, ensure_ascii=False, indent=1))
    sc = json.loads((B / 'script.json').read_text()); sc['lines'] = [{'text': l['text'], 'caps': l['caps']} for l in ep['lines']]
    sc['music'] = ep.get('music', sc.get('music')); (B / 'script.json').write_text(json.dumps(sc, ensure_ascii=False, indent=1))
    env = {**os.environ, 'SOFTWARE_GL': '1', 'FPS': '24', 'QS': os.environ.get('QS3D', '&res=1&aa=4&shadow=2048')}
    run = lambda *c: subprocess.run(c, cwd=B, env=env, capture_output=True, text=True)
    r = run('node', 'tools/capture.mjs', 'check')
    if 'CHECK OK' not in r.stdout: raise SystemExit('3D engine check failed:\n' + (r.stdout + r.stderr)[-3000:])
    log(f'check ok · {dur:.1f} s'); 
    if a.check: return
    r = run('node', 'tools/capture.mjs', 'cues'); r.returncode and sys.exit('cues failed: ' + r.stderr[-1500:])
    sh(sys.executable, 'tools/mix.py', '.', cwd=B)
    RENDERS.mkdir(exist_ok=True); silent = B / 'silent.mp4'; out = RENDERS / f'ep-{n:03d}.mp4'
    upto = os.environ.get('RENDER_TO')                                           # test renders: only the first N seconds
    T0 = time.time(); r = subprocess.run(['node', 'tools/capture.mjs', 'video', str(silent), *(['0', upto] if upto else [])], cwd=B, env=env, text=True)
    if r.returncode: raise SystemExit('3D render failed')
    log(f'3D render took {(time.time() - T0) / 60:.1f} min')
    # the cut leads each line by ~80 ms, so the soundtrack goes 70 ms earlier (measured with the soundtrack sync check)
    sh('ffmpeg', '-v', 'error', '-y', '-i', str(silent), '-ss', '0.07', '-i', str(B / 'data' / 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow',
       '-pix_fmt', 'yuv420p', '-af', 'apad,loudnorm=I=-14:TP=-1.5', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', str(out))
    tt = float(ep.get('thumb_at', 1.0)); tt = tt if tt >= 0 else dur + tt
    thumb = RENDERS / f'ep-{n:03d}-thumbnail.jpg'
    r = run('node', 'tools/capture.mjs', 'frames', str(B / 'thumb'), f'{min(tt, (float(upto) if upto else dur) - 0.5):.2f}')
    th = sorted((B / 'thumb').glob('*.jpg')) if (B / 'thumb').exists() else []
    if th: shutil.copy(th[0], thumb)
    else: log('thumbnail failed (video still fine)'); thumb = None
    vd = duration(out); log(f'rendered {out.name} ({vd:.1f}s, {out.stat().st_size / 1e6:.1f} MB)')
    if not upto and abs(vd - dur) > 1.0: raise SystemExit('rendered length does not match the timeline')
    if vd > 178: raise SystemExit('video is over the 3-minute Shorts limit')
    return out, thumb


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ep', type=int); ap.add_argument('--audio'); ap.add_argument('--estimate', action='store_true')
    ap.add_argument('--no-upload', action='store_true'); ap.add_argument('--draft', action='store_true'); ap.add_argument('--check', action='store_true')
    ap.add_argument('--force', action='store_true', help='upload even if this episode was already posted')
    ap.add_argument('--kokoro', action='store_true', help='free offline voices (no ElevenLabs), for test renders')
    a = ap.parse_args()
    state = json.loads(STATE.read_text()) if STATE.exists() else {'next_ep': 1, 'log': []}
    queue = state.get('queue', [])
    n = a.ep or (queue[0] if queue else state['next_ep'])
    epf = ROOT / 'episodes' / f'ep-{n:03d}.json'
    if not epf.exists():
        log(f'No episode file for episode {n} ({epf.name}) yet: nothing to post this slot.'); return
    ep = json.loads(epf.read_text()); is3d = ep.get('engine') == '3d'; spent = 0 if is3d or ep.get('engine') == 'prebuilt' else validate(ep)
    posted = [e for e in state.get('log', []) if e.get('ep') == n]
    if posted and not (a.no_upload or a.estimate or a.check or a.force):
        raise SystemExit(f'episode {n} was already posted on {posted[-1]["at"]} ({posted[-1].get("drive")}). Not uploading it again. Use --force (or the workflow\'s "force" box) if you really want a second copy.')
    log(f'episode {n}: {ep.get("title")} · spends {fmt(spent)}' if ep.get('balance') else f'episode {n}: {ep.get("title")}')

    if ep.get('engine') == 'prebuilt':                                              # already rendered and mixed locally: just post it
        out = RENDERS / f'ep-{n:03d}.mp4'; RENDERS.mkdir(parents=True, exist_ok=True); shutil.copy(ROOT / ep['video'], out)
        thumb = RENDERS / f'ep-{n:03d}-thumbnail.jpg'
        r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(ep.get('thumb_at', 1.0)), '-i', str(out), '-frames:v', '1', '-q:v', '2', str(thumb)])
        if r.returncode != 0: thumb = None
        log('prebuilt video:', out)
        if a.check: return
        publish(ep, n, state, a, out, thumb); return
    if is3d:
        res = run_3d(ep, n, state, a)
        if a.check: return
        out, thumb = res
    else:
        out, thumb = render_2d(ep, n, a)
        if out is None: return
    publish(ep, n, state, a, out, thumb)


def render_2d(ep, n, a):
    if BUILD.exists(): shutil.rmtree(BUILD)
    shutil.copytree(ENGINE, BUILD); (BUILD / 'data').mkdir(exist_ok=True)
    mp3 = BUILD / 'data' / 'voice.mp3'

    if a.estimate or a.check:
        tts_times, end = estimate(ep); audio_dur = end
    elif a.audio:
        shutil.copy(a.audio, mp3); audio_dur = duration(mp3)
        tts_times, end = estimate(ep); f = (audio_dur - 0.3) / end
        tts_times = [[(s * f, e * f) for s, e in tw] for tw in tts_times]
    elif a.kokoro or os.environ.get('VOICE_ENGINE') == 'kokoro':
        tts_times = kokoro(ep, mp3); audio_dur = duration(mp3)
    else:
        tts_times = elevenlabs(ep, mp3); audio_dur = duration(mp3)
    speed = voice_speed(ep)
    if not (a.estimate or a.check):
        chars = sum(len(l['tts']) for l in ep['lines']); exp = chars / (11.0 if a.kokoro else 8.0) / speed
        log(f'voice {audio_dur:.1f}s (expected ~{exp:.0f}s)')
        if not (0.45 * exp < audio_dur < 2.2 * exp): raise SystemExit('voice length looks wrong: refusing to publish')
        sh('ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-ar', '48000', '-ac', '2', str(BUILD / 'data' / 'narration.wav'))

    words, lines = word_list(ep, tts_times)
    dur = round(max(audio_dur, lines[-1]['end']) + OUTRO, 3)
    (BUILD / 'data' / 'words.json').write_text(json.dumps(words, ensure_ascii=False, indent=1))
    (BUILD / 'data' / 'lines.json').write_text(json.dumps({'duration': dur, 'lines': lines}, ensure_ascii=False, indent=1))
    script = {k: ep[k] for k in ('balance', 'music', 'maxShot', 'cover') if k in ep}; script['title'] = ep.get('title', ''); script['lines'] = ep['lines']
    (BUILD / 'script.json').write_text(json.dumps(script, ensure_ascii=False, indent=1))

    chk = sh('node', 'tools/capture.mjs', 'check', cwd=BUILD)
    if 'CHECK OK' not in chk: raise SystemExit('engine check failed:\n' + chk[-3000:])
    log(f'check ok · {dur:.1f} s')
    if a.check: print(chk); return None, None
    sh('node', 'tools/capture.mjs', 'cues', cwd=BUILD)
    sh(sys.executable, 'tools/mix.py', '.', cwd=BUILD)
    RENDERS.mkdir(exist_ok=True)
    out = RENDERS / f'ep-{n:03d}.mp4'
    sh('node', 'tools/capture.mjs', 'video', str(out), *(['--draft'] if a.draft else []), cwd=BUILD)
    thumb_dir = BUILD / 'thumb'
    r = subprocess.run(['node', 'tools/capture.mjs', 'frames', str(thumb_dir), '0.5'], cwd=BUILD, capture_output=True, text=True, env={**os.environ, 'QS': '&cover=1'})
    thumb = RENDERS / f'ep-{n:03d}-thumbnail.jpg'
    if r.returncode == 0 and list(thumb_dir.glob('*.jpg')): shutil.copy(sorted(thumb_dir.glob('*.jpg'))[0], thumb)
    else: log('thumbnail failed (video still fine):', (r.stderr or '')[-300:]); thumb = None
    sh('node', 'tools/capture.mjs', 'sheet', str(RENDERS / f'ep-{n:03d}-sheet.jpg'), '1.5', '8', cwd=BUILD)
    vd = duration(out); log(f'rendered {out.name} ({vd:.1f}s, {out.stat().st_size / 1e6:.1f} MB)')
    if vd > 178: raise SystemExit(f'video is {vd:.0f}s: over the 3-minute Shorts limit. Shorten the script (or raise "speed").')
    if vd > 95: log(f'WARNING: {vd:.0f}s is long for a short (aim for 60-90 s); trim the next scripts')
    if abs(vd - dur) > 1.0: raise SystemExit('rendered length does not match the timeline')
    return out, thumb


def publish(ep, n, state, a, out, thumb):
    link = None
    if not a.no_upload and not a.estimate and not a.kokoro and not os.environ.get('RENDER_TO'):
        from upload_drive import upload, upload_thumbnail
        post = ep.get('post', {})
        link = upload(out, f'What If {n:02d} - {ep.get("title", "")}.mp4', post.get('title', ''), post.get('description', ''), post.get('tags', []))
        log('uploaded:', link)
        if thumb:
            try: log('thumbnail:', upload_thumbnail(thumb, f'What If {n:02d} - {ep.get("title", "")} - thumbnail.jpg'))
            except Exception as ex: log('thumbnail upload failed (video already uploaded):', ex)
        if n in state.get('queue', []): state['queue'].remove(n)
        elif not a.ep or a.ep == state['next_ep']:
            state['next_ep'] = n + 1
        state.setdefault('log', []).append({'ep': n, 'title': ep.get('title'), 'at': time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime()), 'drive': link})
        STATE.parent.mkdir(exist_ok=True); STATE.write_text(json.dumps(state, indent=1, ensure_ascii=False))
    print(json.dumps({'ep': n, 'video': str(out), 'drive': link}, ensure_ascii=False))


if __name__ == '__main__':
    sys.path.insert(0, str(Path(__file__).parent))
    main()
