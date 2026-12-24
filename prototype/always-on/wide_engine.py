# Writes a copy of engine.c for networks beyond its limits of 1,048,576 stations and 8,388,608 trips a day: python3 wide_engine.py engine.c engine_wide.c
# Only for the comparison on a computer (reference.c), never for the page. A ride takes four words instead of three; the fourth holds
# the upper bits of the two stations (8 each) and of the trip (7). Nothing else of the search changes.
# Every piece replaced here must be in engine.c exactly as often as expected: when engine.c changes, this stops instead of making something else.
import sys
text = open(sys.argv[1], encoding="utf-8").read()
def swap(old, new, times=1):
    global text
    found = text.count(old)
    if found != times: sys.exit(f"engine.c has changed: {found} instead of {times} times: {old}")
    text = text.replace(old, new)
swap("#define NATIVE_ARENA_BYTES ((size_t)8 << 30)", "#define NATIVE_ARENA_BYTES ((size_t)60 << 30)")   # blocks of pairs are found by 32 bits in steps of 16 bytes: 64 GB at most
swap("#define STATION_LIMIT 1048576", "#define STATION_LIMIT (1 << 28)")
swap("#define TRIP_LIMIT 8388608", "#define TRIP_LIMIT (1 << 30)")
swap("#define LONG_RIDE_LIMIT 32768", "#define LONG_RIDE_LIMIT 1048576")
swap("12 * (size_t)", "16 * (size_t)", 3)                                   # reserving, finding the end of and closing a table
swap("hops[3 * (size_t)index + 2]", "hops[4 * (size_t)index + 2]")
swap("size_t base = 3 * (size_t)position;", "size_t base = 4 * (size_t)position;")
swap("hops + 3 * (size_t)position;", "hops + 4 * (size_t)position;")
swap("trip_high = ((uint32_t)trip_number[trip] >> 10) << 18;", "trip_high = ((uint32_t)trip_number[trip] >> 10 & 0x1FFF) << 18;")
swap("words[base] = (uint32_t)departure_station |", "words[base] = ((uint32_t)departure_station & TWENTY_BITS) |")
swap("words[base + 1] = (uint32_t)arrival_station |", "words[base + 1] = ((uint32_t)arrival_station & TWENTY_BITS) |")
swap("words[base + 2] = (uint32_t)clock | trip_high | ((ride >> 12) << 31);", "words[base + 2] = (uint32_t)clock | trip_high | ((ride >> 12) << 31);\n"
     "                words[base + 3] = (uint32_t)departure_station >> 20 | ((uint32_t)arrival_station >> 20) << 8 | ((uint32_t)trip_number[trip] >> 23) << 16;")
swap("word2 = hop[2];", "word2 = hop[2], word3 = hop[3];")
swap("(((word2 >> 18) & 0x1FFF) << 10));", "(((word2 >> 18) & 0x1FFF) << 10) | ((word3 >> 16) << 23));")
swap("(int32_t)(word0 & TWENTY_BITS)", "(int32_t)((word0 & TWENTY_BITS) | (word3 & 0xFF) << 20)", 2)
swap("(int32_t)(word1 & TWENTY_BITS)", "(int32_t)((word1 & TWENTY_BITS) | (word3 >> 8 & 0xFF) << 20)", 2)
open(sys.argv[2], "w", encoding="utf-8").write(text)
