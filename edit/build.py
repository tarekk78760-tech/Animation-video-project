#!/usr/bin/env python3
"""Builds the vertical (1080x1920) vlog from edit/plan.json.

Usage: python3 edit/build.py [--2k]   (run from the repository root)
Output: output/khejur-rosh-vlog.mp4 (1080x1920) or output/khejur-rosh-vlog-2k.mp4 (1440x2560)
"""
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
plan = json.load(open('edit/plan.json', encoding='utf-8'))
TWO_K = '--2k' in sys.argv
WORK = 'edit/work2k' if TWO_K else 'edit/work'
OUT = 'output/khejur-rosh-vlog-2k.mp4' if TWO_K else 'output/khejur-rosh-vlog.mp4'
os.makedirs(WORK, exist_ok=True)
os.makedirs('output', exist_ok=True)

W, H = (1440, 2560) if TWO_K else (1080, 1920)
FPS = 25   # most sources are 25 fps
AMBIENT = 0.12          # (segments keep a quiet copy of the clip sound; the final mix does not use it)
BRK = plan['break']


def run(cmd):
    print('+', ' '.join(cmd[:6]), '...', flush=True)
    r = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if r.returncode:
        sys.exit(r.stderr[-3000:])


def render(idx, clip, t_in, dur, vol, fade_in=0.0, fade_out=0.0, zoom=None):
    out = f'{WORK}/seg_{idx:02d}.mp4'
    key = f'{clip}|{t_in}|{dur:.3f}|{vol}|{fade_in}|{fade_out}|{zoom}'
    if os.path.exists(out) and os.path.exists(out + '.key') and open(out + '.key').read() == key:
        return out  # already rendered with the same settings
    # never let a shot run into a clip's CapCut end screen
    limit = plan.get('outro', {}).get(clip)
    if limit is not None and t_in + dur > limit - 0.05:
        sys.exit(f'shot {idx} ({clip} {t_in}+{dur:.2f}s) runs into the CapCut logo at {limit}s')
    vf = (f'scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},'
          f'fps={FPS},setsar=1,eq=contrast=1.03:saturation=1.08,unsharp=5:5:0.45:5:5:0,format=yuv420p')
    if zoom:  # slow push-in across the shot
        vf += (f",scale=w='trunc({W}*(1+{zoom - 1}*t/{dur:.3f})/2)*2':h=-2:eval=frame:flags=bicubic,"
               f"crop={W}:{H}:(iw-{W})/2:(ih-{H})/2")
    af = f'volume={vol},aresample=48000,apad'
    if fade_in:
        af += f',afade=t=in:d={fade_in}'
    if fade_out:
        vf += f',fade=t=out:st={dur - fade_out:.3f}:d={fade_out}'
        af += f',afade=t=out:st={dur - fade_out:.3f}:d={fade_out}'
    run(['ffmpeg', '-y', '-v', 'error', '-ss', f'{t_in:.3f}', '-i', f'media/clips/{clip}.mov',
         '-t', f'{dur:.3f}', '-vf', vf, '-af', af, '-ac', '2',
         '-c:v', 'libx264', '-preset', 'faster', '-crf', '12', '-c:a', 'aac', '-b:a', '192k', out])
    open(out + '.key', 'w').write(key)
    return out


# 1. cut every shot (voice timeline -> video timeline, with the natural-sound break)
segs, start, idx = [], 0.0, 0
for i, s in enumerate(plan['shots']):
    if abs(start - BRK['at']) < 1e-6:
        segs.append(render(idx, BRK['clip'], BRK['in'], BRK['dur'], 1.0, fade_in=0.3, fade_out=0.0)); idx += 1
    dur = s['end'] - start
    last = i == len(plan['shots']) - 1
    segs.append(render(idx, s['clip'], s['in'], dur, AMBIENT, fade_out=1.2 if last else 0.0, zoom=s.get('zoom'))); idx += 1
    start = s['end']

with open(f'{WORK}/list.txt', 'w') as f:
    for p in segs:
        f.write(f"file '{os.path.abspath(p)}'\n")
run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f'{WORK}/list.txt', '-c', 'copy', f'{WORK}/base.mp4'])

# 2. text overlays (off when plan.show_text is false)
SHOW_TEXT = plan.get('show_text', True)
if SHOW_TEXT:
    run(['node', 'edit/render_text.js', 'edit/plan.json', f'{WORK}/text', str(W / 1080)])


def shift(t):
    return t + BRK['dur'] if t >= BRK['at'] - 1e-6 else t


overlays = []
if SHOW_TEXT:
    if plan.get('show_subs', True):
        overlays = [(f'{WORK}/text/sub_{i:02d}.png', shift(a), shift(b)) for i, (a, b, _) in enumerate(plan['subs'])]
    overlays += [(f'{WORK}/text/title_{i}.png', shift(a), shift(b)) for i, (a, b, *_) in enumerate(plan['titles'])]

inputs = ['-i', f'{WORK}/base.mp4', '-i', plan['voice']]
MUSIC_VOL = plan.get('music_volume', 0.22)
for p, a, b in overlays:
    inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{b + 0.1:.2f}', '-i', p]

music_idx = 2 + len(overlays)
inputs += ['-i', plan['music']]
fc = []
prev = '0:v'
for k, (_, a, b) in enumerate(overlays):
    n = k + 2
    fc.append(f'[{n}:v]format=rgba,fade=t=in:st={a:.2f}:d=0.2:alpha=1,fade=t=out:st={b - 0.2:.2f}:d=0.2:alpha=1[o{k}]')
    fc.append(f'[{prev}][o{k}]overlay=0:0:eof_action=pass:enable=\'between(t,{a:.2f},{b:.2f})\'[v{k}]')
    prev = f'v{k}'

at, bd = BRK['at'], BRK['dur']
fc.append(f'[1:a]aresample=48000,loudnorm=I=-15:TP=-2:LRA=11,asplit=2[va][vb]')
fc.append(f'[va]atrim=0:{at},asetpts=PTS-STARTPTS[v1]')
fc.append(f'[vb]atrim=start={at},asetpts=PTS-STARTPTS[v2]')
fc.append(f'anullsrc=r=48000:cl=mono,atrim=0:{bd}[sil]')
fc.append('[v1][sil][v2]concat=n=3:v=0:a=1,pan=stereo|c0=c0|c1=c0,asplit=2[voice][vkey]')
# audio = voice + background music only (the clips' own sound is not used).
# The music is ducked under the voice so the voice always stays clear.
total = plan['shots'][-1]['end'] + BRK['dur']
fc.append(f'[{music_idx}:a]aresample=48000,atrim=0:{total:.2f},asetpts=PTS-STARTPTS,volume={MUSIC_VOL},'
          f'afade=t=in:d=1.5,afade=t=out:st={total - 3.5:.2f}:d=3.5[mus]')
fc.append('[mus][vkey]sidechaincompress=threshold=0.02:ratio=5:attack=60:release=700:makeup=1[duck]')
fc.append('[voice][duck]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.95[aout]')

run(['ffmpeg', '-y', '-v', 'error', *inputs, '-filter_complex', ';'.join(fc),
     '-map', (f'[{prev}]' if overlays else '0:v'), '-map', '[aout]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', ('20M' if TWO_K else '14M'), '-bufsize', ('40M' if TWO_K else '28M'),
     '-profile:v', 'high', '-level', '4.2', '-r', str(FPS), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
     OUT])
print('done:', OUT)
