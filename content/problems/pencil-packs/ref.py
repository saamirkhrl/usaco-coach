import sys


def solve(inp: str) -> str:
    t = inp.split()
    q = int(t[0])
    out = []
    for i in range(q):
        n, k, p = int(t[1 + 3 * i]), int(t[2 + 3 * i]), int(t[3 + 3 * i])
        out.append(str((n * k + p - 1) // p))
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
