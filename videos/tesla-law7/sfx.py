"""Synthesised sound effects, timed to the animation events in anim.js.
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

# ===================== cue sheet =====================
# 1. lights coming on across the city
place(0.0, fade_inout(hum(s(2)), 0.8, 1.0) * 0.05)
for i in range(12): place(0.3 + i * 0.27 + R.random() * 0.1, ding(1800 + R.random() * 1400, 0.5), 0.08, R.random() * 1.6 - 0.8)
place(1.2, ding(1320, 1.4), 0.2)
# 2–3. lonely hotel room, bills falling
place(s(2) - 0.2, fade_inout(wind(e(3) - s(2) + 1.4), 1.0, 1.0), 0.18)
place(s(2) - 0.2, fade_inout(hum(e(3) - s(2) + 1.2, 120) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 7.3 * tt(e(3) - s(2) + 1.2)))), 0.6, 0.6), 0.025)
place(s(2) + 0.6, pop(), 0.25)
for i in range(9): place(s(3) + i * 0.13 + 0.42, paper(), 0.35, 0.4)
place(s(3) + 0.2, pop(400, 900), 0.25)
# 4. name reveal — thunder + electric arcs
place(s(4) - 0.45, thunder(3.0), 0.75)   # lands in the pause before the name
for t0 in onsets(s(4), s(5) - 0.1, lambda t: math.sin(t * 17), 0.2): place(t0, crackle(0.18), 0.35, R.random() - 0.5)
place(s(4) + 0.15, whoosh(0.6, 300, 1800), 0.2)
# 5. 1884 — stamp + ship horn
place(s(5) - 0.17, thud(80, 0.6, 1.4), 0.9)   # stamp lands in the pause before '1884'
t = tt(1.1); horn = filt(np.sign(np.sin(2 * np.pi * 110 * t)) + np.sign(np.sin(2 * np.pi * 138.6 * t)), 'lowpass', 600) * np.sin(np.pi * t / 1.1) ** 0.5
place(s(5) + 0.75, horn, 0.08, -0.6)
# 6–7. footsteps, Edison appears, camera flashes
for k in range(30):
    t0 = s(6) - 0.3 + k * math.pi / 7
    if t0 > s(6) - 0.3 + 2.3 * 0.95: break
    place(t0, step(), 0.25, -0.3)
place(s(7) - 0.2, whoosh(0.45), 0.2)
for i in range(3):
    for kk in range(-2, 10):
        t0 = (kk - i * 0.37) / 1.3
        if s(7) - 0.2 < t0 < s(8) - 0.1: place(t0, flash(), 0.22, R.random() - 0.5)
place(s(7) + 0.3, pop(), 0.2)
# 8. writing
place(s(8) + 0.1, scribble(e(8) - s(8)), 0.5)
place(s(8) + 0.2, pop(), 0.18)
# 9. broken generators
place(s(9), fade_inout(rumble(s(10) - s(9) + 0.2), 0.3, 0.4), 0.12)
for t0 in onsets(s(9), s(10) - 0.1, lambda t: math.sin(t * 13), 0.3): place(t0, crackle(0.15), 0.3, -0.3)
for t0 in onsets(s(9), s(10) - 0.1, lambda t: math.sin(t * 11 + 2), 0.4): place(t0, crackle(0.15), 0.3, 0.3)
place(s(9) + 0.4, pop(350, 800), 0.25)
for i in range(3): place(s(9) + 0.5 + i * 0.25, np.sin(2 * np.pi * 880 * tt(0.12)) * np.exp(-tt(0.12) * 10), 0.06)
# 10–11. promise + money bag
place(s(10) + 0.2, pop(), 0.22)
place(s(11) - 0.1, coins(), 0.25)
place(s(11) - 0.1, ding(1760, 1.0), 0.15)
# 12–13. months of work, done
place(s(12), fade_inout(rumble(s(13) - s(12)), 0.3, 0.3), 0.08)
k = math.ceil((s(12) * 10 - math.pi / 2) / (2 * math.pi))
while True:
    t0 = (math.pi / 2 + 2 * math.pi * k) / 10; k += 1
    if t0 >= s(13): break
    if t0 > s(12) - 0.05: place(t0, metal(820, 0.45), 0.15, -0.4)
place(s(12) + 0.3, pop(), 0.15)
place(s(13) + 0.1, ding(1046, 1.4), 0.28); place(s(13) + 0.22, ding(1568, 1.2), 0.22)
place(s(13), fade_inout(hum(e(13) - s(13) + 0.6, 90), 0.2, 0.4), 0.04)
# 14–16. asks for money -> silence -> "American humor"
for kk in range(3): place(s(14) + kk * 0.33, step(soft=True), 0.2, -0.4)
place(s(14) + 0.4, pop(600, 1500), 0.2)
place(s(15) - 0.45, heartbeat(), 0.45); place(s(15) + 0.9, heartbeat(), 0.25)
place(s(16) - 0.42, pop(900, 300, 0.12), 0.45)            # money dream bursts (in the pause before the quote)
place(s(16) - 0.38, glass(), 0.4)                         # screen cracks
place(s(16) - 0.40, boom(1.2, 55), 0.7)                  # emotional hit
# 17–21. question to the viewer
place(s(17), whoosh(0.5, 300, 1500), 0.2); place(s(17) + 0.05, pop(400, 1000, 0.12), 0.25)
place(s(18) + 0.3, whoosh(1.0, 2000, 400), 0.18)          # Tesla becomes "you"
place(s(18) + 0.6, pop(), 0.22)
place(s(19) - 0.1, creak(0.7), 0.3, -0.7)
for kk in range(3): place(s(19) + 0.1 + kk * 0.12, metal(1400, 0.2), 0.08, -0.7)   # chain rattle
place(s(20) - 0.1, swell(1.2, 330), 0.06, 0.7)
tk = s(21)
while tk < e(21) + 0.3: place(tk, np.sin(2 * np.pi * (2600 if int((tk - s(21)) * 2) % 2 == 0 else 2000) * tt(0.03)) * np.exp(-tt(0.03) * 200), 0.18); tk += 0.5
place(s(21) - 0.6, heartbeat(), 0.35)
# 22. Tesla walks out through the door
place(s(22) - 0.3, creak(0.9), 0.35, 0.3)
place(s(22) - 0.2, swell(1.0, 262), 0.06, 0.3)
for kk in range(6): place(s(22) + kk * math.pi / 7, step(), 0.25, 0.2)
# 23. AC power — power-up and Tesla coil
t = tt(1.6); place(s(23) + 0.4, np.sin(2 * np.pi * np.cumsum(np.linspace(60, 240, len(t))) / SR) * (t / 1.6) * np.exp(-np.maximum(0, t - 1.4) * 15), 0.2)
place(s(23), fade_inout(hum(e(23) - s(23) + 0.5, 60), 0.5, 0.5), 0.05)
for t0 in onsets(s(23), s(24) - 0.1, lambda t: math.sin(t * 15), -0.3): place(t0, crackle(0.3), 0.3, -0.5)
for i in range(10): place(s(23) + 0.7 + i * 0.32, ding(2200 + R.random() * 1200, 0.4), 0.06, R.random() * 1.6 - 0.8)
# 24–25. Edison's fame
place(s(24) - 0.1, applause(e(25) - s(24) + 0.6) * np.minimum(1, np.maximum(0.15, 1 - np.maximum(0, tt(e(25) - s(24) + 0.6) - (s(25) - s(24))) * 1.5)), 0.3)
for i in range(4):
    for kk in range(0, 12):
        t0 = (kk - i * 0.29) / 1.7
        if s(24) - 0.1 < t0 < s(26) - 0.1: place(t0, flash(), 0.18, R.random() - 0.5)
for i in range(5): place(s(24) + i * 0.35, whoosh(0.35, 600, 2500), 0.12, R.random() - 0.5)
for i in range(3): place(s(24) + 0.3 + i * 0.6, pop(), 0.2)
place(s(25) + 0.2, pop(300, 600, 0.12), 0.2)
# 26–27. old Tesla alone
place(s(26) - 0.2, fade_inout(wind(e(27) - s(26) + 1.0), 0.8, 1.0), 0.2)
place(s(26) + 0.4, coo(), 0.25, 0.4); place(s(27) - 0.4, coo(1.1), 0.22, 0.4)
place(s(26) + 0.1, pop(300, 700), 0.2); place(s(26) + 0.2, pop(), 0.18); place(s(26) + 1.3, pop(), 0.18)
for i in range(3): place(s(27) + 0.2 + i * 0.3, paper(), 0.25, 0.4)
place(s(27) + 0.8, pop(), 0.15)
# 28–29. the book and LAW 7
place(s(28) - 0.4, whoosh(0.6, 200, 1500), 0.3)
place(s(28) - 0.35, boom(1.0, 50), 0.4)
place(s(28) + 0.5, pop(), 0.15)
place(s(29) - 0.55, whoosh(0.45, 300, 3000), 0.3)
place(s(29) - 0.2, boom(1.1, 45), 0.8); place(s(29) - 0.12, thud(70, 0.6, 1.5), 0.8)   # slam sits in the pause before 'Law 7'
place(s(29) + 0.9, whoosh(0.5, 800, 2500), 0.12); place(s(29) + 3.2, whoosh(0.5, 800, 2500), 0.12)
place(s(29) + 3.25, boom(1.4, 50), 0.3)
# 30–31. someone takes the credit
for i in range(9): place(s(30) - 0.6 + i * 0.22 + 0.22, thud(160 + i * 6, 0.18, 0.8), 0.3, -0.1)
for kk in range(3): place(s(31) - 0.4 + kk * 0.3, step(soft=True), 0.18, -0.5)
place(s(31) + 0.45, thud(90, 0.4, 1.2), 0.3); place(s(31) + 0.5, whoosh(0.4, 500, 2000), 0.15)
place(s(31) + 0.5, pop(900, 400, 0.14), 0.2)
# 32–33. talent + protect
place(s(32), ding(1568, 1.2), 0.25); place(s(32) + 0.2, pop(), 0.18); place(s(32) + 0.8, pop(500, 250, 0.12), 0.2)
place(s(33) + 0.15, metal(620, 0.8), 0.3); place(s(33) + 0.3, pop(), 0.18)
# 34–36. three tips
for t0 in [s(34), s(35), s(36)]: place(t0, pop(450, 1200, 0.1), 0.3); place(t0 + 1.0, ding(1760, 0.8), 0.18)
place(s(34) + 0.05, scribble(0.8), 0.6)
place(s(35) + 0.05, paper(), 0.4)
place(s(36), whoosh(0.5, 300, 1800), 0.18)
# 37–39. CTA
place(s(37) + 0.2, pop(), 0.25)
place(s(38), pop(), 0.22)
for kk in range(8): place(s(38) + 0.15 + kk * 0.11 + R.random() * 0.04, click(0.02), 0.25)
place(s(39), pop(400, 1100, 0.12), 0.28)
place(s(39) + 1.0, click(0.03), 0.5); place(s(39) + 1.0, pop(1200, 600, 0.05), 0.25)
place(s(39) + 1.3, ding(1976, 1.2), 0.3); place(s(39) + 1.45, ding(2637, 1.0), 0.18)

# ---- duck under the narration ----
if len(sys.argv) > 3:
    import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
    from duck import duck_gain
    mix *= duck_gain(sys.argv[3], N, floor=0.07)[:, None]          # -23 dB while speaking

# ---- master ----
peak = np.max(np.abs(mix)) + 1e-9
mix = np.tanh(mix / 2.7 * 2.2) / np.tanh(2.2) * 0.9   # fixed reference, so ducking is not undone by normalising   # soft limiter: keeps quiet effects audible next to big hits
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('sfx peak before normalise', round(float(peak), 2))
