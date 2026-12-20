import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StreamTokenizer st = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        st.nextToken();
        int n = (int) st.nval;
        long[][] c = new long[n][2];
        for (int i = 0; i < n; i++) {
            st.nextToken();
            c[i][0] = (long) st.nval;
            st.nextToken();
            c[i][1] = (long) st.nval;
        }
        Arrays.sort(c, (x, y) -> Long.compare(x[0], y[0]));
        int now = 0;
        for (int i = 0; i < n; i++) {
            now = Math.max(now, (int) c[i][0]) + (int) c[i][1];
        }
        System.out.println(now);
    }
}
