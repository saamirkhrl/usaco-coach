import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int r = sc.nextInt();
        int c = sc.nextInt();
        char[][] g = new char[r][];
        for (int i = 0; i < r; i++) g[i] = sc.next().toCharArray();
        int[] dr = {-1, 1, 0, 0};
        int[] dc = {0, 0, -1, 1};
        int count = 0;
        for (int i = 0; i < r; i++) {
            for (int j = 0; j < c; j++) {
                if (g[i][j] != 'C') continue;
                boolean lonely = true;
                for (int d = 0; d < 4; d++) {
                    // BUG: no bounds check, edge cows read outside the grid
                    if (g[i + dr[d]][j + dc[d]] == 'C') lonely = false;
                }
                if (lonely) count++;
            }
        }
        System.out.println(count);
    }
}
