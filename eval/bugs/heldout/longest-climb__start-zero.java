import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        StringTokenizer st = new StringTokenizer(br.readLine());
        long[] h = new long[n];
        for (int i = 0; i < n; i++) h[i] = Long.parseLong(st.nextToken());
        int best = 0, cur = 0;
        for (int i = 1; i < n; i++) {
            if (h[i] > h[i - 1]) cur++;
            else cur = 1;
            if (cur > best) best = cur;
        }
        System.out.println(best);
    }
}
