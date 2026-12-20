import sys


def solve(inp: str) -> str:
    t = inp.split()
    n, b = int(t[0]), int(t[1])
    p = sorted(int(x) for x in t[2:2 + n])
    count = 0
    lo, hi = 0, n - 1
    while lo < hi:
        if p[lo] + p[hi] <= b:
            count += hi - lo
            lo += 1
        else:
            hi -= 1
    return f"{count}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
