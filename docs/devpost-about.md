## Inspiration

I'm a USACO Bronze student, and the worst part of practice is "wrong answer" on a hidden test. You get no input, no output, nothing. You stare at your code and guess.

## What it does

You pick one of 8 problems (Lamp Switches, Pair Budget, Clerk Queue and so on), write Java, C++ or Python in the browser, and press Submit. If it fails, the site shows the smallest input it could find where your code is wrong, what the right answer is, and what yours printed. Then there is a hint ladder. Hint 1 is a nudge. Hint 2 is the first couple of steps. Hint 3 is the full answer, and you have to ask for them in order. There is also a coach chat that won't give the solution away before hint 3. It also keeps a list of your "bug habits" so you can see what you keep getting wrong.

There are 4 lessons, one per topic, each with a text version and a short video of about 2 minutes. There are no accounts, so you can open it and start solving.

## Lesson videos

- [Lesson 1: Simulate it step by step](https://youtu.be/LXheqKuPA5s)
- [Lesson 2: Try every possibility](https://youtu.be/dxzuG22Y1lg)
- [Lesson 3: Sort first, think second](https://youtu.be/9N37E1i-Qqs)
- [Lesson 4: Edge cases, overflow and off-by-one](https://youtu.be/9bVZXPykdKA)

## How I built it

The important rule is that the AI never decides anything factual. Each problem has a reference solution, a separately written brute force, an input generator and a validator. The reference is cross-checked against the brute force on 500 generated inputs, and every generated input passes the validator. When your code fails a hidden test, the server generates lots of small random inputs, runs your code and the reference on all of them in a Docker sandbox, and takes the first input where they disagree. Then a shrinker cuts that input down while your code still fails. The median smallest breaking input in the eval is 4 tokens.

Claude Haiku (claude-haiku-5-5) only writes words. It gets the problem, your code and the failing run, and it writes the hint and picks a bug-habit label. Its output is checked before you see it. Hints 1 and 2 are screened so they can't contain the solution, and a label is only shown if Haiku is highly confident and quotes a line that is really in your code. If it isn't sure, the site shows nothing.

The backend is FastAPI and SQLite, the frontend is React with the Monaco editor, and the sandbox is one Docker image with g++, a JDK and Python. The code was written by Claude Code agents that I directed. I reviewed and ran the results, and the project has 119 automated tests. The lesson videos are animations built as HTML and rendered to MP4, with the voiceover made through ElevenLabs from a clone of my own voice. Every code snippet shown in them was run and its output checked.

## Eval

The eval has 32 planted-bug solutions, 16 written while building the judge and 16 written afterward that the judge was not tuned against. It also has 8 correct solutions as controls. The judge caught 16 of 16 in each set and flagged 0 of the 8 correct ones. With real Haiku, the bug-habit label was right on 13 of the 16 held-out bugs.

## Challenges

My first version of the bug-habit rule said "the answers differ by 1, so it's off-by-one." That was confidently wrong a lot, so it was removed. Now a label is shown only when the failing run proves it or the model quotes the exact line.

An independent read-only review pass by a second Claude agent found that one student with an infinite loop could tie up the judge, and 40 of them at once would hang the whole server. Per-user and per-IP limits and a bounded queue went in after that. The review also found that student code ran as the same user as the sandbox harness, so those are now separate users.

While running the eval, starting the API killed a judge container that belonged to another process. The cleanup step removed every container. It now only removes ones whose owner process is dead.

While the demo was being filmed, hint 3 came out of real Haiku as one run-on paragraph with the code mashed into it. Now it returns an explanation plus a proper code block.

## What I learned

Real runs are a better source of truth than a model, and the model is more useful when it is given something true to talk about.

## Limits

The eval is small, and all the bugs were written for this project, not collected from students. The bug-habit label definitions were written after the held-out labels existed, so 13 of 16 may be optimistic. I haven't tested it with other students. It only does Bronze-style problems with one right answer. One overflow bug (clerk-queue int-time) still produces a big counterexample, 43009 tokens, because it only fails on big input. The narration is an AI clone of my voice. It isn't hosted publicly yet.

## What's next

More problems, and putting it online so people can try it without Docker.
