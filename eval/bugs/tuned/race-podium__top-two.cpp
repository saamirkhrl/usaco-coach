#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<int, string>> r(n);
    for (auto &x : r) cin >> x.second >> x.first;
    sort(r.begin(), r.end());
    for (int i = 0; i < 2; i++) {  // BUG: should print 3 names
        cout << r[i].second << "\n";
    }
    return 0;
}
