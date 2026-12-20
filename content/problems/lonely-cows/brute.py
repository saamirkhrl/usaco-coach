import sys


def solve(inp: str) -> str:
    t = inp.split()
    r = int(t[0])
    g = t[2:2 + r]
    cows = set()
    for i, row in enumerate(g):
        for j, ch in enumerate(row):
            if ch == "C":
                cows.add((i, j))
    count = 0
    for (i, j) in cows:
        if (i - 1, j) not in cows and (i + 1, j) not in cows and (i, j - 1) not in cows and (i, j + 1) not in cows:
            count += 1
    return f"{count}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
