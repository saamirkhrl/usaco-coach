cows = [("Daisy", 8), ("Abby", 8), ("Moo", 5), ("Zip", 9)]
cows.sort(key=lambda c: c[1], reverse=True)
for name, milk in cows[:2]:
    print(name)
