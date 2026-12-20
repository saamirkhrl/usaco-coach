import sys

data = sys.stdin.read().split()
n, b = int(data[0]), int(data[1])
p = [int(x) for x in data[2:2 + n]]

# TODO: count the pairs of different items with price sum <= b
print(0)
