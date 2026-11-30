# Animation-video-project
## Bachelor Point documentary (TR Universe 0.1)

Motion-graphics documentary built from HTML and rendered frame by frame with Playwright.

- `video/index.html`: horizontal 1920x1080 version
- `video/vertical.html`: vertical 1080x1920 version (same scenes, timings and audio)
- `video/timeline.js`: subtitle line timings aligned to the voice over (`tools/align.py`)
- `tools/make_audio.py`: original synthesized background music + sound effects
- `tools/mix.py`: voice + ducked music + SFX mix
- `tools/render.js`: renders a page to MP4

Build:

```
python3 tools/align.py
node tools/render.js video/index.html 1920 1080 horizontal 4 30
node tools/render.js video/vertical.html 1080 1920 vertical 4 30
python3 tools/make_audio.py 139.6 build/audio && python3 tools/mix.py horizontal
ffmpeg -i build/horizontal_mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 build/final_audio.wav
ffmpeg -i build/horizontal_noaudio.mp4 -i build/final_audio.wav -c:v copy -c:a aac -b:a 192k -shortest out.mp4
```
