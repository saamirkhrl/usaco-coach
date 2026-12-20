import sys


def main():
    s = sys.stdin.read().split()[0]
    n = len(s)
    matches = 0
    for i in range(n // 2):
        if s[i] == s[n - 1 - i]:
            matches += 1
    print(n - matches)


main()
