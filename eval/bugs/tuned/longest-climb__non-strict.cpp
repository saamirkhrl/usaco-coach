#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<long long> h(n);
    for (auto &x : h) scanf("%lld", &x);
    int best = 1, cur = 1;
    for (int i = 1; i < n; i++) {
        if (h[i] >= h[i - 1]) cur++;  // BUG: should be strictly greater
        else cur = 1;
        best = max(best, cur);
    }
    printf("%d\n", best);
    return 0;
}
