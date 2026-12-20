import math
import sys


def main():
    t = sys.stdin.read().split()
    q = int(t[0])
    out = []
    for i in range(q):
        n, k, p = int(t[1 + 3 * i]), int(t[2 + 3 * i]), int(t[3 + 3 * i])
        out.append(str(math.ceil(n * k / p)))
    print("\n".join(out))


main()
