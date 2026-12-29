#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#define N 4096

static double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec * 1e-9;
}

int main(void) {
    int *grid = malloc(sizeof(int) * N * N);
    for (long i = 0; i < (long)N * N; i++) grid[i] = 1;

    for (int again = 0; again < 2; again++) {
        double start = now();
        long total = 0;
        for (int r = 0; r < N; r++)
            for (int c = 0; c < N; c++)
                total += grid[r * N + c];
        printf("by rows:    total %ld, %.3f s\n", total, now() - start);

        start = now();
        total = 0;
        for (int c = 0; c < N; c++)
            for (int r = 0; r < N; r++)
                total += grid[r * N + c];
        printf("by columns: total %ld, %.3f s\n", total, now() - start);
    }
    free(grid);
}
