"""Transcribe downloaded videos on this computer when YouTube refuses the captions (HTTP 429).

7 Dec 2026: yt-dlp got 7 of 17 transcripts, then 429 on the rest, and the browser route saved only one file (Edge
allows one scripted download per site). faster-whisper on the CPU did the other 8 in a few minutes, no browser.

    python scripts/transcribe-video.py <video.mp4>...     writes <video>.txt beside each, "[m:ss] text" per line

First run: `pip install faster-whisper` (the base.en model, about 140 MB, downloads once). The audio is read through
ffmpeg, not faster-whisper's own reader: its `av` package clashed with the installed one (open() got an unexpected
keyword 'metadata_errors'). Quality is a little below YouTube's captions; names and numbers are worth a frame check.
"""
import os
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

if len(sys.argv) < 2:
    sys.exit("usage: python scripts/transcribe-video.py <video.mp4>...")
model = WhisperModel("base.en", device="cpu", compute_type="int8")
for video in sys.argv[1:]:
    out = os.path.splitext(video)[0] + ".txt"
    if os.path.exists(out):
        print("kept", out)
        continue
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", video, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    segments, _ = model.transcribe(audio, vad_filter=True)
    text = "".join(f"[{int(s.start) // 60}:{int(s.start) % 60:02d}] {s.text.strip()}\n" for s in segments)
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", out, len(text), "chars")
