"""Tests read_network_rail.py with a tiny schedule that is made up here, trains, stations and all.

  python3 -I countries/british-isles/test_network_rail.py
"""
import csv
import io
import os
import sys
import tempfile
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import read_network_rail as program

THURSDAY, SUNDAY = "20270107", "20270103"


def fields(*pairs):
    """An 80-column record from (first column counted from 0, text)."""
    line = [" "] * 80
    for column, text in pairs:
        line[column:column + len(text)] = text
    assert len(line) == 80
    return "".join(line)


def train(uid, calls, stp="P", start="261213", end="270515", days="1111110", status="P", category="OO", operator="ZY"):
    lines = [fields((0, "BSN" + uid + start + end + days), (29, status + category + "1A00"), (79, stp))]
    if stp != "C":
        lines.append(fields((0, "BX"), (11, operator + "Y")))
    for number, (point, working, given, platform, activity) in enumerate(calls):
        if number == 0:
            lines.append(fields((0, "LO"), (2, point), (10, working[0]), (15, given[0]), (19, platform), (29, activity)))
        elif number == len(calls) - 1:
            lines.append(fields((0, "LT"), (2, point), (10, working[0]), (15, given[0]), (19, platform), (25, activity)))
        elif len(working) == 1:
            lines.append(fields((0, "LI"), (2, point), (20, working[0]), (25, "00000000")))
        else:
            lines.append(fields((0, "LI"), (2, point), (10, working[0]), (15, working[1]), (25, given[0] + given[1]), (33, platform), (42, activity)))
    return lines


def link(main, other, category, point, stp="P", day="S", use="P"):
    return [fields((0, "AAN" + main + other + "2612132705151111110" + category + day + point), (46, "T" + use), (79, stp))]


plain = [("AAA", ("1000",), ("1000",), "1", "TB"), ("BBB", ("1009H", "1011"), ("1010", "1011"), "2A", "T"), ("CCC", ("1020",), ("1021",), "", "TF")]
short = [("AAA", ("1030",), ("1030",), "1", "TB"), ("CCC", ("1050",), ("1050",), "", "TF")]
records = [fields((0, "HDTPS.TEST"), (22, "2212262000"), (46, "FA"), (48, "221226221227"))]
records += [fields((0, "TI" + point), (18, point + " MADE UP"), (53, code)) for point, code in (("AAA", "AAA"), ("BBB", "BBB"), ("CCC", "CCC"), ("CCCLOW", "CCC"), ("YARD", ""))]
records += link("T00005", "T00006", "VV", "BBB") + link("T00005", "T00007", "JJ", "BBB") + link("T00005", "T00007", "JJ", "BBB", stp="C") + link("T00001", "T00002", "NP", "CCC")
records += train("T00001", plain)                                                            # permanent
records += train("T00002", plain) + train("T00002", short, "O", "270107", "270107", "0001000")   # changed on Thursday
records += train("T00003", plain) + train("T00003", [], "C", "270107", "270107", "0001000")      # cancelled on Thursday
records += train("T00004", [("AAA", ("2350",), ("2350",), "", "TB"), ("YARD", ("2358",), None, "", ""),                                     # over midnight
                            ("BBB", ("0001", "0002H"), ("0001", "0002"), "", "D"), ("CCC", ("0010",), ("0011",), "", "TF")], days="0001000")
records += train("T00005", [("AAA", ("1200",), ("1200",), "", "TB"), ("BBB", ("1210", "1215"), ("1210", "1215"), "", "T -D"), ("CCC", ("1230",), ("1230",), "", "TF")])
records += train("T00006", [("BBB", ("1218",), ("1218",), "", "TB"), ("AAA", ("1230",), ("1230",), "", "TF")])
records += train("T00007", [("AAA", ("1100",), ("1100",), "", "TB"), ("BBB", ("1110",), ("1110",), "", "TF")])
records += train("T00008", plain, category="EE") + train("T00009", plain, status="F", category="H2") + train("T00010"[:6], plain, operator="LT")
records += train("T00011", [("AAA", ("1300",), ("1300",), "", "TB"), ("BBB", ("1310", "1311"), ("0000", "0000"), "", "T"),                  # call not public
                            ("CCCLOW", ("1320", "1321"), ("1320", "1321"), "", "U"), ("AAA", ("1340",), ("1340",), "", "TF")], "N", "270103", "270103", "0000001", "5", "BR")
records += train("T00012", [("HOEKVHL", ("2200",), ("2200",), "", "TB"), ("CCC", ("0600",), ("0600",), "", "TF")], status="S", category="  ")   # abroad, one hour ahead
records += train("T00013", plain, status="S", category="  ")                                 # a ship the bus file has
records += [fields((0, "ZZ"))]
naptan = """ATCOCode,CommonName,StopType,Easting,Northing,Latitude,Longitude,Status
9100AAA,Alpha Rail Station,RLY,,,51.0,-1.0,active
9100BBB,Beta,RLY,651409.903,313177.270,,,active
9100CCC,Gamma Railway Station,RLY,,,53.0,-1.0,active
"""

with tempfile.TemporaryDirectory() as folder:
    files = [f"{folder}/{name}" for name in ("test.cif", "naptan.csv", "out.zip")]
    open(files[0], "w").write("\n".join(records) + "\n")
    open(files[1], "w").write(naptan)
    program.main(*files, f"{THURSDAY},{SUNDAY}")
    with zipfile.ZipFile(files[2]) as archive:
        table = {name[:-4]: list(csv.DictReader(io.StringIO(archive.read(name).decode()))) for name in archive.namelist()}
    for wrong in (records[:-1], [records[0][:46] + "U" + records[0][47:]] + records[1:]):       # cut off; an update
        open(files[0], "w").write("\n".join(wrong) + "\n")
        try:
            program.main(*files, THURSDAY)
        except (SystemExit, AssertionError):
            continue
        raise SystemExit("a wrong file was accepted")

days = {trip["trip_id"][:6]: trip["service_id"] for trip in table["trips"]}
calls = {}
for row in table["stop_times"]:
    calls.setdefault(row["trip_id"][:6] + row["trip_id"][-1], []).append((row["stop_id"], row["arrival_time"][:5], row["departure_time"][:5], row["pickup_type"] + row["drop_off_type"]))
expected_plain = [("9100AAA1", "10:00", "10:00", "01"), ("9100BBB2A", "10:10", "10:11", "00"), ("9100CCC", "10:21", "10:21", "10")]
assert days == {"T00001": THURSDAY, "T00002": THURSDAY, "T00004": THURSDAY, "T00005": THURSDAY, "T00006": THURSDAY, "T00007": THURSDAY, "T00012": THURSDAY, "T00011": SUNDAY}, days
assert calls["T00001P"] == expected_plain, calls["T00001P"]
assert calls["T00002O"] == [("9100AAA1", "10:30", "10:30", "01"), ("9100CCC", "10:50", "10:50", "10")] and "T00002P" not in calls
assert calls["T00004P"] == [("9100AAA", "23:50", "23:50", "01"), ("9100BBB", "24:01", "24:02", "10"), ("9100CCC", "24:11", "24:11", "10")], calls["T00004P"]
assert calls["T00011N"] == [("9100AAA", "13:00", "13:00", "01"), ("9100CCCLOW", "13:20", "13:21", "01"), ("9100AAA", "13:40", "13:40", "10")], calls["T00011N"]
assert calls["T00012P"] == [("9100HOEKVHL", "21:00", "21:00", "01"), ("9100CCC", "30:00", "30:00", "10")], calls["T00012P"]
assert [(row["from_trip_id"][:6], row["to_trip_id"][:6], row["from_stop_id"]) for row in table["transfers"]] == [("T00005", "T00006", "910GBBB")], table["transfers"]
stops = {row["stop_id"]: row for row in table["stops"]}
assert stops["9100CCCLOW"]["parent_station"] == "910GCCC" and stops["910GCCC"]["stop_name"] == "Gamma"
assert stops["9100BBB2A"]["platform_code"] == "2A"
assert abs(float(stops["910GBBB"]["stop_lat"]) - 52.65798) < 1e-4 and abs(float(stops["910GBBB"]["stop_lon"]) - 1.71605) < 1e-4, stops["910GBBB"]    # worked example of the Ordnance Survey guide
assert {row["route_type"] for row in table["routes"]} == {"2", "714", "1000"}
print("all tests passed")
