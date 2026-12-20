import random


def generate(rng, size):
    n = rng.randint(1, size + 1)
    m = rng.randint(1, size + 1)
    ops = []
    for _ in range(m):
        l = rng.randint(1, n)
        r = rng.randint(l, n)
        ops.append((l, r))
    return {"n": n, "ops": ops}


def format(o):
    lines = [f"{o['n']} {len(o['ops'])}"]
    for l, r in o["ops"]:
        lines.append(f"{l} {r}")
    return "\n".join(lines) + "\n"


def parse(text):
    lines = text.strip().split("\n")
    n, m = (int(x) for x in lines[0].split())
    ops = []
    for i in range(m):
        l, r = (int(x) for x in lines[1 + i].split())
        ops.append((l, r))
    return {"n": n, "ops": ops}


def _rand_ops(rng, n, m):
    ops = []
    for _ in range(m):
        l = rng.randint(1, n)
        r = rng.randint(l, n)
        ops.append((l, r))
    return ops


def hidden_tests():
    rng = random.Random(1001)
    tests = []
    tests.append({"n": 1, "ops": [(1, 1)]})
    tests.append({"n": 2, "ops": [(1, 2), (2, 2), (1, 1)]})
    tests.append({"n": 10, "ops": _rand_ops(rng, 10, 10)})
    tests.append({"n": 1000, "ops": _rand_ops(rng, 1000, 1000)})
    tests.append({"n": 1000, "ops": [(1, 1000)] * 1000})
    tests.append({"n": 1000, "ops": [(x, x) for x in (rng.randint(1, 1000) for _ in range(1000))]})
    tests.append({"n": 500, "ops": _rand_ops(rng, 500, 300)})
    tests.append({"n": 1000, "ops": [(1, 1000)]})
    tests.append({"n": 7, "ops": [(1, 7), (2, 6), (3, 5), (4, 4)]})
    return tests
