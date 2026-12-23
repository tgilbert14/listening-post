#!/usr/bin/env python3
"""Records night one's cast into src/night/voices.mp3 (clips end to end) and voices.json (name -> [byte offset, bytes, seconds]).

  pip install onnxruntime numpy phonemizer-fork espeakng-loader addict regex && pip install --no-deps misaki     # and ffmpeg on the path
  node tools/night-lines.js > lines.json
  python3 tools/make-voices.py lines.json MODEL_DIR WORK_DIR

MODEL_DIR is kokoro-multi-lang-v1_0 (Apache 2.0) from the sherpa-onnx tts-models release. WORK_DIR keeps one mp3 per clip, so
only new or changed lines are recorded, and a line already on the tape keeps the recording it has. Most of the tape was
performed by ElevenLabs voices through Higgsfield and cut into lines by word timings; this script fills any gap with Kokoro.
Nothing here runs in the browser or in the build."""
import sys, os, re, json, hashlib, subprocess
from concurrent.futures import ProcessPoolExecutor
# voice: (model speaker, speed, pitch)
CAST = {'wil': (26, 1.0, 1.0), 'mar': (18, .9, .9), 'deep': (18, .8, .78), 'you0': (24, 1.0, .97), 'you1': (23, 1.0, 1.0), 'low': (27, .98, .9), 'mid': (25, 1.14, 1.0), 'cox': (11, 1.0, .95), 'num': (21, .8, .97), 'high': (20, 1.06, 1.07),
        'wife': (9, .98, .98), 'hus': (16, .92, .95), 'wid': (13, .86, .88), 'joan': (20, .9, .94), 'harb': (12, .92, .96), 'priest': (17, .86, .94), 'wha': (6, .92, 1.0), 'whb': (6, .92, .82), 'jean': (4, 1.04, .97), 'dot': (7, 1.0, 1.05), 'blok': (18, 1.02, .97),
        'ann': (14, .94, .92), 'orb': (15, .88, 1.0),
        'chess': (19, .95, 1.02), 'old': (26, .84, .86), 'dj': (6, .86, .95), 'chip': (2, 1.04, 1.06), 'crab': (21, 1.08, 1.05), 'cast': (24, .88, .9), 'child': (23, .98, 1.24), 'cmd': (26, .94, .93)}
ONE = 'oh one two three four five six seven eight nine'.split()
def spoken(v, x):
    if v == 'num': x = re.sub(r'\b(\d)(\d)\b', lambda m: f'{ONE[int(m[1])]}, {ONE[int(m[2])]}', x)
    for a, b in (('’', "'"), ('“', ''), ('”', ''), ('Cooee', 'Coo-ee'), ('number 1.', 'number one.'), ('FALSE HOUSE', 'false house'), ('HOUSE', 'House'), ('kHz', 'kilohertz'), ('Orrin', 'Orin')): x = x.replace(a, b)
    return re.sub(r'^\.\.\.\s*', '', x)
def name(k): return hashlib.sha1(f"2|{k}|{CAST[k.split('|')[0]]}|{spoken(*k.split('|', 1))}".encode()).hexdigest()[:16] + '.mp3'
T = None
def record(job):
    global T
    import numpy as np
    k, D, W = job; v, x = k.split('|', 1); sid, speed, pitch = CAST[v]
    if T is None:
        import onnxruntime as ort, espeakng_loader as L; from phonemizer.backend.espeak.wrapper import EspeakWrapper as E; E.set_library(L.get_library_path()); E.set_data_path(L.get_data_path())
        from misaki import espeak; o = ort.SessionOptions(); o.intra_op_num_threads = 2; ids = {}
        for q in open(f'{D}/tokens.txt', encoding='utf8').read().split('\n'):
            if q: a, b = q.rsplit(' ', 1); ids[a] = int(b)
        T = (ort.InferenceSession(f'{D}/model.onnx', o), espeak.EspeakG2P(language='en-gb'), ids, np.fromfile(f'{D}/voices.bin', '<f4').reshape(-1, 510, 1, 256))
    net, g2p, ids, voices = T; ph = g2p(spoken(v, x)); ph = (ph[0] if isinstance(ph, tuple) else ph).replace('ˌɛsˌAʧˈAʧ', 'ʃʃʃ'); tok = [ids[c] for c in ph if c in ids]; lost = {c for c in ph if c not in ids}
    if lost: print('no sound for', lost, 'in', k, flush=True)
    a = net.run(None, {'tokens': np.array([[0, *tok, 0]], np.int64), 'style': voices[sid][len(tok)].astype(np.float32), 'speed': np.array([speed / pitch], np.float32)})[0].reshape(-1); loud = np.flatnonzero(np.abs(a) > .006)
    a = a[max(0, loud[0] - 2400):loud[-1] + 3000] if len(loud) else a; q = np.sort(np.abs(a))[int(len(a) * .95)]; a = np.tanh(a * (.32 / max(q, 1e-3))) * .8
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(int(24000 * pitch)), '-ac', '1', '-i', '-', '-ar', '16000', '-c:a', 'libmp3lame', '-b:a', '24k', '-write_xing', '0', '-id3v2_version', '0', f'{W}/{name(k)}.part'.replace('.mp3.part', '.part.mp3')], input=a.astype('<f4').tobytes(), check=True)
    os.replace(f'{W}/{name(k)}'.replace('.mp3', '.part.mp3'), f'{W}/{name(k)}'); return k
def main():
    lines, D, W = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]; os.makedirs(W, exist_ok=True); here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/night/')
    if os.path.exists(here + 'voices.json'):  # a line that is already on the tape keeps its recording, whoever made it
        old, tape = json.load(open(here + 'voices.json')), open(here + 'voices.mp3', 'rb').read()
        for k in lines:
            if k in old and not os.path.exists(f'{W}/{name(k)}'): open(f'{W}/{name(k)}', 'wb').write(tape[old[k][0]:old[k][0] + old[k][1]])
    todo = [(k, D, W) for k in lines if not os.path.exists(f'{W}/{name(k)}')]
    print(len(todo), 'to record', flush=True)
    if todo:
        with ProcessPoolExecutor(2) as ex:
            for i, k in enumerate(ex.map(record, todo)):
                if i % 40 == 0: print(i, k, flush=True)
    out, idx = bytearray(), {}
    for k in sorted(lines):
        b = open(f'{W}/{name(k)}', 'rb').read(); idx[k] = [len(out), len(b), round(len(b) / 3000, 2)]; out += b
    open(here + 'voices.mp3', 'wb').write(out); json.dump(idx, open(here + 'voices.json', 'w'), ensure_ascii=False, indent=0)
    print(len(idx), 'clips', round(len(out) / 1024), 'KB', round(len(out) / 3000), 'seconds')
if __name__ == '__main__': main()
