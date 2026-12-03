#!/usr/bin/env bash
# One-time setup for a fresh container: voice model + Python deps. Idempotent.
set -e
cd "$(dirname "$0")"
mkdir -p voices
[ -s voices/k.onnx ] || curl -sSL -o voices/k.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
[ -s voices/voices.bin ] || curl -sSL -o voices/voices.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
python3 -c "import kokoro_onnx, soundfile, numpy" 2>/dev/null || pip install -q kokoro-onnx soundfile numpy
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg)
node -e "require('playwright')" 2>/dev/null || npm i -g playwright >/dev/null
echo "studio ready"
