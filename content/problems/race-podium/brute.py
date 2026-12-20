import sys


def solve(inp: str) -> str:
    t = inp.split()
    n = int(t[0])
    left = [(int(t[2 + 2 * i]), t[1 + 2 * i]) for i in range(n)]
    out = []
    for _ in range(3):
        best = left[0]
        for cand in left:
            if cand < best:
                best = cand
        left.remove(best)
        out.append(best[1])
    return "".join(name + "\n" for name in out)


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
