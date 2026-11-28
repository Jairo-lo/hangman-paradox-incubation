"""Synthesize looping score and sound effects, then encode both web formats."""
from pathlib import Path
import subprocess
import tempfile
import wave

import imageio_ffmpeg
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "public" / "assets" / "audio"
RATE = 44100
TWOPI = 2 * np.pi


def encode(source, target, filters=None, voice=False):
    target.parent.mkdir(parents=True, exist_ok=True)
    extra = ["-af", filters] if filters else []
    for extension, codec_options in (
        ("ogg", ["-c:a", "libvorbis", "-q:a", "6"]),
        ("mp3", ["-c:a", "libmp3lame", "-b:a", "128k" if voice else "192k"]),
    ):
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", "-i", str(source),
                        *extra, "-map_metadata", "-1", "-ar", str(RATE), *codec_options,
                        str(target.with_suffix("." + extension))], check=True)


def save(source, samples, target, peak):
    frames = (samples / np.max(np.abs(samples)) * peak * 32767).astype("<i2")
    with wave.open(str(source), "wb") as out:
        out.setnchannels(1 if frames.ndim == 1 else frames.shape[1])
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(frames.tobytes())
    encode(source, target)


def music(root, broken):
    seconds = 60
    t = np.arange(seconds * RATE) / RATE
    notes = [root, root * 1.5, root * 2, root * (1.2 if not broken else 1.189)]
    oscillations = [
        .2 * np.sin(TWOPI * round(note * seconds) / seconds * t + .37 * np.sin(TWOPI * t * (i + 1) / 4))
        * (.58 + .42 * np.sin(TWOPI * t * (i + 1) / 20 + i))
        for i, note in enumerate(notes)
    ]
    pulse = (np.sin(TWOPI * t / 1.25) * .5 + .5) ** 9
    bass = pulse * np.sin(TWOPI * round(root * .5 * seconds) / seconds * t) * (.22 if broken else .08)
    tone = sum(oscillations) + bass
    if broken:
        tone += .075 * np.sin(TWOPI * root * 3 * t) * np.sin(TWOPI * t / 5)
    left = tone + .12 * oscillations[1]
    right = tone + .12 * np.roll(oscillations[2], RATE // 25)
    return np.stack((left, right), axis=1)


def sound(name, index):
    t = np.arange(int(RATE * (1.5 if name == "fracture" else .48))) / RATE
    rng = np.random.default_rng(index)
    noise = rng.normal(0, .5, len(t))
    if name.startswith("heartbeat"):
        pulse = np.exp(-t * 28) + .7 * np.exp(-np.maximum(0, t - .14) * 29) * (t >= .14)
        return np.sin(TWOPI * 59 * t) * pulse
    impact = {"strike-bottle": 360, "strike-branch": 112, "strike-stone": 147, "strike-axe": 240}
    if name in impact:
        tone = np.sin(TWOPI * (impact[name] * t + 8 * (1 - np.exp(-t * 21))))
        return np.exp(-t * (14 + impact[name] / 55)) * (.65 * noise + .35 * tone)
    if name in {"shot", "collision", "footstep", "footstep-wood", "glass"}:
        carrier = (88 if name != "glass" else 2270) * t + 24 * (1 - np.exp(-t * 17))
        return np.exp(-t * (26 if name == "footstep" else 12)) * (.57 * noise + .43 * np.sin(TWOPI * carrier))
    pitch = {"pickup": 466, "calmer": 392, "door": 128, "elevator": 206, "fracture": 72}[name]
    signal = np.sin(TWOPI * (pitch * t + 8 * t * t)) + .3 * np.sin(TWOPI * pitch * 1.5 * t)
    attack = 1 - np.exp(-t * 43)
    return signal * attack * np.exp(-t * (2.5 if name == "fracture" else 10))


def main():
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "mix.wav"
        for area, root in (("street", 55), ("building", 61.75), ("apartment", 49)):
            for broken in (False, True):
                variant = "fracture" if broken else "normal"
                save(wav, music(root, broken), ROOT / "bgm" / (area + "-" + variant), .42)
        names = ("heartbeat", "heartbeat-fast", "shot", "strike-bottle", "strike-branch", "strike-stone", "strike-axe", "elevator", "collision", "footstep", "footstep-wood", "glass", "pickup", "calmer", "door", "fracture")
        for index, name in enumerate(names):
            save(wav, sound(name, index), ROOT / "sfx" / name, 10 ** (-3 / 20))
        from sys import argv
        if len(argv) > 1:
            for source in Path(argv[1]).glob("*.wav"):
                encode(source, ROOT / "voice" / source.stem, "asetrate=31500,aresample=44100,atempo=0.98,volume=0.68,alimiter=limit=0.8", voice=True)


if __name__ == "__main__":
    main()
