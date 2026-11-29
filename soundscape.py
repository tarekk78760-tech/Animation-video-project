"""
Copyright-free sound design for "খেজুর রসের দাম", generated entirely in code:
ambience (birds, wind, crowd), car engine / horn / door, clay-pot crash, juice splash,
applause, and two-mood background music (sad -> warm) with a gentle plucked melody.
"""
import numpy as np

SR = 48000
rng = np.random.default_rng(7)


# ------------------------------------------------------------- basic DSP
def band(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = ((f >= lo) & (f <= hi)).astype(float)
    # soft edges
    m = np.convolve(m, np.hanning(31) / np.hanning(31).sum(), mode="same")
    return np.fft.irfft(X * m, n=len(x))


def noise(sec):
    return rng.standard_normal(int(SR * sec))


def env_ad(n, attack, decay_tau):
    t = np.arange(n) / SR
    e = np.exp(-np.maximum(t - attack, 0) / decay_tau)
    a = int(attack * SR)
    if a > 0:
        e[:a] = np.linspace(0, 1, a)
    return e


def norm(x, peak=1.0):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


class Track:
    """Stereo buffer you can drop sounds into at a time and pan."""
    def __init__(self, seconds):
        self.buf = np.zeros((int(SR * seconds) + SR, 2))

    def add(self, t, x, vol=1.0, pan=0.0):
        i = int(t * SR)
        if i < 0:
            x, i = x[-i:], 0
        n = min(len(x), len(self.buf) - i)
        if n <= 0:
            return
        l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
        self.buf[i:i + n, 0] += x[:n] * vol * l * 1.41
        self.buf[i:i + n, 1] += x[:n] * vol * r * 1.41


# ------------------------------------------------------------- sound effects
def bird_chirp():
    n_ch = rng.integers(2, 5)
    out = []
    base = rng.uniform(2600, 4200)
    for _ in range(n_ch):
        d = rng.uniform(0.05, 0.11)
        t = np.arange(int(SR * d)) / SR
        f = base * (1 + rng.uniform(0.2, 0.5) * np.sin(np.pi * t / d)) 
        ph = 2 * np.pi * np.cumsum(f) / SR
        e = np.sin(np.pi * t / d) ** 2
        out.append(np.sin(ph) * e)
        out.append(np.zeros(int(SR * rng.uniform(0.03, 0.08))))
    return np.concatenate(out)


def birds(track, t0, t1, density=0.9, vol=0.10):
    t = t0 + rng.uniform(0, 0.5)
    while t < t1:
        track.add(t, bird_chirp(), vol * rng.uniform(0.4, 1.0), rng.uniform(-0.8, 0.8))
        t += rng.uniform(0.5, 1.6) / density


def wind(track, t0, t1, vol=0.05):
    sec = t1 - t0
    x = band(noise(sec), 60, 600)
    t = np.arange(len(x)) / SR
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t + 1) * np.sin(2 * np.pi * 0.07 * t)
    f = int(SR * 1.5)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    track.add(t0, norm(x), vol)


def engine(sec, f0, f1, vol_curve):
    t = np.arange(int(SR * sec)) / SR
    f = np.linspace(f0, f1, len(t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 9))
    x += 0.4 * band(noise(sec), 40, 400) * (0.5 + 0.5 * np.sin(ph * 0.5))
    x = band(x, 25, 900)
    return norm(x) * vol_curve(t / sec)


def car_door():
    click = band(noise(0.03), 2000, 6000) * env_ad(int(SR * 0.03), 0.001, 0.006)
    thud = np.sin(2 * np.pi * 90 * np.arange(int(SR * 0.35)) / SR) * env_ad(int(SR * 0.35), 0.002, 0.07)
    thud += 0.5 * band(noise(0.35), 60, 500) * env_ad(int(SR * 0.35), 0.001, 0.05)
    out = np.zeros(int(SR * 0.6))
    out[:len(click)] += click * 0.6
    out[int(SR * 0.18):int(SR * 0.18) + len(thud)] += thud
    return norm(out)


def pot_crash():
    out = np.zeros(int(SR * 1.4))
    thud = np.sin(2 * np.pi * 70 * np.arange(int(SR * 0.4)) / SR) * env_ad(int(SR * 0.4), 0.002, 0.08)
    out[:len(thud)] += thud * 0.9
    for _ in range(14):                                  # clay shards
        d = rng.uniform(0.04, 0.16)
        lo = rng.uniform(900, 2500)
        s = band(noise(d), lo, lo * rng.uniform(1.5, 3)) * env_ad(int(SR * d), 0.001, d / 4)
        i = int(SR * abs(rng.normal(0.05, 0.12)))
        out[i:i + len(s)] += s * rng.uniform(0.3, 1.0)
    for _ in range(10):                                  # small bits bouncing
        s = band(noise(0.02), 3000, 8000) * env_ad(int(SR * 0.02), 0.0005, 0.004)
        i = int(SR * rng.uniform(0.25, 1.1))
        out[i:i + len(s)] += s * rng.uniform(0.1, 0.35)
    return norm(out)


def splash():
    sec = 1.6
    x = band(noise(sec), 250, 2500)
    t = np.arange(len(x)) / SR
    gurgle = 0.6 + 0.4 * np.sin(2 * np.pi * (9 + 4 * np.sin(2 * np.pi * 1.3 * t)) * t)
    return norm(x * gurgle * env_ad(len(x), 0.02, 0.45))


def crowd(track, t0, t1, vol=0.05):
    sec = t1 - t0
    x = np.zeros(int(SR * sec))
    t = np.arange(len(x)) / SR
    for k in range(10):
        lo = rng.uniform(250, 600)
        layer = band(noise(sec), lo, lo * 2.2)
        rate = rng.uniform(2.5, 5.5)
        layer *= np.clip(np.sin(2 * np.pi * rate * t + rng.uniform(0, 6)), 0, 1) ** 2
        x += layer
    f = int(SR * 1.2)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    track.add(t0, norm(x), vol)


def applause(sec=4.0):
    out = np.zeros(int(SR * sec))
    t_clap = []
    for person in range(28):
        rate = rng.uniform(3.5, 6.0)
        t = rng.uniform(0, 0.5)
        while t < sec - 0.05:
            t_clap.append((t, person))
            t += 1 / rate * rng.uniform(0.9, 1.1)
    for t, p in t_clap:
        d = 0.018
        lo = 900 + (p % 7) * 180
        c = band(noise(d), lo, lo * 3) * env_ad(int(SR * d), 0.0005, 0.004)
        i = int(t * SR)
        out[i:i + len(c)] += c * rng.uniform(0.4, 1)
    tt = np.arange(len(out)) / SR
    shape = np.clip(tt / 0.4, 0, 1) * np.clip((sec - tt) / 1.6, 0, 1)
    return norm(out * shape)


# ------------------------------------------------------------- music
NOTE = {"A2": 110.0, "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.0,
        "A3": 220.0, "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23,
        "G4": 392.0, "A4": 440.0, "B4": 493.88, "C5": 523.25, "E5": 659.25}


def pad_chord(notes, sec):
    t = np.arange(int(SR * sec)) / SR
    x = sum(np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2.004 * t)
            + 0.15 * np.sin(2 * np.pi * f * 0.997 * t) for f in notes)
    e = np.sin(np.pi * np.clip(t / sec, 0, 1)) ** 1.5
    return x * e


def pluck(f, sec=1.6):
    """Karplus-Strong plucked string."""
    n = int(SR * sec)
    p = int(SR / f)
    buf = rng.uniform(-1, 1, p)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * env_ad(n, 0.002, 0.6)


def music(total, warm_from, hush_at):
    tr = Track(total)
    seg = 5.0
    sad = [("A2", "C4", "E4"), ("F3", "A3", "C4"), ("C3", "E4", "G3"), ("G3", "B3", "D4")]
    warm = [("C3", "E4", "G4"), ("G3", "B3", "D4"), ("A2", "C4", "E4"), ("F3", "A3", "C4")]
    t, i = 0.0, 0
    while t < total:
        chords = sad if t < warm_from else warm
        notes = [NOTE[n] for n in chords[i % 4]]
        tr.add(t - 1.0, pad_chord(notes, seg + 2.0), 0.16)
        t += seg
        i += 1
    # plucked arpeggio melody in the warm part
    arp = [["C4", "E4", "G4", "E4"], ["B3", "D4", "G4", "D4"], ["A3", "C4", "E4", "C4"], ["A3", "C4", "F4", "C4"]]
    beat = 0.75
    t, k = warm_from + 0.5, 0
    while t < total - 2:
        bar = int((t - warm_from) / seg) % 4
        note = arp[bar][k % 4]
        tr.add(t, pluck(NOTE[note]), 0.22, pan=0.25 if k % 2 else -0.25)
        t += beat
        k += 1
    x = tr.buf[:int(SR * total)]
    tt = np.arange(len(x)) / SR
    # dramatic silence right after the crash, slow return
    hush = 1 - 0.85 * np.clip(1 - np.abs(tt - (hush_at + 1.0)) / 1.8, 0, 1)
    x *= hush[:, None]
    f = int(SR * 2)
    x[:f] *= np.linspace(0, 1, f)[:, None]
    x[-f * 2:] *= np.linspace(1, 0, f * 2)[:, None]
    return norm(x, 0.8)
