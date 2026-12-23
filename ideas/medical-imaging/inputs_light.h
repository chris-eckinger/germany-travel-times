// The reading half of trials/search/inputs.h (branch claude/research-search), without the engine.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
static double now_seconds(void) { struct timespec moment; clock_gettime(CLOCK_MONOTONIC, &moment); return moment.tv_sec + moment.tv_nsec * 1e-9; }
static void stop(const char *message, const char *detail) { fprintf(stderr, "%s %s\n", message, detail); exit(1); }
typedef struct { uint8_t *bytes; size_t size; char path[1024]; } Container;
static Container read_container(const char *folder, const char *name) {
    Container container; snprintf(container.path, sizeof container.path, "%s/%s", folder, name);
    FILE *file = fopen(container.path, "rb"); if (!file) { perror(container.path); exit(1); }
    fseek(file, 0, SEEK_END); container.size = (size_t)ftell(file); fseek(file, 0, SEEK_SET);
    container.bytes = malloc(container.size);
    if (!container.bytes || fread(container.bytes, 1, container.size, file) != container.size) stop("could not read", container.path);
    fclose(file); return container;
}
static const void *stream(const Container *container, const char *name, int32_t *count) {
    uint32_t streams; memcpy(&streams, container->bytes + 12, 4); *count = 0;
    for (uint32_t entry = 0; entry < streams; entry++) {
        const uint8_t *at = container->bytes + 64 + 40 * (size_t)entry; uint32_t elements, offset;
        if (strncmp((const char *)at, name, 24) != 0) continue;
        memcpy(&elements, at + 28, 4); memcpy(&offset, at + 32, 4); *count = (int32_t)elements; return container->bytes + offset;
    }
    return 0;
}
