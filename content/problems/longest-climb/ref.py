import sys


def solve(inp: str) -> str:
    t = inp.split()
    n = int(t[0])
    h = [int(x) for x in t[1:1 + n]]
    best = cur = 1
    for i in range(1, n):
        if h[i] > h[i - 1]:
            cur += 1
        else:
            cur = 1
        if cur > best:
            best = cur
    return f"{best}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
