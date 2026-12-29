/* A tiny program with an adjustable amount of arithmetic per number.
   Usage: ./kernel K   (K multiply-adds on every number). Prints GFLOP/s.
   You don't need to edit this file. */
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N (1 << 24)   /* 16,777,216 numbers x 4 bytes = 64 MiB, too big for the caches */
#define GROUP 64      /* work on 64 numbers at a time so the core can stay busy */

static double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec * 1e-9;
}

int main(int argc, char **argv) {
    int k = argc > 1 ? atoi(argv[1]) : 1;
    float *data = malloc(N * sizeof(float));
    if (!data || k < 1) return 1;
    for (long i = 0; i < N; i++) data[i] = 1.0f;

    volatile float va = 0.999f, vb = 0.001f;   /* stops the compiler working it out early */
    float a = va, b = vb;
    double best = 1e30;

    for (int trial = 0; trial < 5; trial++) {
        double start = now();
        for (long i = 0; i < N; i += GROUP) {
            float x[GROUP];
            for (int j = 0; j < GROUP; j++) x[j] = data[i + j];       /* read 4 bytes each */
            for (int r = 0; r < k; r++)
                for (int j = 0; j < GROUP; j++) x[j] = x[j] * a + b;  /* 2 FLOP each */
            for (int j = 0; j < GROUP; j++) data[i + j] = x[j];       /* write 4 bytes each */
        }
        double took = now() - start;
        if (took < best) best = took;
    }

    volatile float keep = data[12345];
    (void)keep;
    printf("%.3f\n", 2.0 * k * N / best / 1e9);
    free(data);
    return 0;
}
