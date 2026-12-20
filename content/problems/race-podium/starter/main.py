import sys

data = sys.stdin.read().split()
n = int(data[0])
runners = []
for i in range(n):
    runners.append((data[1 + 2 * i], int(data[2 + 2 * i])))

# TODO: sort the runners and print the three fastest names
print("TODO")
