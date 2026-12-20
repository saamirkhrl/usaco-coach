import random


def generate(rng, size):
    n = rng.randint(1, size + 2)
    return {"h": [rng.randint(1, max(2, size)) for _ in range(n)]}


def format(o):
    return f"{len(o['h'])}\n" + " ".join(str(x) for x in o["h"]) + "\n"


def parse(text):
    lines = text.strip().split("\n")
    n = int(lines[0])
    return {"h": [int(x) for x in lines[1].split()][:n]}


def hidden_tests():
    rng = random.Random(1002)
    tests = []
    tests.append({"h": [7]})
    tests.append({"h": [5] * 100000})
    tests.append({"h": list(range(1, 100001))})
    tests.append({"h": list(range(100000, 0, -1))})
    tests.append({"h": [rng.randint(1, 3) for _ in range(100000)]})
    tests.append({"h": [rng.randint(1, 10**9) for _ in range(100000)]})
    # longest run at the very end
    tests.append({"h": [5, 5, 4, 4, 3, 1, 2, 3, 4, 5, 6]})
    # longest run at the start
    tests.append({"h": [1, 2, 3, 4, 5, 2, 2, 1, 3, 3]})
    tests.append({"h": [1, 2, 2, 3]})
    tests.append({"h": [rng.randint(1, 5) for _ in range(30)]})
    return tests
