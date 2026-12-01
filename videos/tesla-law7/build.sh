#!/usr/bin/env bash
# Usage: build.sh <voiceover.mp3> <output.mp4> [workdir] [--audio-only]
#   --audio-only reuses <workdir>/video.mp4 and only rebuilds music + sfx + mix
set -euo pipefail
cd "$(dirname "$0")"
VO="$1"; OUT="$2"; WORK="${3:-$(mktemp -d)}"; MODE="${4:-}"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VO")
ffmpeg -v error -y -i "$VO" -ac 1 -ar 44100 "$WORK/vo.wav"
python3 music.py "$WORK/music.wav" "$(python3 -c "print($DUR+0.5)")" "$WORK/vo.wav"
python3 sfx.py "$WORK/sfx.wav" "$(python3 -c "print($DUR+0.5)")" "$WORK/vo.wav"
[ "$MODE" = "--audio-only" ] || node render.js frames "$WORK/video.mp4" 30
# voice on top; music and sfx are already ducked word-by-word under the voice (lib/duck.py)
ffmpeg -y -v error -i "$WORK/video.mp4" -i "$VO" -i "$WORK/music.wav" -i "$WORK/sfx.wav" -filter_complex \
 "[1:a]aresample=44100,aformat=channel_layouts=stereo,anull[vo];\
  [2:a]volume=0.26[md];\
  [3:a]volume=0.55[xd];\
  [vo][md][xd]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
echo "done: $OUT"
