import random


def generate(rng, size):
    n = rng.randint(1, size + 2)
    letters = "ab" if size <= 5 else "abc"
    return {"s": "".join(rng.choice(letters) for _ in range(n))}


def format(o):
    return o["s"] + "\n"


def parse(text):
    return {"s": text.strip()}


def hidden_tests():
    rng = random.Random(1005)
    tests = []
    tests.append({"s": "a"})
    tests.append({"s": "ab"})
    tests.append({"s": "racecar"})
    tests.append({"s": "abba"})
    tests.append({"s": "".join(rng.choice("ab") for _ in range(100000))})
    tests.append({"s": "".join(rng.choice("abc") for _ in range(99999))})
    tests.append({"s": ("abcdefghijklmnopqrstuvwxyz" * 4000)[:5000]})
    tests.append({"s": "abcdefghijklmnopqrstuvwxyz"})
    tests.append({"s": "z" * 100000})
    tests.append({"s": "aaaaabaaaa"})
    return tests
