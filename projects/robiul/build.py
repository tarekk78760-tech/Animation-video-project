#!/usr/bin/env python3
"""Campaign speech edit: remove pauses, put the video in a framed box with
the candidate/speaker text, clean up + boost the voice, add ducked music.
Usage: python3 projects/robiul/build.py      Output: projects/robiul/output/robiul-campaign.mp4
"""
import os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
SRC = 'media/speech.mov'
WORK = 'work'; OUTD = 'output'
os.makedirs(WORK, exist_ok=True); os.makedirs(OUTD, exist_ok=True)

SIL_DB, SIL_MIN = -33, 0.40      # what counts as a pause
PAD_IN, PAD_OUT = 0.12, 0.20     # keep a little air around each phrase
MERGE_GAP = 0.30                 # gaps shorter than this stay
BOX = (70, 400, 940, 1175)       # x, y, w, h (must match frame.js)
CROP_Y = 170                     # where the 4:5 crop starts in the 540x960 source
MUSIC_VOL = 0.30


def sh(cmd, capture=False):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-3000:])
    return r.stderr


dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC],
                           capture_output=True, text=True).stdout)

# 1. find the pauses (on a filtered copy so room hum doesn't count as speech)
log = sh(['ffmpeg', '-hide_banner', '-i', SRC, '-vn', '-af',
          f'highpass=f=100,afftdn=nr=12:nf=-42,silencedetect=noise={SIL_DB}dB:d={SIL_MIN}', '-f', 'null', '-'])
starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
if len(ends) < len(starts):
    ends.append(dur)
speech, cur = [], 0.0
for s, e in zip(starts, ends):
    if s > cur:
        speech.append([cur, s])
    cur = e
if cur < dur:
    speech.append([cur, dur])
keep = []
for a, b in speech:
    a, b = max(0, a - PAD_IN), min(dur, b + PAD_OUT)
    if keep and a - keep[-1][1] < MERGE_GAP:
        keep[-1][1] = max(keep[-1][1], b)
    else:
        keep.append([a, b])
keep = [k for k in keep if k[1] - k[0] > 0.25]
total = sum(b - a for a, b in keep)
print(f'{len(keep)} phrases kept, {dur:.1f}s -> {total:.1f}s')

# 2. graphics
sh(['node', 'frame.js', f'{WORK}/frame'])
sh(['python3', 'make_music.py', f'{total + 1:.1f}', f'{WORK}/music.wav'])

# 3. one ffmpeg pass: cut + box + audio
x, y, w, h = BOX
fc = []
for i, (a, b) in enumerate(keep):
    fc.append(f'[0:v]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS[v{i}]')
    fc.append(f'[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,'
              f'afade=t=out:st={b - a - 0.03:.3f}:d=0.03[a{i}]')
fc.append(''.join(f'[v{i}][a{i}]' for i in range(len(keep))) + f'concat=n={len(keep)}:v=1:a=1[vc][ac]')
# video in the box
fc.append(f'[vc]fps=30,crop=540:675:0:{CROP_Y},scale={w}:{h}:flags=lanczos,'
          f'eq=contrast=1.04:saturation=1.1:brightness=0.02,unsharp=5:5:0.5,format=rgba[vs]')
fc.append(f'[3:v]crop={w}:{h}:{x}:{y},format=gray[mk]')
fc.append('[vs][mk]alphamerge[vm]')
fc.append(f'[1:v][vm]overlay={x}:{y}:shortest=1[b1]')
fc.append('[b1][2:v]overlay=0:0,format=yuv420p[vout]')
# voice: remove rumble + hiss, add warmth/presence, even out, make it loud
fc.append('[ac]aresample=48000,highpass=f=85,lowpass=f=12000,afftdn=nr=14:nf=-42:tn=1,'
          'equalizer=f=120:t=q:w=1:g=2,equalizer=f=280:t=q:w=1.2:g=-2.5,'
          'equalizer=f=3200:t=q:w=1.2:g=3.5,equalizer=f=7500:t=q:w=2:g=-1.5,'
          'acompressor=threshold=-24dB:ratio=3.5:attack=5:release=150:makeup=3,'
          'loudnorm=I=-14:TP=-1.5:LRA=7,pan=stereo|c0=c0|c1=c0,asplit=2[voice][key]')
fc.append(f'[4:a]aresample=48000,volume={MUSIC_VOL},afade=t=in:d=1.0[mus]')
fc.append('[mus][key]sidechaincompress=threshold=0.03:ratio=3:attack=50:release=600[duck]')
fc.append('[voice][duck]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.93[aout]')

out = f'{OUTD}/robiul-campaign.mp4'
sh(['ffmpeg', '-y', '-v', 'error', '-i', SRC,
    '-loop', '1', '-framerate', '30', '-i', f'{WORK}/frame/bg.png',
    '-loop', '1', '-framerate', '30', '-i', f'{WORK}/frame/frame.png',
    '-loop', '1', '-framerate', '30', '-i', f'{WORK}/frame/mask.png',
    '-i', f'{WORK}/music.wav',
    '-filter_complex', ';'.join(fc), '-map', '[vout]', '-map', '[aout]', '-t', f'{total:.3f}',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '12M', '-bufsize', '24M',
    '-r', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out])
print('done:', out)
