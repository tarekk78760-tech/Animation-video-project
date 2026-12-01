#!/usr/bin/env bash
# Usage: build.sh <voiceover.mp3> <output.mp4> [workdir] [--audio-only]
#   --audio-only reuses <workdir>/video.mp4 and only rebuilds music + sfx + mix
set -euo pipefail
cd "$(dirname "$0")"
VO="$1"; OUT="$2"; WORK="${3:-$(mktemp -d)}"; MODE="${4:-}"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VO")
python3 music.py "$WORK/music.wav" "$(python3 -c "print($DUR+0.5)")"
python3 sfx.py "$WORK/sfx.wav" "$(python3 -c "print($DUR+0.5)")"
[ "$MODE" = "--audio-only" ] || node render.js frames "$WORK/video.mp4" 30
# voice on top; music ducked hard under the voice; sound effects ducked only lightly so hits stay audible
ffmpeg -y -v error -i "$WORK/video.mp4" -i "$VO" -i "$WORK/music.wav" -i "$WORK/sfx.wav" -filter_complex \
 "[1:a]aresample=44100,aformat=channel_layouts=stereo,asplit=3[vo][sc1][sc2];\
  [2:a]volume=0.26[m];[m][sc1]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[md];\
  [3:a]volume=0.55[x];[x][sc2]sidechaincompress=threshold=0.05:ratio=2:attack=10:release=250[xd];\
  [vo][md][xd]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
echo "done: $OUT"
