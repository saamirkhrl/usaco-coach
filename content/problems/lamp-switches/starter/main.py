import sys

data = sys.stdin.read().split()
n, m = int(data[0]), int(data[1])
ops = []
for i in range(m):
    ops.append((int(data[2 + 2 * i]), int(data[3 + 2 * i])))

# TODO: flip the lamps and count how many are on
print(0)
