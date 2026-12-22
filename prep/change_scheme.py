"""How long a change takes. TECHNICAL-NOTES 3.3 says why; the engine (set_change_times) says how the numbers are used.

A change is the getting-off part of one vehicle plus the boarding part of the other; both parts are the same number, which
depends on the kind of vehicle and, for trains, on the size of the station. A country's own values rank above this.
"""
BUS, SUBURBAN, TRAIN = 0, 1, 2                     # kinds of vehicle as the engine knows them (bus: also tram, ferry and the rest)
PARTS = (90, 120, 150)                             # seconds per part: bus or tram, underground or suburban rail, train
LARGE_EXTRA, LARGEST_EXTRA = 60, 90                # what a train takes on top at a large station and at one of the largest: train to train 7 and 8 minutes
LARGE = (8, 150)                                   # platforms with trains in use, and trains on a Monday-Thursday (S-Bahn not counted)
LARGEST = (14, 500)
UNIT = 15                                          # the engine keeps the boarding part in steps of this
LONGEST_PART = 27 * UNIT                           # and holds no longer part than this (CHANGE_UNIT_LIMIT in engine.c)
SUBURBAN_LINE = "^S ?[0-9]"                        # names of S-Bahn lines, in the countries that have them


def mode_sql(country):
    """SQL for the kind of vehicle of a route (alias r) in a feed."""
    suburban = f"OR (r.route_type::INTEGER BETWEEN 100 AND 199 OR r.route_type::INTEGER = 2) AND regexp_matches(r.route_short_name, '{SUBURBAN_LINE}')" if country in SUBURBAN_COUNTRIES else ""
    return f"""CASE WHEN r.route_type::INTEGER IN (1, 109) OR r.route_type::INTEGER BETWEEN 400 AND 699 {suburban} THEN {SUBURBAN}
                    WHEN r.route_type::INTEGER = 2 OR r.route_type::INTEGER BETWEEN 100 AND 199 THEN {TRAIN} ELSE {BUS} END"""


SUBURBAN_COUNTRIES = {"germany"}                   # in the Dutch feed "S48" is an ordinary local train


def row_of(platforms, trains):
    """The four numbers of the engine for a station of this size."""
    extra = LARGEST_EXTRA if platforms >= LARGEST[0] and trains >= LARGEST[1] else LARGE_EXTRA if platforms >= LARGE[0] and trains >= LARGE[1] else 0
    return (*PARTS, extra)


def own_row(seconds):
    """The same for a station whose country says how long a change there takes: half of it to each part, rounded up.
    A change longer than 13.5 minutes (Sweden: 20 at Stockholm Central, 2 hours at Arlanda) is cut to that, the most the engine holds."""
    half = min(max(-(-seconds // 2), UNIT), LONGEST_PART)
    half = -(-half // UNIT) * UNIT
    return (half, half, half, 0)
