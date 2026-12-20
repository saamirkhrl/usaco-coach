"""Build audio/mix.wav: VO + SFX + ducked score, mastered to about -16 LUFS / <= -1.5 dBTP.
Run score.py first. 48 kHz stereo 16-bit, length = film/timeline.json duration exactly."""
import json, re, shutil, subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile

V = Path(__file__).resolve().parents[1]
A = V / "audio"
SR = 48000
FF = "/opt/homebrew/bin/ffmpeg"
SFXSRC = Path.home() / ".claude/skills/media-use/audio/assets/sfx"
tl = json.loads((V / "film/timeline.json").read_text())
cues = json.loads((V / "film/cues.json").read_text())
N = int(round(tl["duration"] * SR))


def db(x):
    return 10 ** (x / 20)


def lufs(path_or_arr, sr=SR):
    """integrated loudness via ffmpeg ebur128"""
    if not isinstance(path_or_arr, (str, Path)):
        tmp = A / "_tmp_meas.wav"
        wavfile.write(str(tmp), sr, np.asarray(path_or_arr, np.float32))
        path_or_arr = tmp
    r = subprocess.run([FF, "-hide_banner", "-nostats", "-i", str(path_or_arr), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r)
    return float(m[-1]) if m else float("nan")


def fade(x, ms=8):
    n = int(ms / 1000 * SR)
    x = x.copy()
    if len(x) > 2 * n:
        x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return x


def place(buf, sig, i):
    if i < 0:
        sig = sig[-i:]; i = 0
    n = min(len(sig), len(buf) - i)
    if n > 0:
        buf[i:i + n] += sig[:n] if sig.ndim == buf.ndim else sig[:n]


# ---------- VO ----------
takes = {}
vo = np.zeros(N)
for s in tl["segments"]:
    f = s["file"]
    if f not in takes:
        sr, d = wavfile.read(str(V / f))
        assert sr == SR
        takes[f] = d.astype(np.float64) / (32768.0 if d.dtype == np.int16 else 1.0)
        if takes[f].ndim > 1:
            takes[f] = takes[f].mean(axis=1)
    seg = takes[f][int(round(s["srcStart"] * SR)):int(round(s["srcEnd"] * SR))]
    place(vo, fade(seg, 8), int(round(s["at"] * SR)))
print("VO peak %.3f, integrated %.1f LUFS (mono-to-both)" % (np.abs(vo).max(), lufs(np.stack([vo, vo], 1))))

# ---------- SFX ----------
(A / "sfx").mkdir(exist_ok=True)
# kind -> (file, gain dB, trim seconds or None)
MAP = {
    "impact": ("impact-bass-1", 0, None), "hit": ("impact-bass-2", 0, None),
    "thump": ("impact-bass-2", -8, None), "whoosh": ("whoosh-short", 0, None),
    "chime": ("chime", 0, None), "click": ("click", 0, None), "pop": ("pop", 0, None),
    "tick": ("click-soft", -14, None), "error": ("error", -12, 0.35), "key": ("key-press", -22, 0.12),
}
sfx = {}
for kind, (name, g, trim) in MAP.items():
    src = SFXSRC / f"{name}.mp3"
    dst = A / "sfx" / f"{name}.mp3"
    if not dst.exists():
        shutil.copy(src, dst)
    raw = subprocess.run([FF, "-v", "error", "-i", str(dst), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    nz = np.where(np.abs(x).max(axis=1) > 0.002)[0]
    x = x[max(0, nz[0] - int(0.003 * SR)):]          # strip leading silence
    if trim:
        x = x[:int(trim * SR)].copy()
        k = int(0.02 * SR)
        x[-k:] *= np.linspace(1, 0, k)[:, None]
    x = x / np.abs(x).max()          # peak = 1 then per-kind gain
    sfx[kind] = (x * db(g), int(np.abs(x).sum(axis=1).argmax()))
sfx_bus = np.zeros((N, 2))
for c in cues:
    if c["kind"] not in sfx:
        continue            # swell: the score carries it
    x, pk = sfx[c["kind"]]
    place(sfx_bus, x, int(round(c["t"] * SR)) - pk)
# bus level: main hits peak about 10 dB under the VO peak
vo_peak = np.abs(vo).max()
SFX_G = db(-10) * vo_peak
sfx_bus *= SFX_G
print("SFX bus peak %.3f" % np.abs(sfx_bus).max())

# ---------- music + ducking ----------
sr, sc = wavfile.read(str(A / "score.wav"))
assert sr == SR and sc.shape[0] == N, (sc.shape, N)
sc = sc.astype(np.float64)
HOP = 480       # 10 ms
nh = N // HOP + 1
rms = np.sqrt(np.add.reduceat(vo ** 2, np.arange(0, N, HOP)) / HOP)
act = np.clip(rms / 0.01, 0, 1)         # 1 when the voice is clearly present
env = np.zeros(len(act))
att = 1 - np.exp(-HOP / SR / 0.080)
rel = 1 - np.exp(-HOP / SR / 0.300)
y = 0.0
for i, a in enumerate(act):
    y += (att if a > y else rel) * (a - y)
    env[i] = y
env_s = np.interp(np.arange(N) / HOP - 0.5, np.arange(len(env)), env)
duck = db(-8 * env_s)

# ---------- level the music: score integrated (unducked) at MUSIC_LU under the final -16 LUFS master ----------
TARGET = -16.0
MUSIC_TARGET = -24.0     # music-only parts, final-master LUFS
base = np.stack([vo, vo], 1) + sfx_bus
pre = lufs(base)          # voice + sfx pre-master loudness
shift = TARGET - pre       # approx master gain
sc_l = lufs(sc)
mgain = db(MUSIC_TARGET - shift - sc_l)
music = sc * mgain * duck[:, None]
mix = base + music
pre_all = lufs(mix)
print("pre-master: vo+sfx %.1f LUFS, music (unducked) %.1f LUFS -> gain %.1f dB, total %.1f LUFS"
      % (pre, sc_l, 20 * np.log10(mgain), pre_all))

# ---------- master: two-pass loudnorm ----------
pre_wav = A / "_pre.wav"
wavfile.write(str(pre_wav), SR, mix.astype(np.float32))
LN = f"I={TARGET}:TP=-1.7:LRA=11"
r = subprocess.run([FF, "-hide_banner", "-i", str(pre_wav), "-af", f"loudnorm={LN}:print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
j = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
af = (f"loudnorm={LN}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
      f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample={SR},"
      f"atrim=end_sample={N},apad=whole_len={N}")
out = A / "mix.wav"
subprocess.run([FF, "-y", "-v", "error", "-i", str(pre_wav), "-af", af, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(out)], check=True)
pre_wav.unlink()
(A / "_tmp_meas.wav").unlink(missing_ok=True)

# ---------- measure ----------
rep = subprocess.run([FF, "-hide_banner", "-nostats", "-i", str(out), "-af", "ebur128=peak=true", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
tail = rep[rep.rindex("Summary:"):]
print(tail)
sr2, m = wavfile.read(str(out))
print("mix.wav", m.shape, m.shape[0] / sr2, "s (timeline %.2f)" % tl["duration"])

# ---------- check: VO lands where timeline says ----------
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
# designed gap: between a1.2 end and a2.1 start
g0 = [s for s in tl["segments"] if s["id"] == "a1.2"][0]
g0e = g0["at"] + g0["srcEnd"] - g0["srcStart"]
g1 = [s for s in tl["segments"] if s["id"] == "a2.1"][0]["at"]
mid = (g0e + g1) / 2
print("gap %.2f-%.2f s: VO rms at %.2f = %.5f" % (g0e, g1, mid, env50(vo, mid)))

# ---------- music level report (final-master LUFS) ----------
gm = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", tail)[0]) - pre_all     # master gain applied (dB)
voiced = env_s > 0.9
quiet = env_s < 0.02
def lufs_masked(sig, mask):
    sig = sig[mask]
    return lufs(sig) if len(sig) > SR else float("nan")
mus = music * db(gm)
print("music under voice (final master): %.1f LUFS ; music-only parts: %.1f LUFS ; master gain %.2f dB" %
      (lufs_masked(mus, voiced), lufs_masked(mus, quiet), gm))
(A / "_tmp_meas.wav").unlink(missing_ok=True)
