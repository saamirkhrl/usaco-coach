import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int m = sc.nextInt();
        boolean[] on = new boolean[n]; // BUG: lamps are numbered 1..n, so lamp n is out of range
        for (int k = 0; k < m; k++) {
            int l = sc.nextInt();
            int r = sc.nextInt();
            for (int i = l; i <= r; i++) {
                on[i] = !on[i];
            }
        }
        int count = 0;
        for (int i = 0; i < n; i++) {
            if (on[i]) count++;
        }
        System.out.println(count);
    }
}
