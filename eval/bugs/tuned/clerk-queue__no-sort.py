import sys

def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    t = 0
    for i in range(n):  # BUG: serves in input order, input is not sorted by arrival
        a, d = int(data[1 + 2 * i]), int(data[2 + 2 * i])
        t = max(t, a) + d
    print(t)

main()
