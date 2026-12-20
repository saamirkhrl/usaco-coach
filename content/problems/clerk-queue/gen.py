import random


def generate(rng, size):
    n = rng.randint(1, size + 1)
    return {"c": [(rng.randint(0, 3 * size), rng.randint(1, max(2, size))) for _ in range(n)]}


def format(o):
    return f"{len(o['c'])}\n" + "".join(f"{a} {d}\n" for a, d in o["c"])


def parse(text):
    lines = text.strip().split("\n")
    n = int(lines[0])
    c = []
    for i in range(n):
        a, d = (int(x) for x in lines[1 + i].split())
        c.append((a, d))
    return {"c": c}


def hidden_tests():
    rng = random.Random(1008)
    tests = []
    tests.append({"c": [(0, 1)]})
    tests.append({"c": [(0, rng.randint(1, 20)) for _ in range(30)]})
    tests.append({"c": [(10**9 - 1000 * i, 3) for i in range(50)]})
    tests.append({"c": [(0, 5), (1000, 5), (2000, 5), (500, 5)]})
    tests.append({"c": [(100 - i, rng.randint(1, 10)) for i in range(100)]})
    tests.append({"c": [(0, 100000)] * 100000})
    tests.append({"c": [(rng.randint(0, 10**9), rng.randint(1, 100000)) for _ in range(100000)]})
    tests.append({"c": [(rng.randint(0, 50), rng.randint(1, 6)) for _ in range(40)]})
    tests.append({"c": [(10**9, 100000), (0, 1), (5, 5)]})
    return tests
