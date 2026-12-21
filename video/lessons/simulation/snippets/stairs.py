moves = [3, -5, 4]
step = 0
for m in moves:
    step = step + m
    if step < 0:
        step = 0
    if step >= 10:
        step = 10
        break
print(step)
