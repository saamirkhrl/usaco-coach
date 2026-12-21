n = 3
r, c = 0, 0
for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
    nr, nc = r + dr, c + dc
    if 0 <= nr < n and 0 <= nc < n:
        print(nr, nc)
