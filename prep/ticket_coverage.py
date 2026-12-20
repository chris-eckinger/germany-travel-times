"""Which trips the Deutschlandticket (D-Ticket) covers: the rule, and the table of prep/README.md.

Usage: python3 -I prep/ticket_coverage.py <database_file>
Prints, over the trips of the four service days, the decision for every group of rail trips and for the
other kinds of vehicle. Needs the tables made by select_service_days.py.

The feed has no fares, so the rule goes by operator (agency_name) and train category (the letters that
route_short_name starts with). A trip is NOT covered when one of these holds:
  1. its operator runs long-distance services only (LONG_DISTANCE_OPERATORS);
  2. its train category is a long-distance one (LONG_DISTANCE_CATEGORIES), unless the operator is one
     whose trips are open to local tickets (LOCAL_TICKET_OPERATORS);
  3. its operator is a foreign state railway that names its long-distance lines by number only
     (REGIONAL_CATEGORIES_ONLY) and the category is not one of that railway's regional ones.
Everything else is covered, also ferries, cable cars, heritage railways and on-demand services.
"""
import sys

LONG_DISTANCE_OPERATORS = [
    "DB Fernverkehr AG", "Flixtrain", "Flixbus", "WESTbahn", "EUROSTAR", "European Sleeper", "BahnTouristikExpress",
    "AUTOZUG Sylt", "LEO Express", "PKP Intercity", "Trenitalia", "HZZP", "ZSSK", "MAV", "Dänische Staatsbahnen",
    "Nederlandse Spoorwegen",
]
LONG_DISTANCE_CATEGORIES = ["ICE", "IC", "EC", "ECE", "RJ", "RJX", "NJ", "EN", "TGD", "TGV", "THA", "FLX", "ES", "WS", "D"]
# sections of Intercity lines that carry local tickets are listed in the feed under operators of their own
LOCAL_TICKET_OPERATORS = ["DB Fernverkehr (Codesharing)", "800640 SÜWEX"]
REGIONAL_CATEGORIES_ONLY = {"SBB": ["S"], "SNCF": ["TER", "RS"]}


def quoted(values):
    return ", ".join("'" + value.replace("'", "''") + "'" for value in values)


CATEGORY = "regexp_extract(coalesce(r.route_short_name, ''), '^[A-Za-z]+')"
NOT_COVERED = (
    f"(a.agency_name IN ({quoted(LONG_DISTANCE_OPERATORS)})"
    f" OR (r.route_type = '2' AND {CATEGORY} IN ({quoted(LONG_DISTANCE_CATEGORIES)}) AND a.agency_name NOT IN ({quoted(LOCAL_TICKET_OPERATORS)}))"
    + "".join(f" OR (r.route_type = '2' AND a.agency_name = '{operator}' AND {CATEGORY} NOT IN ({quoted(categories)}))"
              for operator, categories in REGIONAL_CATEGORIES_ONLY.items()) + ")")
# One row per trip of the feed: trip_id, covered (BOOLEAN). Routes without an operator count as covered.
TRIP_COVERAGE = f"""SELECT t.trip_id, NOT coalesce({NOT_COVERED}, false) AS covered
                    FROM trips t JOIN routes r USING(route_id) LEFT JOIN agency a ON a.agency_id = r.agency_id"""

if __name__ == "__main__":
    import duckdb

    connection = duckdb.connect(sys.argv[1], read_only=True)
    chosen = f"""FROM service_day_trips s JOIN trips t USING(trip_id) JOIN routes r USING(route_id)
                 LEFT JOIN agency a ON a.agency_id = r.agency_id JOIN ({TRIP_COVERAGE}) c USING(trip_id)"""
    # operators with a six-character code in front of the name (the regional companies of DB) are shown without it
    operator = "regexp_replace(a.agency_name, '^[0-9][0-9A-Za-z]{5} ', '')"
    vehicle = {"0": "tram", "1": "underground", "2": "rail", "3": "bus", "4": "ferry", "6": "cable car", "7": "funicular"}

    print("Rail, by train category (trips of the four service days together):\n")
    print("| Category | Covered | Trips | Operators | Operators (up to four) |\n|---|---|---|---|---|")
    for row in connection.execute(
            f"""SELECT {CATEGORY}, c.covered, count(*), count(DISTINCT {operator}), list_slice(list_sort(list(DISTINCT {operator})), 1, 4)
                {chosen} WHERE r.route_type = '2' GROUP BY 1, 2 ORDER BY 2, 3 DESC""").fetchall():
        print(f"| {row[0] or '(a number only)'} | {'yes' if row[1] else 'no'} | {row[2]:,} | {row[3]} | {', '.join(row[4])} |")

    print("\nEvery group that is not covered, and every rail operator with a long-distance category that is covered:\n")
    print("| Operator | Vehicle | Categories | Covered | Trips |\n|---|---|---|---|---|")
    for row in connection.execute(
            f"""SELECT a.agency_name, r.route_type, list_sort(list(DISTINCT CASE WHEN {CATEGORY} = '' THEN r.route_short_name ELSE {CATEGORY} END)), c.covered, count(*)
                {chosen} WHERE NOT c.covered OR a.agency_name IN ({quoted(LOCAL_TICKET_OPERATORS)}) OR a.agency_name IN ({quoted(REGIONAL_CATEGORIES_ONLY)})
                GROUP BY 1, 2, 4 ORDER BY 4, 5 DESC""").fetchall():
        print(f"| {row[0]} | {vehicle[row[1]]} | {', '.join(row[2][:12])}{' …' if len(row[2]) > 12 else ''} | {'yes' if row[3] else 'no'} | {row[4]:,} |")

    print("\nAll rail operators (covered trips, not covered trips):\n")
    rows = connection.execute(
        f"""SELECT {operator}, count(*) FILTER (WHERE c.covered), count(*) FILTER (WHERE NOT c.covered)
            {chosen} WHERE r.route_type = '2' GROUP BY 1 ORDER BY count(*) DESC, 1""").fetchall()
    print("; ".join(f"{name} ({covered:,}, {uncovered:,})" for name, covered, uncovered in rows))

    print("\nBy kind of vehicle:\n")
    print("| Vehicle | Operators | Trips covered | Trips not covered |\n|---|---|---|---|")
    for row in connection.execute(
            f"""SELECT r.route_type, count(DISTINCT a.agency_name), count(*) FILTER (WHERE c.covered), count(*) FILTER (WHERE NOT c.covered)
                {chosen} GROUP BY 1 ORDER BY 1""").fetchall():
        print(f"| {vehicle[row[0]]} | {row[1]} | {row[2]:,} | {row[3]:,} |")
