# Sort first, think second

A huge number of problems get much easier once the data is in the right order. Instead of searching through a messy list again and again, you sort it once, and the thing you are looking for ends up at the front, at the back, or right next to its neighbors.

## Why sorting helps

- The smallest or largest items sit at known positions.
- Equal items end up side by side, so it is easy to count or compare them.
- You can walk through the list once, from left to right, and make decisions step by step.

Every language has a fast built-in sort. For N up to a few hundred thousand it finishes in a blink, so you almost never need to write your own.

## Sorting things that belong together

Often each item has more than one piece of information: a name and a time, or an arrival and a duration. If you sort the times alone, the names stay behind and the pairs are broken. So store each item as one pair (or a small object) and sort the pairs.

By default, pairs are compared by their first part, and if that ties, by their second part. So if you want "smallest score first, and for equal scores the earlier name first", put the score first and the name second. If you need a different order, you can give the sort your own rule, called a comparator, that says which of two items goes first.

## A tiny worked example

Imagine four cows with milk amounts: `(Daisy, 8)`, `(Abby, 8)`, `(Moo, 5)`, `(Zip, 9)`. You want the two cows who gave the most milk, and ties go to the cow who comes first in the alphabet.

Make the key "most milk first, then name": that is the milk amount with its sign flipped, then the name. Sorted, the list is `Zip (9)`, `Abby (8)`, `Daisy (8)`, `Moo (5)`. The two best are Zip and Abby. We never had to compare anyone by hand, the sort did all the work.

## Things to watch

- Strings compare letter by letter, so `ab` comes before `abc`, and uppercase and lowercase letters are not the same thing.
- Read the tie rule in the statement carefully. It is where most wrong answers hide.
- Print what the question asks for: sometimes it wants the names, not the numbers you sorted by.
- Check the size: sorting costs about N times log N steps, which is fine for 100000 items.

## Try it

Use the sort-first idea on this problem: **Race Podium**.
