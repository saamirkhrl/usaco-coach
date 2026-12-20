import random


def generate(rng, size):
    n = rng.randint(2, size + 2)
    p = [rng.randint(1, max(3, 2 * size)) for _ in range(n)]
    b = rng.randint(1, max(4, 4 * size))
    return {"b": b, "p": p}


def format(o):
    p = o["p"]
    return f"{len(p)} {o['b']}\n" + " ".join(str(x) for x in p) + "\n"


def parse(text):
    lines = text.strip().split("\n")
    n, b = (int(x) for x in lines[0].split())
    return {"b": b, "p": [int(x) for x in lines[1].split()][:n]}


def hidden_tests():
    rng = random.Random(1003)
    tests = []
    tests.append({"b": 10, "p": [4, 5]})
    tests.append({"b": 3, "p": [2, 2]})
    tests.append({"b": 3000000000, "p": [1500000000] * 2000})
    tests.append({"b": 1500000000, "p": [rng.randint(1, 1500000000) for _ in range(2000)]})
    tests.append({"b": 100, "p": [rng.randint(1, 99) for _ in range(200)]})
    tests.append({"b": 60, "p": [rng.randint(1, 100) for _ in range(50)]})
    tests.append({"b": 2999999999, "p": [1500000000, 1500000000, 1499999999, 1]})
    tests.append({"b": 1, "p": [1, 1, 1]})
    tests.append({"b": 3000000000, "p": [rng.randint(1, 1500000000) for _ in range(300)]})
    return tests
