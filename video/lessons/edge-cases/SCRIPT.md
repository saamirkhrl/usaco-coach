# Lesson 4: Edge cases, overflow and off-by-one - video script

Teaches content/lessons/edge-cases.md (read-only source; the video must not contradict it). Target 90-150 s, 1920x1080, no face.
Voice: Samir's ElevenLabs clone "Samir Kharel v2 (10 videos)" (O9u2Yn6mFLOjMWgCFNnn), eleven_v4, one take,
direction "[conversational, calm, natural pace]", --target-wpm 0, then slowed with atempo 0.88 in
build_timeline.py. Characters billed for the take: 1559. Timeline duration: 124.57 s.

Source of truth for the spoken words: `segments.txt` (`segid|text`). Voiced text = `audio/vo.txt` (same lines).
No digits in voice text (the TTS tool refuses them); digits are fine on screen.

| seg | spoken |
|---|---|
| e1 | You can understand a problem perfectly and still get it wrong. Usually it's a small slip that only shows up on certain inputs. Here are the common ones. |
| e2 | Start with a tiny example. You have seven eggs, and each box holds three. How many boxes do you need? One box holds three eggs. Two boxes hold six. There's still one egg left, so you need a third box. The answer is three. |
| e3 | But in C plus plus, seven divided by three is two. Integer division throws away the remainder, so that last egg never gets a box. The fix is to add three minus one before you divide. Seven plus two is nine, and nine divided by three is three. |
| e4 | So before you submit, test the edges. What if there's only one item? What if all the items are equal? What if the answer is zero? And what if the input is as big as the limits allow? |
| e5 | That last one is where overflow shows up. A normal int only holds up to about two point one billion. Three numbers of a billion each add up to three billion, so the program prints a wrong number, about negative one point three billion. It doesn't even crash. The fix is long long, which holds much bigger numbers. Now it prints three billion. Python handles this for you. |
| e6 | The other classic is off by one. This loop runs while i is less than or equal to n, but the array only goes up to n minus one. So the last pass reads past the end. With less than n, it adds up to thirteen. When you're not sure, try n equal to one, two and three by hand. |
| e7 | Now go hunt for these slips in Longest Climb, Palindrome Fix and Pencil Packs. |

Now try (from content/lessons/edge-cases.md "Try it"): Longest Climb, Palindrome Fix, Pencil Packs.

Code shown on screen is exactly the files in `snippets/`; each was run on this Mac (python3 / g++ -std=c++17,
same output at -O0 and -O2 for C++) and the video shows these real outputs:
- `snippets/eggs.cpp` prints: `2 / 3`
- `snippets/overflow_wrong.cpp` prints: `-1294967296`
- `snippets/overflow.cpp` prints: `3000000000`
- `snippets/loop.cpp` prints: `13`
