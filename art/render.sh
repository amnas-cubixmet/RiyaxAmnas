#!/bin/sh
# Optional offline build of the three opening assets. Run from any directory.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
g++ -std=c++17 -O3 -ffast-math -fopenmp -march=native art/rose.cpp -o "$work/render"
OMP_NUM_THREADS=${OMP_NUM_THREADS:-7} "$work/render" 0 239 1440 40 "$work"

ffmpeg -loglevel error -framerate 24 -i "$work/%03d.ppm" \
  -vf 'scale=1008:1008:flags=lanczos:out_color_matrix=bt709,format=yuv420p' \
  -an -c:v libx264 -threads 6 -crf 21 -preset slow -g 48 -profile:v high -level 4.0 \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$work/bloom.mp4"
ffmpeg -loglevel error -i "$work/000.ppm" -vf 'scale=1008:1008:flags=lanczos' \
  -quality 90 "$work/bud.webp"
ffmpeg -loglevel error -framerate 24 -i "$work/%03d.ppm" \
  -vf 'fps=10,scale=448:448:flags=lanczos' -threads 4 -loop 1 -quality 72 \
  -c:v libwebp_anim "$work/bloom.webp"
cp "$work/bloom.mp4" "$work/bloom.webp" "$work/bud.webp" assets/
