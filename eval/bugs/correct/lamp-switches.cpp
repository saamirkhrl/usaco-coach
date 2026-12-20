#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<int> lamp(n + 2, 0);
    for (int k = 0; k < m; k++) {
        int l, r;
        scanf("%d %d", &l, &r);
        for (int i = l; i <= r; i++) lamp[i] ^= 1;
    }
    int cnt = 0;
    for (int i = 1; i <= n; i++) cnt += lamp[i];
    printf("%d\n", cnt);
    return 0;
}
