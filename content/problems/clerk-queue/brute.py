import sys


def solve(inp: str) -> str:
    t = inp.split()
    n = int(t[0])
    left = [(int(t[1 + 2 * i]), int(t[2 + 2 * i])) for i in range(n)]
    now = 0
    while left:
        k = 0
        for i in range(1, len(left)):
            if left[i][0] < left[k][0]:
                k = i
        a, d = left.pop(k)
        start = a if a > now else now
        now = start + d
    return f"{now}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
