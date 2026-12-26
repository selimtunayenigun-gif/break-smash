#!/usr/bin/env python3
"""Break & Smash radio. Every song is composed and played here from plain maths: no samples, no recordings, no borrowed tunes.
python3 tools/music.py OUTDIR [name ...]      needs numpy, scipy, ffmpeg"""
import sys, subprocess, numpy as np
from functools import lru_cache
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR = 44100
rs = np.random.RandomState(7)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, np.clip(np.array(f) / (SR / 2), 1e-4, .99), kind, output='sos'), x, axis=0)
def peak(x, f, g, q=1.):
    a = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / 2 / q; c = np.cos(w)
    return lfilter(np.array([1 + al * a, -2 * c, 1 - al * a]) / (1 + al / a), [1, -2 * c / (1 + al / a), (1 - al / a) / (1 + al / a)], x, axis=0)
def adsr(n, a, d, s, r):
    e = np.ones(n) * s; A = max(1, int(a * SR)); D = max(1, int(d * SR)); R = min(n, max(1, int(r * SR)))
    k = np.concatenate([np.linspace(0, 1, A), np.linspace(1, s, D)]); m = min(n, len(k)); e[:m] = k[:m]; e[-R:] *= np.linspace(1, 0, R); return e
def saw(f, n, ph=0.):
    p = (np.cumsum(np.broadcast_to(f, n)) / SR + ph) % 1; dt = np.broadcast_to(f, n) / SR; y = 2 * p - 1
    a = p < dt; b = p > 1 - dt; u = p / dt; y = y - np.where(a, 2 * u - u * u - 1, 0); v = (p - 1) / dt; return y - np.where(b, v * v + 2 * v + 1, 0)
def sine(f, n, ph=0.): return np.sin(2 * np.pi * (np.cumsum(np.broadcast_to(f, n)) / SR + ph))
class Mix:
    def __init__(s, T): s.b = np.zeros((int(T * SR) + SR * 4, 2)); s.T = T
    def add(s, x, t, g=1., pan=0.):
        i = int(t * SR); 
        if i < 0 or i >= len(s.b): return
        if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4) * 1.414, x * np.sin((pan + 1) * np.pi / 4) * 1.414], 1)
        n = min(len(x), len(s.b) - i); s.b[i:i + n] += x[:n] * g
def room(x, sec=1.2, mix=.2, dark=5000, pre=.012):
    n = int(sec * SR); r = np.random.RandomState(3); ir = r.randn(n, 2) * np.exp(-np.arange(n) / SR * 6.5 / sec)[:, None]; ir = filt(filt(ir, dark), 220, 'high'); ir /= np.sqrt((ir ** 2).sum(0)).max()
    w = np.stack([fftconvolve(x[:, i], ir[:, i])[:len(x)] for i in (0, 1)], 1); k = int(pre * SR); w = np.concatenate([np.zeros((k, 2)), w[:-k]]); return x + w * mix
def echo(x, t, fb=.35, mix=.3, n=5):
    y = x.copy(); 
    for i in range(1, n): k = int(t * SR * i); z = np.zeros_like(x); z[k:] = x[:-k][:, ::-1] if i % 2 else x[:-k]; y += filt(z, 4500 / i ** .4) * mix * fb ** (i - 1)
    return y
# ---------- drums
@lru_cache(None)
def kick(p='rock'):
    t = tt(.5); f, a, d = {'rock': (52, 150, .16), 'pop': (48, 230, .22), 'trap': (45, 190, .20)}[p]
    x = np.sin(2 * np.pi * np.cumsum(f + a * np.exp(-t * 42)) / SR) * np.exp(-t / d); c = rs.randn(len(t)) * np.exp(-t * 500) * .5; return np.tanh((x + filt(c, 4500 if p == 'rock' else 3000)) * 1.7)
@lru_cache(None)
def snare(p='rock', v=0):
    r = np.random.RandomState(20 + v); t = tt(.45); n = r.randn(len(t))
    if p == 'rock': x = (np.sin(2 * np.pi * (185 * t + 6 * (1 - np.exp(-t * 60)))) * np.exp(-t * 22) * .8 + filt(n, [900, 9500], 'band') * np.exp(-t * 15) * .8 + filt(n, [180, 420], 'band') * np.exp(-t * 20) * .7)
    elif p == 'clap':
        e = sum(np.where(t > d, np.exp(-(t - d) * (110 if d < .03 else 17)), 0) for d in (0, .011, .022, .031)); x = filt(n, [800, 6500], 'band') * e * .8
    else: x = np.sin(2 * np.pi * (210 * t + 4 * (1 - np.exp(-t * 80)))) * np.exp(-t * 34) * .7 + filt(n, [1500, 11000], 'band') * np.exp(-t * 24) * .8
    return np.tanh(x * 1.5)
@lru_cache(None)
def hat(d=.05, v=0, kind=0):
    r = np.random.RandomState(50 + v); t = tt(max(.06, d * 4)); m = sum(np.sign(np.sin(2 * np.pi * f * t + i)) for i, f in enumerate((3170, 4210, 5230, 5870, 6530, 8120))) / 6
    return filt(m * .45 + r.randn(len(t)) * .6, 7200 if kind == 0 else 5600, 'high') * np.exp(-t / d) * .5
@lru_cache(None)
def crash(v=0):
    r = np.random.RandomState(80 + v); t = tt(2.4); return np.stack([filt(r.randn(len(t)), [3200, 13000], 'band') * (np.exp(-t * 1.9) * .6 + np.exp(-t * 14) * .5) for _ in (0, 1)], 1) * .55
@lru_cache(None)
def tom(n): t = tt(.5); return np.tanh((np.sin(2 * np.pi * np.cumsum(hz(n) * (1 + .5 * np.exp(-t * 30))) / SR) * np.exp(-t * 9) + rs.randn(len(t)) * np.exp(-t * 120) * .2) * 1.4)
@lru_cache(None)
def rise(d): t = tt(d); n = rs.randn(len(t), 2); return filt(n, 2500, 'high') * ((t / d) ** 2.6)[:, None] * .25
# ---------- strings, keys
@lru_cache(None)
def pluck(n, d, br=.5, mute=0., seed=0):
    N = SR / hz(n); k = int(N - .5); fr = N - .5 - k; r = np.random.RandomState(int(n * 10) + seed); m = int((d + .05) * SR); x = np.zeros(m); b = r.uniform(-1, 1, k + 1); b = lfilter([1 - (1 - br) * .9], [1, -(1 - br) * .9], b); b -= b.mean(); x[:k + 1] = b / (np.abs(b).max() + 1e-9)
    g = .9985 - mute * .035 if mute else .9975; a = np.zeros(k + 3); a[0] = 1; a[k] -= g * (1 - fr) * .5; a[k + 1] -= g * .5; a[k + 2] -= g * fr * .5
    y = lfilter([1.], a, x); return y * adsr(m, .001, .01, 1, .04)
def cab(x): return peak(peak(filt(filt(x, 85, 'high'), 4600, 'low', 4), 2600, 5, .8), 420, -3, .9)
def drive(x, g): return np.tanh(filt(x, 120, 'high') * g + .12) - np.tanh(.12)
def dbass(n, d, mute=0): x = pluck(n, d, .55, mute, 5); m = len(x); return np.tanh((x * .8 + sine(hz(n), m) * adsr(m, .004, .2, .7, .04) * .8) * 1.5) * .7
def lead(n, d, vib=.006, slide=None):
    m = int(d * SR); t = np.arange(m) / SR; f = hz(n) * (1 + vib * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - .14) * 5, 0, 1))
    if slide: f = f * 2 ** (np.where(t < .07, slide * (1 - t / .07), 0) / 12)
    return cab(np.tanh((saw(f, m) * .6 + saw(f * 1.004, m, .3) * .5) * 3.2)) * adsr(m, .006, .1, .85, .05)
def sup(ns, d, cut=6000, a=.01, r=.08, w=.012):
    m = int(d * SR); L = np.zeros((m, 2)); k = np.random.RandomState(int(sum(ns)))
    for n in ns:
        for j, dt in enumerate((-1, -.62, -.25, 0, .3, .66, 1)): x = saw(hz(n) * (1 + dt * w * .6), m, k.rand()); p = dt * .8; L[:, 0] += x * (1 - p) * .5; L[:, 1] += x * (1 + p) * .5
    return filt(L / len(ns) / 3, cut) * adsr(m, a, .1, .85, r)[:, None]
def bell(n, d=1.2, b=1.): t = tt(d); f = hz(n); return (np.sin(2 * np.pi * f * t + 2.2 * b * np.sin(2 * np.pi * f * 3.51 * t) * np.exp(-t * 9)) * np.exp(-t * 3.4) + .3 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 6)) * .6
def keys(n, d):
    m = int((d + .25) * SR); t = np.arange(m) / SR; f = hz(n); x = sum(np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.6 + h * 1.1)) / h ** 1.35 for h in range(1, 9)); return x * adsr(m, .002, .01, 1, .25) * .5 + filt(rs.randn(m), 1800) * np.exp(-t * 90) * .05
def choir(ns, d):
    m = int(d * SR); r = np.random.RandomState(int(sum(ns)) + 1); L = np.zeros((m, 2)); t = np.arange(m) / SR
    for n in ns:
        for p in (-.7, 0, .7): x = saw(hz(n) * (1 + .004 * np.sin(2 * np.pi * (4.6 + r.rand()) * t + r.rand() * 6)), m, r.rand()); L[:, 0] += x * (1 - p); L[:, 1] += x * (1 + p)
    y = sum(filt(L, [f * .86, f * 1.16], 'band') * g for f, g in ((620, 1), (1080, .6), (2500, .25))); return y / len(ns) * adsr(m, .12, .1, .9, .3)[:, None] * .5
def brass(ns, d): m = int(d * SR); t = np.arange(m) / SR; x = sum(saw(hz(n) * (1 - .03 * np.exp(-t * 40)) * k, m, .1 * i) for i, n in enumerate(ns) for k in (1, 1.005)); e = adsr(m, .015, .12, .7, .06); return np.tanh(filt(x, 2600) * .35 * e + filt(x, 900) * .3 * e)
def sub(n, d, to=None, dr=2.2, at=None):
    m = int(d * SR); t = np.arange(m) / SR; f = np.full(m, hz(n)); 
    if to is not None: k = at if at is not None else d * .5; q = np.clip((t - k) / .09, 0, 1); f = hz(n) * (hz(to) / hz(n)) ** (q * q * (3 - 2 * q))
    f = f * (1 + 1.6 * np.exp(-t * 55)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * .9) * adsr(m, .002, .05, 1, .05); y = np.tanh(x * dr); return y * .8 + filt(np.tanh(x * 7), [140, 900], 'band') * .22
def cow(n, d=.22): m = int(d * 2.2 * SR); t = np.arange(m) / SR; f = hz(n); x = np.sign(np.sin(2 * np.pi * f * t)) + np.sign(np.sin(2 * np.pi * f * 1.4983 * t)) * .8; return np.tanh(peak(filt(x, [f * .8, 6000], 'band'), 2200, 5) * (np.exp(-t / d * 1.6) + .8 * np.exp(-t * 60)) * .9) * .6
def duck(x, times, dep=.65, rel=.22):
    e = np.ones(len(x))
    for t in times: i = int(t * SR); n = min(int(rel * SR), len(x) - i); 
    for t in times:
        i = int(t * SR); n = min(int(rel * SR), len(x) - i)
        if n > 0: e[i:i + n] = np.minimum(e[i:i + n], 1 - dep * (1 - np.linspace(0, 1, n)) ** 1.6)
    return x * e[:, None]
# ---------- songs. one bar = 4 beats, times in beats
def rock(name, bpm, key, verse, chorus, tune, tune2, fast):
    b = 60 / bpm; form = ['I', 'V', 'V', 'C', 'V', 'C', 'B', 'C', 'C', 'E']; bars = sum({'I': 4, 'V': 8, 'C': 8, 'B': 4, 'E': 1}[f] for f in form); T = bars * 4 * b + 1.5; G = [Mix(T), Mix(T)]; D = Mix(T); B = Mix(T); L = Mix(T); at = 0
    r = np.random.RandomState(len(name))
    def chord(t, n, d, mute=0):
        for s in (0, 1):
            for i, o in enumerate((0, 7, 12) if not mute else (0, 7)): G[s].add(pluck(key + n + o, d * b, .75, mute, s * 7 + i), t * b + r.rand() * .006, .5, 0)
        B.add(dbass(key + n - 12, d * b, mute * .4), t * b, .8)
    def bar(t, k, fill=False):
        if k == 'n': return
        P = {'v': ([0, 1.5, 2, 3.5] if not fast else [0, .5, 2, 2.5], [1, 3], .5, 0), 'c': ([0, .5, 1.5, 2, 2.5, 3.5] if not fast else [0, 1.5, 2, 3.5], [1, 3], 1 if not fast else .5, 1), 'h': ([0, 2.5], [2], 1, 1)}[k]
        for x in P[0]: D.add(kick('rock'), (t + x) * b, 1.05)
        for x in P[1]:
            if not (fill and x == 3): D.add(snare('rock', int(t) % 3), (t + x) * b, .95)
        for i in range(int(4 / P[2])): D.add(hat(.035 if not P[3] else .16, i % 3, P[3]), (t + i * P[2]) * b, .5 if i % 2 == 0 else .32, .25)
        if fill:
            for i, n in enumerate((50, 50, 47, 47, 43, 43, 40, 40)): D.add(tom(n), (t + 2 + i * .25) * b, .7, .5 - i * .13)
            for i in range(4): D.add(snare('rock', i % 3), (t + 3 + i * .25) * b, .5 + i * .12)
    for f in form:
        n = {'I': 4, 'V': 8, 'C': 8, 'B': 4, 'E': 1}[f]
        if f == 'E': chord(at, chorus[0], 4); D.add(crash(1), at * b, .8); D.add(kick(), at * b); at += 4; continue
        if f in 'CB' or at == 16: D.add(crash(at % 2), at * b, .8)
        for i in range(n):
            t = at + i * 4; last = i == n - 1
            if f == 'I':
                for x, p, d, m in verse[i % len(verse)]: chord(t + x, p, d, m)
                if i >= 2: bar(t, 'v', last)
                else:
                    for x in range(4): D.add(hat(.03, x), (t + x) * b, .5)
            elif f == 'V':
                for x, p, d, m in verse[i % len(verse)]: chord(t + x, p, d, m)
                bar(t, 'v', last)
            elif f == 'C':
                p = chorus[i % len(chorus)]
                for x, d in ((0, 1.45), (1.5, 1), (2.5, .5), (3, .5), (3.5, .5)): chord(t + x, p, d)
                bar(t, 'c', last); 
                if i == 4: D.add(crash(1), t * b, .6)
            else:
                chord(t, chorus[(i * 2) % 4], 3.9); bar(t, 'h', last)
        if f in 'CB':
            for x, p, d in (tune if f == 'C' else tune2): L.add(lead(key + 24 + p, d * b * .96, slide=-2 if d >= 1 else None), (at + x) * b, .5)
        at += n * 4
    g = np.zeros_like(D.b); 
    for s in (0, 1): x = G[s].b[:, 0] ; y = cab(drive(x, 7.5)); g[:, s] += y; g[:, 1 - s] += y * .12
    return T, D.b * .92 + g * .34 + filt(B.b, 2400) * .62 + echo(L.b, b * .75, .4, .28) * .40, .16
def pop(name, bpm, key, prog, hook, arp, four=True, minor=True):
    b = 60 / bpm; form = ['I', 'V', 'P', 'C', 'V', 'P', 'C', 'C', 'O']; L = {'I': 4, 'V': 8, 'P': 4, 'C': 8, 'O': 4}; T = sum(L[f] for f in form) * 4 * b + 1.5; D, S, B, M, A = [Mix(T) for _ in range(5)]; at = 0; K = []
    def ch(i): r, q = prog[i % len(prog)]; return r, [key + 12 + r + x for x in ((0, 3, 7, 12) if q else (0, 4, 7, 12))]
    for f in form:
        n = L[f]
        if f in 'CP' and at: D.add(crash(at % 2), at * b, .45 if f == 'P' else .8)
        if f == 'P': D.add(rise(4 * b * n), at * b, .8)
        for i in range(n):
            t = at + i * 4; r, c = ch(i)
            if f in 'CVO' or (f == 'P' and i < n - 1):
                ks = ([0, 1, 2, 3] if four else [0, .75, 1.5, 2, 2.75, 3.5] if f == 'C' else [0, 1.5, 2, 3.5]) if f != 'P' else [x * .5 for x in range(8)] if i == 2 else [0, 1, 2, 3]
                if f == 'V' and at < 40 * 4 and four and i % 2 == 9: ks = []
                for x in ks: D.add(kick('pop'), (t + x) * b, .95); K.append((t + x) * b)
                if f != 'P':
                    for x in ((1, 3) if four else (.75, 1.5, 2.75, 3.5) if f == 'V' else (1, 3)): D.add(snare('clap', 1), (t + x) * b, .7 if four or f == 'C' else .38)
                    for x in range(8): D.add(hat(.03 if x % 2 == 0 else .09, x % 3, x % 2), (t + x * .5) * b, .30 if x % 2 == 0 else .42, -.2)
                    if f == 'C':
                        for x in range(16): D.add(hat(.018, x % 3), (t + x * .25) * b, .16, .4)
                else:
                    for x in range(4 * (1 if i < 1 else 2 if i < 2 else 4)): D.add(snare('clap', 1), (t + x * 4 / (4 * (1 if i < 1 else 2 if i < 2 else 4))) * b, .3 + .1 * i)
            if f == 'C':
                S.add(sup(c, 4 * b * .98, 7500), t * b, .55)
                for x in ((0, .5, 1, 1.5, 2, 2.5, 3, 3.5) if four else (0, .75, 1.5, 2, 2.75, 3.5)): m = int(.42 * b * SR); B.add(np.tanh(filt(saw(hz(key - 12 + r), m) * 1.2, 700) + sine(hz(key - 12 + r), m) * .9) * adsr(m, .004, .1, .7, .03), (t + x) * b, .62)
            elif f in 'VP':
                S.add(sup(c, 4 * b * .98, 900 if f == 'V' else 1200 + i * 1500, .05, .2), t * b, .5)
                if f == 'V':
                    for x, d in ((0, 1.4), (1.5, .45), (2.5, .9), (3.5, .4)): m = int(d * b * SR); B.add(np.tanh(sine(hz(key - 12 + r), m) * 1.6 + saw(hz(key - 12 + r), m) * .12) * adsr(m, .006, .1, .8, .04), (t + x) * b, .55)
            else: S.add(sup(c, 4 * b * .98, 1600, .3, .5), t * b, .5)
            for x in range(16 if four else 8):
                if f in 'IVCO': k = arp[(x + (i % 2) * 3) % len(arp)]; q = c[k % 4] + 12 * (1 + k // 4); st = .25 if four else .5; y = pluck(q, .35, .8, .3, x); A.add(y, (t + x * st) * b, .30 if f != 'C' else .22, .5 * (-1) ** x)
        if f in 'CV':
            for rep in range(n // 8 if n >= 8 else 1):
                for x, p, d in hook if f == 'C' else [h for h in hook if h[0] >= 16]:
                    m = int(d * b * .95 * SR); t2 = np.arange(m) / SR; q = hz(key + 24 + p) * (1 + .006 * np.sin(2 * np.pi * 5.4 * t2) * np.clip(t2 * 4 - .6, 0, 1)); 
                    if f == 'C': y = filt(saw(q, m) + saw(q * 1.006, m, .4) + saw(q * .994, m, .7) + np.sign(sine(q * .5, m)) * .35, 5200) * .32
                    else: y = (sine(q, m) + .35 * sine(q * 2, m) + .2 * sine(q * 3, m)) * .42
                    M.add(y * adsr(m, .008, .12, .75, .06), (at + x + rep * 32) * b, .55 if f == 'C' else .40)
        at += n * 4
    side = lambda x, d: duck(x, K, d, .30 if four else .2)
    return T, D.b * .9 + side(S.b, .75) * .62 + side(B.b, .55) * .85 + side(echo(M.b, b * .75, .4, .3), .25) * .72 + side(echo(A.b, b * .75, .5, .35), .4) * .8, .2
def rap(name, bpm, key, kind, mel, bass, prog, inst, stab=None):
    b = 60 / bpm; bars = int(round(88 / (4 * b) / 4)) * 4; T = bars * 4 * b + 1.5; D, E, M, P = [Mix(T) for _ in range(4)]; r = np.random.RandomState(bpm); play = {'bell': lambda n, d: bell(n, max(.8, d * b)), 'keys': lambda n, d: keys(n, d * b), 'cow': lambda n, d: cow(n, .15 + d * .08)}[inst]; KS = []
    for i in range(bars):
        t = i * 4; sec = i // 4; intro = i < 4; brk = (sec == bars // 8) and i % 4 < 2; full = not intro and not brk; j = i % 4; hot = sec % 4 in (1, 2)
        for x, p, d in mel[i % len(mel)]:
            y = play(key + 24 + p, d); M.add(y, (t + x) * b, .55 if not hot or inst == 'cow' else .48, -.15)
            if hot and inst != 'cow': M.add(play(key + 36 + p, d), (t + x) * b, .16, .35)
        if hot or intro: P.add(choir([key + 12 + x for x in prog[(i // 2) % len(prog)]], 4 * b), t * b, .5 if kind != 'phonk' else .3)
        if stab and hot and j in (0, 2):
            for x, ns, d in stab: E.add(brass([key + 12 + n for n in ns], d * b), (t + x) * b, .5)
        if intro and i == 3: D.add(rise(4 * b), t * b, .9)
        if not full: 
            if brk and i % 4 == 1:
                for x in range(8): D.add(snare('trap', x % 3), (t + 2 + x * .25) * b, .25 + x * .06)
            continue
        if i % 8 == 4 or i == 4: D.add(crash(i % 3), t * b, .55)
        for x, p, d, to in bass[i % len(bass)]: E.add(sub(key - 12 + p, d * b, None if to is None else key - 12 + to), (t + x) * b, .80)
        ks, sn = {'drill': ([[0, 1.75, 2.5], [0, .75, 2.5, 3.25], [0, 1.75, 2.5], [.5, 1.5, 2.75]][j], [[2], [3.5], [2], [3.5]][j]), 'trap': ([[0, .75, 2.75], [0, 1.5, 2.25, 3.5], [0, .75, 2.75], [0, .5, 1.25, 3]][j], [2]), 'phonk': ([[0, 1.5, 2.5], [0, .5, 1.5, 2.75]][j % 2], [1, 3])}[kind]
        for x in ks: D.add(kick('trap'), (t + x) * b, .95); KS.append((t + x) * b)
        for x in sn: D.add(snare('trap', j), (t + x) * b, .85); D.add(snare('clap', 1), (t + x) * b, .5)
        if kind == 'drill':
            for x in (0, .75, 1.5, 2, 2.75, 3.5): D.add(hat(.03, int(x * 4) % 3), (t + x) * b, .5, .2)
            for s in ((1, 6), (3, 6)) if j % 2 else ((3, 3),):
                for q in range(s[1]): D.add(hat(.018, q % 3), (t + s[0] + q / s[1]) * b, .2 + .22 * q / s[1], -.3)
            D.add(snare('trap', 2), (t + 1.25 + (j % 2) * 1.5) * b, .14, .4)
        elif kind == 'trap':
            for x in range(8): D.add(hat(.025, x % 3), (t + x * .5) * b, .5 if x % 2 == 0 else .36, .15)
            for st, k, L2 in (((1.5, 3, .5), (3.5, 8, .5)) if j == 1 else ((2.5, 6, 1),) if j == 3 else ((3, 4, .5),)):
                for q in range(k): D.add(hat(.015, q % 3), (t + st + q * L2 / k) * b, .18 + .25 * q / k, -.3 + .6 * q / k)
            if j % 2: D.add(hat(.22, 1, 1), (t + 1.5) * b, .34, -.2)
        else:
            for x in range(16): D.add(hat(.022 if x % 4 != 2 else .11, x % 3, int(x % 4 == 2)), (t + x * .25) * b, .24 if x % 4 != 2 else .5, .2)
            if j == 3:
                for q in range(4): D.add(tom(45 - q * 2), (t + 3 + q * .25) * b, .5)
    m = echo(M.b, b * .75, .35, .26); w = room(m + P.b * .6, 2.2, .34, 3800); w = duck(w, KS, .35, .18); d = D.b * .9; e = duck(E.b, KS, .3, .10)
    if kind == 'phonk': w = np.tanh(w * 1.9) * .62; e = np.tanh(e * 1.5) * .8
    return T, d + e * .92 + w * .70, .05
SONGS = {
 # chugging in E minor, singing guitar over C G D
 'hurdalik': lambda: rock('hurdalik', 150, 40, [[(0, 0, .5, 1), (.5, 0, .5, 1), (1, 0, .5, 0), (1.5, 0, .5, 1), (2, 3, .75, 0), (2.75, 2, .75, 0), (3.5, 0, .5, 1)], [(0, 0, .5, 1), (.5, 0, .5, 1), (1, 0, .5, 0), (1.5, 0, .5, 1), (2, 5, .75, 0), (2.75, 3, .75, 0), (3.5, -2, .5, 0)]], [0, 8, 3, 10],
   [(0, 7, 1.5), (1.5, 10, .5), (2, 12, 1.5), (3.5, 10, .5), (4, 8, 2), (6, 7, 1), (7, 5, 1), (8, 7, 1.5), (9.5, 3, .5), (10, 7, 1), (11, 10, 1), (12, 14, 2.5), (14.5, 12, .5), (15, 10, 1), (16, 12, 1.5), (17.5, 15, .5), (18, 14, 1), (19, 12, 1), (20, 15, 2), (22, 12, 1), (23, 8, 1), (24, 10, 1.5), (25.5, 12, .5), (26, 10, 1), (27, 7, 1), (28, 5, 1), (29, 7, 1), (30, 5, 2)],
   [(0, 12, 3), (3, 10, 1), (4, 7, 4), (8, 8, 3), (11, 10, 1), (12, 14, 4)], False),
 # fast garage rock in A
 'tamgaz': lambda: rock('tamgaz', 172, 45, [[(0, 0, .5, 0), (.5, 0, .5, 1), (1, 0, .5, 1), (1.5, 0, .5, 0), (2, 0, .5, 1), (2.5, 0, .5, 1), (3, 3, .5, 0), (3.5, 5, .5, 0)], [(0, 0, .5, 0), (.5, 0, .5, 1), (1, 0, .5, 1), (1.5, 0, .5, 0), (2, 0, .5, 1), (2.5, 0, .5, 1), (3, -2, .5, 0), (3.5, -4, .5, 0)], [(0, -4, .5, 0), (.5, -4, .5, 1), (1, -4, .5, 1), (1.5, -4, .5, 0), (2, -2, .5, 0), (2.5, -2, .5, 1), (3, -2, .5, 1), (3.5, -2, .5, 0)]], [0, -4, 3, -2],
   [(0, 12, 1), (1, 12, .5), (1.5, 10, .5), (2, 12, 1), (3, 15, 1), (4, 12, 1), (5, 8, 1), (6, 7, 2), (8, 7, 1), (9, 7, .5), (9.5, 10, .5), (10, 15, 1), (11, 12, 1), (12, 14, 3), (16, 19, 1.5), (17.5, 17, .5), (18, 15, 1), (19, 12, 1), (20, 15, 1), (21, 12, 1), (22, 8, 2), (24, 7, 1), (25, 10, 1), (26, 12, 1), (27, 15, 1), (28, 14, 1), (29, 10, 1), (30, 5, 2)],
   [(0, 19, 2), (2, 17, 2), (4, 15, 4), (8, 12, 2), (10, 10, 2), (12, 7, 4)], True),
 # bright dance pop
 'camkirigi': lambda: pop('camkirigi', 122, 45, [(0, 1), (-4, 0), (3, 0), (-2, 0)],
   [(0, 0, .75), (.75, 3, .75), (1.5, 7, 1), (3, 7, .5), (3.5, 5, .5), (4, 3, 1.5), (5.5, 0, .5), (6, 3, 1.5), (8, 7, .75), (8.75, 7, .75), (9.5, 10, 1), (11, 8, .5), (11.5, 7, .5), (12, 5, 2), (14, 2, 1), (15, 3, 1), (16, 12, .75), (16.75, 10, .75), (17.5, 7, 1), (19, 7, .5), (19.5, 8, .5), (20, 7, 1.5), (21.5, 3, .5), (22, 0, 1.5), (24, 3, .75), (24.75, 5, .75), (25.5, 7, 1.5), (27, 10, 1), (28, 14, 1), (29, 10, 1), (30, 5, 1.5)], [0, 2, 1, 3, 2, 4, 3, 5]),
 # warm summer pop with a swinging beat
 'yazyolu': lambda: pop('yazyolu', 102, 47, [(0, 1), (-4, 0), (3, 0), (-2, 0)],
   [(0, 7, .5), (.5, 7, .5), (1, 10, .5), (1.5, 12, 1), (2.5, 10, .5), (3, 7, 1), (4, 8, .5), (4.5, 7, .5), (5, 3, 1), (6.5, 3, .5), (7, 5, 1), (8, 7, 1), (9, 7, .5), (9.5, 10, .5), (10, 15, 1), (11, 14, .5), (11.5, 10, .5), (12, 10, 2), (14.5, 7, .5), (15, 5, 1), (16, 12, 1), (17, 15, .5), (17.5, 14, 1), (18.5, 12, .5), (19, 10, 1), (20, 12, .5), (20.5, 8, 1), (21.5, 7, .5), (22, 3, 2), (24, 7, .5), (24.5, 10, 1), (25.5, 10, .5), (26, 7, 1), (27, 3, 1), (28, 5, 1.5), (29.5, 2, .5), (30, 0, 2)], [0, 1, 2, 3, 4, 3, 2, 1], False),
 # drill: sliding bass, nervous hats
 'sokak': lambda: rap('sokak', 142, 49, 'drill', [[(0, 0, 1.5), (1.5, 7, .5), (2, 8, 1), (3, 7, 1)], [(0, 3, 1.5), (1.5, 2, 1), (2.5, -1, 1.5)], [(0, 0, 1), (1, 12, .5), (1.5, 11, 1), (2.5, 8, .5), (3, 7, 1)], [(0, 5, 1), (1, 3, .5), (1.5, 2, 2.5)]],
   [[(0, 0, 1.6, None), (1.75, 0, .7, 12), (2.5, 0, 1.4, None)], [(0, -4, 1.4, None), (1.5, -4, .9, 3), (2.5, -5, 1.4, 2)], [(0, 0, 1.6, None), (1.75, 12, .7, 0), (2.5, 0, 1.4, None)], [(0, -4, 1.4, None), (1.5, -5, 1.2, 7), (3, -1, .9, -5)]], [(0, 3, 7), (-4, 0, 3)], 'bell'),
 # trap from the scrapyard: brass and 808
 'sanayi': lambda: rap('sanayi', 132, 41, 'trap', [[(0, 12, .5), (.5, 12, .5), (1, 11, .5), (1.5, 12, 1), (2.5, 8, .5), (3, 7, 1)], [(0, 3, .5), (.5, 3, .5), (1, 5, .5), (1.5, 7, 1.5), (3, 2, 1)], [(0, 12, .5), (.5, 12, .5), (1, 14, .5), (1.5, 15, 1), (2.5, 12, .5), (3, 8, 1)], [(0, 7, 1), (1, 8, .5), (1.5, 7, .5), (2, 3, 1), (3, -1, 1)]],
   [[(0, 0, 2.6, None), (2.75, 0, 1.2, None)], [(0, 0, 1.4, None), (1.5, 3, .7, None), (2.25, 5, 1.2, None), (3.5, -1, .5, None)], [(0, -4, 2.6, None), (2.75, -4, 1.2, None)], [(0, -5, 1.2, None), (1.25, -5, 1.6, None), (3, -1, 1, 0)]], [(0, 3, 7), (-4, 0, 3)], 'keys', [(0, (0, 7, 12), .7), (1.5, (0, 7, 12), .4), (2, (3, 8, 15), .9), (3.5, (-1, 7, 11), .45)]),
 # phonk: cowbell and dirt
 'lastik': lambda: rap('lastik', 128, 43, 'phonk', [[(0, 0, .5), (.5, 0, .25), (.75, 3, .5), (1.25, 0, .25), (1.5, 5, .5), (2, 6, .5), (2.5, 5, .5), (3, 3, .5), (3.5, 0, .5)], [(0, 0, .5), (.5, 0, .25), (.75, 3, .5), (1.25, 0, .25), (1.5, 10, .5), (2, 7, .5), (2.5, 6, .5), (3, 5, .5), (3.5, 3, .5)]],
   [[(0, 0, 1.4, None), (1.5, 0, .9, None), (2.5, 0, 1.4, None)], [(0, 0, .45, None), (.5, 0, .9, None), (1.5, 3, 1.1, None), (2.75, -2, 1.2, 0)]], [(0, 3, 7), (-2, 1, 5)], 'cow'),
}
def master(T, x, rv):
    x = x[:int(T * SR)]; x = room(x, 1.1, rv * .6, 6000) if rv else x; x = filt(x, 32, 'high'); # phones have no deep bass: the tune has to carry the song
    x = peak(peak(peak(x, 48, -6, .7), 700, 4.5, .45), 3200, 2.5, .6); x = x / np.percentile(np.abs(x), 99.7) * .8; x = np.tanh(x * 1.15); n = int(1.4 * SR); x[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5; return x / np.abs(x).max() * .92
if __name__ == '__main__':
    out = sys.argv[1]
    for n in sys.argv[2:] or SONGS:
        T, x, rv = SONGS[n](); x = master(T, x, rv)
        p = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-15:TP=-1.2:LRA=9', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', f'{out}/{n}.mp3'], input=x.astype('<f4').tobytes(), check=True)
        print(n, round(T), 's')
