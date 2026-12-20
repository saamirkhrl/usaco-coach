import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int r = sc.nextInt(), c = sc.nextInt();
        String[] g = new String[r];
        for (int i = 0; i < r; i++) g[i] = sc.next();
        int[] dr = {-1, 1, 0, 0}, dc = {0, 0, -1, 1};
        int cnt = 0;
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++) {
                if (g[i].charAt(j) != 'C') continue;
                int nb = 0;
                for (int d = 0; d < 4; d++) {
                    int ni = i + dr[d], nj = j + dc[d];
                    if (ni >= 0 && ni < r && nj >= 0 && nj < c && g[ni].charAt(nj) == 'C') nb++;
                }
                if (nb <= 1) cnt++;
            }
        System.out.println(cnt);
    }
}
