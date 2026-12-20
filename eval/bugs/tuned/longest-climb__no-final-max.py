import sys

def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    h = [int(x) for x in data[1:1 + n]]
    best = 1
    cur = 1
    for i in range(1, n):
        if h[i] > h[i - 1]:
            cur += 1
        else:
            best = max(best, cur)  # BUG: best is only updated when a run breaks
            cur = 1
    print(best)

main()
