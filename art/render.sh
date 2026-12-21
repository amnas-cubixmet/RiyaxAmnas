#!/bin/sh
# Optional offline build of the opening assets. Run from any directory.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
g++ -std=c++17 -O3 -ffast-math -fopenmp -march=native art/rose.cpp -o "$work/render"
OMP_NUM_THREADS=${OMP_NUM_THREADS:-7} "$work/render" 0 239 1728 48 "$work"

ffmpeg -loglevel error -framerate 24 -i "$work/%03d.ppm" \
  -vf 'scale=1152:1152:flags=lanczos:out_color_matrix=bt709,format=yuv420p' \
  -an -c:v libx264 -threads 6 -crf 20 -preset slow -g 48 -profile:v high -level 4.0 \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$work/bloom.mp4"
ffmpeg -loglevel error -i "$work/000.ppm" -vf 'scale=1152:1152:flags=lanczos' \
  -quality 90 "$work/bud.webp"
ffmpeg -loglevel error -framerate 24 -i "$work/%03d.ppm" \
  -vf 'fps=12,scale=512:512:flags=lanczos' -threads 4 -loop 1 -quality 76 \
  -c:v libwebp_anim "$work/bloom.webp"
# 48 static frames in an 8 x 6 sheet. The mobile fallback samples this
# sheet with the same clock as the full-resolution 24 fps render.
ffmpeg -loglevel error -threads 3 -i "$work/bloom.mp4" \
  -vf "select='not(mod(n,5))',scale=400:400:flags=lanczos,tile=8x6" \
  -frames:v 1 -quality 78 "$work/rose-frames.webp"
cp "$work/bloom.mp4" "$work/bloom.webp" "$work/bud.webp" "$work/rose-frames.webp" assets/
