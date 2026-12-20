import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StreamTokenizer st = new StreamTokenizer(br);
        st.nextToken();
        int t = (int) st.nval;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < t; i++) {
            st.nextToken();
            long n = (long) st.nval;
            st.nextToken();
            long k = (long) st.nval;
            st.nextToken();
            long p = (long) st.nval;
            long x = n * k;
            sb.append((x + p - 1) / p).append("\n");
        }
        System.out.print(sb);
    }
}
