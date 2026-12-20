import sys


def solve(inp: str) -> str:
    t = inp.split()
    n = int(t[0])
    runners = [(t[1 + 2 * i], int(t[2 + 2 * i])) for i in range(n)]
    best = sorted(runners, key=lambda r: (r[1], r[0]))[:3]
    return "".join(name + "\n" for name, _ in best)


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
