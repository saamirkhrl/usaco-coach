import sys


def solve(inp: str) -> str:
    s = inp.split()[0]
    n = len(s)
    mismatches = 0
    for i in range(n):
        if s[i] != s[n - 1 - i]:
            mismatches += 1
    return f"{mismatches // 2}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
