import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        Scanner sc = new Scanner(System.in);
        int t = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < t; i++) {
            long n = sc.nextLong(), k = sc.nextLong(), p = sc.nextLong();
            sb.append(n * k / p + 1).append("\n");
        }
        System.out.print(sb);
    }
}
