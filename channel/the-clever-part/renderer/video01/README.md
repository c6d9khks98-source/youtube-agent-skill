# Video 01 build (click pen)

1. `tts.py` voices `../../video-01-narration.md` with the free Kokoro voice "bm_george" → `voice.wav` + `timing.json` (sentence times).
   Needs `pip install kokoro-onnx soundfile` and the model files from the kokoro-onnx GitHub release `model-files-v1.0` in `kokoro/`.
2. `node render.js frames 30 [start end]` renders frames (run 4 in parallel on frame ranges). It also writes `sfx.json`.
3. `python mix.py` mixes voice + music + sound effects → `mix.wav`.
4. `ffmpeg -framerate 30 -i frames/f%05d.jpg -i mix.wav -af loudnorm=I=-14:TP=-1 -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out.mp4`

Needs `node_modules/three` (three@0.160) and Playwright; copy `icon.png` next to `page.html`.
