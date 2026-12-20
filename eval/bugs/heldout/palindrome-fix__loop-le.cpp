#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = s.size();
    int cnt = 0;
    for (int i = 0; i <= n / 2; i++)
        if (s[i] != s[n - 1 - i]) cnt++;
    printf("%d\n", cnt);
    return 0;
}
