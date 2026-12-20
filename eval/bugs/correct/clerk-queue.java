import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StreamTokenizer st = new StreamTokenizer(new BufferedInputStream(System.in));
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
        long t = 0;
        for (long[] cu : c) t = Math.max(t, cu[0]) + cu[1];
        System.out.println(t);
    }
}
