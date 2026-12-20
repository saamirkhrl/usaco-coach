import random


def generate(rng, size):
    t = rng.randint(1, size + 1)
    hi = max(3, 2 * size)
    return {"q": [(rng.randint(1, hi), rng.randint(1, hi), rng.randint(1, hi)) for _ in range(t)]}


def format(o):
    return f"{len(o['q'])}\n" + "".join(f"{n} {k} {p}\n" for n, k, p in o["q"])


def parse(text):
    lines = text.strip().split("\n")
    t = int(lines[0])
    q = []
    for i in range(t):
        n, k, p = (int(x) for x in lines[1 + i].split())
        q.append((n, k, p))
    return {"q": q}


def hidden_tests():
    rng = random.Random(1006)
    big = 10**9
    tests = []
    tests.append({"q": [(10, 5, 25), (6, 4, 8), (3, 3, 9), (12, 1, 4)]})
    tests.append({"q": [(2, 3, 100), (1, 1, 50), (5, 5, 26)]})
    tests.append({"q": [(big, big, 1)] * 1000})
    tests.append({"q": [(rng.randint(1, 100), rng.randint(1, 100), 1) for _ in range(50)]})
    tests.append({"q": [(rng.randint(1, big), rng.randint(1, big), rng.randint(1, big)) for _ in range(1000)]})
    tests.append({"q": [(rng.randint(1, 10), rng.randint(1, 10), rng.randint(1, 10)) for _ in range(1000)]})
    tests.append({"q": [(1, 1, 1)]})
    tests.append({"q": [(big, big, big), (big, 1, big), (1, big, big), (big, big, big - 1)]})
    tests.append({"q": [(rng.randint(1, big), rng.randint(1, 3), rng.randint(1, big)) for _ in range(100)]})
    return tests
