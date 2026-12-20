import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long b = sc.nextLong();
        int[] p = new int[n]; // prices fit in an int (<= 1.5e9)
        for (int i = 0; i < n; i++) p[i] = sc.nextInt();
        long count = 0;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                int s = p[i] + p[j]; // BUG: the sum can overflow int
                if (s <= b) count++;
            }
        }
        System.out.println(count);
    }
}
