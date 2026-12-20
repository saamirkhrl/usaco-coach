import sys

def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    cust = [(int(data[1 + 2 * i]), int(data[2 + 2 * i])) for i in range(n)]
    t = 0
    while cust:
        nxt = min(cust)  # BUG: O(N) scan and O(N) remove per step, O(N^2) overall
        cust.remove(nxt)
        t = max(t, nxt[0]) + nxt[1]
    print(t)

main()
