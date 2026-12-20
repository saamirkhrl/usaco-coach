import sys


def solve(inp: str) -> str:
    t = inp.split()
    q = int(t[0])
    out = []
    for i in range(q):
        n, k, p = int(t[1 + 3 * i]), int(t[2 + 3 * i]), int(t[3 + 3 * i])
        quo, rem = divmod(n * k, p)
        out.append(str(quo + (1 if rem else 0)))
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
