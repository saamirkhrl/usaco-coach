import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StreamTokenizer st = new StreamTokenizer(new BufferedInputStream(System.in));
        st.nextToken();
        int n = (int) st.nval;
        long prev = -1;
        int best = 0, cur = 0;
        for (int i = 0; i < n; i++) {
            st.nextToken();
            long h = (long) st.nval;
            if (i > 0 && h > prev) cur++;
            else cur = 1;
            best = Math.max(best, cur);
            prev = h;
        }
        System.out.println(best);
    }
}
