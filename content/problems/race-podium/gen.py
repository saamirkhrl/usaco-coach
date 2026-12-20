import random

_LETTERS = "abcdefghijklmnopqrstuvwxyz"


def generate(rng, size):
    n = rng.randint(3, size + 3)
    names = []
    seen = set()
    while len(names) < n:
        nm = "".join(rng.choice("abc") for _ in range(rng.randint(1, 3)))
        if nm not in seen:
            seen.add(nm)
            names.append(nm)
    return {"r": [(nm, rng.randint(1, max(2, size))) for nm in names]}


def format(o):
    return f"{len(o['r'])}\n" + "".join(f"{nm} {t}\n" for nm, t in o["r"])


def parse(text):
    lines = text.strip().split("\n")
    n = int(lines[0])
    r = []
    for i in range(n):
        nm, t = lines[1 + i].split()
        r.append((nm, int(t)))
    return {"r": r}


def _names(rng, n):
    seen = set()
    names = []
    while len(names) < n:
        nm = "".join(rng.choice(_LETTERS) for _ in range(rng.randint(1, 10)))
        if nm not in seen:
            seen.add(nm)
            names.append(nm)
    return names


def hidden_tests():
    rng = random.Random(1004)
    tests = []
    tests.append({"r": [("zed", 9), ("amy", 3), ("bob", 5)]})
    tests.append({"r": [(nm, 7) for nm in _names(rng, 10)]})
    tests.append({"r": [(nm, rng.randint(1, 10**6)) for nm in _names(rng, 1000)]})
    # ties at 3rd place
    tests.append({"r": [("ann", 1), ("bea", 2), ("zoe", 3), ("cat", 3), ("dan", 3), ("eve", 4), ("al", 3)]})
    # times descending
    nm = _names(rng, 50)
    tests.append({"r": [(nm[i], 50000 - 100 * i) for i in range(50)]})
    tests.append({"r": [(nm, rng.randint(1, 5)) for nm in _names(rng, 40)]})
    tests.append({"r": [("ab", 4), ("abc", 4), ("a", 4), ("b", 4)]})
    tests.append({"r": [(nm, rng.randint(1, 10**6)) for nm in _names(rng, 100)]})
    tests.append({"r": [(nm, 10**6) for nm in _names(rng, 1000)]})
    return tests
