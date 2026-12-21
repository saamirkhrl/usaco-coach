"""Original score for the USACO Coach demo, synthesized with numpy (no samples).
96 BPM, Am-F-C-G, sections follow film/timeline.json. Writes audio/score.wav (48 kHz stereo float32)."""
import json
from pathlib import Path
import numpy as np
from scipy.signal import lfilter
from scipy.io import wavfile

V = Path(__file__).resolve().parents[1]
SR = 48000
BPM = 96
BEAT = 60 / BPM            # 0.625 s
BAR = 4 * BEAT             # 2.5 s
tl = json.loads((V / "film/timeline.json").read_text())
DUR = tl["duration"]
N = int(round(DUR * SR))
rng = np.random.default_rng(7)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


# chord tones as midi (pad voicing around octave 3-4)
CH = {  # name: (root pitch class midi in bass range, pad tones, pluck tones in octave 5)
    "Am": (45, [57, 60, 64], [72, 76, 81]),
    "F": (41, [53, 57, 60], [72, 77, 81]),
    "C": (48, [55, 60, 64], [72, 76, 79]),
    "G": (43, [55, 59, 62], [71, 74, 79]),
}
CYCLE = ["Am", "F", "C", "G"]

# ---------- section plan, snapped to bar lines ----------
seg_first = {}
for s in tl["segments"]:
    seg_first.setdefault(s["group"], s["at"])
word_t0 = {w["w"].strip(".,").lower(): w["t0"] for w in tl["words"]}


def bar_of(t):
    return int(round(t / BAR))


NB = int(np.ceil(DUR / BAR))
b_a2, b_a3, b_a4, b_a5 = (bar_of(seg_first[k]) for k in ("a2", "a3", "a4", "a5"))
b_a3b = bar_of(seg_first["a3b"]) if "a3b" in seg_first else b_a4   # round 3: Learn chapter
b_neg = bar_of(word_t0["negative"])
b_b1, b_b2 = bar_of(seg_first["b1"]), bar_of(seg_first["b2"])
b_acc = bar_of(word_t0["accepted"])
b_b4, b_b6 = bar_of(seg_first["b4"]), bar_of(seg_first["b6"])
SECTIONS = {"S1": b_a2, "S2": b_a3, "S3": b_a3b, "S3b": b_a4, "S4": b_a5, "S5": b_neg, "S6": b_b1, "S7": b_b2,
            "S8": b_acc, "S9": b_b4, "S10": b_b6, "S12": NB}
SEC_ORDER = list(SECTIONS)

# per-bar flags
chord = [CYCLE[(b // 2) % 4] for b in range(NB)]
L = {k: np.zeros(NB, bool) for k in ("drone", "pad", "hat", "kick", "bass", "pluck", "riser", "swell", "final")}
tension = np.zeros(NB, bool)
start = 0
for name in SEC_ORDER:
    end = SECTIONS[name]
    rng_b = range(start, min(end, NB))
    for b in rng_b:
        if name == "S1":
            L["drone"][b] = True; chord[b] = "Am"
        elif name == "S2":
            L["pad"][b] = L["hat"][b] = True
        elif name == "S3":
            L["pad"][b] = L["riser"][b] = L["swell"][b] = True; chord[b] = "C"
        elif name == "S3b":   # Learn: light groove, no kick, plucks carry it
            for k in ("hat", "pad", "bass", "pluck"):
                L[k][b] = True
        elif name == "S4":
            for k in ("kick", "hat", "pad", "bass"):
                L[k][b] = True
        elif name == "S5":
            L["pad"][b] = True
        elif name == "S6":
            for k in ("kick", "hat", "pad", "bass", "pluck"):
                L[k][b] = True
        elif name == "S7":
            for k in ("kick", "hat", "pad", "bass"):
                L[k][b] = True
        elif name == "S8":
            L["pad"][b] = L["pluck"][b] = True
        elif name == "S9":
            L["pad"][b] = L["swell"][b] = True; chord[b] = "C"
        elif name == "S10":
            for k in ("kick", "hat", "pad", "bass", "pluck"):
                L[k][b] = True
        elif name == "S12":
            L["pad"][b] = L["final"][b] = True; chord[b] = "C"
    start = end
# S5 tension: after one bar of normal pad, Am pad only until "negative"
for b in range(b_a5, b_neg):
    if b >= b_a5 + 1:
        chord[b] = "Am"
        tension[b] = True
# S4 (kick groove) at the very start of S5 bar must be pad-only: already handled (S5 flags pad only)

# ---------- helpers ----------
buf_l = np.zeros(N + SR * 6)
buf_r = np.zeros(N + SR * 6)
pad_l = np.zeros(N + SR * 6)
pad_r = np.zeros(N + SR * 6)
wet_l = np.zeros(N + SR * 6)
wet_r = np.zeros(N + SR * 6)


def add(buf, sig, t):
    i = int(round(t * SR))
    if i < 0:
        sig = sig[-i:]; i = 0
    n = min(len(sig), len(buf) - i)
    if n > 0:
        buf[i:i + n] += sig[:n]


def tt(d):
    return np.arange(int(d * SR)) / SR


def saw(f, n, ph0=0.0):
    ph = (ph0 + f * np.arange(n) / SR) % 1.0
    return 2 * ph - 1


def gate(n, a, r, held):
    """attack a, hold, release r; n total samples incl. release, held = samples with key down"""
    e = np.ones(n)
    na = int(a * SR)
    e[:min(na, n)] = np.linspace(0, 1, min(na, n)) ** 1.5
    nr = int(r * SR)
    rel = np.linspace(1, 0, nr)
    e[held:held + nr] *= rel[:max(0, min(nr, n - held))]
    e[held + nr:] = 0
    return e


# ---------- PAD ----------
def pad_event(name, b0, b1, swell=False, ramp=None, final=False):
    t0 = b0 * BAR
    held = int((b1 - b0) * BAR * SR)
    rel = 3.0 if final else 1.5
    n = held + int(rel * SR)
    e = gate(n, 1.2, rel, held)
    if ramp is not None:
        e = e * np.linspace(ramp[0], ramp[1], n)
    tones = list(CH[name][1])
    if swell:
        tones = tones + [tones[0] - 12, tones[1] + 12, tones[2] + 12]
    outL = np.zeros(n); outR = np.zeros(n)
    for mi, m in enumerate(tones):
        f = hz(m)
        for c in (-7, 0, 7):
            fl = f * 2 ** ((c - 3) / 1200)     # left leans flat
            fr = f * 2 ** ((c + 3) / 1200)     # right leans sharp
            g = 1.0 if m < 70 else 0.5
            outL += g * saw(fl, n, rng.random())
            outR += g * saw(fr, n, rng.random())
    k = 1.0 / (len(tones) * 3)
    add(pad_l, outL * e * k, t0)
    add(pad_r, outR * e * k, t0)


# group contiguous bars with same chord and pad on (and same swell/final status)
b = 0
while b < NB:
    if not L["pad"][b]:
        b += 1; continue
    key = (chord[b], L["swell"][b], L["final"][b])
    e_ = b
    while e_ + 1 < NB and L["pad"][e_ + 1] and (chord[e_ + 1], L["swell"][e_ + 1], L["final"][e_ + 1]) == key:
        e_ += 1
    sw = L["swell"][b]
    pad_event(chord[b], b, e_ + 1, swell=sw, ramp=(0.45, 1.0) if sw else None, final=L["final"][b])
    b = e_ + 1

# one-pole lowpass ~1.2 kHz, applied twice for a soft top end
a = np.exp(-2 * np.pi * 1200 / SR)
for ch in (pad_l, pad_r):
    ch[:] = lfilter([1 - a], [1, -a], ch)
    ch[:] = lfilter([1 - a], [1, -a], ch)
PAD_GAIN = 1.1
buf_l += pad_l * PAD_GAIN
buf_r += pad_r * PAD_GAIN

# ---------- DRONE (S1) ----------
if L["drone"].any():
    b0 = int(np.where(L["drone"])[0][0]); b1 = int(np.where(L["drone"])[0][-1]) + 1
    n = int((b1 - b0) * BAR * SR + 1.5 * SR)
    t = np.arange(n) / SR
    e = gate(n, 1.5, 1.5, n - int(1.5 * SR))
    d = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 110.3 * t) + 0.25 * np.sin(2 * np.pi * 164.8 * t)
         + 0.15 * np.sin(2 * np.pi * 54.6 * t))
    d = lfilter([1 - a], [1, -a], d)
    add(buf_l, d * e * 0.28, b0 * BAR)
    add(buf_r, d * e * 0.28, b0 * BAR)

# ---------- RISER (S3) ----------
for b in np.where(L["riser"])[0][:1]:
    b0 = b; b1 = int(np.where(L["riser"])[0][-1]) + 1
    n = int((b1 - b0) * BAR * SR)
    t = np.arange(n) / SR
    x = t / t[-1]
    noise = rng.standard_normal(n)
    lp = np.exp(-2 * np.pi * 2800 / SR)
    noise = lfilter([1 - lp], [1, -lp], noise)
    env = x ** 2.2 * (1 - 0.15 * x)
    f = 220 + 700 * x ** 2
    chirp = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35
    r = (noise * 2.2 + chirp) * env * np.minimum(1, (t[-1] - t) / 0.02 + 0.0) * 0.17
    # tiny stereo difference
    add(buf_l, r, b0 * BAR)
    add(buf_r, np.roll(r, 40), b0 * BAR)

# ---------- SUB BASS ----------
def bass_root(name):
    m = CH[name][0]
    return hz(m)


for b in np.where(L["bass"])[0]:
    f = bass_root(chord[b])
    for i in range(8):
        t0 = b * BAR + i * BEAT / 2
        n = int(0.5 * SR)
        t = np.arange(n) / SR
        env = np.exp(-t / 0.18) * np.minimum(1, t / 0.006)
        s = np.sin(2 * np.pi * f * t) * env * 0.5
        accent = 1.0 if i % 2 == 0 else 0.8
        add(buf_l, s * accent, t0)
        add(buf_r, s * accent, t0)

# ---------- KICK ----------
tk = tt(0.45)
kf = 50 + 70 * np.exp(-tk / (0.08 / 3.0))
kph = 2 * np.pi * np.cumsum(kf) / SR
kick = np.sin(kph) * np.exp(-tk / (0.3 / 3.0)) * np.minimum(1, tk / 0.003) * 0.55
kick *= np.minimum(1, (tk[-1] - tk) / 0.02)
for b in np.where(L["kick"])[0]:
    for beat in (0, 2):
        add(buf_l, kick, b * BAR + beat * BEAT)
        add(buf_r, kick, b * BAR + beat * BEAT)

# ---------- HATS ----------
hat_n = int(0.12 * SR)
hat_env = np.exp(-(np.arange(hat_n) / SR) / 0.035)
hg = 10 ** (-24 / 20)
for b in np.where(L["hat"])[0]:
    for i in range(8):
        w = np.diff(rng.standard_normal(hat_n + 1))
        h = w * hat_env * hg * (1.0 if i % 2 else 0.7) * 0.9
        pan = 0.45 + 0.1 * (i % 2)
        add(buf_l, h * (1 - pan) * 2, b * BAR + i * BEAT / 2)
        add(buf_r, h * pan * 2, b * BAR + i * BEAT / 2)

# ---------- PLUCKS (+ ping-pong delay tail) ----------
PAT = [0, 1, 2, 1, 2, 1, 0, 1]
pn = int(0.6 * SR)
pt = np.arange(pn) / SR
for b in np.where(L["pluck"])[0]:
    tones = CH[chord[b]][2]
    for i in range(8):
        f = hz(tones[PAT[i] % 3])
        s = (np.sin(2 * np.pi * f * pt) + 0.3 * np.sin(2 * np.pi * 2 * f * pt)) * np.exp(-pt / (0.35 / 3.0)) \
            * np.minimum(1, pt / 0.004) * 0.16
        s = s * (1.0 if i % 2 == 0 else 0.8)
        t0 = b * BAR + i * BEAT / 2
        pan = 0.5 + 0.18 * np.sin(i * 1.3)
        add(buf_l, s * (1 - pan) * 1.6, t0)
        add(buf_r, s * pan * 1.6, t0)
        add(wet_l, s, t0)
        add(wet_r, s, t0)

DEL = int(round(BEAT * 0.75 * SR))  # dotted eighth
fb = 0.5
lpw = np.exp(-2 * np.pi * 2500 / SR)
wl = lfilter([1 - lpw], [1, -lpw], wet_l)
wr = lfilter([1 - lpw], [1, -lpw], wet_r)
outl = np.zeros_like(wl); outr = np.zeros_like(wr)
for k in range(1, 6):          # 5 echoes, ~2.3 s of tail, alternating sides
    g = fb ** k * 0.7
    sh = DEL * k
    src_l, src_r = (wl, wr) if k % 2 == 0 else (wr, wl)
    outl[sh:] += g * src_l[:-sh]
    outr[sh:] += g * src_r[:-sh]
# small diffuse reverb: a few short decaying taps
for dly, g in ((0.037, 0.3), (0.061, 0.25), (0.097, 0.2), (0.151, 0.15)):
    sh = int(dly * SR)
    outl[sh:] += g * 0.5 * wl[:-sh]
    outr[int(sh * 1.13):] += g * 0.5 * wr[:-int(sh * 1.13)]
buf_l += outl
buf_r += outr

# ---------- finish ----------
L_ = buf_l[:N].copy(); R_ = buf_r[:N].copy()
# gentle end fade: S12 chord 3 s fade handled by pad release; hard 10 ms fade at the very end
fo = int(0.01 * SR)
L_[-fo:] *= np.linspace(1, 0, fo); R_[-fo:] *= np.linspace(1, 0, fo)
# remove DC / rumble below 30 Hz
hp = np.exp(-2 * np.pi * 30 / SR)
L_ = lfilter([(1 + hp) / 2, -(1 + hp) / 2], [1, -hp], L_)
R_ = lfilter([(1 + hp) / 2, -(1 + hp) / 2], [1, -hp], R_)
pk = max(np.abs(L_).max(), np.abs(R_).max())
g = 0.7 / pk          # leave headroom; level set in mix.py
sc = np.stack([np.tanh(L_ * g * 1.2) / 1.2 * 1.0, np.tanh(R_ * g * 1.2) / 1.2], axis=1).astype(np.float32)
wavfile.write(str(V / "audio/score.wav"), SR, sc)
print("sections (bar index -> s):", {k: (v, v * BAR) for k, v in SECTIONS.items()})
print("score.wav", sc.shape, sc.shape[0] / SR, "s; peak", float(np.abs(sc).max()))
