"""Original score for the campaign documentary: soft memorial piano that turns hopeful. Usage: python3 music.py out.wav duration [voice.wav]
With voice.wav the score dips ~21 dB under every spoken word."""
import sys, wave
import numpy as np

SR = 44100
out, dur = sys.argv[1], float(sys.argv[2])
n = int(SR * dur)
mix = np.zeros(n)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

import re
_src = open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'timings.js')).read()
_L = [None] + [(float(x), float(y)) for x, y in re.findall(r'\[(\d+\.\d+),\s*(\d+\.\d+)\]', _src.split('const L')[1].split('];')[0])]
s = lambda k: _L[k][0]
# (start, end, mood) — emotional memorial piano that turns hopeful, following the script
CUES = [
    (0.0, s(10) - 0.3, 'sad'),        # a man leaves… late Farid Member… he is no longer with us
    (s(10) - 0.3, s(13) - 0.4, 'story'),  # his memory and ideals carried forward by his nephew
    (s(13) - 0.4, s(18) - 0.3, 'rise'),   # name reveal, ideals through work, true honour
    (s(18) - 0.3, s(26) - 0.3, 'hope'),   # politics = standing with people, candidate card
    (s(26) - 0.3, s(29) - 0.3, 'sad'),    # uncle is not beside him today…
    (s(29) - 0.3, s(32) - 0.3, 'story'),  # good deeds live on for generations
    (s(32) - 0.3, dur, 'hope'),           # final card
]
PROG = {
    'sad': [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [36, 43, 48, 52, 55], [40, 47, 52, 56, 59]],     # Am F C E
    'story': [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [36, 43, 48, 52, 55], [43, 50, 55, 59, 62]],   # Am F C G
    'rise': [[41, 48, 53, 57, 60], [43, 50, 55, 59, 62], [45, 52, 57, 60, 64], [48, 55, 60, 64, 67]],    # F G Am C
    'hope': [[36, 43, 48, 52, 55], [43, 50, 55, 59, 62], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60]],    # C G Am F
}

def add(start, sig):
    i0 = int(start * SR)
    if i0 >= n: return
    sig = sig[: n - i0]; mix[i0:i0 + len(sig)] += sig

def ramp(L, a, r):
    e = np.ones(L); ai, ri = max(1, int(a * SR)), max(1, int(r * SR))
    e[:min(ai, L)] = np.linspace(0, 1, ai)[:L]; e[-min(ri, L):] *= np.linspace(1, 0, ri)[-min(ri, L):]; return e

def pad(start, length, notes, vol):
    L = int(length * SR); tt = np.arange(L) / SR; s = np.zeros(L)
    for m in notes:
        f = hz(m); s += np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.004 * tt) + 0.15 * np.sin(2 * np.pi * 2 * f * tt)
    add(start, vol * s * ramp(L, 0.9, 1.2))

def pluck(start, m, vol, decay=3.0):
    L = int(1.8 * SR); tt = np.arange(L) / SR; f = hz(m)
    e = np.exp(-tt * decay) * np.minimum(1, tt * 300)
    add(start, vol * e * (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt) + 0.1 * np.sin(6 * np.pi * f * tt)))

def boom(start, vol=0.9, f0=60):
    L = int(1.6 * SR); tt = np.arange(L) / SR
    f = f0 * np.exp(-tt * 1.2); ph = 2 * np.pi * np.cumsum(f) / SR
    add(start, vol * np.sin(ph) * np.exp(-tt * 2.2))
    noise = np.random.default_rng(int(start * 100)).standard_normal(int(0.25 * SR)) * np.exp(-np.arange(int(0.25 * SR)) / SR * 18)
    add(start, vol * 0.25 * noise)

def tick(start, vol=0.25, f=2400):
    L = int(0.03 * SR); tt = np.arange(L) / SR
    add(start, vol * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 200))

for (a, b, mood) in CUES:
    seg = b - a
    if mood in PROG:
        bar = {'sad': 4.0, 'story': 3.2, 'rise': 2.8, 'hope': 2.8}[mood]
        vol = {'sad': 0.035, 'story': 0.03, 'rise': 0.035, 'hope': 0.032}[mood]
        prog = PROG[mood]; k = 0; t0 = a
        while t0 < b:
            ch = prog[k % 4]
            pad(t0, min(bar + 1.2, b - t0 + 1.0), ch, vol)
            if mood == 'sad':  # sparse piano
                for j, m in enumerate([ch[2] + 12, ch[3] + 12, ch[4] + 12]):
                    if t0 + j * 1.2 < b: pluck(t0 + j * 1.2, m, 0.09, 2.2)
            else:  # 8th-note arpeggio, gets busier in story/rise
                step = bar / (8 if mood != 'hope' else 6)
                arp = [ch[2], ch[3], ch[4], ch[3]]
                for j in range(int(bar / step)):
                    tt = t0 + j * step
                    if tt < b: pluck(tt, arp[j % 4] + 12, 0.06 if mood != 'rise' else 0.075, 3.5)
            # bass
            L = int(min(bar, b - t0) * SR); tb = np.arange(L) / SR
            add(t0, 0.05 * np.sin(2 * np.pi * hz(ch[0] - 12) * tb) * ramp(L, 0.2, 0.5))
            t0 += bar; k += 1
    elif mood == 'shock':
        pad(a, seg + 1.0, [33, 40, 46], 0.04)      # dissonant low drone (tritone)
    elif mood == 'tension':
        pad(a, seg + 1.0, [40, 47, 52, 53], 0.03)  # suspended, unresolved
    elif mood == 'dark':
        pad(a, seg + 1.0, [33, 40, 45, 48], 0.04)

# dip under the narration
if len(sys.argv) > 3:
    sys.path.insert(0, __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', 'lib'))
    from duck import duck_gain
    DUCK = duck_gain(sys.argv[3], n, floor=0.09)
else:
    DUCK = None
# soft lowpass, fades, normalise
mix = np.convolve(mix, np.ones(5) / 5, mode='same')
fade = np.ones(n); fi, fo = int(0.8 * SR), int(2.0 * SR)
fade[:fi] = np.linspace(0, 1, fi); fade[-fo:] = np.linspace(1, 0, fo)
mix = mix * fade
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.85
if DUCK is not None: mix = mix * DUCK
d = int(0.012 * SR); right = np.concatenate([np.zeros(d), mix[:-d]])
st = (np.stack([mix, right], 1) * 32767).astype(np.int16)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
