"""How many trains a weekday every train station has, for the order of the page's own station search:
    python3 -I prototype/trains_per_station.py <site folder> <target folder>
Run by pack_trial.py at every update, for Germany, all countries and all additional sets in the same way.
Writes trains.json, and trains-set-<key>.json for every additional set: those have a licence of their own and stay in files of their own. Each is a JSON file:
{ "<stations file>": "<base64>" }, one byte for each train station of that file, in its order: 8 * log2(trains + 1), rounded, at most 255.
Because the name of a stations file changes with its content, the numbers can never be used for another list. Trains: arrivals of everything but buses and trams.
Also writes the train stations themselves for the page's first search, which then does not wait for the stations files of all countries: trainstations.json and
trainstations-<key>.json, one for every source whose licence asks that what is made from it stays under the same licence (and for every additional set). Each:
{ "names": one per line, "latitudes", "longitudes": degrees * 10,000, "trains": base64 as above }; trainstations.json also names the "others".
Beside each of these trainstops....json, for the trial "share" (web/share.js), row by row: { "files": the stations files, "of": base64, one byte a row, the file by its place in "files",
"stations": the number of the station in that file, each as the step from the row before }."""
import base64, json, pathlib, re, sys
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
    write_stations(site, target, manifest, countries)


STAYS_APART = re.compile(r"\bSA\b|share.?alike|ODbL|Mobilit", re.I)


def write_stations(site, target, manifest, countries):
    common, apart = [manifest], {f"set-{one['key']}": one for one in countries.get("sets", [])}
    for key, one in countries["countries"].items():
        if STAYS_APART.search(one["timetable"]["licence"]): apart[key] = one
        else: common.append(one)
    others = {f"trainstations-{key}.json": [one] for key, one in apart.items()}
    for name, parts in {"trainstations.json": common, **others}.items():
        kept, numbers = {}, {}                                 # a station that stands in several lists under one name: once, with the most trains
        for place, part in enumerate(parts):
            stations = read_container(site / part["stations"]["file"]["file"])[1]; at, text = stations["name_offsets"], stations["names_utf8"].tobytes()
            for station, mark in zip(np.flatnonzero(stations["train_station"]), base64.b64decode(marks_of(site, part)[1])):
                key = (text[at[station]:at[station + 1]].decode().replace("\n", " "), round(int(stations["latitude_e7"][station]) / 1e3), round(int(stations["longitude_e7"][station]) / 1e3))
                if mark > kept.get(key, -1): numbers[key] = (place, int(station))
                kept[key] = max(mark, kept.get(key, 0))
        rows = sorted(kept)                       # alike names side by side pack better
        found = {"names": "\n".join(row[0] for row in rows), "latitudes": [row[1] for row in rows], "longitudes": [row[2] for row in rows], "trains": base64.b64encode(bytes(kept[row] for row in rows)).decode()}
        if name == "trainstations.json": found["others"] = list(others)
        (target / name).write_text(json.dumps(found, ensure_ascii=False, separators=(",", ":")) + "\n")
        steps = np.diff([numbers[row][1] for row in rows], prepend=0).tolist()
        stops = {"files": [part["stations"]["file"]["file"] for part in parts], "of": base64.b64encode(bytes(numbers[row][0] for row in rows)).decode(), "stations": steps}
        (target / name.replace("trainstations", "trainstops")).write_text(json.dumps(stops, separators=(",", ":")) + "\n")
        print(f"{name}: {len(rows)} train stations")


def marks_of(site, part):
    if not (site / part["days"]["weekday"]["file"]["file"]).exists():      # the site folder is a packed page, which has the numbers but not the timetables
        for path in sorted(site.glob("trains*.json")):
            found = json.loads(path.read_text()).get(part["stations"]["file"]["file"]) if not path.name.startswith(("trainstations", "trainstops")) else None
            if found is not None: return part["stations"]["file"]["file"], found
    stations, day = (read_container(site / one["file"]["file"])[1] for one in (part["stations"], part["days"]["weekday"]))
    trip = np.repeat(np.arange(len(day["trip_hops"])), day["trip_hops"].astype(np.int64))
    trains = np.bincount(day["hop_arrival_station"][day["trip_mode"][trip] >= 1].astype(np.int64), minlength=len(stations["train_station"]))
    marks = np.minimum(255, np.round(8 * np.log2(trains[stations["train_station"] > 0] + 1))).astype(np.uint8)
    return part["stations"]["file"]["file"], base64.b64encode(marks.tobytes()).decode()


if __name__ == "__main__": write_trains(*(pathlib.Path(one).resolve() for one in sys.argv[1:3]))
