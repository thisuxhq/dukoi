#!/usr/bin/env bash
# Compress the rendered video and copy it, a poster frame and the captions into the site.
set -euo pipefail
cd "$(dirname "$0")/.."

out=../site/static/video
mkdir -p "$out"

# Web-friendly H.264: starts playing before it has fully downloaded.
ffmpeg -loglevel error -y -i build/dukoi.mp4 \
  -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 128k \
  "$out/dukoi.mp4"

# The poster is the closing frame, so the page shows the headline before playback.
ffmpeg -loglevel error -y -sseof -1 -i build/dukoi.mp4 -frames:v 1 -q:v 3 "$out/dukoi-poster.jpg"

cp captions.vtt "$out/dukoi.vtt"
ls -lh "$out"
