import sys

def main():
    data = sys.stdin.read().split()
    n, m = int(data[0]), int(data[1])
    lamps = [0] * (n + 1)
    pos = 2
    for _ in range(m):
        l, r = int(data[pos]), int(data[pos + 1])
        pos += 2
        for i in range(l, r):  # BUG: should be range(l, r + 1)
            lamps[i] ^= 1
    print(sum(lamps))

main()
