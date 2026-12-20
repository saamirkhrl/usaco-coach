import random


def generate(rng, size):
    r = rng.randint(1, size + 1)
    c = rng.randint(1, size + 1)
    return {"g": ["".join("C" if rng.random() < 0.5 else "." for _ in range(c)) for _ in range(r)]}


def format(o):
    g = o["g"]
    return f"{len(g)} {len(g[0])}\n" + "".join(row + "\n" for row in g)


def parse(text):
    lines = text.strip().split("\n")
    r, c = (int(x) for x in lines[0].split())
    return {"g": lines[1:1 + r]}


def shrink_extra(o):
    g = o["g"]
    out = []
    if len(g[0]) >= 2:
        for j in range(len(g[0])):
            out.append({"g": [row[:j] + row[j + 1:] for row in g]})
    return out


def _rand_grid(rng, r, c, p):
    return ["".join("C" if rng.random() < p else "." for _ in range(c)) for _ in range(r)]


def hidden_tests():
    rng = random.Random(1007)
    tests = []
    tests.append({"g": ["."]})
    tests.append({"g": ["C"]})
    tests.append({"g": _rand_grid(rng, 1, 100, 0.5)})
    tests.append({"g": _rand_grid(rng, 100, 1, 0.5)})
    tests.append({"g": ["C" * 100 for _ in range(100)]})
    tests.append({"g": ["".join("C" if (i + j) % 2 == 0 else "." for j in range(100)) for i in range(100)]})
    tests.append({"g": _rand_grid(rng, 37, 91, 0.3)})
    tests.append({"g": _rand_grid(rng, 100, 100, 0.2)})
    tests.append({"g": ["C.C", ".C.", "C.C"]})
    tests.append({"g": _rand_grid(rng, 6, 8, 0.4)})
    return tests
