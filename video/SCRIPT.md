# USACO Coach - demo video script

Target 2:00-2:30 (hard limits 120-180 s), 1920x1080, no face. Voice: Samir's ElevenLabs clone
"Samir Kharel v2 (10 videos)" (O9u2Yn6mFLOjMWgCFNnn), eleven_v4, natural pace (no retime: --target-wpm 0).
Every number shown on screen is read from video/facts.json. The voice never says an eval number
(those may be re-measured); it only says the demo numbers, which come from the real captured run.

Voice text lives in video/audio/vo/partA.txt and partB.txt (one ElevenLabs take each, < 2,000 chars,
no digits allowed by the tool). Each line below is one VO segment (id in brackets); the film places
segments on its own timeline (video/film/timeline.json), so pauses between them are ours.

| seg | chapter | VO line | on screen |
|---|---|---|---|
| a1 | Hook | "Wrong answer. That's usually all you get." | giant red "Wrong answer", test squares turn red |
| a2 | Problem | "I'm a USACO Bronze student, and I kept getting wrong answer on hidden tests, without ever seeing the input that broke my code." | squares wall, typed "which input?" |
| a3 | Title | "So I built USACO Coach." | bronze square + wordmark |
| a3b | Learn | "It starts with lessons. Four short videos cover the Bronze basics: simulation, trying every possibility, sorting, and the edge cases that bite. Each one works a small example by hand, walks through the code line by line, and shows a common mistake, and what it prints." | real Learn page, real lesson page with its video player, then the four real lesson renders in a 2x2 that resolves to one at a time |
| a4 | Practice | "Then you practice. Eight original Bronze problems, in Java, C plus plus, or Python. This one's called Pencil Packs. Here's a first try, with a classic mistake in it." | real Problems page, then the editor typing the buggy C++ |
| a5 | Submit | "And submit." | cursor clicks Submit |
| a6 | Break (payoff) | "Wrong answer again. But this time it shows me the smallest input that breaks my code. Three students, almost a billion pencils each. That's about three billion pencils. My code says negative one point three billion. So something overflowed." | real result: smallest input, expected vs your output, "Integer overflow" |
| b1 | How it works | "Here's how it found that. My code runs in a locked sandbox with no internet. Every problem also has a correct solution, checked against a second one written a different way. The judge runs both on small random inputs and on the real tests, and compares the answers. When they disagree, it keeps cutting that input down, as long as my code still fails. No AI is involved in any of that. It's just code running." | architecture diagram, input shrinking token by token |
| b2 | Hints | "The AI comes in after. Claude Haiku reads the failing run and writes three hints. A nudge. The first steps. And the full answer, only if I ask for it. It writes the words. It never decides if my code is right." | diagram right half, then real hint ladder 1-2-3 |
| b3 | Fix | "Int to long long. Submit. Accepted." | real editor fix, real "Accepted" |
| b4 | Progress | "It also keeps track of the mistakes I make the most." | real Progress page, "Integer overflow" |
| b5 | Tested | "To test it, it got solutions with planted bugs it had never seen, mixed in with correct ones. Here's how it did." | 16/16 caught, 0/8 wrongly failed, median 4 tokens (facts.json) |
| b6 | Close | "USACO Coach." | logo only |

Claims check (all from the brief's fact list or the code):
- Lessons (a3b): four lesson videos (video/lessons/<id>/SCRIPT.md, renders in video/out/lessons/). Each works a
  small example by hand, steps through its code with the active line highlighted and the real printed output,
  and runs a wrong version so you see what it prints (stairs_wrong.py 2, pairs_wrong.py 4, cows_wrong.py
  Zip/Daisy, overflow_wrong.cpp -1294967296). Not every lesson has exactly two mistakes, so the line says
  "a common mistake".
- 8 problems, 4 lessons, Java/C++/Python: facts.json; content/.
- Sandbox has no network and is read-only: server/runner/sandbox.py (`--network none --read-only`).
- Reference solution per problem, checked against a separately written brute force on 500 generated
  inputs: content/check.py. Stress on small generated inputs then real
  tests, then shrink while it still fails: server/judge/judge.py, judge/shrink.py.
- Hints by Claude Haiku from the failing run, JSON schema output, leak screen on hints 1-2:
  server/coach/providers.py, coach/screen.py.
- Demo numbers (3 x 999,999,955; expected 2999999865; output -1294967431; shrunk from size 7 to 4): the real captured run in
  video/capture/data.json, copied to facts.json "demo".
- Maker: a USACO Bronze student who kept getting wrong answer on hidden tests (brief). Nothing else said.
