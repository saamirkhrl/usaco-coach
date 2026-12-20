import sys


def solve(inp: str) -> str:
    t = inp.split()
    r, c = int(t[0]), int(t[1])
    g = t[2:2 + r]
    count = 0
    for i in range(r):
        for j in range(c):
            if g[i][j] != "C":
                continue
            lonely = True
            for di, dj in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ni, nj = i + di, j + dj
                if 0 <= ni < r and 0 <= nj < c and g[ni][nj] == "C":
                    lonely = False
            if lonely:
                count += 1
    return f"{count}\n"


if __name__ == "__main__":
    sys.stdout.write(solve(sys.stdin.read()))
