import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long b = sc.nextLong();
        long[] p = new long[n];
        for (int i = 0; i < n; i++) p[i] = sc.nextLong();
        long cnt = 0;
        for (int i = 0; i < n; i++)
            for (int j = i; j < n; j++)
                if (p[i] + p[j] <= b) cnt++;
        System.out.println(cnt);
    }
}
