"""Word-accurate ducking: returns a per-sample gain that drops to `floor` whenever the narration is speaking."""
import wave
import numpy as np

def duck_gain(voice_wav, n, floor=0.1, thr=0.015, sr=44100, look_ms=150, hold_ms=200, down=0.5, up=0.06):
    w = wave.open(voice_wav); v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    v = v.reshape(-1, w.getnchannels()).mean(1); hop = sr // 100
    nf = min(len(v), n) // hop
    rms = np.sqrt((v[: nf * hop].reshape(nf, hop) ** 2).mean(1))
    active = rms > thr; act = active.copy()
    for k in range(1, look_ms // 10 + 1): act[:-k] |= active[k:]
    for k in range(1, hold_ms // 10 + 1): act[k:] |= active[:-k]
    target = np.where(act, floor, 1.0); g = np.ones(nf)
    for i in range(1, nf): g[i] = g[i - 1] + (target[i] - g[i - 1]) * (down if target[i] < g[i - 1] else up)
    gs = np.ones(n); gs[: nf * hop] = np.repeat(g, hop)
    return gs
