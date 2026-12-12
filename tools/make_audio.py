#!/usr/bin/env python3
"""Озвучка курсу: кожне німецьке слово/речення -> audio/<fnv1a32>.mp3

Голос: Piper TTS, de_DE thorsten (high), ліцензія датасету CC0
  pip install piper-tts
  curl -L -o voice.onnx https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/high/de_DE-thorsten-high.onnx
  curl -L -o voice.onnx.json https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/high/de_DE-thorsten-high.onnx.json
  python3 tools/make_audio.py voice.onnx
Потрібен ffmpeg. Уже наявні файли не перегенеровуються.
Ім'я файлу = FNV-1a 32 біт від нормалізованого тексту (та сама функція в index.html і uroky/say.js).
"""
import os
os.environ.setdefault('OMP_NUM_THREADS', '1')
import glob, html, json, os, re, subprocess, sys, tempfile, unicodedata, wave
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio')

def norm(s):
    s = unicodedata.normalize('NFC', s)
    s = re.sub(r'\s+—\s+', ', ', s)      # «1 — eins» -> «1, eins»
    return re.sub(r'\s+', ' ', s).strip()

def key(s):
    h = 0x811c9dc5
    for b in norm(s).encode('utf-8'):
        h ^= b; h = (h * 0x01000193) & 0xffffffff
    return '%08x' % h

def texts():
    S = set()
    c = json.load(open(os.path.join(ROOT, 'course.json'), encoding='utf-8'))
    for l in c['lessons']:
        S.add(l.get('de', ''))
        for w in l.get('words', []): S.update([w.get('de', ''), w.get('ex', ''), w.get('spell', ''), w.get('forms', '')])
        for d in l.get('dialogue', []): S.add(d.get('de', ''))
        for i in l.get('idioms', []): S.update([i.get('de', ''), i.get('ex', '')])
        for x in (l.get('nums') or {}).get('items', []): S.update([x.get('de', ''), x.get('ex', '')])
    # усе, що позначено lang="de" на статичних сторінках уроків
    rx = re.compile(r'<(\w+)[^>]*\blang="de"[^>]*>(.*?)</\1>', re.S)
    for f in glob.glob(os.path.join(ROOT, 'uroky', '*', 'index.html')) + [os.path.join(ROOT, 'uroky', 'index.html')]:
        for _, inner in rx.findall(open(f, encoding='utf-8').read()):
            S.add(html.unescape(re.sub(r'<[^>]+>', '', inner)))
    return sorted({norm(s) for s in S if s and norm(s) and re.search(r'[A-Za-zÄÖÜäöüß0-9]', s)})

V = None
def init(model):
    global V
    import onnxruntime as ort
    from piper import PiperVoice
    _IS = ort.InferenceSession
    def one_thread(path, sess_options=None, **kw):  # кожен процес — один потік, інакше процеси душать один одного
        o = sess_options or ort.SessionOptions(); o.intra_op_num_threads = 1; o.inter_op_num_threads = 1
        return _IS(path, sess_options=o, **kw)
    ort.InferenceSession = one_thread
    V = PiperVoice.load(model)

def make(s):
    from piper import SynthesisConfig
    dst = os.path.join(OUT, key(s) + '.mp3')
    if os.path.exists(dst): return 0
    fd, wav = tempfile.mkstemp(suffix='.wav'); os.close(fd)
    with wave.open(wav, 'wb') as w: V.synthesize_wav(s, w, syn_config=SynthesisConfig(length_scale=1.08))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-ar', '22050', '-b:a', '40k', '-f', 'mp3', dst + '.part'], check=True)
    os.replace(dst + '.part', dst)
    os.remove(wav)
    return 1

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    T = texts()
    keys = {}
    for s in T:
        k = key(s)
        if k in keys and keys[k] != s: sys.exit(f'колізія хешу: {s!r} / {keys[k]!r}')
        keys[k] = s
    print(len(T), 'фраз')
    with ProcessPoolExecutor(os.cpu_count(), initializer=init, initargs=(sys.argv[1],)) as ex:
        n = sum(ex.map(make, T, chunksize=16))
    print('нових файлів:', n)
    json.dump(sorted(keys), open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
