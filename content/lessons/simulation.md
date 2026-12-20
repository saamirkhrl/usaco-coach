# Simulate it step by step

Some problems are easiest when you stop looking for a clever trick and just do what the story says. This is called **simulation**: you keep the current state of the world in some variables, then walk through the events one by one and update the state each time.

## The recipe

1. Decide what the state is. It might be a list of lamps that are on or off, a clock showing the current time, or a number of coins in a jar.
2. Read the events in the order the problem says.
3. For each event, change the state exactly the way the story describes.
4. When the events run out, read the answer from the state.

The key habit is to write down the state in plain words before you code, like "`t` is the minute when the helper is free".

## A tiny worked example

A cow stands on step 0 of a staircase with 10 steps. She is given a list of moves, like `+3`, `-1`, `+4`. After each move she moves up or down that many steps, but she can never go below step 0, and if she lands on step 10 or above she stops at 10 and is done.

The state is one number: her step. Start with `step = 0`. Take the moves `+3 -5 +4`:

- `+3`: step becomes 3.
- `-5`: 3 - 5 is below 0, so the step becomes 0.
- `+4`: step becomes 4.

The answer is 4. We never needed a formula. We followed the story and applied the special rule (the floor at 0) right after each move.

## Is it fast enough?

Simulation does a little work per event, so check the limits. If there are 1000 events and each one touches up to 1000 items, that is about a million steps, which is fine. If there are 100000 events and each one touches 100000 items, that is ten billion steps, and you need a smarter idea. Always multiply before you start coding.

## Things to watch

- Events may not come in the order you need. If the story says "in order of arrival" but the input is shuffled, sort first.
- A variable that tracks time or money can grow beyond what a 32-bit number holds. Think about the biggest possible total.
- Check the story's special rules, such as "wait if the helper is busy", and make sure each one is in your update step.

## Try it

Practice the recipe on these problems: **Lamp Switches** and **Clerk Queue**.
