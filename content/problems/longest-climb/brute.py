import sys


def solve(inp: str) -> str:
    t = inp.split()
    n = int(t[0])
    h = [int(x) for x in t[1:1 + n]]
    best = 0
    for i in range(n):
        j = i
        while j + 1 < n and h[j + 1] > h[j]:
            j += 1
        best = max(best, j - i + 1)
    return f"{best}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
