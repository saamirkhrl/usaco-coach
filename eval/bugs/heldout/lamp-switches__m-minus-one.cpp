#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<int> lamp(n + 2, 0);
    for (int i = 0; i < m - 1; i++) {
        int l, r;
        scanf("%d %d", &l, &r);
        for (int x = l; x <= r; x++) lamp[x] ^= 1;
    }
    int cnt = 0;
    for (int x = 1; x <= n; x++) cnt += lamp[x];
    printf("%d\n", cnt);
    return 0;
}
