# Try every possibility

Sometimes the fastest way to solve a problem is to check every option and count the ones that work. This is **complete search**, also called brute force. It sounds lazy, but at Bronze level it is one of the most useful tools, because the limits are often small enough for a computer to try everything in under a second.

## When does it work?

A computer can do roughly 100 million simple steps in a second. So before you write any code, count how many options exist:

- Checking every single item out of N: N steps.
- Checking every pair of items: about N * N / 2 steps. For N = 2000 that is two million, which is easy.
- Checking every triple: about N * N * N / 6 steps. For N = 2000 that is over a billion, which is too slow, but for N = 100 it is fine.

If the count is small enough, brute force is a safe and simple answer.

## A tiny worked example

Suppose you have the numbers `2 5 6 9` and you want to know how many pairs add up to exactly 11.

Take the first number and pair it with every number after it, then move on:

- 2 with 5, 6, 9: sums 7, 8, 11. One match.
- 5 with 6, 9: sums 11, 14. One match.
- 6 with 9: sum 15. No match.

That is 2 matches. By always pairing a number with only the numbers after it, each pair is looked at exactly once. If you pair every number with every other number, you count each pair twice, which is a very common slip.

## On a grid

Grids work the same way. Visit every cell with two loops (rows and columns), and for each cell look at its neighbors by adding small offsets to the row and column, like up (-1, 0), down (+1, 0), left (0, -1) and right (0, +1). The key detail is the border: before you read a neighbor, check that its row and column are inside the grid, or the program will crash or read garbage.

## Things to watch

- Decide exactly what counts as one "option" and whether order matters.
- Use the right number type. Sums of two big numbers can go past what a 32-bit integer can hold.
- If you want to go faster later, sorting the data first often turns a double loop into a single pass. For now, correct beats clever.

## Try it

Try the same idea on these problems: **Pair Budget** and **Lonely Cows**.
