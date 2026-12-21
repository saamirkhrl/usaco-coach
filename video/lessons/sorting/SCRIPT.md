# Lesson 3: Sort first, think second - video script

Teaches content/lessons/sorting.md (read-only source; the video must not contradict it). Target 90-150 s, 1920x1080, no face.
Voice: Samir's ElevenLabs clone "Samir Kharel v2 (10 videos)" (O9u2Yn6mFLOjMWgCFNnn), eleven_v4, one take,
direction "[conversational, calm, natural pace]", --target-wpm 0, then slowed with atempo 0.88 in
build_timeline.py. Characters billed for the take: 1492. Timeline duration: 124.99 s.

Source of truth for the spoken words: `segments.txt` (`segid|text`). Voiced text = `audio/vo.txt` (same lines).
No digits in voice text (the TTS tool refuses them); digits are fine on screen.

| seg | spoken |
|---|---|
| o1 | A lot of problems get way easier once the data is in the right order. You sort it once, and the thing you're looking for ends up at the front, at the back, or right next to its neighbors. |
| o2 | Here's an example. Four cows, and how much milk each one gave. Daisy, eight. Abby, eight. Moo, five. Zip, nine. We want the two cows who gave the most milk. And if two cows tie, the one whose name comes first in the alphabet wins. |
| o3 | Each cow is a pair, a name and a number, and I keep them together. Then I sort by two things. First, most milk. Then, for ties, the name. |
| o4 | Zip has the most, so Zip goes first. Abby and Daisy tie at eight, and Abby comes first in the alphabet. Moo goes last. So the top two are Zip and Abby. |
| o5 | In Python, the key says what to sort by. Minus the milk, so the biggest amount comes first, and then the name. Print the first two names. It prints Zip, then Abby. |
| o6 | So, sort first, then walk through the list from left to right. Equal items end up next to each other, and the biggest and smallest sit at the ends. Just keep things that belong together in one pair. |
| o7 | The classic mistake is sorting by milk only, and forgetting the tie rule. Python keeps tied cows in the order they came in, so Daisy stays in front of Abby, and you print Zip and Daisy. Wrong. Read the tie rule twice. |
| o8 | The other one is sorting just the milk numbers by themselves. You'd know the top amount is nine, but you'd have no idea which cow gave it. |
| o9 | Now try it on Race Podium. |

Now try (from content/lessons/sorting.md "Try it"): Race Podium.

Code shown on screen is exactly the files in `snippets/`; each was run on this Mac (python3 / g++ -std=c++17,
same output at -O0 and -O2 for C++) and the video shows these real outputs:
- `snippets/cows.py` prints: `Zip / Abby`
- `snippets/cows_wrong.py` prints: `Zip / Daisy`
