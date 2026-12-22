"""Turn one timetable file of Italy's national access point (NeTEx, Italian profile, level 1, .xml.gz) into plain GTFS tables.

Usage: python3 -I prep/netex_to_gtfs.py <file.xml.gz> <output_folder>

Written: agency.txt, stops.txt, routes.txt, trips.txt, stop_times.txt, calendar_dates.txt (every single day a service runs)
and netex-report.json (counts, and everything that was skipped or repaired). Times are the published ones. Two repairs:
a time more than 12 hours before the one before it is taken as the next day (some files forget the day offset), and a trip
whose times still run backwards is left out and counted. The file is read as a stream and is never executed or resolved
beyond itself (no entities, no network).
"""
import collections
import csv
import datetime
import gzip
import json
import os
import re
import sys

from lxml import etree

NAMESPACE = "{http://www.netex.org.uk/netex}"
ROUTE_TYPES = {"bus": 3, "coach": 3, "trolleyBus": 3, "rail": 2, "tram": 0, "metro": 1, "water": 4, "ferry": 4, "funicular": 7, "cableway": 6, "air": 1100}
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
DAY_GROUPS = {"Weekdays": range(5), "Weekend": range(5, 7), "Everyday": range(7), **{name: (number,) for number, name in enumerate(WEEKDAYS)}}


def text(element, name):
    found = element.find(NAMESPACE + name)
    return (found.text or "").strip() if found is not None else ""


def reference(element, name):
    found = element.find(f".//{NAMESPACE}{name}")
    return found.get("ref") if found is not None else ""


def place(element):
    location = element.find(f"{NAMESPACE}Location")
    if location is None:
        location = element.find(f"{NAMESPACE}Centroid/{NAMESPACE}Location")
    try:
        latitude, longitude = float(text(location, "Latitude")), float(text(location, "Longitude"))
    except (TypeError, ValueError, AttributeError):
        return None
    return (latitude, longitude) if latitude and longitude else None


def clock(value, offset):
    hours, minutes, seconds = value[:8].split(":")
    return int(hours) * 3600 + int(minutes) * 60 + int(seconds) + 86400 * int(offset or 0)


def turns(calls):
    """How often the times of a trip go back."""
    times = [departure if arrival is None else arrival for _, arrival, departure in calls if (arrival, departure) != (None, None)]
    return sum(later < earlier for earlier, later in zip(times, times[1:]))


def day(value):
    return datetime.date.fromisoformat(value[:10])


def main(source, output):
    os.makedirs(output, exist_ok=True)
    operators, lines, points, quays, quay_place, place_quays, places, assignments = {}, {}, {}, {}, {}, collections.Counter(), {}, {}
    day_types, periods, day_assignments, patterns, trips = {}, {}, [], {}, []
    counts = collections.Counter()
    point_of, order_of = {}, {}
    stop_times = open(f"{output}/stop_times.txt", "w", newline="", encoding="utf-8")
    writer = csv.writer(stop_times)
    writer.writerow(["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"])
    waiting = []                                       # journeys read before their pattern
    form = lambda seconds: f"{seconds // 3600:02d}:{seconds // 60 % 60:02d}:{seconds % 60:02d}"

    def write_journey(journey):
        identifier, pattern, line, operator, mode, days, calls, number = journey
        ordered = sorted(calls, key=lambda call: order_of.get(call[0], 0))
        if ordered != calls and turns(ordered) <= turns(calls):          # Italo lists its stops 1, 10, 11, 2, ...
            calls = ordered
            counts["trips whose calls were not in order"] += 1
        rows, earlier = [], None
        for position, (call, arrival, departure) in enumerate(calls):
            known = point_of.get(call)
            if known is None:
                counts["calls without a stop, left out"] += 1
                continue
            arrival = departure if arrival is None else arrival
            departure = arrival if departure is None else departure
            if arrival is None:
                counts["calls without a time, left out"] += 1
                continue
            if earlier is not None:
                while arrival < earlier - 43200:
                    arrival += 86400
                    counts["times moved to the next day"] += 1
                while departure < arrival - 43200:
                    departure += 86400
                if arrival < earlier or departure < arrival:
                    counts["trips whose times run backwards, left out"] += 1
                    return
            earlier = departure
            rows.append([identifier, form(arrival), form(departure), known[0], position, 0 if known[1] else 1, 0 if known[2] else 1])
        if len(rows) < 2:
            counts["trips with fewer than two calls, left out"] += 1
            return
        writer.writerows(rows)
        trips.append((identifier, line or patterns.get(pattern, ""), operator, mode, days, number))

    def handle(element):
        name, identifier = element.tag.removeprefix(NAMESPACE), element.get("id")
        if name == "Operator":
            operators[identifier] = text(element, "Name") or text(element, "LegalName") or text(element, "ShortName") or identifier
        elif name == "Line":
            lines[identifier] = (text(element, "PublicCode") or text(element, "ShortName") or text(element, "Name"), text(element, "Name"), text(element, "TransportMode"), reference(element, "OperatorRef"))
        elif name == "ScheduledStopPoint":
            points[identifier] = (text(element, "Name") or text(element, "ShortName"), place(element))
        elif name == "Quay":
            quays[identifier] = (text(element, "Name"), place(element))
        elif name == "StopPlace":
            places[identifier] = (text(element, "Name"), place(element))
            for quay in element.iterfind(f".//{NAMESPACE}Quay"):
                quay_place[quay.get("id")] = identifier
                place_quays[identifier] += 1
        elif name == "PassengerStopAssignment":
            assignments[reference(element, "ScheduledStopPointRef")] = (reference(element, "StopPlaceRef"), reference(element, "QuayRef"))
        elif name == "DayType":
            chosen = set()
            for part in re.split(r"[\s,]+", " ".join(found.text or "" for found in element.iter(NAMESPACE + "DaysOfWeek"))):
                chosen.update(DAY_GROUPS.get(part, ()))
            day_types[identifier] = chosen
        elif name in ("OperatingPeriod", "UicOperatingPeriod"):
            start, end = text(element, "FromDate"), text(element, "ToDate")
            if start and end:
                periods[identifier] = (day(start), day(end), text(element, "ValidDayBits"))
        elif name == "DayTypeAssignment":
            period = reference(element, "UicOperatingPeriodRef") or reference(element, "OperatingPeriodRef")
            day_assignments.append((reference(element, "DayTypeRef"), period, text(element, "Date") or text(element, "OperatingDate"), text(element, "isAvailable").lower() != "false"))
        elif name in ("ServiceJourneyPattern", "JourneyPattern"):
            patterns[identifier] = reference(element, "LineRef")
            for place_in_file, point in enumerate(element.iter(NAMESPACE + "StopPointInJourneyPattern")):
                order_of[point.get("id")] = int(point.get("order") or place_in_file)
                point_of[point.get("id")] = (reference(point, "ScheduledStopPointRef"), text(point, "ForBoarding").lower() != "false", text(point, "ForAlighting").lower() != "false")
        elif name in ("ServiceJourney", "TemplateServiceJourney"):
            if name != "ServiceJourney" or element.find(f".//{NAMESPACE}ScheduledHeadwayInterval") is not None:
                counts[f"{name} with a frequency"] += 1
            calls = []
            for call in element.iter(NAMESPACE + "TimetabledPassingTime"):
                arrival, departure = text(call, "ArrivalTime"), text(call, "DepartureTime")
                calls.append((reference(call, "StopPointInJourneyPatternRef"), clock(arrival, text(call, "ArrivalDayOffset")) if arrival else None,
                              clock(departure, text(call, "DepartureDayOffset")) if departure else None))
            pattern = reference(element, "ServiceJourneyPatternRef") or reference(element, "JourneyPatternRef")
            journey = (identifier, pattern, reference(element, "LineRef"), reference(element, "OperatorRef"), text(element, "TransportMode"),
                       [found.get("ref") for found in element.iter(NAMESPACE + "DayTypeRef")], calls, text(element, "Name"))
            counts["journeys"] += 1
            write_journey(journey) if pattern in patterns else waiting.append(journey)
        elif name in ("HeadwayJourneyGroup", "RhythmicalJourneyGroup"):
            counts[name] += 1

    top = {"Operator", "Line", "ScheduledStopPoint", "StopPlace", "PassengerStopAssignment", "DayType", "OperatingPeriod", "UicOperatingPeriod", "DayTypeAssignment",
           "ServiceJourneyPattern", "JourneyPattern", "ServiceJourney", "TemplateServiceJourney", "HeadwayJourneyGroup", "RhythmicalJourneyGroup"}
    big = {NAMESPACE + name for name in ("StopPlace", "ServiceJourneyPattern", "JourneyPattern", "ServiceJourney", "TemplateServiceJourney", "ServiceLink")}
    with gzip.open(source) as handle_in:
        for _, element in etree.iterparse(handle_in, events=("end",), tag=[NAMESPACE + name for name in top | {"Quay", "ServiceLink"}], huge_tree=True, resolve_entities=False, no_network=True, recover=True):
            handle(element)
            if element.tag in big:
                element.clear()
                while element.getprevious() is not None:
                    del element.getparent()[0]
    for journey in waiting:
        write_journey(journey)
    stop_times.close()

    dates = collections.defaultdict(set)
    removed = collections.defaultdict(set)
    for day_type, period, date, available in day_assignments:
        chosen = set()
        if period in periods:
            start, end, bits = periods[period]
            if (end - start).days > 1500:
                counts["periods longer than four years, cut to 2026 and 2027"] += 1
            late = int(bool(bits) and len(bits) == (end - start).days)          # one bit short: the bits begin a day after the period (Friuli)
            counts["periods whose bits begin a day late"] += late
            for number in range(-late, (end - start).days + 1 - late):
                current = start + datetime.timedelta(number + late)
                if current.year < 2026 or current.year > 2027:
                    continue
                if (0 <= number < len(bits) and bits[number] == "1") if bits else (not day_types.get(day_type) or current.weekday() in day_types[day_type]):
                    chosen.add(current)
        elif date:
            chosen.add(day(date))
        (dates if available else removed)[day_type] |= chosen
    services, rows = {}, []
    for identifier, line, operator, mode, days, number in trips:
        key = tuple(sorted(days))
        services.setdefault(key, f"s{len(services)}")
        rows.append([f"{line}|{mode}|{operator}", services[key], identifier, number if (lines.get(line, ("",) * 4)[2] or mode) == "rail" else ""])
    with open(f"{output}/calendar_dates.txt", "w", newline="") as handle_out:
        table = csv.writer(handle_out)
        table.writerow(["service_id", "date", "exception_type"])
        for key, service in services.items():
            for current in sorted(set().union(*(dates[one] - removed[one] for one in key))):
                table.writerow([service, current.strftime("%Y%m%d"), 1])
    with open(f"{output}/trips.txt", "w", newline="", encoding="utf-8") as handle_out:
        table = csv.writer(handle_out)
        table.writerow(["route_id", "service_id", "trip_id", "trip_short_name"])
        table.writerows(rows)
    with open(f"{output}/routes.txt", "w", newline="", encoding="utf-8") as handle_out:
        table = csv.writer(handle_out)
        table.writerow(["route_id", "agency_id", "route_short_name", "route_long_name", "route_type"])
        for route in sorted({row[0] for row in rows}):
            line, mode, operator = route.rsplit("|", 2)
            short, long, line_mode, line_operator = lines.get(line, ("", "", "", ""))
            kind = ROUTE_TYPES.get(line_mode or mode)
            if kind is None:
                counts[f"route with transport mode '{line_mode or mode}', taken as bus"] += 1
            table.writerow([route, operator or line_operator, short, long, 3 if kind is None else kind])
    with open(f"{output}/agency.txt", "w", newline="", encoding="utf-8") as handle_out:
        table = csv.writer(handle_out)
        table.writerow(["agency_id", "agency_name", "agency_url", "agency_timezone"])
        table.writerows([key, name, "", "Europe/Rome"] for key, name in operators.items())
    with open(f"{output}/stops.txt", "w", newline="", encoding="utf-8") as handle_out:
        table = csv.writer(handle_out)
        table.writerow(["stop_id", "stop_name", "stop_lat", "stop_lon", "parent_station"])
        parents = set()
        for identifier, (name, position) in points.items():
            station, quay = assignments.get(identifier, ("", ""))
            station = station or quay_place.get(quay, "")
            position = position or quays.get(quay, ("", None))[1] or places.get(station, ("", None))[1]
            if position is None:
                counts["stops without a position, left out"] += 1
                continue
            parent = station if place_quays[station] > 1 and places.get(station, ("", None))[1] else ""
            if parent:
                parents.add(parent)
            table.writerow([identifier, name or quays.get(quay, ("",))[0], *position, parent])
        for identifier in sorted(parents):
            table.writerow([identifier, places[identifier][0], *places[identifier][1], ""])
    counts["trips"] = len(trips)
    json.dump(counts, open(f"{output}/netex-report.json", "w"), indent=1)
    print(os.path.basename(output), dict(counts))


main(*sys.argv[1:3])
