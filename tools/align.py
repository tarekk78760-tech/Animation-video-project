"""Align SRT lines to the real voice-over.  Anchors (from transcription, seconds) fix
some line starts; the remaining lines are placed by DP on energy dips weighted by text length."""
import sys, json, subprocess, numpy as np
sys.path.insert(0, 'tools'); from srt import parse
SR = 16000
raw = subprocess.run(['ffmpeg','-v','error','-i','assets/voiceover.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
x = np.frombuffer(raw, np.float32); hop = int(.02*SR)
env = np.sqrt(np.convolve(x**2, np.ones(hop*3)/(hop*3), 'same'))[::hop]   # 20 ms frames
dur = len(x)/SR
db = 20*np.log10(env+1e-6)
lines = parse('assets/subtitles.srt'); n = len(lines)
chars = [len(t.replace(' ', '')) for *_, t in lines]
TITLE = 'ব্যাচেলর পয়েন্ট: একটি নাটক, নাকি একটি প্রজন্মের আবেগ?'
anchors = {1:5.29, 19:70.12, 20:71.82, 21:75.80, 22:79.51, 23:82.55, 24:84.17, 26:92.42, 27:98.93, 28:101.35,
           29:106.6, 30:109.82, 31:112.74, 32:115.44, 33:119.13, 34:121.45, 35:124.5, 36:128.8, 37:131.62, 38:134.0, 39:136.45}
def snap(t, w=.35):
    i0, i1 = int((t-w)/.02), int((t+w)/.02); k = i0+int(np.argmin(db[i0:i1]))
    # move to the end of the quiet stretch (speech onset)
    thr = db[k]+6
    while k+1 < len(db) and db[k+1] < thr: k += 1
    return k*.02
starts = {}
for i, t in anchors.items():
    starts[i] = snap(t, .3) if i not in (1,19,20,21,22,24,26,27,29,30,31,32,33,37,38,39) else t
# candidate frames: local energy minima
cand = [k for k in range(5, len(db)-5) if db[k] == db[k-5:k+6].min()]
def fill(a, b, ia, ib):   # lines ia..ib-1 between times a (start of ia) and b (start of ib)
    idx = list(range(ia, ib)); m = len(idx)-1
    if m <= 0: return
    tot = sum(chars[i-1] for i in idx); r = (b-a)/tot
    C = [k*.02 for k in cand if a+.6 < k*.02 < b-.6]
    cost_e = {c: (db[int(c/.02)]-db.max()) for c in C}
    INF = 1e18; best = [[INF]*len(C) for _ in range(m)]; prev = [[-1]*len(C) for _ in range(m)]
    def seg(d, i): e = chars[i-1]*r; return ((d-e)/e)**2*4
    for j, c in enumerate(C):
        best[0][j] = seg(c-a, idx[0]) + cost_e[c]/12
    for s in range(1, m):
        for j, c in enumerate(C):
            for q in range(j):
                v = best[s-1][q] + seg(c-C[q], idx[s]) + cost_e[c]/12
                if v < best[s][j]: best[s][j], prev[s][j] = v, q
    j = min(range(len(C)), key=lambda j: best[m-1][j] + seg(b-C[j], idx[-1]))
    for s in range(m-1, -1, -1):
        starts[idx[s+1]] = C[j]; j = prev[s][j]
keys = sorted(starts)
for a, b in zip(keys, keys[1:]): fill(starts[a], starts[b], a, b)
sil = subprocess.run(['ffmpeg','-i','assets/voiceover.mp3','-af','silencedetect=n=-40dB:d=0.15','-f','null','-'],capture_output=True,text=True).stderr
import re
ends = [float(v) for v in re.findall(r'silence_end: ([0-9.]+)', sil)]; durs = [float(v) for v in re.findall(r'silence_duration: ([0-9.]+)', sil)]
pauses = [(e-d, e) for e, d in zip(ends, durs)]
for i in starts:
    for a, b in pauses:
        if a-.15 <= starts[i] <= b+.05: starts[i] = round(b-.04, 3)
st = [starts[i] for i in range(1, n+1)]
assert all(b > a for a, b in zip(st, st[1:])), st
out = {"duration": round(dur+1.2, 3), "title": [0.0, round(st[0]-.05, 3)], "titleText": TITLE,
       "lines": [[round(st[i], 3), round((st[i+1] if i+1 < n else dur)-.05, 3)] for i in range(n)],
       "text": [t for *_, t in lines]}
open('video/timeline.js', 'w').write('window.TL=' + json.dumps(out, ensure_ascii=False) + ';')
for i, (a, b) in enumerate(out['lines']): print(f"{i+1:2d} {a:7.2f}-{b:7.2f}  {lines[i][2][:40]}")
