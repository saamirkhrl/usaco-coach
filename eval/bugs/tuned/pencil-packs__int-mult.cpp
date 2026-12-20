#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    scanf("%d", &t);
    while (t--) {
        int n, k, p;  // BUG: values up to 1e9 are read into int
        scanf("%d %d %d", &n, &k, &p);
        long long x = n * k;  // the multiplication happens in int, then overflows
        printf("%lld\n", (x + p - 1) / p);
    }
    return 0;
}
