"""Turns Network Rail's full schedule file (CIF, 80 columns) into a GTFS file that load_files.py and merge.py read as "rail".

  python3 -I countries/british-isles/read_network_rail.py <schedule file, may be .gz> <NaPTAN rail stops .csv> <output.zip> <date>[,<date>...]

NaPTAN rail stops: https://naptan.api.dft.gov.uk/v1/access-nodes?dataFormat=csv&atcoAreaCodes=910 (Open Government Licence v3.0).
Only the trips of the given dates (YYYYMMDD) are written. What the columns mean and how it was checked: countries/great-britain.md.

  - One train (UID) can have several schedules for one date. The indicator with the first letter in the alphabet holds:
    C cancelled, N new, O changed for this date, P permanent.
  - Kept: passenger trains, replacement buses, and the ships to Ireland and the Netherlands. Left out because the bus file has
    them: London Underground, Tyne and Wear Metro, the tram-train to Rotherham, and all other ships. Left out because France's
    files have it: Eurostar.
  - Trains that start after midnight are filed under the new day.
  - Times are local, also abroad: Hoek van Holland is one hour ahead.
  - Public times only. A public time 0000 means "none"; such a call is left out.
  - Joins and divisions become transfers of type 4 (stay seated); merge.py makes through trips of them.
"""
import csv
import datetime
import gzip
import io
import math
import re
import sys
import zipfile
from collections import Counter, defaultdict

TRAIN, BUS, SHIP = 2, 714, 1000
KIND = {**dict.fromkeys(("OL", "OO", "OW", "XC", "XD", "XI", "XR", "XX", "XZ"), TRAIN), "BR": BUS, "BS": 700, "SS": SHIP, "": SHIP}             # ships have no category
NOT_PUBLIC = {"OU", "OS", "XU", "EE", "EL", "ES", "ZZ", "PV", "PP", "DT"}                 # unadvertised, staff, empty, engines
PASSENGER_STATUS = set("PBS145")                                  # train, bus, ship: permanent and short-term
LEFT_OUT = {"LT", "TW", "SJ", "ES"}                                # Underground, Tyne and Wear Metro, Sheffield tram-train; Eurostar
# Ports NaPTAN has no rail station for: name, position (Irish ones: the bus stops at the terminals in the Irish files; the others set by hand), hours ahead of Britain. Only ships that call at one of them are kept.
PORTS = {"DUBLFST": ("Dublin Port Terminal 2", 53.3505, -6.1958, 0), "DUBLINF": ("Dublin Port Terminal 1", 53.3457, -6.1956, 0), "ROSLARE": ("Rosslare Europort", 52.2524, -6.3341, 0),
         "BLFSTPT": ("Belfast Port", 54.6358, -5.8813, 0), "CNRYNP": ("Cairnryan", 54.9850, -5.0340, 0), "HOEKVHL": ("Hoek van Holland", 51.9755, 4.1285, 1)}
SAME_STATION = {"WORCPHL": "WORCPWY", "CNNBELL": "CNNB", "HIGHBYE": "HIGHBYA", "ABDARAR": "ABDARE"}
OPERATORS = {"AW": "Transport for Wales", "CC": "c2c", "CH": "Chiltern Railways", "CS": "Caledonian Sleeper", "EM": "EMR", "ES": "Eurostar", "GC": "Grand Central",
             "GN": "Great Northern", "GR": "LNER", "GW": "GWR", "GX": "Gatwick Express", "HT": "Hull Trains", "HX": "Heathrow Express", "IL": "Island Line",
             "LD": "Lumo", "LE": "Greater Anglia", "LF": "Lumo", "LM": "West Midlands Trains", "LO": "London Overground", "ME": "Merseyrail", "NT": "Northern",
             "SE": "Southeastern", "SN": "Southern", "SR": "ScotRail", "SW": "South Western Railway", "TL": "Thameslink", "TP": "TransPennine Express",
             "VT": "Avanti West Coast", "XC": "CrossCountry", "XR": "Elizabeth line", "FERRY": "Ferry",
             "NY": "North Yorkshire Moors Railway", "WR": "West Coast Railways"}
DAY = 86400


def date_of(text):
    """YYMMDD; 999999 means without end."""
    return datetime.date.max if text == "999999" else datetime.date(2000 + int(text[:2]), int(text[2:4]), int(text[4:6]))


def seconds(text):
    """HHMM, with H behind it for half a minute; None when empty."""
    text = text.ljust(5)
    return int(text[:2]) * 3600 + int(text[2:4]) * 60 + 30 * (text[4] == "H") if text[:4].strip() else None


def public(text):
    return seconds(text) if text.strip() not in ("", "0000") else None


def near(time, working):
    """The public time on the day that puts it closest to the working time."""
    return None if time is None else time + DAY * round((working - time) / DAY)


def calls_of(lines):
    """[(timing point, platform, arrival, departure, may board, may alight)] of the public calls, seconds from midnight of the first day."""
    calls, last = [], 0
    for line in lines:
        kind = line[:2]
        if kind == "LO":
            working, given, platform, activity = (None, seconds(line[10:15])), (None, public(line[15:19])), line[19:22], line[29:41]
        elif kind == "LT":
            working, given, platform, activity = (seconds(line[10:15]), None), (public(line[15:19]), None), line[19:22], line[25:37]
        else:
            working, given, platform, activity = (seconds(line[10:15]), seconds(line[15:20])), (public(line[25:29]), public(line[29:33])), line[33:36], line[42:54]
            if working == (None, None):
                working = (seconds(line[20:25]), None)              # passes without stopping
        ahead = 3600 * PORTS.get(line[2:9].strip(), (0, 0, 0, 0))[3]
        working, given = ([None if time is None else (time - ahead) % DAY for time in times] for times in (working, given))
        at = []
        for time in working:                                        # working times never go back, so a smaller one is after midnight
            if time is not None:
                while time < last:
                    time += DAY
                last = time
            at.append(time)
        arrival, departure = near(given[0], at[0] if at[0] is not None else last), near(given[1], at[1] if at[1] is not None else last)
        codes = {activity[place:place + 2].strip() for place in range(0, 12, 2)}
        board = departure is not None and bool(codes & {"T", "U", "R", "TB"}) and "N" not in codes
        alight = arrival is not None and bool(codes & {"T", "D", "R", "TF"}) and "N" not in codes
        if board or alight:
            earliest = calls[-1][3] if calls else 0
            arrival = max(arrival if arrival is not None else departure, earliest)
            calls.append((line[2:9].strip(), platform.strip(), arrival, max(arrival, departure if departure is not None else arrival), board, alight))
    return calls


def read(path, dates):
    """Three-letter codes per timing point; per (UID, date) the schedule that holds; the associations that hold."""
    code, schedules, links = {}, defaultdict(dict), {}
    current, header = None, None

    def on_dates(start, end, days):
        return [date for date in dates if date_of(start) <= date <= date_of(end) and days[date.weekday()] == "1"]

    with (gzip.open if path.endswith(".gz") else open)(path, "rt", encoding="latin-1") as file:
        for line in file:
            kind = line[:2]
            if kind in ("LO", "LI", "LT"):
                if current is not None:
                    current["lines"].append(line.rstrip("\n").ljust(80))
                continue
            line = line.rstrip("\n").ljust(80)
            if kind == "BX":
                if current is not None:
                    current["operator"] = line[11:13]
            elif kind == "BS":
                assert line[2] == "N", "this is an update, not the full file"
                current = None
                on = on_dates(line[9:15], line[15:21], line[21:28])
                if on:
                    current = {"name": f"{line[3:9]}_20{line[9:15]}_20{line[15:21]}_{line[79]}", "stp": line[79], "status": line[29], "category": line[30:32].strip(),
                               "headcode": line[32:36].strip(), "operator": "", "lines": []}
                    for date in on:
                        before = schedules[line[3:9]].get(date)
                        if before is None or current["stp"] < before["stp"]:
                            schedules[line[3:9]][date] = current
            elif kind == "AA":
                assert line[2] == "N", "this is an update, not the full file"
                # dates and days are those of the main train; the letter says on which day the other train starts
                for date in on_dates(line[15:21], line[21:27], line[27:34]):
                    key = (line[3:9], line[9:15], line[37:44].strip(), line[44:46], date)
                    if key not in links or line[79] < links[key][0]:
                        links[key] = (line[79], line[34:36], line[36], line[47])
            elif kind in ("TI", "TA"):
                code[line[2:9].strip()] = line[53:56].strip()
            elif kind == "HD":
                header = line
                start, end = (datetime.datetime.strptime(line[place:place + 6], "%d%m%y").date() for place in (48, 54))
                assert line[46] == "F", "this is an update, not the full file"
                assert start <= min(dates) and max(dates) <= end, f"the file only covers {start} to {end}"
            elif kind == "ZZ":
                break
            assert kind in ("HD", "TI", "TA", "TD", "AA", "BS", "BX", "CR", "TN", "LN", "ZZ") or kind[0] == "/", f"unknown record {line[:20]}"
        else:
            raise SystemExit("the file ends before its last record (ZZ): the download is incomplete")
    assert header, "no header record"
    return code, schedules, links


def from_grid(east, north):
    """Ordnance Survey grid metres -> latitude and longitude (WGS84), to about 5 m. NaPTAN gives the Elizabeth line's tunnel stations only so."""
    a, b, scale, lat0, lon0 = 6377563.396, 6356256.909, 0.9996012717, math.radians(49), math.radians(-2)
    e2, n = 1 - b * b / a / a, (a - b) / (a + b)
    lat, arc = lat0, 0.0
    while abs(north + 100000 - arc) > 1e-5:
        lat += (north + 100000 - arc) / (a * scale)
        low, high = lat - lat0, lat + lat0
        arc = b * scale * ((1 + n + 1.25 * n**2 + 1.25 * n**3) * low - (3 * n + 3 * n**2 + 2.625 * n**3) * math.sin(low) * math.cos(high)
                           + 1.875 * (n**2 + n**3) * math.sin(2 * low) * math.cos(2 * high) - 35 / 24 * n**3 * math.sin(3 * low) * math.cos(3 * high))
    nu = a * scale / math.sqrt(1 - e2 * math.sin(lat) ** 2)
    rho = nu * (1 - e2) / (1 - e2 * math.sin(lat) ** 2)
    t, eta, x = math.tan(lat), nu / rho - 1, (east - 400000) / nu
    lon = lon0 + (x - x**3 / 6 * (nu / rho + 2 * t * t) + x**5 / 120 * (5 + 28 * t * t + 24 * t**4)) / math.cos(lat)
    lat -= t * nu / rho * (x * x / 2 - x**4 / 24 * (5 + 3 * t * t + eta - 9 * t * t * eta))
    # from the Airy ellipsoid to WGS84 (published seven-parameter shift)
    nu = a / math.sqrt(1 - e2 * math.sin(lat) ** 2)
    x, y, z = nu * math.cos(lat) * math.cos(lon), nu * math.cos(lat) * math.sin(lon), nu * (1 - e2) * math.sin(lat)
    grow, rx, ry, rz = 1 - 20.4894e-6, *(math.radians(angle / 3600) for angle in (0.1502, 0.2470, 0.8421))
    x, y, z = 446.448 + grow * x - rz * y + ry * z, -125.157 + rz * x + grow * y - rx * z, 542.060 - ry * x + rx * y + grow * z
    a, e2 = 6378137.0, 0.00669437999
    flat = math.hypot(x, y)
    lat = math.atan2(z, flat * (1 - e2))
    for _ in range(5):
        lat = math.atan2(z + e2 * a / math.sqrt(1 - e2 * math.sin(lat) ** 2) * math.sin(lat), flat)
    return f"{math.degrees(lat):.6f}", f"{math.degrees(math.atan2(y, x)):.6f}"


def positions(path, code):
    """timing point -> (NaPTAN's own timing point, name, latitude, longitude). Points NaPTAN lacks are found by their three-letter code."""
    known, by_code = {}, {}
    with open(path, encoding="utf-8-sig", newline="") as file:
        for row in sorted(csv.DictReader(file), key=lambda row: row["Status"] != "active"):
            point = row["ATCOCode"][4:]
            if row["StopType"] != "RLY" or point in known or not (row["Latitude"] or row["Easting"]):
                continue
            name = row["CommonName"]
            for ending in (" (Rail Station)", " Railway Station", " Rail Station"):
                name = name.removesuffix(ending)
            known[point] = (point, name, *((row["Latitude"], row["Longitude"]) if row["Latitude"] else from_grid(float(row["Easting"]), float(row["Northing"]))))
            if code.get(point):
                by_code.setdefault(code[point], known[point])
    known.update((point, (point, name, latitude, longitude)) for point, (name, latitude, longitude, _) in PORTS.items())
    known.update((point, known[station]) for point, station in SAME_STATION.items() if station in known)
    for point, letters in code.items():
        if point not in known and letters in by_code:
            known[point] = by_code[letters]
    return known


def main(schedule_path, naptan_path, output, dates):
    dates = [datetime.datetime.strptime(date, "%Y%m%d").date() for date in dates.split(",")]
    code, schedules, links = read(schedule_path, dates)
    place = positions(naptan_path, code)
    count, lost, unknown = Counter(), Counter(), Counter()
    running = {}                                            # (UID, date) -> schedule that is written
    for uid, days in schedules.items():
        for date, schedule in days.items():
            if "calls" not in schedule:
                schedule["calls"], category = [], schedule["category"]
                if schedule["stp"] == "C":
                    reason = "cancelled"
                elif schedule["status"] not in PASSENGER_STATUS or category in NOT_PUBLIC or category == "" and schedule["status"] not in "S4":
                    reason = "freight, empty or not public"
                elif schedule["operator"] in LEFT_OUT:
                    reason = "in another file"
                elif category not in KIND:
                    reason = "unknown category"
                    unknown[category] += 1
                elif schedule["status"] in "S4" and not any(line[2:9].strip() in PORTS for line in schedule["lines"]):
                    reason = "in another file"
                else:
                    calls = calls_of(schedule["lines"])
                    lost.update(call[0] for call in calls if call[0] not in place)
                    schedule["calls"] = [call for call in calls if call[0] in place]
                    reason = "written" if len(schedule["calls"]) > 1 else "fewer than two public calls"
                    if reason != "written":
                        schedule["calls"] = []
                schedule["reason"] = reason
            count[schedule["reason"], date] += 1
            if schedule["calls"]:
                running[uid, date] = schedule

    # joins and divisions that hold; a trip whose partners differ between the dates is written once for each set of partners
    partners, link_count = defaultdict(set), Counter()
    for (main_train, other, point, _, date), (stp, category, day, use) in links.items():
        if stp == "C" or category not in ("JJ", "VV") or use == "O":
            continue
        if day != "S":
            link_count["over midnight, left as two trips"] += 1
        elif (main_train, date) not in running or (other, date) not in running or point not in place:
            link_count["one of the trains is not written"] += 1
        else:
            link_count["written"] += 1
            for uid in (main_train, other):
                partners[uid, date].add((main_train, other, point, category))
    trips, name_of = defaultdict(list), {}
    for (uid, date), schedule in sorted(running.items()):
        trips[schedule["name"], frozenset(partners[uid, date])].append((uid, date))
    parts = Counter(name for name, _ in trips)
    rows, number = defaultdict(list), Counter()
    stops = {}
    for (name, _), days in sorted(trips.items(), key=lambda item: (item[0][0], item[1])):
        number[name] += 1
        trip = name if parts[name] == 1 else f"{name}.{number[name]}"
        schedule = running[days[0]]
        operator, kind = schedule["operator"].strip() or "ZZ", KIND[schedule["category"]]
        if schedule["status"] in "S4":                       # filed under the railway that sells the tickets
            operator = "FERRY"
        if schedule["status"] in "B5":
            kind = BUS if kind == TRAIN else kind
        service = "+".join(sorted(f"{date:%Y%m%d}" for _, date in days))
        for day in days:
            name_of[day] = trip
        rows["agency"].append((operator, OPERATORS.get(operator, f"Operator {operator}"), "https://www.nationalrail.co.uk/", "Europe/London"))
        rows["routes"].append((f"{operator}_{kind}", operator, OPERATORS.get(operator, operator), "", kind))
        rows["calendar_dates"] += [(service, date, 1) for date in service.split("+")]
        rows["trips"].append((f"{operator}_{kind}", service, trip, place[schedule["calls"][-1][0]][1], schedule["headcode"]))
        for sequence, (point, platform, arrival, departure, board, alight) in enumerate(schedule["calls"], 1):
            station, title, latitude, longitude = place[point]
            platform = (re.match(r"\d+", platform) or [platform])[0]      # 4A and 4B are ends of one platform; counted singly, a station looks too large
            stop = f"9100{point}{platform}"
            stops[f"910G{station}"] = (f"910G{station}", title, latitude, longitude, 1, "", "")
            stops[stop] = (stop, title, latitude, longitude, 0, f"910G{station}", platform)
            clock = [f"{time // 3600:02d}:{time // 60 % 60:02d}:{time % 60:02d}" for time in (arrival, departure)]
            rows["stop_times"].append((trip, *clock, stop, sequence, int(not board), int(not alight)))
    for (main_train, date), schedule in running.items():
        for first, other, point, category in partners[main_train, date]:
            if first == main_train:
                pair = (name_of[first, date], name_of[other, date]) if category == "VV" else (name_of[other, date], name_of[first, date])
                rows["transfers"].append((f"910G{place[point][0]}", f"910G{place[point][0]}", *pair, 4, ""))
    rows["stops"] = [stops[stop] for stop in sorted(stops)]
    fields = {"agency": "agency_id,agency_name,agency_url,agency_timezone", "routes": "route_id,agency_id,route_short_name,route_long_name,route_type",
              "calendar_dates": "service_id,date,exception_type", "trips": "route_id,service_id,trip_id,trip_headsign,trip_short_name",
              "stops": "stop_id,stop_name,stop_lat,stop_lon,location_type,parent_station,platform_code",
              "stop_times": "trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type",
              "transfers": "from_stop_id,to_stop_id,from_trip_id,to_trip_id,transfer_type,min_transfer_time"}
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
        for table, header in fields.items():
            text = io.StringIO()
            writer = csv.writer(text, lineterminator="\n")
            writer.writerow(header.split(",") + ["mode"] * (table == "transfers"))
            writer.writerows(row + ("",) * (table == "transfers") for row in (rows[table] if table in ("trips", "stop_times", "stops") else sorted(set(rows[table]))))
            archive.writestr(f"{table}.txt", text.getvalue())
    for reason in sorted({reason for reason, _ in count}):
        print(f"{reason}: " + ", ".join(f"{date:%Y%m%d} {count[reason, date]:,}" for date in dates))
    print(f"joins and divisions on the dates: {dict(link_count)}")
    if unknown:
        print(f"UNKNOWN categories, decide about them: {dict(unknown)}")
    if lost:
        print(f"{len(lost)} timing points without a position, {sum(lost.values()):,} calls left out: {lost.most_common(20)}")


if __name__ == "__main__":
    main(*sys.argv[1:5])
