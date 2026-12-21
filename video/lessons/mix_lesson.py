"""Build lessons/<id>/audio/mix.wav: VO + SFX + quiet pad bed, mastered to -16 LUFS / <= -1.5 dBTP.
Usage: python3 mix_lesson.py <id> [<id> ...]   (run from anywhere)
48 kHz stereo 16-bit, length = timeline duration exactly. SFX only from video/audio/sfx/."""
import json, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter

V = Path(__file__).resolve().parents[1]          # video/
SFXDIR = V / "audio" / "sfx"
SR = 48000
FF = "/opt/homebrew/bin/ffmpeg"
TARGET = -16.0
MUSIC_TARGET = -27.0     # music-only parts, final-master LUFS
CHORD_SEC = 5.0
HOLD_REL = 1.5
CH = {"Am": [57, 60, 64], "F": [53, 57, 60], "C": [55, 60, 64], "G": [55, 59, 62]}
CYCLE = ["Am", "F", "C", "G"]
# kind -> (file, gain dB, trim seconds or None)  (same as video/audio/mix.py MAP)
MAP = {
    "impact": ("impact-bass-1", 0, None), "hit": ("impact-bass-2", 0, None),
    "thump": ("impact-bass-2", -8, None), "whoosh": ("whoosh-short", 0, None),
    "chime": ("chime", 0, None), "click": ("click", 0, None), "pop": ("pop", 0, None),
    "tick": ("click-soft", -14, None), "error": ("error", -12, 0.35), "key": ("key-press", -22, 0.12),
}


def db(x):
    return 10 ** (x / 20)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def saw(f, n, ph0=0.0):
    ph = (ph0 + f * np.arange(n) / SR) % 1.0
    return 2 * ph - 1


def gate(n, a, r, held):
    e = np.ones(n)
    na = int(a * SR)
    e[:min(na, n)] = np.linspace(0, 1, min(na, n)) ** 1.5
    nr = int(r * SR)
    rel = np.linspace(1, 0, nr)
    e[held:held + nr] *= rel[:max(0, min(nr, n - held))]
    e[held + nr:] = 0
    return e


def place(buf, sig, i):
    if i < 0:
        sig = sig[-i:]; i = 0
    n = min(len(sig), len(buf) - i)
    if n > 0:
        buf[i:i + n] += sig[:n]


def fade(x, ms=8):
    n = int(ms / 1000 * SR)
    x = x.copy()
    if len(x) > 2 * n:
        x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return x


def lufs(arr, tmpdir):
    p = Path(tmpdir) / "_meas.wav"
    wavfile.write(str(p), SR, np.asarray(arr, np.float32))
    r = subprocess.run([FF, "-hide_banner", "-nostats", "-i", str(p), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r)
    return float(m[-1]) if m else float("nan")


def load_sfx():
    sfx = {}
    for kind, (name, g, trim) in MAP.items():
        src = SFXDIR / f"{name}.mp3"
        raw = subprocess.run([FF, "-v", "error", "-i", str(src), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                             capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
        nz = np.where(np.abs(x).max(axis=1) > 0.002)[0]
        x = x[max(0, nz[0] - int(0.003 * SR)):]
        if trim:
            x = x[:int(trim * SR)].copy()
            k = int(0.02 * SR)
            x[-k:] *= np.linspace(1, 0, k)[:, None]
        x = x / np.abs(x).max()
        sfx[kind] = (x * db(g), int(np.abs(x).sum(axis=1).argmax()))
    return sfx


def make_pad(N, dur, rng):
    """Detuned saw-stack pad, Am F C G each held CHORD_SEC, cycling; two one-pole 1.2 kHz lowpasses."""
    pl = np.zeros(N + SR * 4); pr = np.zeros(N + SR * 4)
    nchords = int(np.ceil(dur / CHORD_SEC))
    for ci in range(nchords):
        tones = CH[CYCLE[ci % 4]]
        held = int(CHORD_SEC * SR)
        n = held + int(HOLD_REL * SR)
        e = gate(n, 1.2, HOLD_REL, held)
        oL = np.zeros(n); oR = np.zeros(n)
        for m in tones:
            f = hz(m)
            for c in (-7, 0, 7):
                oL += saw(f * 2 ** ((c - 3) / 1200), n, rng.random())
                oR += saw(f * 2 ** ((c + 3) / 1200), n, rng.random())
        k = 1.0 / (len(tones) * 3)
        i = int(round(ci * CHORD_SEC * SR))
        m_ = min(n, len(pl) - i)
        pl[i:i + m_] += (oL * e * k)[:m_]; pr[i:i + m_] += (oR * e * k)[:m_]
    a = np.exp(-2 * np.pi * 1200 / SR)
    for ch in (pl, pr):
        ch[:] = lfilter([1 - a], [1, -a], ch)
        ch[:] = lfilter([1 - a], [1, -a], ch)
    pad = np.stack([pl[:N], pr[:N]], 1)
    fi = int(2.0 * SR); fo = int(2.5 * SR)
    pad[:fi] *= np.linspace(0, 1, fi)[:, None]
    pad[-fo:] *= np.linspace(1, 0, fo)[:, None]
    return pad


def mix_one(lid, sfx):
    L = V / "lessons" / lid
    A = L / "audio"
    tl = json.loads((L / "timeline.json").read_text())
    cp = L / "cues.json"
    if cp.exists():
        cues = json.loads(cp.read_text())
    else:
        print("WARNING: %s missing, mixing without SFX" % cp)
        cues = []
    N = int(round(tl["duration"] * SR))
    rng = np.random.default_rng(7)
    print("=== %s (%.2f s) ===" % (lid, tl["duration"]))
    with tempfile.TemporaryDirectory() as td:
        # VO
        takes = {}
        vo = np.zeros(N)
        for s in tl["segments"]:
            f = s["file"]
            if f not in takes:
                sr, d = wavfile.read(str(V / f))
                assert sr == SR, (f, sr)
                d = d.astype(np.float64) / (32768.0 if d.dtype == np.int16 else 1.0)
                takes[f] = d.mean(axis=1) if d.ndim > 1 else d
            seg = takes[f][int(round(s["srcStart"] * SR)):int(round(s["srcEnd"] * SR))]
            place(vo, fade(seg, 8), int(round(s["at"] * SR)))
        print("VO peak %.3f, integrated %.1f LUFS (mono-to-both)" % (np.abs(vo).max(), lufs(np.stack([vo, vo], 1), td)))
        # SFX
        bus = np.zeros((N, 2))
        for c in cues:
            if c["kind"] not in sfx:
                continue
            x, pk = sfx[c["kind"]]
            place(bus, x, int(round(c["t"] * SR)) - pk)
        bus *= db(-10) * np.abs(vo).max()
        print("SFX bus peak %.3f (%d cues)" % (np.abs(bus).max(), len(cues)))
        # ducking (same envelope follower as mix.py)
        sc = make_pad(N, tl["duration"], rng)
        HOP = 480
        rms = np.sqrt(np.add.reduceat(vo ** 2, np.arange(0, N, HOP)) / HOP)
        act = np.clip(rms / 0.01, 0, 1)
        env = np.zeros(len(act))
        att = 1 - np.exp(-HOP / SR / 0.080); rel = 1 - np.exp(-HOP / SR / 0.300)
        y = 0.0
        for i, a_ in enumerate(act):
            y += (att if a_ > y else rel) * (a_ - y)
            env[i] = y
        env_s = np.interp(np.arange(N) / HOP - 0.5, np.arange(len(env)), env)
        duck = db(-8 * env_s)
        # level
        base = np.stack([vo, vo], 1) + bus
        pre = lufs(base, td)
        shift = TARGET - pre
        sc_l = lufs(sc, td)
        mgain = db(MUSIC_TARGET - shift - sc_l)
        music = sc * mgain * duck[:, None]
        mix = base + music
        pre_all = lufs(mix, td)
        print("pre-master: vo+sfx %.1f LUFS, music (unducked) %.1f LUFS -> gain %.1f dB, total %.1f LUFS"
              % (pre, sc_l, 20 * np.log10(mgain), pre_all))
        # master: two-pass loudnorm
        pre_wav = Path(td) / "_pre.wav"
        wavfile.write(str(pre_wav), SR, mix.astype(np.float32))
        LN = f"I={TARGET}:TP=-1.7:LRA=11"
        r = subprocess.run([FF, "-hide_banner", "-i", str(pre_wav), "-af", f"loudnorm={LN}:print_format=json", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
        j = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
        af = (f"loudnorm={LN}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
              f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample={SR},"
              f"atrim=end_sample={N},apad=whole_len={N}")
        out = A / "mix.wav"
        subprocess.run([FF, "-y", "-v", "error", "-i", str(pre_wav), "-af", af, "-ar", str(SR), "-ac", "2",
                        "-c:a", "pcm_s16le", str(out)], check=True)
        rep = subprocess.run([FF, "-hide_banner", "-nostats", "-i", str(out), "-af", "ebur128=peak=true", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
        tail = rep[rep.rindex("Summary:"):]
        print(tail)
        sr2, m = wavfile.read(str(out))
        print("mix.wav", m.shape, m.shape[0] / sr2, "s (timeline %.2f) %s" %
              (tl["duration"], "LENGTH OK" if m.shape[0] == N else "LENGTH MISMATCH"))

        def env50(x, t):
            i = int(t * SR); w = int(0.05 * SR)
            return float(np.sqrt(np.mean(x[i:i + w] ** 2)))
        words = tl["words"]
        strong = [w for w in words if w["t1"] - w["t0"] > 0.25 and w["w"][-1].isalpha()]
        pick = [strong[0], strong[len(strong) // 3], strong[2 * len(strong) // 3]]
        mm = m.astype(np.float64).mean(axis=1) / 32768
        for w in pick:
            print("word %-10s t0 %.3f  VO rms %.4f  (+50ms in: %.4f)  mix rms %.4f" %
                  (w["w"], w["t0"], env50(vo, w["t0"] + 0.04), env50(vo, w["t0"] + 0.08), env50(mm, w["t0"] + 0.04)))
        ends = sorted((s["at"], s["at"] + s["srcEnd"] - s["srcStart"]) for s in tl["segments"])
        gaps = [(ends[i][1], ends[i + 1][0]) for i in range(len(ends) - 1) if ends[i + 1][0] - ends[i][1] > 0.3]
        if gaps:
            g0, g1 = max(gaps, key=lambda g: g[1] - g[0])
            mid = (g0 + g1) / 2
            print("gap %.2f-%.2f s: VO rms at %.2f = %.5f" % (g0, g1, mid, env50(vo, mid)))
        gm = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", tail)[0]) - pre_all
        mus = music * db(gm)

        def lm(mask):
            s = mus[mask]
            return lufs(s, td) if len(s) > SR else float("nan")
        print("music under voice (final master): %.1f LUFS ; music-only parts: %.1f LUFS ; master gain %.2f dB" %
              (lm(env_s > 0.9), lm(env_s < 0.02), gm))


if __name__ == "__main__":
    ids = sys.argv[1:]
    if not ids:
        sys.exit("usage: python3 mix_lesson.py <id> [<id> ...]")
    sfx = load_sfx()
    for i in ids:
        mix_one(i, sfx)
