import sys


def main():
    t = sys.stdin.read().split()
    n = int(t[0])
    runners = [(int(t[2 + 2 * i]), t[1 + 2 * i]) for i in range(n)]
    runners.sort(reverse=True)
    for _, name in runners[:3]:
        print(name)


main()
