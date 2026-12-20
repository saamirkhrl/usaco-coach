import sys

def main():
    data = sys.stdin.read().split()
    r, c = int(data[0]), int(data[1])
    g = data[2:2 + r]
    # BUG: also checks the four diagonal neighbors
    dirs = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    count = 0
    for i in range(r):
        for j in range(c):
            if g[i][j] != "C":
                continue
            lonely = True
            for di, dj in dirs:
                ni, nj = i + di, j + dj
                if 0 <= ni < r and 0 <= nj < c and g[ni][nj] == "C":
                    lonely = False
            if lonely:
                count += 1
    print(count)

main()
