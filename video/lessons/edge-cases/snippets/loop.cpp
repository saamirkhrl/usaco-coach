#include <iostream>
using namespace std;
int main() {
    int a[3] = {4, 7, 2};
    int n = 3, sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    cout << sum << "\n";
}
