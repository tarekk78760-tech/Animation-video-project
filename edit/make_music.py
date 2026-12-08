#!/usr/bin/env python3
"""Synthesises a soft, royalty-free acoustic background track (warm pad,
plucked guitar-like arpeggio, round bass, light shaker) and writes it to
media/music/bg_music.wav.  Usage: python3 edit/make_music.py [seconds]
"""
import os, sys, wave
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

SR = 44100
LENGTH = float(sys.argv[1]) if len(sys.argv) > 1 else 118.0
BPM = 78
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)

def hz(n):  # midi -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)

# D major: D - A - Bm - G (I V vi IV), one chord per bar
CHORDS = [
    (50, [62, 66, 69, 74]),   # D
    (45, [61, 64, 69, 73]),   # A
    (47, [62, 66, 71, 74]),   # Bm
    (43, [62, 67, 71, 74]),   # G
]
N = int(LENGTH * SR)
pad = np.zeros(N); pluck = np.zeros(N); bass = np.zeros(N); shaker = np.zeros(N)


def env(n, a, r):
    e = np.ones(n)
    ai, ri = int(a * SR), int(r * SR)
    e[:ai] = np.linspace(0, 1, ai)
    e[-ri:] *= np.linspace(1, 0, ri)
    return e


def karplus(freq, dur, bright=0.5):
    n = int(dur * SR); p = int(SR / freq)
    buf = rng.uniform(-1, 1, p)
    out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.996 * (bright * buf[i % p] + (1 - bright) * buf[(i + 1) % p])
    return out


lp_pad = butter(2, 1800, 'low', fs=SR, output='sos')
bar_i, t = 0, 0.0
pluck_cache = {}
while t < LENGTH:
    root, notes = CHORDS[bar_i % 4]
    s = int(t * SR); n = min(int(BAR * 1.15 * SR), N - s)
    if n <= 0:
        break
    tt = np.arange(n) / SR
    # pad: detuned soft saws, slow attack
    p = sum(np.sin(2 * np.pi * hz(m) * (1 + d) * tt) * 0.6 + 0.25 * np.sin(4 * np.pi * hz(m) * (1 + d) * tt)
            for m in notes[:3] for d in (-0.003, 0.003))
    pad[s:s + n] += sosfilt(lp_pad, p) * env(n, 0.9, 0.9) * 0.05
    # bass: round sine on beat 1 and 3
    for b in (0, 2):
        bs = s + int(b * BEAT * SR); bn = min(int(1.8 * BEAT * SR), N - bs)
        if bn > 0:
            bt = np.arange(bn) / SR
            bass[bs:bs + bn] += np.sin(2 * np.pi * hz(root) * bt) * np.exp(-bt * 1.6) * 0.22
    # pluck arpeggio, 8th notes (starts after the intro bar)
    if bar_i >= 1:
        pattern = [0, 1, 2, 3, 2, 1, 2, 3]
        for k, idx in enumerate(pattern):
            ps = s + int(k * BEAT / 2 * SR)
            note = notes[idx]
            key = note
            if key not in pluck_cache:
                pluck_cache[key] = karplus(hz(note), 1.6, 0.55)
            w = pluck_cache[key]; pn = min(len(w), N - ps)
            if pn > 0:
                vel = 0.13 if k % 2 == 0 else 0.09
                pluck[ps:ps + pn] += w[:pn] * vel * (1 + rng.uniform(-.08, .08))
    # very light shaker on off-beats from bar 4
    if bar_i >= 4:
        hp = butter(2, 6000, 'high', fs=SR, output='sos')
        for k in range(8):
            ss = s + int((k + 0.5) * BEAT / 2 * SR); sn = min(int(0.06 * SR), N - ss)
            if sn > 0:
                shaker[ss:ss + sn] += sosfilt(hp, rng.normal(0, 1, sn)) * np.exp(-np.arange(sn) / SR * 60) * 0.025
    bar_i += 1
    t += BAR

dry = pad + pluck + bass + shaker
# simple stereo reverb (exponentially decaying noise impulse)
ir_n = int(2.2 * SR)
decay = np.exp(-np.arange(ir_n) / SR * 2.8)
irL = rng.normal(0, 1, ir_n) * decay; irR = rng.normal(0, 1, ir_n) * decay
irL /= np.sqrt((irL ** 2).sum()); irR /= np.sqrt((irR ** 2).sum())
wetL = fftconvolve(dry, irL)[:N]; wetR = fftconvolve(dry, irR)[:N]
L = dry * 0.8 + wetL * 0.35
R = dry * 0.8 + wetR * 0.35
fade = np.ones(N)
fade[:int(2 * SR)] = np.linspace(0, 1, int(2 * SR))
fade[-int(4 * SR):] = np.linspace(1, 0, int(4 * SR))
st = np.stack([L * fade, R * fade], axis=1)
st = st / np.abs(st).max() * 0.85

os.makedirs('media/music', exist_ok=True)
with wave.open('media/music/bg_music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote media/music/bg_music.wav', round(LENGTH, 1), 's')
