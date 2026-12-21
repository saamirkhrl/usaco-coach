# Lesson 1: Simulate it step by step - video script

Teaches content/lessons/simulation.md (read-only source; the video must not contradict it). Target 90-150 s, 1920x1080, no face.
Voice: Samir's ElevenLabs clone "Samir Kharel v2 (10 videos)" (O9u2Yn6mFLOjMWgCFNnn), eleven_v4, one take,
direction "[conversational, calm, natural pace]", --target-wpm 0, then slowed with atempo 0.925 in
build_timeline.py. Characters billed for the take: 1527. Timeline duration: 126.24 s.

Source of truth for the spoken words: `segments.txt` (`segid|text`). Voiced text = `audio/vo.txt` (same lines).
No digits in voice text (the TTS tool refuses them); digits are fine on screen.

| seg | spoken |
|---|---|
| s1 | Some problems don't need a clever trick. You just do exactly what the story says, one step at a time. That's called simulation. |
| s2 | Here's a tiny one. A cow stands on step zero of a staircase with ten steps. She gets moves like plus three, minus five, plus four. She can never go below step zero, and if she reaches step ten, she stops there. |
| s3 | First, I decide what the state is. Here it's just one number, her step. It starts at zero. |
| s4 | Now I go through the moves in order. Plus three, the step becomes three. Minus five. That's minus two, but she can't go below zero, so the step becomes zero. Plus four, the step becomes four. The answer is four. |
| s5 | In code, that's one loop. Add the move. Then, right away, check the special rules. Below zero? Set it to zero. Ten or more? Set it to ten, and stop. When the loop ends, print the step. |
| s6 | Run it, and it prints four. |
| s7 | That's the whole recipe. Pick your state. Go through the events in order. Change the state exactly the way the story says. Then read the answer off the state. |
| s8 | The classic mistake is checking the rules at the end, instead of after every move. Add everything up first, and you get two. Two is inside the staircase, so nothing gets fixed, and you print two instead of four. |
| s9 | Also, check the speed before you code. A thousand events that each touch a thousand things is about a million steps. That's fine. A hundred thousand times a hundred thousand is ten billion. That's way too slow. |
| s10 | Now try it yourself on Lamp Switches and Clerk Queue. |

Now try (from content/lessons/simulation.md "Try it"): Lamp Switches, Clerk Queue.

Code shown on screen is exactly the files in `snippets/`; each was run on this Mac (python3 / g++ -std=c++17,
same output at -O0 and -O2 for C++) and the video shows these real outputs:
- `snippets/stairs.py` prints: `4`
- `snippets/stairs_wrong.py` prints: `2`
