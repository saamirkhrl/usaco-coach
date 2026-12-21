"""Slow the two VO takes slightly (atempo, pitch kept), split them into sentences and place them on the
film timeline with designed gaps. Writes video/film/timeline.json. Re-run after any new take."""
import json, subprocess, re
from pathlib import Path
V = Path(__file__).resolve().parents[1]
VO = V / "audio/vo"
TEMPO = 0.94          # 170 wpm from ElevenLabs -> ~160 wpm, natural demo pace
# (group, gap before this sentence in s). One entry per sentence, in order, takes A then B.
PLAN = {
 "A": [("a1",0.35),("a1",0.25),("a2",1.2),("a3",0.9),
       ("a3b",1.9),("a3b",0.6),("a3b",0.8),                    # Learn chapter (round 3)
       ("a4",2.4),("a4",0.4),("a4",0.5),("a4",0.4),("a5",1.6),
       ("a6",2.3),("a6",0.6),("a6",0.7),("a6",0.4),("a6",0.5),("a6",1.9)],
 "B": [("b1",1.7),("b1",0.4),("b1",0.4),("b1",0.4),("b1",0.5),("b1",1.6),("b1",0.3),
       ("b2",1.6),("b2",0.4),("b2",0.8),("b2",0.9),("b2",0.9),("b2",1.0),("b2",0.3),
       ("b3",2.0),("b3",0.6),("b3",1.0),("b4",2.2),("b5",2.2),("b5",0.4),("b6",8.2)],
}
TAIL = 3.4            # logo hold after the last word
segs, words, cur = [], [], 0.0
for take in "AB":
    src = VO / f"take{take}.wav"; dst = VO / f"take{take}_s.wav"
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",str(src),"-af",f"atempo={TEMPO}","-ar","48000","-ac","1",str(dst)],check=True)
    w = json.load(open(VO / f"take{take}.words.json"))
    for x in w: x["start"] /= TEMPO; x["end"] /= TEMPO
    sents, s = [], []
    for x in w:
        s.append(x)
        if re.search(r"[.!?]$", x["word"]): sents.append(s); s = []
    if s: sents.append(s)
    plan = PLAN[take]
    assert len(sents) == len(plan), (take, len(sents), len(plan), [" ".join(y["word"] for y in z) for z in sents])
    import wave, numpy as np
    wf = wave.open(str(dst)); sr = wf.getframerate()
    aud = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(float) / 32768
    hop = int(0.005 * sr); win = int(0.02 * sr)
    env = np.array([np.sqrt(np.mean(aud[k:k+win]**2) + 1e-12) for k in range(0, len(aud) - win, hop)])
    db = 20 * np.log10(env)
    def quietest(a, b):
        """time of the quietest 20 ms window in [a, b] (s), and its level in dB"""
        i0, i1 = max(0, int(a / 0.005)), min(len(db) - 1, int(b / 0.005))
        if i1 <= i0: return a, 0.0
        k = i0 + int(np.argmin(db[i0:i1])); return k * 0.005 + 0.01, float(db[k])
    # one cut per sentence boundary, at the quietest point near the boundary
    cuts = [0.0]
    for i in range(len(sents) - 1):
        t, lv = quietest(sents[i][-1]["end"] - 0.30, sents[i+1][0]["start"] + 0.12)
        cuts.append(t); print(f"cut {take}{i}: {t:.3f}s {lv:.1f} dB")
    cuts.append(len(aud) / sr)
    for i, (sent, (grp, gap)) in enumerate(zip(sents, plan)):
        s0, s1 = cuts[i], cuts[i+1]
        at = cur + gap
        n = sum(1 for z in segs if z["group"] == grp)
        segs.append({"id": f"{grp}.{n+1}", "group": grp, "file": f"audio/vo/take{take}_s.wav",
                     "srcStart": round(s0,3), "srcEnd": round(s1,3), "at": round(at,3),
                     "text": " ".join(y["word"] for y in sent)})
        for y in sent:
            words.append({"w": y["word"], "t0": round(at + y["start"]-s0,3), "t1": round(at + y["end"]-s0,3), "seg": segs[-1]["id"]})
        cur = at + (s1 - s0)
dur = round(cur + TAIL, 2)
json.dump({"duration": dur, "fps": 60, "tempo": TEMPO, "segments": segs, "words": words},
          open(V / "film/timeline.json","w"), indent=1)
print("duration", dur)
for z in segs: print(f'{z["id"]:6} at {z["at"]:7.2f}  len {z["srcEnd"]-z["srcStart"]:5.2f}  {z["text"][:70]}')
