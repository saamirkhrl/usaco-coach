moves = [3, -5, 4]
step = sum(moves)
if step < 0:
    step = 0
if step >= 10:
    step = 10
print(step)
