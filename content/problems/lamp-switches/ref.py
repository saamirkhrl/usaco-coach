import sys


def solve(inp: str) -> str:
    t = inp.split()
    n, m = int(t[0]), int(t[1])
    lamp = [0] * (n + 1)
    for i in range(m):
        l, r = int(t[2 + 2 * i]), int(t[3 + 2 * i])
        for x in range(l, r + 1):
            lamp[x] ^= 1
    return f"{sum(lamp)}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
