import sys

def main():
    data = sys.stdin.read().split()
    n, b = int(data[0]), int(data[1])
    p = sorted(int(x) for x in data[2:2 + n])
    lo, hi = 0, n - 1
    count = 0
    while lo < hi:
        if p[lo] + p[hi] < b:  # BUG: should be <=
            count += hi - lo
            lo += 1
        else:
            hi -= 1
    print(count)

main()
