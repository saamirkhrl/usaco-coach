import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        String[] names = new String[n];
        long[] t = new long[n];
        Integer[] idx = new Integer[n];
        for (int i = 0; i < n; i++) {
            names[i] = sc.next();
            t[i] = sc.nextLong();
            idx[i] = i;
        }
        Arrays.sort(idx, (x, y) -> {
            if (t[x] != t[y]) return Long.compare(t[x], t[y]);
            return names[x].compareTo(names[y]);
        });
        for (int i = 0; i < 3; i++) System.out.println(names[idx[i]]);
    }
}
