# Edge cases, overflow and off-by-one

You can understand a problem perfectly and still get it wrong. In contests, the most common reason is not a bad idea but a small slip that only shows up on certain inputs. Learning to expect these slips is a skill, and it is the quickest way to stop losing points.

## 1. Edge cases

An edge case is an input at the extreme end of what is allowed. Always ask yourself:

- What if there is only one item?
- What if all the items are equal?
- What if the answer is zero?
- What if the input is as big as the limits allow?

Run through these in your head, or on paper, before you submit. Many solutions that pass the samples break on a single item.

## 2. Overflow

A normal `int` in Java or C++ holds numbers up to about 2.1 billion. If a problem has values up to a billion and you add or multiply two of them, the result can be bigger than that. The program does not crash, it silently gives a wrong number. The fix is to use 64-bit numbers: `long` in Java, `long long` in C++. Python does this for you.

A quick check: take the biggest value the statement allows, do the same math on paper, and see if the result is more than 2 billion. If so, use 64-bit everywhere that number flows.

## 3. Off-by-one

Off-by-one errors happen at the ends of a loop or a range. Does the loop run to `n` or to `n - 1`? Is the range 1 to N including N? Are you counting a pair twice because you looped over both halves?

A helpful trick is to test the smallest case by hand, with n equal to 1, 2 and 3, and see if your loop touches exactly the right items.

## 4. Rounding

Integer division throws away the remainder, so `7 / 2` is 3. If you need to round up, use a tool such as adding the divisor minus one before dividing, or handle the remainder separately.

## A tiny worked example

You have 7 eggs and boxes that hold 3. How many boxes do you need? The math says 7 / 3 = 2.33, so you need 3 boxes. Plain integer division gives 2, which is wrong, and that leaves one egg with no box. Adding `3 - 1` first gives 9 / 3 = 3, which is right.

## Try it

Hunt for these slips on the problems: **Longest Climb**, **Palindrome Fix** and **Pencil Packs**.
