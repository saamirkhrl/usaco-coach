import sys


def solve(inp: str) -> str:
    t = inp.split()
    n = int(t[0])
    c = sorted((int(t[1 + 2 * i]), int(t[2 + 2 * i])) for i in range(n))
    now = 0
    for a, d in c:
        now = max(now, a) + d
    return f"{now}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
