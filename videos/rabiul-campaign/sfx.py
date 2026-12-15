"""Very light synthesised sound design for the campaign documentary, timed to anim.js.
Usage: python3 sfx.py out.wav duration [voice.wav]   (reads line timings from timings.js)
With voice.wav, effects are ducked ~20 dB under every spoken word so the narration always stays clear."""
import sys, re, wave, math
import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
out, dur = sys.argv[1], float(sys.argv[2])
N = int(SR * dur)
mix = np.zeros((N, 2))
R = np.random.default_rng(7)

# ---- timings from timings.js ----
src = open(__file__.rsplit('/', 1)[0] + '/timings.js' if '/' in __file__ else 'timings.js').read()
pairs = re.findall(r'\[(\d+\.\d+),\s*(\d+\.\d+)\]', src.split('const L')[1].split('];')[0])
L = [None] + [(float(a), float(b)) for a, b in pairs]
s = lambda n: L[n][0]
e = lambda n: L[n][1]

# ---- dsp helpers ----
def filt(x, kind, f):
    if isinstance(f, (list, tuple)): f = [min(max(v, 20), SR / 2 - 100) for v in f]
    else: f = min(max(f, 20), SR / 2 - 100)
    return sosfilt(butter(2, f, kind, fs=SR, output='sos'), x)
def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return R.standard_normal(int(d * SR))
def env(d, a, decay):  # attack then exponential decay
    t = tt(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t * decay)
def place(t0, sig, vol=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or t0 < 0: return
    sig = sig[: N - i] * vol
    l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    mix[i:i + len(sig), 0] += sig * l * 1.414; mix[i:i + len(sig), 1] += sig * r * 1.414

# ---- sound library ----
def pop(f0=500, f1=1300, d=0.09):
    t = tt(d); f = np.linspace(f0, f1, len(t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40)
def ding(f=1320, d=1.2):
    t = tt(d); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * dk) for k, a, dk in [(1, 1, 3), (2.76, 0.4, 6), (5.4, 0.2, 10)])
def click(d=0.02):
    return filt(noise(d), 'highpass', 2500) * np.exp(-tt(d) * 300)
def whoosh(d=0.5, f0=400, f1=2500):
    x = noise(d); out = np.zeros_like(x); seg = 512
    for i in range(0, len(x), seg):
        k = i / len(x); fc = f0 + (f1 - f0) * k
        out[i:i + seg] = filt(x[i:i + seg], 'bandpass', [fc * 0.7, fc * 1.3])
    t = tt(d); return out * np.sin(np.pi * t / d) ** 2
def thud(f0=90, d=0.5, punch=1.0):
    t = tt(d); f = f0 * np.exp(-t * 6) + 30; s_ = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    return s_ + punch * 0.4 * filt(noise(d), 'lowpass', 1200) * np.exp(-t * 40)
def boom(d=2.0, f0=55):
    t = tt(d); f = f0 * np.exp(-t * 1.0) + 25; s_ = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8)
    return s_ + 0.5 * filt(noise(d), 'lowpass', 300) * np.exp(-t * 3)
def crackle(d=0.35, density=0.004):
    x = noise(d) * (R.random(int(d * SR)) < density); x = filt(x, 'highpass', 1500) * 6
    buzz = 0.2 * np.sign(np.sin(2 * np.pi * 120 * tt(d))) * filt(noise(d), 'lowpass', 3000)
    return np.tanh((x + buzz) * 1.5) * 0.35 * np.sin(np.pi * tt(d) / d)
def thunder(d=3.0):
    t = tt(d); crack = filt(noise(d), 'highpass', 800) * np.exp(-t * 14) * 1.2
    rumble = filt(noise(d), 'lowpass', 160) * (np.exp(-t * 1.1) * (1 + 0.5 * np.sin(t * 9))) * 2.2
    return crack + rumble
def paper(d=0.18):
    return filt(noise(d), 'bandpass', [1500, 6000]) * np.sin(np.pi * tt(d) / d) * 0.7
def step(d=0.12, soft=False):
    t = tt(d); return (np.sin(2 * np.pi * 70 * t) * np.exp(-t * 35) + 0.35 * filt(noise(d), 'bandpass', [300, 2000]) * np.exp(-t * 60)) * (0.6 if soft else 1)
def metal(f=900, d=0.5):
    t = tt(d); return (sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (8 + 4 * k)) / k for k in [1, 1.48, 2.31, 3.1]) + 0.5 * filt(noise(d), 'highpass', 2000) * np.exp(-t * 80))
def coins(d=0.9, n=14):
    out = np.zeros(int(d * SR))
    for _ in range(n):
        i = int(R.random() * 0.6 * SR); c = metal(2500 + R.random() * 2500, 0.3) * (0.4 + R.random() * 0.6)
        out[i:i + len(c)] += c[: len(out) - i]
    return out * 0.5
def glass(d=0.9):
    out = np.zeros(int(d * SR))
    for _ in range(30):
        i = int(R.random() * 0.35 * SR); c = filt(noise(0.06), 'highpass', 3500 + R.random() * 3000) * np.exp(-tt(0.06) * 60)
        out[i:i + len(c)] += c * (0.3 + R.random())
    return out + 0.4 * ding(3100, d)[: len(out)] * 0.3
def flash():
    t = tt(0.5); whine = np.sin(2 * np.pi * np.cumsum(np.linspace(2000, 4500, len(t))) / SR) * 0.15 * np.exp(-t * 6)
    c = np.zeros(len(t)); c[:int(0.03 * SR)] = click(0.03) * 2; return c + whine
def hum(d, f=60):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t) + 0.2 * np.sin(2 * np.pi * 3 * f * t))
def wind(d):
    x = filt(noise(d), 'bandpass', [150, 900]); t = tt(d); return x * (0.6 + 0.4 * np.sin(t * 0.9) * np.sin(t * 0.37 + 1))
def coo(d=0.9):
    t = tt(d); f = 330 + 50 * np.sin(2 * np.pi * 3 * t) - 40 * t
    s_ = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 12 * t)) * np.sin(np.pi * t / d)
    return filt(s_, 'lowpass', 900)
def creak(d=0.8):
    t = tt(d); f = 180 + 120 * np.sin(2 * np.pi * 1.3 * t) + 60 * R.standard_normal(len(t)).cumsum() / len(t) * 50
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return filt(saw, 'bandpass', [400, 2400]) * np.sin(np.pi * t / d) * 0.6
def heartbeat():
    return np.concatenate([thud(60, 0.18, 0), np.zeros(int(0.06 * SR)), thud(55, 0.3, 0) * 0.8])
def applause(d):
    out = np.zeros(int(d * SR))
    for _ in range(int(d * 90)):
        i = int(R.random() * (d - 0.05) * SR); c = filt(noise(0.03), 'bandpass', [800 + R.random() * 1500, 4000 + R.random() * 3000]) * np.exp(-tt(0.03) * 120)
        out[i:i + len(c)] += c * (0.3 + R.random() * 0.7)
    t = tt(d); return out * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.6)
def scribble(d):
    x = filt(noise(d), 'bandpass', [2000, 7000]); t = tt(d); return x * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 6 * t))) * 0.35
def rumble(d):
    t = tt(d); return (filt(noise(d), 'lowpass', 200) * 1.5 + 0.4 * np.sign(np.sin(2 * np.pi * 50 * t))) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t))
def swell(d=1.2, f=220):
    t = tt(d); return sum(np.sin(2 * np.pi * f * k * t) for k in [1, 1.5, 2]) * (t / d) ** 2 * np.exp(-np.maximum(0, t - d * 0.85) * 20)

def fade_inout(x, a=0.4, b=0.6):
    t = np.arange(len(x)) / SR; d = len(x) / SR
    return x * np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / b)

def onsets(t0, t1, fn, thr):  # times where fn(t) crosses up through thr (sampled at 30 fps like the video)
    res, prev = [], None
    for k in range(int(t0 * 30), int(t1 * 30)):
        t = k / 30; v = fn(t) > thr
        if v and prev is False: res.append(t)
        prev = v
    return res

def chirp():
    d = 0.09 + R.random() * 0.06; t = tt(d); f0 = 3200 + R.random() * 1800
    f = f0 + (R.random() * 1200 - 600) * t / d + 300 * np.sin(2 * np.pi * 40 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
def birds(d, rate=2.5):
    out = np.zeros(int(d * SR))
    for _ in range(int(d * rate)):
        i = int(R.random() * (d - 0.6) * SR)
        for k in range(1 + int(R.random() * 3)):
            c = chirp(); j = i + int(k * 0.13 * SR); out[j:j + len(c)] += c[: len(out) - j] * (0.4 + R.random() * 0.6)
    return out
def crickets(d):
    t = tt(d); return np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 30 * t) > 0.3) * (0.5 + 0.5 * (np.sin(2 * np.pi * 1.1 * t) > 0)) * 0.5
def chime(f=1568):  # soft bell for name reveals
    a = ding(f, 2.5) * 0.6; a[: int(2.0 * SR)] += ding(f * 1.5, 2.0) * 0.25; return a
def soft_whoosh(): return filt(whoosh(0.9, 250, 1400), 'lowpass', 2500)

# ===================== cue sheet (kept very light) =====================
# dusk village: breeze + distant birds
place(0.0, fade_inout(wind(s(4) + 0.5), 1.0, 1.5), 0.35)
place(0.3, fade_inout(birds(5.0, 1.2), 0.5, 1.0), 0.10, 0.4)
for k in range(10): place(s(2) - 0.2 + k * 0.25, ding(2093 + 220 * (k % 4), 0.8), 0.035, (k % 3 - 1) * 0.5)   # memories rising
# book + heart
place(s(4) - 0.4, soft_whoosh(), 0.20)
for k in range(3): place(s(4) - 0.1 + k * 1.25, paper(0.25), 0.18, 0.3)
place(s(5) - 0.3, swell(1.4, 330), 0.05)
# late Farid Member
place(s(6) - 0.5, soft_whoosh(), 0.20)
place(s(6) - 0.1, chime(1175), 0.20)
# empty chair at night
place(s(9) - 0.3, fade_inout(crickets(s(10) - s(9) + 0.6), 0.4, 0.6), 0.025, -0.3)
# memory flows to the nephew, dawn
place(s(10) - 0.3, soft_whoosh(), 0.18)
place(s(11), swell(2.0, 262), 0.04)
place(s(12) + 0.3, fade_inout(birds(4.0, 1.5), 0.6, 1.0), 0.08, 0.5)
place(s(13) - 0.15, chime(1568), 0.28)
# lamp hand-off
place(s(14) - 0.3, soft_whoosh(), 0.15)
place(s(16), swell(1.5, 392), 0.05)
place(s(17) - 0.1, chime(1319), 0.16)
# people, paddy fields
place(s(18) - 0.3, soft_whoosh(), 0.18)
place(s(19) - 0.4, fade_inout(birds(s(23) - s(19), 1.6), 1.0, 1.0), 0.07, -0.4)
place(s(19) - 0.4, fade_inout(wind(s(23) - s(19)), 1.0, 1.0), 0.18)
# candidate card
place(s(23) - 0.4, soft_whoosh(), 0.20)
place(s(25) - 0.15, chime(1568), 0.28)
# path ahead
place(s(26) - 0.3, soft_whoosh(), 0.16)
place(s(26), fade_inout(wind(s(29) - s(26)), 1.0, 1.0), 0.22)
for k in range(8): place(s(28) + k * 0.25, ding(1760 + 110 * (k % 3), 0.6), 0.03)
# tree + generations
place(s(29) - 0.3, soft_whoosh(), 0.16)
place(s(29), fade_inout(birds(s(32) - s(29), 1.4), 1.0, 1.0), 0.07, 0.3)
# final
place(s(32) - 0.3, soft_whoosh(), 0.20)
place(s(33) - 0.15, chime(1568), 0.30); place(s(33) + 0.05, chime(2093), 0.12)

# ---- duck under the narration ----
if len(sys.argv) > 3:
    import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
    from duck import duck_gain
    mix *= duck_gain(sys.argv[3], N, floor=0.07)[:, None]          # -23 dB while speaking

# ---- master ----
peak = np.max(np.abs(mix)) + 1e-9
mix = np.tanh(mix / 1.2 * 2.2) / np.tanh(2.2) * 0.9   # fixed reference, so ducking is not undone by normalising   # soft limiter: keeps quiet effects audible next to big hits
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('sfx peak before normalise', round(float(peak), 2))
