"""Lesson videos: slow one VO take a little (atempo, pitch kept), split it into sentences and place them on the
lesson's timeline with designed gaps. Writes video/lessons/<id>/timeline.json.
usage: python3 build_timeline.py <id> [<id> ...]     (re-run after any new take)
Same method as video/audio/build_timeline.py (the demo film), but one take per lesson and segment ids from
<id>/segments.txt ("segid|text" per line; one ElevenLabs take = all lines joined by newlines)."""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
FF = "/opt/homebrew/bin/ffmpeg"

# tempo: ElevenLabs read these at 181-197 wpm; slowed to ~165-170 wpm, a calm teaching pace.
# gaps: seconds of silence BEFORE each segment (chapter cards live inside the bigger gaps).
# sgap: extra silence between sentences inside a segment (on top of the take's own pause).
PLANS = {
    "simulation": {"tempo": 0.925, "head": 0.9, "tail": 4.0, "sgap": 0.25,
                   "gaps": {"s2": 1.4, "s3": 0.8, "s4": 0.8, "s5": 1.5, "s6": 0.7, "s7": 1.5, "s8": 1.5, "s9": 1.0, "s10": 1.5},
                   "sgapSeg": {"s4": 0.55, "s5": 0.45}},
    "complete-search": {"tempo": 0.92, "head": 0.9, "tail": 4.0, "sgap": 0.25,
                        "gaps": {"c2": 1.4, "c3": 0.8, "c4": 1.5, "c5": 1.5, "c6": 1.5, "c7": 1.2, "c8": 1.5},
                        "sgapSeg": {"c3": 0.45, "c4": 0.4}},
    "sorting": {"tempo": 0.88, "head": 0.9, "tail": 4.0, "sgap": 0.25,
                "gaps": {"o2": 1.4, "o3": 0.9, "o4": 0.9, "o5": 1.5, "o6": 1.5, "o7": 1.5, "o8": 1.0, "o9": 1.5},
                "sgapSeg": {"o2": 0.35, "o4": 0.4}},
    "edge-cases": {"tempo": 0.88, "head": 0.9, "tail": 4.0, "sgap": 0.25,
                   "gaps": {"e2": 1.4, "e3": 1.0, "e4": 1.5, "e5": 1.3, "e6": 1.5, "e7": 1.5},
                   "sgapSeg": {"e2": 0.4, "e5": 0.35}},
}


def build(lid):
    P = PLANS[lid]
    D = HERE / lid
    A = D / "audio"
    segdef = [l.split("|", 1) for l in (D / "segments.txt").read_text().strip().split("\n")]
    src, dst = A / "take.wav", A / "take_s.wav"
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(src), "-af", f"atempo={P['tempo']}", "-ar", "48000", "-ac", "1", str(dst)], check=True)
    w = json.load(open(A / "take.words.json"))
    for x in w:
        x["start"] /= P["tempo"]; x["end"] /= P["tempo"]
    # word -> segment id, by word counts of segments.txt (the take is those lines joined)
    owner = []
    for sid, text in segdef:
        owner += [sid] * len(text.split())
    assert len(owner) == len(w), (lid, len(owner), len(w))
    for x, sid in zip(w, owner):
        x["sid"] = sid
    # sentences never cross a segment boundary
    sents, s = [], []
    for i, x in enumerate(w):
        s.append(x)
        last = i == len(w) - 1 or w[i + 1]["sid"] != x["sid"]
        if re.search(r"[.!?]$", x["word"]) or last:
            sents.append(s); s = []
    wf = wave.open(str(dst)); sr = wf.getframerate()
    aud = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(float) / 32768
    hop, win = int(0.005 * sr), int(0.02 * sr)
    env = np.array([np.sqrt(np.mean(aud[k:k + win] ** 2) + 1e-12) for k in range(0, len(aud) - win, hop)])
    db = 20 * np.log10(env)

    def quietest(a, b):
        i0, i1 = max(0, int(a / 0.005)), min(len(db) - 1, int(b / 0.005))
        if i1 <= i0:
            return a, 0.0
        k = i0 + int(np.argmin(db[i0:i1])); return k * 0.005 + 0.01, float(db[k])

    cuts = [0.0]
    for i in range(len(sents) - 1):
        t, lv = quietest(sents[i][-1]["end"] - 0.30, sents[i + 1][0]["start"] + 0.12)
        cuts.append(t)
        if lv > -38:
            print(f"  warn {lid} cut {i}: {t:.3f}s only {lv:.1f} dB")
    cuts.append(len(aud) / sr)
    segs, words, cur = [], [], 0.0
    for i, sent in enumerate(sents):
        sid = sent[0]["sid"]
        first_of_seg = i == 0 or sents[i - 1][0]["sid"] != sid
        if i == 0:
            gap = P["head"]
        elif first_of_seg:
            gap = P["gaps"].get(sid, 1.0)
        else:
            gap = P["sgapSeg"].get(sid, P["sgap"])
        s0, s1 = cuts[i], cuts[i + 1]
        at = cur + gap
        n = sum(1 for z in segs if z["group"] == sid)
        segs.append({"id": f"{sid}.{n + 1}", "group": sid, "file": f"lessons/{lid}/audio/take_s.wav",
                     "srcStart": round(s0, 3), "srcEnd": round(s1, 3), "at": round(at, 3),
                     "text": " ".join(y["word"] for y in sent)})
        for y in sent:
            words.append({"w": y["word"], "t0": round(at + y["start"] - s0, 3), "t1": round(at + y["end"] - s0, 3), "seg": segs[-1]["id"]})
        cur = at + (s1 - s0)
    dur = round(cur + P["tail"], 2)
    out = {"lesson": lid, "duration": dur, "fps": 60, "tempo": P["tempo"], "segments": segs, "words": words}
    json.dump(out, open(D / "timeline.json", "w"), indent=1)
    print(f"{lid}: duration {dur} s, {len(segs)} sentences, {len(words)} words")
    return dur


if __name__ == "__main__":
    for lid in (sys.argv[1:] or list(PLANS)):
        build(lid)
