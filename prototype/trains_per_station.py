"""How many trains a weekday every train station has, for the order of the page's own station search:
    python3 -I prototype/trains_per_station.py <site folder> <target folder>
Run by pack_trial.py at every update, for Germany, all countries and all additional sets in the same way.
Writes trains.json, and trains-set-<key>.json for every additional set: those have a licence of their own and stay in files of their own. Each is a JSON file:
{ "<stations file>": "<base64>" }, one byte for each train station of that file, in its order: 8 * log2(trains + 1), rounded, at most 255.
Because the name of a stations file changes with its content, the numbers can never be used for another list. Trains: arrivals of everything but buses and trams."""
import base64, json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "prep"))
import numpy as np
from container import read_container


def write_trains(site, target):
    manifest, countries = (json.loads((site / name).read_text()) for name in ("manifest.json", "countries.json"))
    files = {"trains.json": [manifest, *countries["countries"].values()], **{f"trains-set-{one['key']}.json": [one] for one in countries.get("sets", [])}}
    for name, parts in files.items():
        table = dict(marks_of(site, part) for part in parts)
        (target / name).write_text(json.dumps(table, separators=(",", ":")) + "\n")
        print(f"{name}: {len(table)} stations files, {sum(len(base64.b64decode(text)) for text in table.values())} train stations")


def marks_of(site, part):
    stations, day = (read_container(site / one["file"]["file"])[1] for one in (part["stations"], part["days"]["weekday"]))
    trip = np.repeat(np.arange(len(day["trip_hops"])), day["trip_hops"].astype(np.int64))
    trains = np.bincount(day["hop_arrival_station"][day["trip_mode"][trip] >= 1].astype(np.int64), minlength=len(stations["train_station"]))
    marks = np.minimum(255, np.round(8 * np.log2(trains[stations["train_station"] > 0] + 1))).astype(np.uint8)
    return part["stations"]["file"]["file"], base64.b64encode(marks.tobytes()).decode()


if __name__ == "__main__": write_trains(*(pathlib.Path(one).resolve() for one in sys.argv[1:3]))
