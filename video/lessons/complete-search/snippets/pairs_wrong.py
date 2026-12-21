a = [2, 5, 6, 9]
count = 0
for i in range(len(a)):
    for j in range(0, len(a)):
        if a[i] + a[j] == 11:
            count += 1
print(count)
