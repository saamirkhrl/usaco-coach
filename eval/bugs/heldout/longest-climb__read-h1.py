import sys


def main():
    t = sys.stdin.read().split()
    n = int(t[0])
    h = [int(x) for x in t[1:1 + n]]
    cur = 2 if h[1] > h[0] else 1
    best = cur
    for i in range(2, n):
        if h[i] > h[i - 1]:
            cur += 1
        else:
            cur = 1
        if cur > best:
            best = cur
    print(best)


main()
