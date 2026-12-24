/* Idea 5zzg: real walks between tiles over the walking paths of a border strip (walking/border_strip.py unpack).
   walks_between_homes GRAPH-FOLDER PAIRS OUT LIMIT-METRES. PAIRS: int32 homes, then per home: node, count, count nodes. OUT: float32 metres per pair, -1 when farther than the limit. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static void *load(const char *folder, const char *name, long *bytes) { char path[4096]; snprintf(path, sizeof path, folder ? "%s/%s.bin" : "%s%s", folder ? folder : "", name); FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, SEEK_END); *bytes = ftell(f); rewind(f); void *d = malloc(*bytes); if (fread(d, 1, *bytes, f) != (size_t)*bytes) exit(1); fclose(f); return d; }
typedef struct { uint32_t cost, node; } Item;
static Item *heap; static long size, room;
static void push(uint32_t cost, uint32_t node) { if (size + 1 >= room) heap = realloc(heap, (room = room ? 2 * room : 1 << 20) * sizeof *heap); long at = ++size; while (at > 1 && heap[at / 2].cost > cost) { heap[at] = heap[at / 2]; at /= 2; } heap[at] = (Item){cost, node}; }
static Item pop(void) { Item top = heap[1], last = heap[size--]; long at = 1; for (;;) { long next = 2 * at; if (next > size) break; if (next < size && heap[next + 1].cost < heap[next].cost) next++; if (heap[next].cost >= last.cost) break; heap[at] = heap[next]; at = next; } heap[at] = last; return top; }
int main(int argc, char **argv) {
  (void)argc; long bytes; uint32_t *offsets = load(argv[1], "edge_offsets", &bytes); long nodes = bytes / 4 - 1; uint32_t *targets = load(argv[1], "edge_targets", &bytes), *lengths = load(argv[1], "edge_centimetres", &bytes);
  int32_t *pairs = load(NULL, argv[2], &bytes); FILE *out = fopen(argv[3], "wb"); uint32_t limit = (uint32_t)(atof(argv[4]) * 100);
  uint32_t *cost = malloc(nodes * 4), *touched = malloc(nodes * 4); memset(cost, 255, nodes * 4); room = 1 << 20; heap = malloc(room * sizeof *heap);
  int homes = *pairs++;
  for (int home = 0; home < homes; home++) {
    long count = 0; uint32_t from = *pairs++; int wanted = *pairs++; size = 0; cost[from] = 0; touched[count++] = from; push(0, from);
    while (size) { Item one = pop(); if (one.cost > cost[one.node]) continue; for (uint32_t e = offsets[one.node]; e < offsets[one.node + 1]; e++) { uint32_t next = one.cost + lengths[e], to = targets[e]; if (next <= limit && next < cost[to]) { if (cost[to] == UINT32_MAX) touched[count++] = to; cost[to] = next; push(next, to); } } }
    for (int at = 0; at < wanted; at++) { uint32_t c = cost[*pairs++]; float metres = c == UINT32_MAX ? -1 : c / 100.0f; fwrite(&metres, 4, 1, out); }
    for (long at = 0; at < count; at++) cost[touched[at]] = UINT32_MAX;
  }
  return fclose(out);
}
