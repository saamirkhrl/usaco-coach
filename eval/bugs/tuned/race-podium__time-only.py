import sys

def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    runners = []
    for i in range(n):
        runners.append((data[1 + 2 * i], int(data[2 + 2 * i])))
    runners.sort(key=lambda r: r[1])  # BUG: ties keep input order instead of alphabetical
    for name, _ in runners[:3]:
        print(name)

main()
