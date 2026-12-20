import sys


def solve(inp: str) -> str:
    t = inp.split()
    n, b = int(t[0]), int(t[1])
    p = [int(x) for x in t[2:2 + n]]
    count = 0
    for i in range(n):
        for j in range(i + 1, n):
            if p[i] + p[j] <= b:
                count += 1
    return f"{count}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
