#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long b;
    scanf("%d %lld", &n, &b);
    vector<long long> p(n);
    for (auto &x : p) scanf("%lld", &x);
    sort(p.begin(), p.end());
    int lo = 0, hi = n - 1;
    long long cnt = 0;
    while (lo < hi) {
        if (p[lo] + p[hi] <= b) {
            cnt += hi - lo;
            lo++;
        } else {
            hi--;
        }
    }
    printf("%lld\n", cnt);
    return 0;
}
