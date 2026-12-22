"""Turns one of the small NeTEx files of Bulgaria's national access point into a GTFS file for merge_feeds.py.

Usage: python3 -I prep/netex_to_gtfs.py <netex .xml or .zip> <output .zip>

The files come from the portal's own form and all look alike: journeys with a time at every stop, stop points with positions,
and kinds of day whose real meaning stands only in their name ("WORKDAYS", "SVC-1111011"): the week given beside it is always
"every day". A name that is not known here stops the program. Public holidays are not marked.
"""
import csv
import io
import re
import sys
import zipfile

from lxml import etree

SPACE = "{http://www.netex.org.uk/netex}"
WEEKS = {"WEEKDAYS": "1111100", "WORKDAYS": "1111100", "WORK DAYS": "1111100", "WORKING DAYS": "1111100", "WEEKEND": "0000011",
         "NON-WORKING DAYS": "0000011", "EVERYDAY": "1111111", "EVERY DAY": "1111111"}
source, output = sys.argv[1:3]
content = open(source, "rb").read()
if content[:2] == b"PK":
    archive = zipfile.ZipFile(io.BytesIO(content))
    names = [name for name in archive.namelist() if name.endswith(".xml")]
    assert len(names) == 1, names
    content = archive.read(names[0])
root = etree.fromstring(content, etree.XMLParser(resolve_entities=False, no_network=True, huge_tree=True))


def all_of(name):
    return root.iter(SPACE + name)


def text(element, *path):
    return (element.findtext("/".join(SPACE + step for step in path)) or "").strip()


def reference(element, name):
    return element.find(f".//{SPACE}{name}").get("ref")


stops = {point.get("id"): (text(point, "Name"), text(point, "Location", "Latitude"), text(point, "Location", "Longitude")) for point in all_of("ScheduledStopPoint")}
lines = {line.get("id"): (text(line, "PublicCode") or text(line, "ShortName"), text(line, "Name")) for line in all_of("Line")}
line_of_route = {route.get("id"): reference(route, "LineRef") for route in all_of("Route")}
operator = next(text(entry, "Name") for entry in all_of("Operator"))
points, line_of_pattern = {}, {}
for pattern in all_of("ServiceJourneyPattern"):
    line_of_pattern[pattern.get("id")] = line_of_route[reference(pattern, "RouteRef")]
    for point in pattern.iter(SPACE + "StopPointInJourneyPattern"):
        points[point.get("id")] = (reference(point, "ScheduledStopPointRef"), "0" if text(point, "ForBoarding") != "false" else "1", "0" if text(point, "ForAlighting") != "false" else "1")
periods = [(text(period, "FromDate")[:10].replace("-", ""), text(period, "ToDate")[:10].replace("-", "")) for period in all_of("UicOperatingPeriod")]
first, last = min(period[0] for period in periods), max(period[1] for period in periods)
trips, times, weeks = [], [], {}
for journey in all_of("ServiceJourney"):
    pattern = reference(journey, "ServiceJourneyPatternRef")
    for day in {entry.get("ref") for entry in journey.iter(SPACE + "DayTypeRef")}:
        name = day.split("day_type_")[-1].rstrip(":").strip()
        found = re.fullmatch("SVC-([01]{7})", name)
        weeks[name] = found.group(1) if found else WEEKS[name]
        trip = f"{journey.get('id')}/{name}"
        trips.append((line_of_pattern[pattern], name, trip))
        for number, passing in enumerate(journey.iter(SPACE + "TimetabledPassingTime")):
            stop, board, alight = points[reference(passing, "StopPointInJourneyPatternRef")]
            times.append((trip, text(passing, "ArrivalTime"), text(passing, "DepartureTime"), stop, number, board, alight))
tables = {
    "agency.txt": [("agency_id", "agency_name", "agency_url", "agency_timezone"), ("1", operator, "", "Europe/Sofia")],
    "stops.txt": [("stop_id", "stop_name", "stop_lat", "stop_lon")] + [(stop, *facts) for stop, facts in stops.items()],
    "routes.txt": [("route_id", "agency_id", "route_short_name", "route_long_name", "route_type")] + [(line, "1", *names, "3") for line, names in lines.items()],
    "trips.txt": [("route_id", "service_id", "trip_id")] + trips,
    "calendar.txt": [("service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "start_date", "end_date")] + [(name, *week, first, last) for name, week in weeks.items()],
    "stop_times.txt": [("trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type")] + times}
with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
    for name, rows in tables.items():
        page = io.StringIO()
        csv.writer(page).writerows(rows)
        archive.writestr(name, page.getvalue())
print(f"{output}: {operator}, {len(trips)} trips, {len(stops)} stops, valid {first} to {last}, days {weeks}")
