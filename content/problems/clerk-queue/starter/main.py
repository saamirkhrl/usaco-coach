import sys

data = sys.stdin.read().split()
n = int(data[0])
c = []
for i in range(n):
    c.append((int(data[1 + 2 * i]), int(data[2 + 2 * i])))

# TODO: sort by arrival and simulate the clerk
print(0)
