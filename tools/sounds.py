# The sounds no pack had, made from sums of waves and filtered noise, so they are ours: leaves, a duck, a dog, a buffalo, a knock,
# a clink, a drum, a crowd that cheers. Needs numpy and ffmpeg.   python3 tools/sounds.py assets/audio/sfx [../lang-ta-godot/assets/audio/sfx]
import sys, subprocess, wave, tempfile, os
import numpy as np
R = 24000; rng = np.random.default_rng(3); T = lambda s: np.arange(int(R * s)) / R
def band(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(F * np.exp(-np.maximum(0, np.maximum(lo - f, f - hi) / (0.18 * hi)) ** 2), len(x))
def voice(secs, pitch, mouths, breath=0.05):  # a throat: a buzz whose pitch follows a line, shaped by the mouth (middle, width, how loud)
    t = T(secs); p = np.interp(t, np.linspace(0, secs, len(pitch)), pitch); x = 2 * ((np.cumsum(p) / R) % 1) - 1 + breath * rng.standard_normal(len(t))
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(F * sum(a * np.exp(-((f - m) / w) ** 2) for m, w, a in mouths), len(x))
def env(x, up, down): n = len(x); e = np.minimum(1, np.arange(n) / (R * up)) * np.minimum(1, (n - np.arange(n)) / (R * down)); return x * e
def at(total, *parts):
    o = np.zeros(int(R * total))
    for s, x in parts: i = int(s * R); x = x[:len(o) - i]; o[i:i + len(x)] += x
    return o
ring = lambda f, d: np.sin(2 * np.pi * f * T(d * 5)) * np.exp(-T(d * 5) / d); noise = lambda s: rng.standard_normal(int(R * s))
quack = lambda k: env(voice(0.17, [k * 330, k * 300, k * 235], [(1150, 260, 1), (2300, 500, 0.7), (500, 200, 0.3)], 0.25), 0.012, 0.07)
bark = lambda k: env(voice(0.13, [k * 330, k * 520, k * 260], [(780, 260, 1), (1500, 420, 0.7), (300, 160, 0.5)], 0.7), 0.008, 0.07)
person = lambda: env(voice(rng.uniform(0.7, 1.2), np.array([0.8, 1.15, 1.1, 0.85]) * rng.choice([170, 200, 260, 310, 360]), [(760, 180, 1), (1250, 220, 0.7), (2700, 500, 0.25)], 0.12), 0.08, 0.35)
SOUNDS = {
    'rustle': at(0.42, *[(s, env(band(noise(0.13), 2200, 7000), 0.01, 0.1) * a) for s, a in ((0, 1), (0.08, 0.7), (0.17, 0.9), (0.26, 0.5))]),
    'quack': at(0.5, (0, quack(1)), (0.24, quack(0.93) * 0.8)), 'bark': at(0.5, (0, bark(1)), (0.24, bark(1.06))),
    'moo': env(voice(1.3, [105, 128, 132, 118, 92], [(330, 130, 1), (720, 220, 0.45), (180, 90, 0.6)], 0.06), 0.18, 0.45),
    'knock': at(0.25, (0, ring(190, 0.035)), (0, ring(410, 0.02) * 0.5), (0, env(band(noise(0.03), 800, 3000), 0.001, 0.025) * 0.5)),
    'clink': at(0.5, *[(0, ring(f, d) * a) for f, d, a in ((2350, 0.07, 1), (3720, 0.05, 0.6), (5230, 0.03, 0.4))], (0.06, ring(2650, 0.05) * 0.5)),
    'drum': at(0.6, (0, ring(82, 0.12)), (0, ring(131, 0.07) * 0.6), (0, env(band(noise(0.05), 300, 1800), 0.001, 0.045) * 0.7)),
    'cheer': at(1.9, *[(rng.uniform(0, 0.55), person() * rng.uniform(0.5, 1)) for _ in range(16)], (0, env(band(noise(1.9), 900, 4200), 0.25, 0.9) * 0.35), *[(s, env(band(noise(0.03), 1200, 5000), 0.001, 0.028) * 2.2) for s in np.sort(rng.uniform(0.1, 1.7, 34))]),
}
for out in sys.argv[1:]:
    for name, x in SOUNDS.items():
        x = x / np.abs(x).max() * 0.85; tmp = tempfile.mktemp('.wav')
        with wave.open(tmp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-b:a', '48k', '-map_metadata', '-1', f'{out}/{name}.mp3'], check=True); os.remove(tmp)
