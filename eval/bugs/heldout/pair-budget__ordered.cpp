#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long b;
    scanf("%d %lld", &n, &b);
    vector<long long> p(n);
    for (auto &x : p) scanf("%lld", &x);
    long long cnt = 0;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            if (i != j && p[i] + p[j] <= b) cnt++;
    printf("%lld\n", cnt);
    return 0;
}
