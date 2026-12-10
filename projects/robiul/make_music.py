#!/usr/bin/env python3
"""Synthesises an uplifting, campaign-style background track (march drums,
brass-like chords, strings pad, timpani) - royalty free, generated here.
Usage: python3 make_music.py <seconds> <out.wav>
"""
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
LENGTH = float(sys.argv[1]); OUT = sys.argv[2]
BPM = 100; BEAT = 60 / BPM; BAR = 4 * BEAT
N = int(LENGTH * SR)
rng = np.random.default_rng(3)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
lp = lambda f: butter(2, f, 'low', fs=SR, output='sos')
hp = lambda f: butter(2, f, 'high', fs=SR, output='sos')

# Bb major: Bb - Eb - F - Bb / Gm - Eb - F - F
PROG = [(46, [58, 62, 65]), (51, [58, 63, 67]), (53, [57, 60, 65]), (46, [58, 62, 65]),
        (43, [58, 62, 67]), (51, [58, 63, 67]), (53, [57, 60, 65]), (53, [57, 60, 63, 65])]

brass = np.zeros(N); pad = np.zeros(N); drums = np.zeros(N); bass = np.zeros(N)


def add(buf, start, sig):
    s = int(start * SR)
    if s >= N:
        return
    n = min(len(sig), N - s)
    buf[s:s + n] += sig[:n]


def saw(f, dur):
    t = np.arange(int(dur * SR)) / SR
    return 2 * ((t * f) % 1) - 1


def brass_note(m, dur, vel):
    sig = sum(saw(hz(m) * d, dur) for d in (0.997, 1.0, 1.003)) / 3
    n = len(sig); t = np.arange(n) / SR
    env = np.minimum(1, t / 0.03) * np.exp(-t * 1.2) * 0.8 + 0.2 * np.minimum(1, t / 0.03)
    env[-int(0.06 * SR):] *= np.linspace(1, 0, int(0.06 * SR))
    # brightness opens with the attack
    return sosfilt(lp(2600), sig * env) * vel


def kick():
    t = np.arange(int(0.35 * SR)) / SR
    f = 110 * np.exp(-t * 18) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def snare(v=1.0):
    t = np.arange(int(0.22 * SR)) / SR
    noise = sosfilt(hp(1500), rng.normal(0, 1, len(t))) * np.exp(-t * 22)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)
    return (noise * 0.6 + tone * 0.4) * v


def timpani(m):
    t = np.arange(int(1.6 * SR)) / SR
    return (np.sin(2 * np.pi * hz(m) * t) + 0.4 * np.sin(2 * np.pi * hz(m) * 1.5 * t)) * np.exp(-t * 2.2)


K, S_ = kick(), snare()
bars = int(LENGTH / BAR) + 1
for b in range(bars):
    t0 = b * BAR
    root, chord = PROG[b % 8]
    intro = b < 2
    # strings pad (always)
    n = int(BAR * 1.1 * SR); tt = np.arange(n) / SR
    p = sum(np.sin(2 * np.pi * hz(m - 12) * tt) + 0.3 * np.sin(2 * np.pi * hz(m) * tt) for m in chord)
    e = np.minimum(1, tt / 0.4) * np.minimum(1, (n / SR - tt) / 0.4)
    add(pad, t0, sosfilt(lp(1500), p * e) * 0.07)
    if b % 8 == 0:
        add(drums, t0, timpani(root - 12) * 0.5)
    if intro:
        # snare roll building into the march
        if b == 1:
            for k in range(16):
                add(drums, t0 + k * BEAT / 4, snare(0.15 + 0.5 * k / 16))
        continue
    # march drums
    for beat in range(4):
        add(drums, t0 + beat * BEAT, K * (0.9 if beat in (0, 2) else 0.6))
        if beat in (1, 3):
            add(drums, t0 + beat * BEAT, S_ * 0.55)
        add(drums, t0 + (beat + 0.5) * BEAT, snare(0.18))
    if b % 8 == 7:  # fill at the end of every phrase
        for k in range(8):
            add(drums, t0 + 2 * BEAT + k * BEAT / 4, snare(0.2 + 0.4 * k / 8))
    # bass on 1 and 3
    for beat in (0, 2):
        tt = np.arange(int(BEAT * 1.6 * SR)) / SR
        add(bass, t0 + beat * BEAT, np.sin(2 * np.pi * hz(root - 12) * tt) * np.exp(-tt * 2.5) * 0.35)
    # brass rhythm: long - short short - long
    for start, dur, vel in ((0, 1.4, 0.32), (1.5, 0.45, 0.22), (2.0, 0.45, 0.22), (2.5, 1.4, 0.28)):
        for m in chord:
            add(brass, t0 + start * BEAT, brass_note(m, dur * BEAT, vel / len(chord) * 1.8))

mix = drums * 0.8 + brass + pad + bass
# room reverb
ir = rng.normal(0, 1, int(1.4 * SR)) * np.exp(-np.arange(int(1.4 * SR)) / SR * 4)
ir /= np.sqrt((ir ** 2).sum())
L = mix + fftconvolve(mix, ir)[:N] * 0.25
R = mix + fftconvolve(mix, np.roll(ir, 137))[:N] * 0.25
fade = np.ones(N); fade[-int(3 * SR):] = np.linspace(1, 0, int(3 * SR))
st = np.stack([L * fade, R * fade], 1)
st = st / np.abs(st).max() * 0.85
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote', OUT)
