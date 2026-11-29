#!/usr/bin/env python3
"""
"খেজুর রসের দাম" — 9:16 short video builder for the Facebook page TR Universe 0.1.

Pipeline:
  1. Bangla voice for every line (edge-tts, a different voice per character)
  2. Per-scene clips: Ken Burns zoom on images/sceneN.png (or clips/sceneN.mp4 if present)
  3. Title card + end card, page watermark, burned-in Bangla subtitles (Hind Siliguri)
  4. Background music (music.mp3 if present, otherwise a soft generated pad) + horn SFX
  5. output/khejur_rosher_dam.mp4 and output/subtitles.srt

Usage:
  python make_video.py            # full build with voices
  python make_video.py --no-tts   # test build: silent, timing estimated from text
"""
import argparse
import asyncio
import json
import math
import os
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent
IMAGES = ROOT / "images"
CLIPS = ROOT / "clips"
FONTS = ROOT / "fonts"
OUT = ROOT / "output"
VOICE_DIR = ROOT / "voices"   # ready-made voice lines (Indic Parler-TTS, narrator in the owner's cloned voice)
BUILD = ROOT / "build"

W, H = 1080, 1920          # change to 1920, 1080 for a 16:9 version
FPS = 30
TITLE = "খেজুর রসের দাম"
PAGE = "TR Universe 0.1"
TITLE_SEC = 3.0
END_SEC = 3.5
LINE_GAP = 0.35            # silence between lines
SCENE_PAD = 0.6            # extra hold at the end of each scene
MUSIC_VOL = 0.13

FONT_BOLD = FONTS / "HindSiliguri-Bold.ttf"
FONT_SEMI = FONTS / "HindSiliguri-SemiBold.ttf"
FONT_MED = FONTS / "HindSiliguri-Medium.ttf"

# voice, rate, pitch — tweak here to change how each character sounds
VOICES = {
    "narrator": dict(voice="bn-BD-NabanitaNeural", rate="-6%", pitch="+0Hz", name="ন্যারেটর"),
    "chacha":   dict(voice="bn-BD-PradeepNeural", rate="-18%", pitch="-8Hz", name="রহিম চাচা"),
    "grandson": dict(voice="bn-IN-BashkarNeural", rate="+12%", pitch="+0Hz", name="নাতি"),
    "sajib":    dict(voice="bn-IN-TanishaaNeural", rate="+4%", pitch="+8Hz", name="সজীব"),
}
SUB_COLOR = {  # subtitle accent colour per speaker
    "narrator": (255, 255, 255),
    "chacha": (255, 214, 120),
    "grandson": (255, 140, 120),
    "sajib": (150, 220, 255),
}

# Lip-sync, measured on the ORIGINAL scene images (1152x2048 px).
# The lower jaw (teeth + lower lip) moves as one rigid piece, so teeth never change size;
# only the dark gap between the lips and the chin/beard below stretch.
#   x, y   : centre of the gap between the lips      slope : tilt of that gap (dy/dx)
#   w      : mouth width                              gap   : half-height of the dark gap
#   open   : max extra opening (px) when loud         rest  : jaw offset while silent (px, - = closed)
#   draw   : True for a closed mouth in the picture (an opening is painted while speaking)
MOUTHS = {
    2: {"grandson": dict(x=338, y=503, slope=-0.25, w=42, gap=11, open=11, rest=-8, draw=False)},
    3: {"sajib":    dict(x=428, y=751, slope=0.02, w=46, gap=1, open=9, rest=0, draw=True),
        "chacha":   dict(x=860, y=722, slope=-0.42, w=50, gap=4, open=4, rest=-5, draw=False)},
    5: {"chacha":   dict(x=330, y=479, slope=0.22, w=80, gap=6, open=7, rest=-7, draw=False)},
    6: {"chacha":   dict(x=397, y=648, slope=0.50, w=56, gap=4, open=8, rest=-5, draw=False)},
}

# Free voice post-processing (ffmpeg filters) to give each character his own colour.
# Key (speaker, scene) overrides (speaker, None).
VOICE_FX = {
    ("narrator", None): "highpass=f=70,equalizer=f=220:t=q:w=1:g=2,"
                        "acompressor=threshold=-20dB:ratio=2.5:attack=10:release=180,"
                        "aecho=0.8:0.5:30:0.04",
    ("chacha", None):   "vibrato=f=5:d=0.025,"
                        "equalizer=f=170:t=q:w=1:g=3,"
                        "equalizer=f=3200:t=q:w=1.5:g=-2,lowpass=f=7500,"
                        "acompressor=threshold=-20dB:ratio=2.5:attack=10:release=200",
    ("chacha", 5):      "vibrato=f=5:d=0.025,"
                        "equalizer=f=170:t=q:w=1:g=3,highpass=f=120,"
                        "equalizer=f=2500:t=q:w=1:g=3,"
                        "acompressor=threshold=-22dB:ratio=3:attack=8:release=200,"
                        "aecho=0.8:0.75:70|140|230:0.28|0.18|0.10",       # stage microphone + hall
    ("grandson", None): "equalizer=f=2600:t=q:w=1:g=4,"
                        "acompressor=threshold=-24dB:ratio=4:attack=5:release=120,volume=1.15",
    ("sajib", None):    "asetrate=48000*1.07,aresample=48000,atempo=0.935,highpass=f=150,"
                        "equalizer=f=3000:t=q:w=1:g=2,"
                        "acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150",
}


# Camera direction: for each script line (index into SCRIPT) a list of shots
# (fraction of the line when the camera arrives, centre x, centre y, zoom) in ORIGINAL image pixels.
# The camera glides between shots so the picture follows what is being said.
SHOTS = {
    0:  [(0.0, 576, 1024, 1.00), (0.6, 576, 980, 1.10)],                   # foggy village road
    1:  [(0.0, 600, 620, 1.85), (0.55, 576, 1240, 1.45)],                  # Rahim Chacha -> the two pots
    2:  [(0.0, 610, 560, 2.15)],                                           # his face: a horn behind
    3:  [(0.0, 560, 900, 1.25)],                                           # horn
    4:  [(0.0, 330, 520, 2.10)],                                           # grandson shouting
    5:  [(0.0, 860, 1740, 1.75), (0.45, 850, 640, 2.0), (0.82, 380, 900, 1.15)],  # broken pot, shock, car
    6:  [(0.0, 330, 1460, 1.75), (0.5, 690, 1010, 2.15)],                  # boy picks shards -> ten taka note
    7:  [(0.0, 440, 760, 2.0)],                                            # Sajib speaks
    8:  [(0.0, 880, 690, 2.05)],                                           # Chacha's teary face
    9:  [(0.0, 760, 760, 1.55)],                                           # Chacha asks, both in frame
    10: [(0.0, 800, 360, 1.55), (0.55, 190, 760, 1.85)],                   # decorated school -> amazed students
    11: [(0.0, 470, 1350, 1.45), (0.35, 510, 640, 1.95), (0.7, 880, 830, 2.0)],   # steps out, panjabi, grandson head down
    12: [(0.0, 330, 600, 1.55)],                                           # Chacha on stage
    13: [(0.0, 340, 520, 1.95)],                                           # closer on his words
    14: [(0.0, 330, 600, 1.55), (0.65, 920, 1230, 1.9)],                   # announcement -> Sajib surprised
    15: [(0.0, 576, 1150, 1.55)],                                          # the glass of juice
    16: [(0.0, 470, 700, 1.6), (0.75, 576, 1024, 1.05)],                   # last line, then widen
}
CAM_MOVE = 0.9      # seconds for a camera move between shots
AFTER_LINE = {3: [(0.0, 760, 820, 1.35)], 14: [(0.0, 760, 780, 1.45)]}  # e.g. applause: teachers clapping

# (scene, speaker, text)  — "@horn" inserts the car-horn sound effect
SCRIPT = [
    (1, "narrator", "পৌষের ভোর। কুয়াশা এত ঘন, দুই হাত দূরের মানুষও দেখা যায় না।"),
    (1, "narrator", "এর মধ্যেই কাঁধে বাঁক নিয়ে হাঁটছেন রহিম চাচা। দুই পাশে দুই হাঁড়ি টাটকা খেজুরের রস।"),
    (1, "narrator", "হঠাৎ পেছন থেকে একটা গাড়ির হর্ন বেজে উঠল।"),
    (1, "@horn", ""),
    (2, "grandson", "এই বুড়া, সরো! রাস্তা কি তোমার বাপের?"),
    (2, "narrator", "গাড়ির ধাক্কায় একটা হাঁড়ি মাটিতে পড়ে ভেঙে গেল। সারা রাতের রস গড়িয়ে গেল কাদায়। গাড়িটা থামল না।"),
    (3, "narrator", "পাশ দিয়ে যাচ্ছিল স্কুলের ছেলে সজীব। সে ভাঙা হাঁড়ির টুকরা কুড়িয়ে দিল, তারপর পকেট থেকে দশ টাকার একটা নোট চাচার হাতে গুঁজে দিল।"),
    (3, "sajib", "চাচা, এইটা রাখেন। আজ আমি টিফিন খাব না।"),
    (3, "narrator", "চাচা কিছু বললেন না। শুধু জিজ্ঞেস করলেন,"),
    (3, "chacha", "তোমার নাম কী, বাবা? কোন স্কুলে পড়ো?"),
    (4, "narrator", "এক সপ্তাহ পর। সজীবের স্কুলে নতুন ভবনের উদ্বোধন। প্রধান অতিথির গাড়ি এসে থামল।"),
    (4, "narrator", "দরজা খুলে নামলেন রহিম চাচা। পরনে সাদা পাঞ্জাবি। পেছনে মাথা নিচু করে দাঁড়িয়ে সেই গাড়ির তরুণ, চাচার নিজের নাতি।"),
    (5, "chacha", "রস বেচা আমার ষাট বছরের অভ্যাস, ছাড়তে পারি না।"),
    (5, "chacha", "কিন্তু সেদিন কুয়াশার মধ্যে আমি দেখেছি, কার গাড়ি বড় আর কার মন বড়।"),
    (5, "chacha", "এই স্কুলের নতুন বৃত্তি আজ থেকে সজীবের নামে।"),
    (6, "narrator", "তারপর সজীবের হাতে এক গ্লাস খেজুরের রস তুলে দিয়ে বললেন,"),
    (6, "chacha", "সেদিনের দশ টাকার রস এখনো পাওনা ছিল, বাবা।"),
]


# ---------------------------------------------------------------- helpers
def run(cmd, quiet=True):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("COMMAND FAILED:", " ".join(map(str, cmd))[:600])
        print(r.stderr[-3000:])
        sys.exit(1)
    return r


def duration(path):
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=nw=1:nk=1", str(path)])
    return float(r.stdout.strip())


def check_tools(no_tts):
    missing = [t for t in ("ffmpeg", "ffprobe") if not shutil.which(t)]
    if missing:
        sys.exit(f"Missing: {', '.join(missing)} — install ffmpeg (winget install ffmpeg / brew install ffmpeg)")
    if not no_tts:
        try:
            import edge_tts  # noqa: F401
        except ImportError:
            sys.exit("edge-tts missing — run: pip install edge-tts")
    for i in range(1, 7):
        if not (IMAGES / f"scene{i}.png").exists() and not (CLIPS / f"scene{i}.mp4").exists():
            sys.exit(f"Missing images/scene{i}.png")
    for f in (FONT_BOLD, FONT_SEMI, FONT_MED):
        if not f.exists():
            sys.exit(f"Missing font {f}")


# ---------------------------------------------------------------- audio
async def tts_line(text, spk, path):
    import edge_tts
    v = VOICES[spk]
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    kw = dict(rate=v["rate"], pitch=v["pitch"])
    if proxy:
        kw["proxy"] = proxy
    for attempt in range(4):
        try:
            await edge_tts.Communicate(text, v["voice"], **kw).save(str(path))
            return
        except Exception as e:  # network hiccups
            if attempt == 3:
                raise
            print(f"  retry TTS ({e.__class__.__name__})")
            await asyncio.sleep(2 * (attempt + 1))


def write_wav(path, samples, sr=48000):
    s = np.clip(samples, -1, 1)
    data = (s * 32767).astype(np.int16)
    if data.ndim == 1:
        data = np.stack([data, data], axis=1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(data.tobytes())


def make_horn(path, sr=48000):
    t = np.arange(int(sr * 0.9)) / sr
    env = np.ones_like(t)
    a, r = int(sr * 0.02), int(sr * 0.12)
    env[:a] = np.linspace(0, 1, a)
    env[-r:] = np.linspace(1, 0, r)
    gap = (t > 0.32) & (t < 0.42)            # two honks: "beep-beeep"
    env[gap] = 0
    sig = sum(np.sign(np.sin(2 * np.pi * f * t)) * 0.5 ** k
              for k, f in enumerate((415, 523, 830)))
    sig = np.convolve(sig, np.ones(12) / 12, mode="same")  # soften the square wave
    write_wav(path, sig * env * 0.28, sr)


def make_pad(path, seconds, sr=48000):
    """Soft, slightly sad ambient pad (Am - F - C - G), copyright-free."""
    t = np.arange(int(sr * seconds)) / sr
    chords = [(220.0, 261.63, 329.63), (174.61, 220.0, 261.63),
              (196.0, 261.63, 329.63), (196.0, 246.94, 293.66)]
    seg = 6.0
    out = np.zeros_like(t)
    for i in range(int(math.ceil(seconds / seg)) + 1):
        notes = chords[i % 4]
        start = i * seg - 1.5
        m = (t >= start) & (t < start + seg + 3)
        tt = t[m] - start
        env = np.sin(np.pi * np.clip(tt / (seg + 3), 0, 1)) ** 2
        tone = sum(np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.003 * tt)
                   for f in notes)
        out[m] += tone * env
    out /= np.max(np.abs(out)) + 1e-9
    fade = int(sr * 2)
    out[:fade] *= np.linspace(0, 1, fade)
    out[-fade:] *= np.linspace(1, 0, fade)
    write_wav(path, out * 0.6, sr)


def mean_db(path):
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"],
                       capture_output=True, text=True)
    for ln in r.stderr.splitlines():
        if "mean_volume" in ln:
            return float(ln.split(":")[1].split()[0])
    return -99.0


def process_voice(src, dst, fx, target_db=-18.0):
    """Apply the character effect, level it to target_db, and verify the result is real audio.
    Falls back to the clean voice if an effect ever produces silence or distortion."""
    tmp = dst.with_name(dst.stem + "_raw.wav")
    run(["ffmpeg", "-y", "-i", str(src), "-af", f"aresample=48000,{fx},apad=pad_dur=0.25",
         "-ar", "48000", str(tmp)])
    m = mean_db(tmp)
    if not (-45 < m < -6):
        print(f"  ! effect gave {m:.1f} dB on {src.name}; using clean voice")
        run(["ffmpeg", "-y", "-i", str(src), "-af", "aresample=48000,apad=pad_dur=0.25", "-ar", "48000", str(tmp)])
        m = mean_db(tmp)
    run(["ffmpeg", "-y", "-i", str(tmp), "-af", f"volume={target_db - m:.2f}dB,alimiter=limit=0.95",
         "-ar", "48000", str(dst)])
    m2 = mean_db(dst)
    if not (-24 < m2 < -12):
        sys.exit(f"voice level check failed for {dst.name}: {m2:.1f} dB")
    return dst


def estimate_len(text):
    return max(1.2, len(text) * 0.075)


def build_audio(no_tts):
    """Returns timeline entries with absolute start/end times and per-scene durations."""
    vdir = BUILD / "voice"
    vdir.mkdir(parents=True, exist_ok=True)
    horn = BUILD / "horn.wav"
    make_horn(horn)

    entries = []
    for idx, (scene, spk, text) in enumerate(SCRIPT):
        if spk == "@horn":
            entries.append(dict(scene=scene, spk=spk, text="", file=horn, dur=duration(horn)))
            continue
        f = vdir / f"{idx:02d}_{spk}.mp3"
        ready = VOICE_DIR / f"{idx:02d}_{spk}.wav"
        if ready.exists() and not no_tts:
            fx = VOICE_FX.get((spk, scene)) or VOICE_FX.get((spk, None))
            g = vdir / f"{idx:02d}_{spk}_fx.wav"
            f = process_voice(ready, g, fx or "anull")
            entries.append(dict(scene=scene, spk=spk, text=text, file=f, dur=duration(f)))
            continue
        if no_tts:
            d = estimate_len(text)
            f = None
        else:
            stamp = f.with_suffix(".cfg")
            cfg = json.dumps([text, VOICES[spk]["voice"], VOICES[spk]["rate"], VOICES[spk]["pitch"]],
                             ensure_ascii=False)
            if not f.exists() or f.stat().st_size == 0 or not stamp.exists() \
                    or stamp.read_text(encoding="utf-8") != cfg:
                print(f"  voice {idx:02d} [{VOICES[spk]['name']}] {text[:30]}…")
                asyncio.run(tts_line(text, spk, f))
                stamp.write_text(cfg, encoding="utf-8")
            fx = VOICE_FX.get((spk, scene)) or VOICE_FX.get((spk, None))
            if fx:
                g = vdir / f"{idx:02d}_{spk}_fx.wav"
                f = process_voice(f, g, fx)
            d = duration(f)
        entries.append(dict(scene=scene, spk=spk, text=text, file=f, dur=d))

    # timeline
    t = TITLE_SEC
    scene_start, scene_dur = {}, {}
    for s in range(1, 7):
        scene_start[s] = t
        t += 0.4  # breathe in at scene start
        for e in (x for x in entries if x["scene"] == s):
            e["start"] = t
            e["end"] = t + e["dur"]
            t = e["end"] + (0.1 if e["spk"] == "@horn" else LINE_GAP)
        t += SCENE_PAD
        scene_dur[s] = t - scene_start[s]
    total = t + END_SEC
    return entries, scene_start, scene_dur, total


# ---------------------------------------------------------------- graphics
def font(path, size):
    return ImageFont.truetype(str(path), size, layout_engine=ImageFont.Layout.RAQM)


def wrap(draw, text, fnt, max_w):
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        test = (cur + " " + w_).strip()
        if draw.textlength(test, font=fnt) <= max_w:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def subtitle_png(text, spk, path):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = font(FONT_SEMI, int(W * 0.056))
    fname = font(FONT_MED, int(W * 0.036))
    lines = wrap(d, text, f, W * 0.84)
    lh = int(f.size * 1.45)
    name = VOICES[spk]["name"] if spk != "narrator" else ""
    block_h = lh * len(lines) + (int(fname.size * 1.6) if name else 0)
    y0 = int(H * 0.80) - block_h // 2
    # soft dark band behind text
    band = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    bd.rounded_rectangle([W * 0.05, y0 - 30, W * 0.95, y0 + block_h + 30], radius=36,
                         fill=(0, 0, 0, 150))
    img = Image.alpha_composite(img, band)
    d = ImageDraw.Draw(img)
    y = y0
    if name:
        col = SUB_COLOR[spk]
        d.text((W / 2, y), name, font=fname, fill=col + (255,), anchor="ma")
        y += int(fname.size * 1.6)
    for ln in lines:
        d.text((W / 2, y), ln, font=f, fill=(255, 255, 255, 255), anchor="ma",
               stroke_width=3, stroke_fill=(0, 0, 0, 220))
        y += lh
    img.save(path)


def watermark_png(path):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = font(FONT_SEMI, int(W * 0.034))
    tw = d.textlength(PAGE, font=f)
    x1, y1 = W - 40, 60
    d.rounded_rectangle([x1 - tw - 44, y1 - 12, x1, y1 + f.size + 22], radius=30,
                        fill=(0, 0, 0, 110))
    d.text((x1 - 22, y1 + 2), PAGE, font=f, fill=(255, 255, 255, 230), anchor="ra")
    img.save(path)


def card_png(path, bg_image, lines, sub=None):
    """Blurred scene background + big centred text."""
    bg = Image.open(bg_image).convert("RGB").resize((W, H))
    bg = bg.filter(ImageFilter.GaussianBlur(18))
    dark = Image.new("RGB", (W, H), (0, 0, 0))
    bg = Image.blend(bg, dark, 0.45).convert("RGBA")
    d = ImageDraw.Draw(bg)
    fb = font(FONT_BOLD, int(W * 0.12))
    y = H * 0.42 - (len(lines) - 1) * fb.size * 0.7
    for ln in lines:
        d.text((W / 2, y), ln, font=fb, fill=(255, 226, 150, 255), anchor="mm",
               stroke_width=5, stroke_fill=(60, 30, 0, 255))
        y += fb.size * 1.4
    if sub:
        fs = font(FONT_SEMI, int(W * 0.05))
        for i, s in enumerate(sub):
            d.text((W / 2, y + 30 + i * fs.size * 1.6), s, font=fs, fill=(255, 255, 255, 255),
                   anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0, 200))
    bg.convert("RGB").save(path)


# ---------------------------------------------------------------- lip-sync + camera
def voice_envelope(path):
    """Loudness per video frame, 0..1, shaped to look like natural mouth movement."""
    sr = 16000
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(sr),
                        "-f", "s16le", "-"], capture_output=True)
    x = np.frombuffer(r.stdout, np.int16).astype(np.float32) / 32768
    hop = sr // FPS
    n = len(x) // hop + 1
    x = np.pad(x, (0, n * hop - len(x)))
    rms = np.sqrt((x.reshape(n, hop) ** 2).mean(axis=1))
    ref = np.percentile(rms[rms > 1e-4], 90) if np.any(rms > 1e-4) else 1
    e = np.clip(rms / (ref + 1e-9), 0, 1.2)
    e = np.clip((e - 0.18) / 0.82, 0, 1) ** 0.85         # ignore breaths / very soft sounds
    e = np.convolve(e, np.array([0.25, 0.5, 0.25]), mode="same")   # remove frame jitter
    out, v = np.zeros_like(e), 0.0
    for i, val in enumerate(e):                          # smooth: open quick, close gently,
        step = (val - v) * (0.6 if val > v else 0.38)    # never jump more than 22% per frame
        v += float(np.clip(step, -0.22, 0.22))
        out[i] = v
    return out


def _bilinear(src, ys, xs):
    h, w = src.shape[:2]
    xs = np.clip(xs, 0, w - 1.001)
    ys = np.clip(ys, 0, h - 1.001)
    x0, y0 = xs.astype(int), ys.astype(int)
    fx, fy = (xs - x0)[..., None], (ys - y0)[..., None]
    a = src[y0, x0] * (1 - fx) + src[y0, x0 + 1] * fx
    b = src[y0 + 1, x0] * (1 - fx) + src[y0 + 1, x0 + 1] * fx
    return a * (1 - fy) + b * fy


def open_mouth(img, M, a):
    """Shift the lower jaw by `a` pixels (negative closes). img: float32 HxWx3."""
    if abs(a) < 0.25:
        return img
    cx, cy, mw, g, sl = M["x"], M["y"], M["w"], M["gap"], M["slope"]
    x1, x2 = int(cx - 1.4 * mw), int(cx + 1.4 * mw)
    y1, y2 = int(cy - 1.0 * mw - abs(sl) * 1.4 * mw), int(cy + 2.4 * mw + abs(sl) * 1.4 * mw)
    yy, xx = np.mgrid[y1:y2, x1:x2].astype(np.float32)
    v = yy - (cy + sl * (xx - cx))                         # distance from the lip gap line
    fx = np.exp(-((xx - cx) / (0.78 * mw)) ** 4)           # whole mouth width moves together
    if M["draw"]:
        fx = np.clip(1 - ((xx - cx) / (0.55 * mw)) ** 2, 0, 1) ** 0.7
    up = -0.12 * a                                         # upper lip lifts a touch
    hold, fade = 0.95 * mw, 1.35 * mw
    shape = np.where(v < -g, up * np.clip(1 + (v + g) / (0.45 * mw), 0, 1),
            np.where(v <= g, up + (a - up) * (v + g) / (2 * g),
            np.where(v < hold, a, a * np.cos(np.clip((v - hold) / fade, 0, 1) * np.pi / 2) ** 2)))
    patch = _bilinear(img, yy - shape * fx, xx)
    if M["draw"] and a > 0.3:
        # closed mouth in the picture: paint a lens-shaped opening between the corners,
        # coloured from the boy's own lips (dark inside, no hard black)
        if "_inner" not in M:
            lip = img[int(cy) + 3, int(cx) - 4:int(cx) + 4].mean(axis=0)
            M["_inner"] = lip * np.array([0.42, 0.27, 0.29], np.float32)
        half = 0.50 * mw
        taper = np.clip(1 - ((xx - cx) / half) ** 2, 0, 1)
        top = -g - 0.12 * a * taper
        bot = g + a * taper
        w_in = np.clip(np.minimum(v - top, bot - v) / 1.2, 0, 1) * (taper > 0)
        w_in = (w_in * np.clip(a * taper / 2.0, 0, 1))[..., None]
        shade = 1 - 0.3 * np.clip((v - top) / (bot - top + 1e-6), 0, 1)[..., None]
        patch = patch * (1 - w_in) + (M["_inner"] * shade) * w_in
    out = img.copy()
    out[y1:y2, x1:x2] = patch
    return out


def camera_keys(scene, entries, scene_start, dur, iw, ih):
    keys = []
    for idx, e in enumerate(entries):
        if e["scene"] != scene:
            continue
        L = max(e["end"] - e["start"], 0.5)
        for frac, x, y, z in SHOTS.get(idx, []):
            keys.append((e["start"] + frac * L - (0.35 if frac == 0 else 0), x, y, z))
        for frac, x, y, z in AFTER_LINE.get(idx, []):
            keys.append((e["end"] + 0.15, x, y, z))
    if not keys:
        keys = [(scene_start, iw / 2, ih / 2, 1.0)]
    keys.sort()
    first = keys[0]
    keys.insert(0, (scene_start, first[1], first[2], max(1.0, first[3] * 0.92)))
    return keys


def cam_at(keys, t):
    """Hold each shot with a slow push-in, glide to the next one with ease-in-out."""
    cur = keys[0]
    for k in keys:
        if k[0] <= t:
            cur = k
    i = keys.index(cur)
    prev = keys[i - 1] if i > 0 else cur
    u = np.clip((t - cur[0]) / CAM_MOVE, 0, 1) if i > 0 else 1.0
    u = u * u * (3 - 2 * u)
    x = prev[1] + (cur[1] - prev[1]) * u
    y = prev[2] + (cur[2] - prev[2]) * u
    z = prev[3] + (cur[3] - prev[3]) * u
    z *= 1 + 0.012 * max(t - cur[0], 0)                 # gentle creep while holding
    return x, y, z


def render_scene(src, dur, out, scene, entries, scene_start, zoom_in=True):
    """Ken Burns camera + lip-sync, rendered frame by frame and piped to ffmpeg."""
    base = np.asarray(Image.open(src).convert("RGB"), np.float32)
    ih, iw = base.shape[:2]
    frames = int(round(dur * FPS))
    talkers = MOUTHS.get(scene, {})
    envs = {spk: [] for spk in talkers}
    for e in entries:
        if e["scene"] == scene and e["spk"] in talkers and e["file"]:
            envs[e["spk"]].append((e["start"], voice_envelope(e["file"])))
    vf = (f"fade=t=in:st=0:d=0.35,fade=t=out:st={dur-0.35:.3f}:d=0.35,format=yuv420p")
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-vf", vf,
                          "-c:v", "libx264", "-preset", "medium", "-crf", "18", str(out)],
                         stdin=subprocess.PIPE)
    scale_fit = max(W / iw, H / ih)
    keys = camera_keys(scene, entries, scene_start, dur, iw, ih)
    for i in range(frames):
        t = scene_start + i / FPS
        img = base
        for spk, M in talkers.items():
            level = 0.0
            for start, env in envs[spk]:
                k = int(round((t - start) * FPS))
                if 0 <= k < len(env):
                    level = float(env[k])
            img = open_mouth(img, M, M["rest"] + level * (M["open"] - M["rest"]))
        cx_, cy_, z = cam_at(keys, t)
        s = scale_fit * z
        vw, vh = W / s, H / s                              # keep the view inside the picture
        ox = min(max(cx_, vw / 2), iw - vw / 2)
        oy = min(max(cy_, vh / 2), ih - vh / 2)
        coeffs = (1 / s, 0, ox - (W / 2) / s, 0, 1 / s, oy - (H / 2) / s)
        frame = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).transform(
            (W, H), Image.AFFINE, coeffs, resample=Image.BICUBIC)
        p.stdin.write(frame.tobytes())
    p.stdin.close()
    if p.wait() != 0:
        sys.exit(f"render failed for scene {scene}")


# ---------------------------------------------------------------- video
def ken_burns(src, dur, out, zoom_in=True):
    frames = int(round(dur * FPS))
    z = (f"min(1+0.12*on/{frames},1.12)" if zoom_in else f"max(1.12-0.12*on/{frames},1.0)")
    vf = (f"scale={W*2}:{H*2}:force_original_aspect_ratio=increase,crop={W*2}:{H*2},"
          f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps={FPS},"
          f"fade=t=in:st=0:d=0.35,fade=t=out:st={dur-0.35:.3f}:d=0.35,format=yuv420p")
    run(["ffmpeg", "-y", "-loop", "1", "-i", str(src), "-vf", vf, "-frames:v", str(frames),
         "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", str(FPS), str(out)])


def clip_scene(src, dur, out):
    vf = (f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},"
          f"tpad=stop_mode=clone:stop_duration={dur},trim=duration={dur},"
          f"fade=t=in:st=0:d=0.35,fade=t=out:st={dur-0.35:.3f}:d=0.35,format=yuv420p")
    run(["ffmpeg", "-y", "-i", str(src), "-an", "-vf", vf, "-c:v", "libx264", "-crf", "18", str(out)])


def still(src, dur, out):
    frames = int(round(dur * FPS))
    vf = (f"scale={W}:{H},fade=t=in:st=0:d=0.5,fade=t=out:st={dur-0.5:.3f}:d=0.5,format=yuv420p")
    run(["ffmpeg", "-y", "-loop", "1", "-i", str(src), "-vf", vf, "-frames:v", str(frames),
         "-c:v", "libx264", "-crf", "18", "-r", str(FPS), str(out)])


def srt_time(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-tts", action="store_true", help="silent test build")
    args = ap.parse_args()
    check_tools(args.no_tts)
    BUILD.mkdir(exist_ok=True)
    OUT.mkdir(exist_ok=True)

    print("1/5 voices…")
    entries, s_start, s_dur, total = build_audio(args.no_tts)

    print("2/5 scene clips…")
    parts = []
    title = BUILD / "title.png"
    card_png(title, IMAGES / "scene1.png", [TITLE], sub=["একটি ছোট গল্প"])
    still(title, TITLE_SEC, BUILD / "p00_title.mp4")
    parts.append(BUILD / "p00_title.mp4")
    for s in range(1, 7):
        out = BUILD / f"p{s:02d}.mp4"
        clip = CLIPS / f"scene{s}.mp4"
        if clip.exists():
            clip_scene(clip, s_dur[s], out)
        else:
            render_scene(IMAGES / f"scene{s}.png", s_dur[s], out, s, entries, s_start[s],
                         zoom_in=(s % 2 == 1))
        parts.append(out)
        print(f"  scene {s}: {s_dur[s]:.1f}s")
    end = BUILD / "end.png"
    card_png(end, IMAGES / "scene6.png", ["মন বড় হলে", "সবই বড়"],
             sub=["ভালো লাগলে ফলো করুন", PAGE])
    still(end, END_SEC, BUILD / "p99_end.mp4")
    parts.append(BUILD / "p99_end.mp4")

    concat = BUILD / "concat.txt"
    concat.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts))
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat), "-c", "copy",
         str(BUILD / "video_raw.mp4")])

    print("3/5 subtitles…")
    subs = [e for e in entries if e["text"]]
    srt = []
    for i, e in enumerate(subs, 1):
        png = BUILD / f"sub{i:02d}.png"
        subtitle_png(e["text"], e["spk"], png)
        e["png"] = png
        who = "" if e["spk"] == "narrator" else VOICES[e["spk"]]["name"] + ": "
        srt.append(f"{i}\n{srt_time(e['start'])} --> {srt_time(e['end'] + 0.2)}\n{who}{e['text']}\n")
    (OUT / "subtitles.srt").write_text("\n".join(srt), encoding="utf-8")
    wm = BUILD / "watermark.png"
    watermark_png(wm)

    print("4/5 sound design + mix…")
    import soundscape as sc
    E = entries                                    # same order as SCRIPT
    fx = sc.Track(total)
    st = lambda k: E[k]["start"]
    en = lambda k: E[k]["end"]
    # scene 1: foggy dawn — birds + soft wind
    sc.birds(fx, s_start[1], s_start[2] + 1.0, density=1.0, vol=0.09)
    sc.wind(fx, s_start[1], s_start[4], vol=0.045)
    # car approaches during "হঠাৎ পেছন থেকে হর্ন", horn, idles under the shout
    fx.add(st(2) - 1.2, sc.engine(3.0, 38, 46, lambda u: np.clip(u * 1.3, 0, 1) ** 2), 0.30, -0.5)
    fx.add(en(3) - 0.1, sc.engine(max(en(4) - en(3) + 0.6, 1), 46, 44, lambda u: 1 - 0 * u), 0.22, -0.4)
    # crash + juice splash + car drives off
    crash_t = st(5) + 1.05
    fx.add(crash_t, sc.pot_crash(), 0.55, 0.15)
    fx.add(crash_t + 0.12, sc.splash(), 0.30, 0.2)
    fx.add(st(5) + 0.2, sc.engine(4.0, 46, 95, lambda u: np.clip(1 - u, 0, 1) ** 1.5), 0.30, 0.6)
    # scene 4: ceremony murmur, guest's car stops, door opens
    sc.crowd(fx, s_start[4], s_start[5] + 1.5, vol=0.06)
    fx.add(st(10) + 3.6, sc.engine(2.5, 50, 38, lambda u: np.clip(1 - u, 0, 1)), 0.18, -0.3)
    fx.add(st(11) + 0.3, sc.car_door(), 0.40, -0.2)
    # scene 5: applause after the scholarship announcement
    fx.add(en(14) + 0.15, sc.applause(4.2), 0.32)
    # scene 6: soft birds again
    sc.birds(fx, s_start[6], total - 1, density=0.6, vol=0.06)
    sfx_wav = BUILD / "sfx.wav"
    write_wav(sfx_wav, np.clip(fx.buf[:int(48000 * total)], -1, 1))

    music = ROOT / "music.mp3"
    if not music.exists():
        music = BUILD / "music.wav"
        write_wav(music, sc.music(total, warm_from=s_start[4], hush_at=crash_t))

    a_inputs, a_filters, labels = [], [], []
    for i, e in enumerate([x for x in entries if x["file"]]):
        a_inputs += ["-i", str(e["file"])]
        ms = int(e["start"] * 1000)
        vol = 1.0 if e["spk"] != "@horn" else 0.8
        a_filters.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,"
                         f"volume={vol},adelay={ms}|{ms}[a{i}]")
        labels.append(f"[a{i}]")
    n = len(labels)
    a_inputs += ["-i", str(sfx_wav), "-stream_loop", "-1", "-i", str(music)]
    a_filters.append(f"{''.join(labels)}amix=inputs={n}:normalize=0,volume=1.5,asplit=2[vox][key]")
    a_filters.append(f"[{n+1}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{total:.3f},"
                     f"volume={MUSIC_VOL * 2.2:.3f}[mraw]")
    # music ducks under the voices, comes back up in pauses
    a_filters.append("[mraw][key]sidechaincompress=threshold=0.03:ratio=5:attack=30:release=600[m]")
    a_filters.append(f"[{n}:a]aformat=channel_layouts=stereo[sfx]")
    a_filters.append("[vox][sfx][m]amix=inputs=3:normalize=0,alimiter=limit=0.95[out]")
    run(["ffmpeg", "-y", *a_inputs, "-filter_complex", ";".join(a_filters), "-map", "[out]",
         "-t", f"{total:.3f}", "-c:a", "pcm_s16le", str(BUILD / "audio.wav")])

    print("5/5 final render…")
    v_inputs = ["-i", str(BUILD / "video_raw.mp4"), "-i", str(BUILD / "audio.wav"), "-i", str(wm)]
    chain = f"[0:v][2:v]overlay=0:0:enable='between(t,{TITLE_SEC},{total-END_SEC})'[v0]"
    last = "v0"
    for i, e in enumerate(subs):
        v_inputs += ["-i", str(e["png"])]
        k = i + 3
        chain += (f";[{last}][{k}:v]overlay=0:0:"
                  f"enable='between(t,{e['start']:.3f},{e['end'] + 0.2:.3f})'[v{i+1}]")
        last = f"v{i+1}"
    final = OUT / "khejur_rosher_dam.mp4"
    run(["ffmpeg", "-y", *v_inputs, "-filter_complex", chain, "-map", f"[{last}]", "-map", "1:a",
         "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(final)])

    d = duration(final)
    (BUILD / "timeline.json").write_text(json.dumps(
        [{k: (str(v) if isinstance(v, Path) else v) for k, v in e.items()} for e in entries],
        ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\nDONE  {final}  ({d:.1f} s)\nSubtitles: {OUT / 'subtitles.srt'}")


if __name__ == "__main__":
    main()
