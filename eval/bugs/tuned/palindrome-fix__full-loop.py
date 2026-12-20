import sys

def main():
    s = sys.stdin.read().split()[0]
    n = len(s)
    count = 0
    for i in range(n):  # BUG: counts every mismatching pair twice
        if s[i] != s[n - 1 - i]:
            count += 1
    print(count)

main()
