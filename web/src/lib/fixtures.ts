import type { BugHabitRef, Counterexample, Language, LessonSummary, Problem } from './types'

export interface MockFail {
  counterexample: Counterexample
  bugHabit: BugHabitRef
  failingTest: number
}

export interface MockProblem extends Problem {
  lessonId: string
  mockFail: MockFail
  hints: [string, string, string]
}

export interface MockLesson extends LessonSummary {
  bodyMd: string
}

function cppStarter(body: string): string {
  return `#include <bits/stdc++.h>
using namespace std;

int main() {
${body}
    // your code here
    return 0;
}
`
}

function javaStarter(body: string): string {
  return `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
${body}
        // your code here
    }
}
`
}

function pyStarter(body: string): string {
  return `${body}
# your code here
`
}

function starters(cpp: string, java: string, py: string): Record<Language, string> {
  return { cpp: cppStarter(cpp), java: javaStarter(java), python: pyStarter(py) }
}

const bigTleInput = (() => {
  const n = 300
  const nums: number[] = []
  let x = 12345
  for (let i = 0; i < n; i++) {
    x = (x * 1103515245 + 12345) % 2147483648
    nums.push(1 + (x % 1000000))
  }
  return `${n}\n${nums.join(' ')}\n`
})()

export const lessons: MockLesson[] = [
  {
    id: 'simulation',
    title: 'Simulation: do what the statement says',
    order: 1,
    summary: 'Follow the rules in the statement step by step, exactly as written.',
    videoUrl: null,
    problemIds: ['lamp-row', 'snack-totals'],
    bodyMd: `Many Bronze problems describe a process: lamps flip, snacks get eaten, a counter goes up. You do not need a clever trick. You write code that does the same steps, in the same order, and print the final state.

The plan is always the same:

1. Store the state in variables or an array.
2. Read the input and apply each step to the state.
3. Print what the statement asks for.

Here is a tiny example in Python. A counter starts at 0. Each line of input is a number, and you add it to the counter.

\`\`\`python
n = int(input())
total = 0
for _ in range(n):
    total += int(input())
print(total)
\`\`\`

Two habits save most of your points on simulation problems. First, check the size of the numbers. If the statement says a value can reach 10^9 and you add a few of them, a 32-bit int will overflow, so use a 64-bit type (\`long\` in Java, \`long long\` in C++). Python handles big numbers for you.

Second, check the edges. If something happens to a lamp and its right neighbor, what happens at the last lamp? Write the edge case on paper before you code it.

If your first submission fails, do not rewrite everything. Run the sample by hand, compare it to what your code prints, and find the first step where they differ.`,
  },
  {
    id: 'complete-search',
    title: 'Complete search: try every option',
    order: 2,
    summary: 'When the input is small, check every possible answer and keep the best.',
    videoUrl: null,
    problemIds: ['best-two-days', 'three-posts'],
    bodyMd: `Complete search (also called brute force) means you try every possible answer and keep the best one. It sounds too simple to work, but Bronze limits are often small enough that it does.

The first question is how many options there are. Choosing two days out of N gives about N * N / 2 pairs. Choosing three posts out of N gives about N^3 / 6 triples. If N is at most 100, that is under 200,000 triples, which is instant.

The usual shape is nested loops with a "best so far" variable:

\`\`\`cpp
int best = 0;
for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
        best = max(best, a[i] + a[j]);
    }
}
\`\`\`

Starting the inner loop at \`i + 1\` makes sure you never pair an item with itself and never count the same pair twice.

Things that go wrong:

- Starting \`best\` at 0 when every answer could be negative. Start from the first valid answer or a very small number.
- Off-by-one in the loop limits or in a condition like "at least D apart". Test with the smallest input that is allowed.
- Not checking the limits. If N can be 100000, nested loops are too slow and you need a better idea. Always do the multiplication before you code.`,
  },
  {
    id: 'rectangles',
    title: 'Rectangles on a grid',
    order: 3,
    summary: 'Work with areas and overlaps of axis-aligned rectangles.',
    videoUrl: null,
    problemIds: ['two-gardens'],
    bodyMd: `Bronze geometry is almost always axis-aligned rectangles: every side is parallel to the x or y axis. A rectangle is just two corners, (x1, y1) at the bottom left and (x2, y2) at the top right.

Its area is (x2 - x1) * (y2 - y1).

To find where two rectangles overlap, look at each axis on its own. On the x axis, the overlap starts at the larger of the two left edges and ends at the smaller of the two right edges. The same goes for y. If either overlap length is zero or negative, the rectangles do not overlap at all.

\`\`\`cpp
int ox = min(ax2, bx2) - max(ax1, bx1);
int oy = min(ay2, by2) - max(ay1, by1);
int overlap = 0;
if (ox > 0 && oy > 0) overlap = ox * oy;
\`\`\`

The area covered by both rectangles together is:

area(A) + area(B) - overlap

You subtract the overlap once because the sum counts that region twice.

Common mistakes:

- Forgetting the check for no overlap, which gives a negative "overlap" and a wrong answer.
- Mixing up which corner is which. Read the input format twice.
- Adding up areas without removing the shared part when one rectangle sits inside the other.

Draw two rectangles on paper before you write code. The picture usually makes the formula obvious.`,
  },
  {
    id: 'sorting',
    title: 'Sorting first',
    order: 4,
    summary: 'Many problems get easy once the data is in order.',
    videoUrl: null,
    problemIds: ['tallest-stack', 'shelf-gaps'],
    bodyMd: `Sorting is the cheapest big idea in Bronze. Once the numbers are in order, neighbors are close in value, duplicates sit next to each other, and the smallest and largest are at the ends.

Ask yourself: would this problem be easier if the input were sorted? If yes, sort first.

\`\`\`java
int[] a = new int[n];
for (int i = 0; i < n; i++) a[i] = in.nextInt();
Arrays.sort(a);
// now a[0] is the smallest and a[n - 1] the largest
\`\`\`

What sorting gives you:

- Duplicates are adjacent, so counting distinct values is one pass.
- The gap between two closest values is always between neighbors.
- You can scan from both ends toward the middle.

Sorting costs about N log N steps, which is fine for N up to a few hundred thousand. The nested loops from the last lesson would not be.

Common mistakes:

- Sorting a copy and then using indexes from the original array.
- Forgetting that equal values are possible. Decide what the statement wants when two values tie.
- Using a loop that reads \`a[i + 1]\` on the last element. Stop one early.

Many problems that look hard because of the input size become a single pass after a sort.`,
  },
]

export const problems: MockProblem[] = [
  {
    id: 'lamp-row',
    title: 'Lamp Row',
    topic: 'simulation',
    difficulty: 1,
    lessonId: 'simulation',
    statementMd:
      'A hallway has N lamps in a row, numbered 1 to N from left to right. All lamps start off. There are M switches. Pressing the switch at position p flips lamp p and also flips lamp p + 1, if that lamp exists. A flip turns an off lamp on and an on lamp off. Every switch is pressed once, in the order given. How many lamps are on at the end?',
    inputFormat:
      'The first line has two integers N and M (1 <= N <= 1000, 0 <= M <= 1000). The second line has M integers, the switch positions, each between 1 and N. If M is 0 the second line is empty.',
    outputFormat: 'Print one integer: the number of lamps that are on.',
    samples: [
      {
        input: '5 3\n1 3 5\n',
        output: '5\n',
        explanation: 'Switch 1 flips lamps 1 and 2, switch 3 flips lamps 3 and 4, switch 5 flips only lamp 5. All five are on.',
      },
      { input: '4 2\n2 2\n', output: '0\n' },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    starterCode: starters(
      `    int n, m;
    cin >> n >> m;
    vector<int> lamp(n + 2, 0);`,
      `        int n = in.nextInt();
        int m = in.nextInt();
        int[] lamp = new int[n + 2];`,
      `n, m = map(int, input().split())
lamp = [0] * (n + 2)`,
    ),
    mockFail: {
      counterexample: {
        input: '1 1\n1\n',
        expected: '1',
        actual: '0',
        originalSize: 400,
        shrunkSize: 3,
        kind: 'WA',
      },
      bugHabit: { id: 'off-by-one', label: 'Off-by-one at the edge' },
      failingTest: 3,
    },
    hints: [
      'Try the smallest possible row: one lamp and one switch at position 1. Which lamps does that switch flip, and does your code agree?',
      'Step 1: keep an array of lamp states and flip lamp p and lamp p + 1 for each switch.\nStep 2: only flip lamp p + 1 if p + 1 <= N. Make sure your loop bound does not skip the last lamp.',
      'Flip both lamps for every press, but guard the neighbor. Then count the ones.\n\n```python\nn, m = map(int, input().split())\nlamp = [0] * (n + 2)\nfor p in map(int, input().split()):\n    lamp[p] ^= 1\n    if p + 1 <= n:\n        lamp[p + 1] ^= 1\nprint(sum(lamp[1:n + 1]))\n```',
    ],
  },
  {
    id: 'snack-totals',
    title: 'Snack Totals',
    topic: 'simulation',
    difficulty: 1,
    lessonId: 'simulation',
    statementMd:
      'A school canteen sells snacks all day. For each of N customers you are given how many grams of snacks they bought. The manager wants the total weight sold. Some customers buy a lot: one order can be up to 10^9 grams.',
    inputFormat:
      'The first line has an integer N (1 <= N <= 100000). The second line has N integers, each between 0 and 1000000000.',
    outputFormat: 'Print one integer: the total number of grams sold.',
    samples: [
      { input: '3\n1 2 3\n', output: '6\n' },
      {
        input: '2\n500000000 500000000\n',
        output: '1000000000\n',
        explanation: 'The total is exactly 10^9, which still fits in a 32-bit int, but adding one more big order would not.',
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    starterCode: starters(
      `    int n;
    cin >> n;`,
      `        int n = in.nextInt();`,
      `n = int(input())
a = list(map(int, input().split()))`,
    ),
    mockFail: {
      counterexample: {
        input: '3\n1000000000 1000000000 1000000000\n',
        expected: '3000000000',
        actual: '-1294967296',
        originalSize: 2000,
        shrunkSize: 3,
        kind: 'WA',
      },
      bugHabit: { id: 'overflow', label: 'Integer overflow' },
      failingTest: 6,
    },
    hints: [
      'Look at how big the total can get with three numbers near 10^9. What is the largest value an int can hold?',
      'Step 1: an int tops out near 2.1 billion, so a sum of three orders of 10^9 does not fit.\nStep 2: store the running total in a `long` (Java) or `long long` (C++) and keep the loop the same.',
      'Use a 64-bit total.\n\n```cpp\nint n;\ncin >> n;\nlong long total = 0;\nfor (int i = 0; i < n; i++) {\n    long long x;\n    cin >> x;\n    total += x;\n}\ncout << total << endl;\n```',
    ],
  },
  {
    id: 'best-two-days',
    title: 'Best Two Days',
    topic: 'complete search',
    difficulty: 2,
    lessonId: 'complete-search',
    statementMd:
      'A food truck recorded how many customers came on each of N days. The owner wants to pick two different days to feature in an ad, with the rule that the two days must be at least D days apart. Pick the pair that gives the largest total number of customers.',
    inputFormat:
      'The first line has two integers N and D (2 <= N <= 1000, 1 <= D < N). The second line has N integers, the customers on each day (0 to 100000).',
    outputFormat: 'Print one integer: the largest total customers over a valid pair of days.',
    samples: [
      {
        input: '5 2\n3 9 4 7 1\n',
        output: '16\n',
        explanation: 'Days 2 and 4 are 2 apart, so they are allowed. Their customers are 9 + 7 = 16.',
      },
      { input: '3 1\n5 5 5\n', output: '10\n' },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    starterCode: starters(
      `    int n, d;
    cin >> n >> d;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];`,
      `        int n = in.nextInt();
        int d = in.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = in.nextInt();`,
      `n, d = map(int, input().split())
a = list(map(int, input().split()))`,
    ),
    mockFail: {
      counterexample: {
        input: '2 1\n4 6\n',
        expected: '10',
        actual: '0',
        originalSize: 1000,
        shrunkSize: 4,
        kind: 'WA',
      },
      bugHabit: { id: 'off-by-one', label: 'Off-by-one in a condition' },
      failingTest: 2,
    },
    hints: [
      'Use the smallest valid input: two days that are exactly D = 1 apart. Does your condition accept a pair whose gap equals D?',
      'Step 1: loop over every pair i < j.\nStep 2: the pair is allowed when j - i >= D, not when j - i > D. Keep the best total so far.',
      'Try every pair with the right gap check.\n\n```python\nn, d = map(int, input().split())\na = list(map(int, input().split()))\nbest = 0\nfor i in range(n):\n    for j in range(i + d, n):\n        best = max(best, a[i] + a[j])\nprint(best)\n```',
    ],
  },
  {
    id: 'three-posts',
    title: 'Three Posts',
    topic: 'complete search',
    difficulty: 3,
    lessonId: 'complete-search',
    statementMd:
      'A farmer has N fence posts along a straight road. The positions are whole numbers and are not given in any particular order. She wants to hang a banner using exactly three different posts. Looking at the three chosen posts from left to right, there are two gaps. She wants the smaller of the two gaps to be as large as possible. What is that value?',
    inputFormat:
      'The first line has an integer N (3 <= N <= 100). The second line has N distinct integers, the positions (0 to 1000000).',
    outputFormat: 'Print one integer: the largest possible value of the smaller gap.',
    samples: [
      {
        input: '5\n1 4 5 9 10\n',
        output: '4\n',
        explanation: 'Choosing posts 1, 5 and 9 gives gaps 4 and 4. No choice does better.',
      },
      { input: '3\n2 3 4\n', output: '1\n' },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    starterCode: starters(
      `    int n;
    cin >> n;
    vector<int> p(n);
    for (int i = 0; i < n; i++) cin >> p[i];`,
      `        int n = in.nextInt();
        int[] p = new int[n];
        for (int i = 0; i < n; i++) p[i] = in.nextInt();`,
      `n = int(input())
p = list(map(int, input().split()))`,
    ),
    mockFail: {
      counterexample: {
        input: '3\n10 1 5\n',
        expected: '4',
        actual: '-9',
        originalSize: 100,
        shrunkSize: 4,
        kind: 'WA',
      },
      bugHabit: { id: 'forgot-sort', label: 'Forgot to sort first' },
      failingTest: 4,
    },
    hints: [
      'In the smallest failing input the posts are not in left-to-right order. What does your code assume about the order?',
      'Step 1: sort the positions so that left to right matches index order.\nStep 2: try every triple i < j < k and take min(p[j] - p[i], p[k] - p[j]), keeping the best.',
      'Sort, then three nested loops.\n\n```python\nn = int(input())\np = sorted(map(int, input().split()))\nbest = 0\nfor i in range(n):\n    for j in range(i + 1, n):\n        for k in range(j + 1, n):\n            best = max(best, min(p[j] - p[i], p[k] - p[j]))\nprint(best)\n```',
    ],
  },
  {
    id: 'two-gardens',
    title: 'Two Gardens',
    topic: 'rectangles',
    difficulty: 3,
    lessonId: 'rectangles',
    statementMd:
      'Two rectangular gardens are drawn on a map. Every side is parallel to the map edges. Each garden is described by its bottom-left corner and its top-right corner. The gardens may overlap, one may sit entirely inside the other, or they may be far apart. The city will plant grass on all the ground covered by at least one garden. How many square units of grass are needed?',
    inputFormat:
      'Two lines, one per garden. Each line has four integers x1 y1 x2 y2 with 0 <= x1 < x2 <= 10000 and 0 <= y1 < y2 <= 10000.',
    outputFormat: 'Print one integer: the area covered by at least one garden.',
    samples: [
      {
        input: '0 0 4 3\n2 1 6 5\n',
        output: '24\n',
        explanation: 'The areas are 12 and 16. They share a 2 by 2 square of 4, so 12 + 16 - 4 = 24.',
      },
      { input: '0 0 1 1\n5 5 7 8\n', output: '7\n' },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    starterCode: starters(
      `    int ax1, ay1, ax2, ay2, bx1, by1, bx2, by2;
    cin >> ax1 >> ay1 >> ax2 >> ay2;
    cin >> bx1 >> by1 >> bx2 >> by2;`,
      `        int ax1 = in.nextInt(), ay1 = in.nextInt(), ax2 = in.nextInt(), ay2 = in.nextInt();
        int bx1 = in.nextInt(), by1 = in.nextInt(), bx2 = in.nextInt(), by2 = in.nextInt();`,
      `ax1, ay1, ax2, ay2 = map(int, input().split())
bx1, by1, bx2, by2 = map(int, input().split())`,
    ),
    mockFail: {
      counterexample: {
        input: '0 0 4 4\n1 1 2 2\n',
        expected: '16',
        actual: '17',
        originalSize: 8,
        shrunkSize: 8,
        kind: 'WA',
      },
      bugHabit: { id: 'overlap', label: 'Double-counted an overlap' },
      failingTest: 5,
    },
    hints: [
      'Draw the smallest failing input: one garden is completely inside the other. How much area should the inner garden add?',
      'Step 1: area(A) + area(B) counts the shared part twice.\nStep 2: find the overlap width min(ax2, bx2) - max(ax1, bx1) and height the same way, and subtract width * height when both are positive.',
      'Subtract the overlap once.\n\n```python\nax1, ay1, ax2, ay2 = map(int, input().split())\nbx1, by1, bx2, by2 = map(int, input().split())\nw = min(ax2, bx2) - max(ax1, bx1)\nh = min(ay2, by2) - max(ay1, by1)\noverlap = w * h if w > 0 and h > 0 else 0\nprint((ax2 - ax1) * (ay2 - ay1) + (bx2 - bx1) * (by2 - by1) - overlap)\n```',
    ],
  },
  {
    id: 'tallest-stack',
    title: 'Tallest Stack',
    topic: 'sorting',
    difficulty: 2,
    lessonId: 'sorting',
    statementMd:
      'A toy shop has N round plates. Each plate has a width. A plate can only be placed on top of a plate that is strictly wider. Plates of the same width cannot be stacked on each other. You want the tallest stack you can build, and every plate may be used at most once. How many plates are in the tallest stack?',
    inputFormat:
      'The first line has an integer N (1 <= N <= 100000). The second line has N integers, the widths (1 to 1000000000).',
    outputFormat: 'Print one integer: the number of plates in the tallest stack.',
    samples: [
      {
        input: '5\n4 2 4 7 2\n',
        output: '3\n',
        explanation: 'Stack the plates of width 7, 4 and 2 from bottom to top.',
      },
      { input: '3\n5 5 5\n', output: '1\n' },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    starterCode: starters(
      `    int n;
    cin >> n;
    vector<long long> w(n);
    for (int i = 0; i < n; i++) cin >> w[i];`,
      `        int n = in.nextInt();
        long[] w = new long[n];
        for (int i = 0; i < n; i++) w[i] = in.nextLong();`,
      `n = int(input())
w = list(map(int, input().split()))`,
    ),
    mockFail: {
      counterexample: {
        input: '2\n3 3\n',
        expected: '1',
        actual: '2',
        originalSize: 100000,
        shrunkSize: 3,
        kind: 'WA',
      },
      bugHabit: { id: 'ties', label: 'Mishandled equal values' },
      failingTest: 7,
    },
    hints: [
      'Look at two plates of the same width. Is your code allowed to stack one on the other?',
      'Step 1: sort the widths.\nStep 2: after sorting, equal widths are next to each other. Count a plate only when it differs from the previous one.',
      'The answer is the number of distinct widths.\n\n```python\nn = int(input())\nw = sorted(map(int, input().split()))\ncount = 0\nfor i in range(n):\n    if i == 0 or w[i] != w[i - 1]:\n        count += 1\nprint(count)\n```',
    ],
  },
  {
    id: 'shelf-gaps',
    title: 'Shelf Gaps',
    topic: 'sorting',
    difficulty: 4,
    lessonId: 'sorting',
    statementMd:
      'A library shelf holds N books at distinct positions measured in centimeters from the left end. The positions are not given in order. The librarian removes exactly one book, but not the leftmost or the rightmost one. After that she looks at the gaps between neighboring books and finds the largest gap. She wants this largest gap to be as small as possible. What is it?',
    inputFormat:
      'The first line has an integer N (3 <= N <= 100000). The second line has N distinct integers, the positions (0 to 1000000000).',
    outputFormat: 'Print one integer: the smallest possible largest gap after removing one inner book.',
    samples: [
      {
        input: '5\n13 1 7 5 6\n',
        output: '6\n',
        explanation: 'Sorted positions are 1 5 6 7 13. Removing the book at 5 leaves gaps 5, 1, 6, so the largest gap is 6. No removal does better.',
      },
      { input: '3\n1 2 10\n', output: '9\n' },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    starterCode: starters(
      `    int n;
    cin >> n;
    vector<long long> p(n);
    for (int i = 0; i < n; i++) cin >> p[i];`,
      `        int n = in.nextInt();
        long[] p = new long[n];
        for (int i = 0; i < n; i++) p[i] = in.nextLong();`,
      `n = int(input())
p = list(map(int, input().split()))`,
    ),
    mockFail: {
      counterexample: {
        input: bigTleInput,
        expected: '25873',
        actual: '',
        originalSize: 100000,
        shrunkSize: 300,
        kind: 'TLE',
      },
      bugHabit: { id: 'too-slow', label: 'Too slow for the limits' },
      failingTest: 8,
    },
    hints: [
      'Your answer may be right but too slow. How many steps does your code take if N is 100000? Is there work you repeat for every removal?',
      'Step 1: sort the positions once and compute the N - 1 gaps between neighbors.\nStep 2: removing inner book i merges gap i - 1 and gap i. Keep the largest gap overall and check each merge in one pass.',
      'Sort once, then one pass over the merges.\n\n```python\nn = int(input())\np = sorted(map(int, input().split()))\ngap = [p[i + 1] - p[i] for i in range(n - 1)]\nbest = None\nfor i in range(1, n - 1):\n    merged = gap[i - 1] + gap[i]\n    rest = max(gap[:i - 1] + [merged] + gap[i + 1:])\n    best = rest if best is None else min(best, rest)\nprint(best)\n```\n\nFor full marks, replace `max(...)` with prefix and suffix maximums so each removal is O(1).',
    ],
  },
]
