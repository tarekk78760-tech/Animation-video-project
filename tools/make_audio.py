"""Synthesise original background music + sound effects (no third-party audio).

Usage: python3 tools/make_audio.py <duration_sec> <out_dir>
Writes music.wav and sfx_*.wav (44.1 kHz, stereo, float -> int16).
"""
import sys, os, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)


def save(path, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * 0.89
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t_axis(d):
    return np.arange(int(d * SR)) / SR


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def lowpass(x, cutoff):
    # simple one-pole lowpass (cutoff may be array)
    cutoff = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s
        y[i] = s
    return y


# ---------------------------------------------------------------- music
def piano(freq, dur, vel=1.0):
    t = t_axis(dur)
    env = np.exp(-t * 2.2) * (1 - np.exp(-t * 300))
    x = (np.sin(2 * np.pi * freq * t) + 0.45 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t * 3)
         + 0.2 * np.sin(2 * np.pi * 3 * freq * t) * np.exp(-t * 5) + 0.08 * np.sin(2 * np.pi * 4.01 * freq * t) * np.exp(-t * 7))
    return x * env * vel


def pad(freqs, dur):
    t = t_axis(dur)
    att = np.minimum(1, t / 1.4); rel = np.minimum(1, (dur - t) / 1.4)
    env = att * rel
    x = np.zeros_like(t)
    for f in freqs:
        for det in (-0.12, 0.0, 0.13):
            ff = f * 2 ** (det / 12)
            x += np.sin(2 * np.pi * ff * t + rng.uniform(0, 6)) + 0.25 * np.sin(2 * np.pi * 2 * ff * t)
    return x * env / (len(freqs) * 3)


def make_music(total):
    n = int(total * SR) + SR
    L = np.zeros(n); R = np.zeros(n)
    # Am - F - C - G (emotional), 4 s per chord (60 bpm, 4 beats)
    prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [55, 60, 64]), (55, [55, 59, 62])]
    bar = 4.0
    nbars = int(total // bar) + 1
    arp_pat = [0, 1, 2, 1, 2, 3, 2, 1]
    for b in range(nbars):
        t0 = b * bar
        root, ch = prog[b % 4]
        sec = t0  # section intensity
        # pad
        p = pad([midi(x) for x in ch], bar + 1.5) * 0.55
        i0 = int(t0 * SR); i1 = min(n, i0 + len(p))
        L[i0:i1] += p[: i1 - i0]; R[i0:i1] += p[: i1 - i0]
        # bass
        bt = t_axis(bar)
        bass = np.sin(2 * np.pi * midi(root - 12) * bt) * np.minimum(1, bt / 0.05) * np.exp(-bt * 0.5) * 0.45
        i1 = min(n, i0 + len(bass)); L[i0:i1] += bass[: i1 - i0]; R[i0:i1] += bass[: i1 - i0]
        # piano arpeggio: sparse in intro, fuller in middle, sparse again at end
        dense = 8 if 8 <= sec < 120 else 4
        notes = ch + [ch[0] + 12]
        for k in range(dense):
            nt = notes[arp_pat[k * (8 // dense)] % 4] + 12
            st = t0 + k * bar / dense
            pn = piano(midi(nt), 2.2, 0.32 if dense == 8 else 0.4)
            j0 = int(st * SR); j1 = min(n, j0 + len(pn))
            pan = 0.5 + 0.25 * np.sin(k)
            L[j0:j1] += pn[: j1 - j0] * (1 - pan) * 2; R[j0:j1] += pn[: j1 - j0] * pan * 2
        # soft heartbeat-like pulse in the middle section
        if 22 <= sec < 120:
            for k in range(4):
                st = t0 + k
                kt = t_axis(0.35)
                kick = np.sin(2 * np.pi * (55 + 60 * np.exp(-kt * 25)) * kt) * np.exp(-kt * 9) * 0.35
                j0 = int(st * SR); j1 = min(n, j0 + len(kick))
                L[j0:j1] += kick[: j1 - j0]; R[j0:j1] += kick[: j1 - j0]
    # simple stereo "room" (multi-tap delay)
    for d, g in ((0.031, 0.25), (0.057, 0.2), (0.089, 0.15), (0.21, 0.12)):
        k = int(d * SR)
        L[k:] += R[:-k] * g; R[k:] += L[:-k] * g
    x = np.stack([L, R], 1)[: int(total * SR)]
    t = np.arange(len(x)) / SR
    fade = np.minimum(1, t / 2.0) * np.minimum(1, (total - t) / 3.0)
    return x * fade[:, None]


# ---------------------------------------------------------------- sfx
def whoosh(d=0.55):
    t = t_axis(d); x = rng.standard_normal(len(t))
    cut = 300 + 5000 * np.sin(np.pi * t / d) ** 2
    y = lowpass(x, cut) - lowpass(x, cut * 0.25)
    env = np.sin(np.pi * t / d) ** 2
    pan = t / d
    return np.stack([y * env * (1 - pan * 0.6), y * env * (0.4 + pan * 0.6)], 1)


def pop():
    t = t_axis(0.12)
    f = 520 + 900 * np.exp(-t * 40)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38)


def click():
    t = t_axis(0.05); x = rng.standard_normal(len(t)) * np.exp(-t * 300)
    return x * 0.6 + np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 200) * 0.5


def type_tick():
    t = t_axis(0.035); x = rng.standard_normal(len(t)) * np.exp(-t * 420)
    return lowpass(x, 3500) * 1.5


def ding():
    t = t_axis(1.6); x = np.zeros_like(t)
    for f, g, dcy in ((1318.5, 1, 3), (1975.5, 0.5, 4), (2637, 0.3, 6), (3951, 0.12, 8)):
        x += g * np.sin(2 * np.pi * f * t) * np.exp(-t * dcy)
    return x * (1 - np.exp(-t * 500))


def impact():
    t = t_axis(1.8)
    f = 38 + 90 * np.exp(-t * 9)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    noise = lowpass(rng.standard_normal(len(t)), 900) * np.exp(-t * 7) * 0.8
    return body + noise


def riser(d=1.6):
    t = t_axis(d); x = rng.standard_normal(len(t))
    y = lowpass(x, 200 + 6000 * (t / d) ** 2)
    tone = np.sin(2 * np.pi * np.cumsum(200 + 600 * (t / d) ** 2) / SR) * 0.3
    env = (t / d) ** 2
    return (y + tone) * env


def shimmer():
    t = t_axis(1.4); x = np.zeros_like(t)
    for i, nn in enumerate([76, 79, 83, 88]):
        st = int(i * 0.06 * SR)
        tt = t[: len(t) - st]
        x[st:] += np.sin(2 * np.pi * midi(nn) * tt) * np.exp(-tt * 3) * 0.4
    return x


def heartbeat():
    out = np.zeros(int(0.9 * SR))
    for st, g in ((0.0, 1.0), (0.22, 0.7)):
        t = t_axis(0.25)
        b = np.sin(2 * np.pi * (48 + 30 * np.exp(-t * 30)) * t) * np.exp(-t * 16) * g
        j = int(st * SR); out[j:j + len(b)] += b[: len(out) - j]
    return out


def tick():
    t = t_axis(0.06)
    return np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 90)


if __name__ == "__main__":
    total = float(sys.argv[1]); out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    save(os.path.join(out, "music.wav"), make_music(total))
    for name, fn in dict(whoosh=whoosh, pop=pop, click=click, type=type_tick, ding=ding, impact=impact,
                         riser=riser, shimmer=shimmer, heartbeat=heartbeat, tick=tick).items():
        save(os.path.join(out, f"sfx_{name}.wav"), fn())
    print("ok")
