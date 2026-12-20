import sys


def solve(inp: str) -> str:
    t = inp.split()
    n, m = int(t[0]), int(t[1])
    ops = [(int(t[2 + 2 * i]), int(t[3 + 2 * i])) for i in range(m)]
    on = 0
    for lamp in range(1, n + 1):
        cover = sum(1 for l, r in ops if l <= lamp <= r)
        if cover % 2 == 1:
            on += 1
    return f"{on}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
