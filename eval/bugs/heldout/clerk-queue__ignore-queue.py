import sys


def main():
    t = sys.stdin.read().split()
    n = int(t[0])
    best = 0
    for i in range(n):
        a, d = int(t[1 + 2 * i]), int(t[2 + 2 * i])
        best = max(best, a + d)
    print(best)


main()
