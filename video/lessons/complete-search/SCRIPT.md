# Lesson 2: Try every possibility - video script

Teaches content/lessons/complete-search.md (read-only source; the video must not contradict it). Target 90-150 s, 1920x1080, no face.
Voice: Samir's ElevenLabs clone "Samir Kharel v2 (10 videos)" (O9u2Yn6mFLOjMWgCFNnn), eleven_v4, one take,
direction "[conversational, calm, natural pace]", --target-wpm 0, then slowed with atempo 0.92 in
build_timeline.py. Characters billed for the take: 1583. Timeline duration: 129.91 s.

Source of truth for the spoken words: `segments.txt` (`segid|text`). Voiced text = `audio/vo.txt` (same lines).
No digits in voice text (the TTS tool refuses them); digits are fine on screen.

| seg | spoken |
|---|---|
| c1 | When the input is small, the simplest solution is often to try every possibility, and count the ones that work. That's called complete search, or brute force. |
| c2 | Say we have the numbers two, five, six and nine, and we want to know how many pairs add up to eleven. |
| c3 | Take the first number, and pair it with every number after it. Two plus five is seven. Two plus six is eight. Two plus nine is eleven. That's one. Now five. Five plus six is eleven. That's two. Five plus nine is fourteen. Last, six plus nine is fifteen. So the answer is two. |
| c4 | In code, that's two loops. The outer loop picks the first number. The inner loop starts right after it, at i plus one. If the pair adds up to eleven, count it. Run it, and it prints two. |
| c5 | Before you write one, count the options. A computer does about a hundred million simple steps a second. Every pair out of two thousand numbers is about two million checks. Easy. Every group of three is over a billion. Too slow. But with only a hundred numbers, groups of three are fine. |
| c6 | Now the classic slip. If the inner loop starts at zero instead of i plus one, every pair gets looked at twice. Five plus six, and later, six plus five. The same code now prints four, which is double the real answer. |
| c7 | Grids work the same way, with two loops over the rows and columns. For each cell you look at its neighbors, and the thing to watch is the border. In the corner, the cell above you doesn't exist. So check that a neighbor's row and column are inside the grid before you read it. |
| c8 | Now try it on Pair Budget and Lonely Cows. |

Now try (from content/lessons/complete-search.md "Try it"): Pair Budget, Lonely Cows.

Code shown on screen is exactly the files in `snippets/`; each was run on this Mac (python3 / g++ -std=c++17,
same output at -O0 and -O2 for C++) and the video shows these real outputs:
- `snippets/pairs.py` prints: `2`
- `snippets/pairs_wrong.py` prints: `4`
- `snippets/grid.py` prints: `1 0 / 0 1`
