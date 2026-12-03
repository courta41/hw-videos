"""Procedural sound design (no external assets): impact, whoosh, pop, ding, upbeat music bed."""
import numpy as np
SR = 24000
rng = np.random.default_rng(7)
def env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def lowpass(x, k):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += k[i] * (v - acc); y[i] = acc
    return y
def impact():
    n = int(0.6 * SR); t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (45 + 80 * np.exp(-t * 18)) * t) * env(n, 0.002, 0.25)
    hit = rng.standard_normal(n) * env(n, 0.001, 0.04) * 0.5
    return (boom + hit) * 0.9
def whoosh(dur=0.35):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    k = 0.02 + 0.25 * np.sin(np.pi * t) ** 2
    x = lowpass(rng.standard_normal(n), k) * np.sin(np.pi * t) ** 1.5
    return x / (np.abs(x).max() + 1e-9) * 0.35
def pop():
    n = int(0.09 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (950 - 4000 * t) * t) * env(n, 0.001, 0.03) * 0.45
def ding():
    n = int(0.7 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1320 * t) + 0.6 * np.sin(2 * np.pi * 1980 * t)) * env(n, 0.002, 0.18) * 0.22
def music(total, bpm=112):
    n = int(total * SR); out = np.zeros(n); beat = 60 / bpm
    notes = {"C": 261.6, "D": 293.7, "E": 329.6, "F": 349.2, "G": 392.0, "A": 440.0, "B": 493.9}
    prog = [("C", "E", "G"), ("G", "B", "D"), ("A", "C", "E"), ("F", "A", "C")]
    def pluck(f, d=0.22):
        m = int(d * SR); tt = np.arange(m) / SR
        w = sum(np.sin(2 * np.pi * f * h * tt) / h for h in (1, 2, 3)) * env(m, 0.003, 0.09)
        return w
    def kick():
        m = int(0.25 * SR); tt = np.arange(m) / SR
        return np.sin(2 * np.pi * (50 + 90 * np.exp(-tt * 30)) * tt) * env(m, 0.001, 0.09)
    def hat():
        m = int(0.05 * SR); x = rng.standard_normal(m); x = np.diff(x, prepend=0)
        return x * env(m, 0.001, 0.012) * 0.25
    def add(sig, at, g):
        i = int(at * SR)
        if i >= n: return
        e = min(n, i + len(sig)); out[i:e] += g * sig[:e - i]
    step = beat / 2; k = 0; t = 0.0
    while t < total:
        bar = int(t / (beat * 4)) % 4; ch = prog[bar]
        f = notes[ch[k % 3]] * (2 if k % 4 == 3 else 1)
        add(pluck(f), t, 0.18)
        if k % 2 == 0: add(kick(), t, 0.55); add(pluck(notes[ch[0]] / 2, 0.4), t, 0.22)
        else: add(hat(), t, 1.0)
        t += step; k += 1
    return out
