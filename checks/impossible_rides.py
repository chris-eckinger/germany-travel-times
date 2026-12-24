"""Rides that are impossibly fast for their distance: stops of the same name in different places taken for one station, or wrong stop numbers in a source.

  python3 -I checks/impossible_rides.py <country | all> [<country> ...] [--days weekday,friday,saturday,sunday] [--data country-data] [--most 10]
                                                                                                        (from the repository folder)

Reads <data>/<country>/built/stations.bin and service-day-<day>.bin. A ride goes from one stop of a trip to its next. As the crow flies, 3 km are
taken off for the size of a station and a minute is added for times rounded to the minute; rides under 5 km are not looked at. Then no bus or tram may
be faster than 126 km/h, no underground or suburban train faster than 144 and no train faster than 342.
Printed: per country and day the number of rides, then the worst pairs of stops with the trip that has them. Exit code 1 if there is any.
What it cannot see: stops taken for one that lie less than about 5 km apart, and a wrong station that no vehicle leaves for another place quickly.
"""
import os
import sys

import numpy as np

sys.path.insert(0, "prep")
from container import read_container

FASTEST = np.array([126, 144, 342]) / 3.6       # metres a second by trip_mode: bus and tram, underground and suburban train, train
STATION_METRES, ROUNDING_SECONDS, SHORTEST_METRES = 3000, 60, 5000


def option(name, usual):
    if name not in arguments:
        return usual
    place = arguments.index(name)
    value = arguments[place + 1]
    del arguments[place:place + 2]
    return value


arguments = sys.argv[1:]
days, data, most = option("--days", "weekday,friday,saturday,sunday").split(","), option("--data", "country-data"), int(option("--most", "10"))
if not arguments:
    sys.exit(__doc__)
countries = sorted(name for name in os.listdir(data) if os.path.exists(f"{data}/{name}/built/stations.bin")) if arguments == ["all"] else arguments
clock = lambda seconds: f"{seconds // 3600:02d}:{seconds % 3600 // 60:02d}"
total = 0
for country in countries:
    stations = read_container(f"{data}/{country}/built/stations.bin")[1]
    latitude, longitude, names = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7, stations["names_utf8"].tobytes()
    name = lambda station: names[stations["name_offsets"][station]:stations["name_offsets"][station + 1]].decode()
    for day in days:
        table = read_container(f"{data}/{country}/built/service-day-{day}.bin")[1]
        hops, arrival, ride, dwell = table["trip_hops"].astype(np.int64), table["hop_arrival_station"], table["hop_ride"].astype(np.int64), table["hop_dwell"].astype(np.int64)
        ride[table["long_ride_hop"]], dwell[table["long_dwell_hop"]] = table["long_ride_seconds"], table["long_dwell_seconds"]
        some = hops > 0
        first = (np.cumsum(hops) - hops)[some]
        trip = np.repeat(np.arange(len(hops)), hops)
        departure = np.empty_like(arrival)
        departure[1:] = arrival[:-1]
        departure[first] = table["trip_first_station"][some]
        departure[table["mismatch_hop"]] = table["mismatch_station"]
        dwell[first] = 0
        spent = np.cumsum(ride + dwell)                 # to the end of each ride, over all trips; the start of its own trip is taken off
        before = spent - ride - dwell
        leaves = table["trip_start_time"][trip] + spent - ride - np.repeat(before[first], hops[some])
        north = latitude[departure] - latitude[arrival]
        east = (longitude[departure] - longitude[arrival]) * np.cos(np.radians(latitude[departure]))
        metres = 111320 * np.hypot(north, east)
        bad = np.flatnonzero((metres >= SHORTEST_METRES) & (metres - STATION_METRES > FASTEST[table["trip_mode"][trip]] * (ride + ROUNDING_SECONDS)))
        total += len(bad)
        print(f"{country} {day}: {len(bad)} impossible rides on {len(np.unique(trip[bad]))} trips, {int((metres[bad] > 50000).sum())} rides over more than 50 km")
        shown = set()
        for hop in bad[np.argsort(-metres[bad], kind="stable")]:
            pair = (departure[hop], arrival[hop])
            if pair in shown or len(shown) >= most:
                continue
            shown.add(pair)
            print(f"    {metres[hop] / 1000:.0f} km in {ride[hop] / 60:.0f} min: {name(pair[0])} {clock(leaves[hop])} > {name(pair[1])} {clock(leaves[hop] + ride[hop])}   (trip {trip[hop]}, {['bus/tram', 'metro/S', 'train'][table['trip_mode'][trip[hop]]]})")
print(f"{total} impossible rides in all" if total else "No impossible ride")
sys.exit(1 if total else 0)
