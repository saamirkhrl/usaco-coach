import sys


def solve(inp: str) -> str:
    s = inp.split()[0]
    n = len(s)
    count = 0
    for i in range(n // 2):
        if s[i] != s[n - 1 - i]:
            count += 1
    return f"{count}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
