import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        int n = s.length();
        int count = 0;
        for (int i = 0; i < n / 2 - 1; i++) { // BUG: stops one pair early
            if (s.charAt(i) != s.charAt(n - 1 - i)) count++;
        }
        System.out.println(count);
    }
}
