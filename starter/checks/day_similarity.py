import sys, duckdb
con = duckdb.connect(sys.argv[1], read_only=True)
con.execute("PRAGMA threads=2")
week = ["20261214","20261215","20261216","20261217","20261218","20261219","20261220"]
names = dict(zip(week, ["Mon 14","Tue 15","Wed 16","Thu 17","Fri 18","Sat 19","Sun 20"]))
con.execute("CREATE TEMP TABLE day_trip AS SELECT a.date, t.trip_id FROM active a JOIN trips t USING(service_id) WHERE a.date IN (" + ",".join(f"'{d}'" for d in week) + ")")
tuesday = con.execute("SELECT count(*) FROM day_trip WHERE date='20261215'").fetchone()[0]
print("trips running on Tuesday 15 Dec:", tuesday)
for d in week:
    if d == "20261215": continue
    total, shared = con.execute(f"""SELECT (SELECT count(*) FROM day_trip WHERE date='{d}'),
        (SELECT count(*) FROM day_trip x JOIN day_trip y USING(trip_id) WHERE x.date='{d}' AND y.date='20261215')""").fetchone()
    print(f"{names[d]}: {total:>7} trips | identical to a Tuesday trip: {shared:>7} = {shared/total:6.1%} of that day's trips | Tuesday trips missing that day: {(tuesday-shared)/tuesday:6.1%}")
# school holidays: a later Tuesday inside the Christmas holidays, same comparison
con.execute("CREATE TEMP TABLE holiday AS SELECT t.trip_id FROM active a JOIN trips t USING(service_id) WHERE a.date='20270105'")
total, shared = con.execute("SELECT (SELECT count(*) FROM holiday), (SELECT count(*) FROM holiday h JOIN day_trip y USING(trip_id) WHERE y.date='20261215')").fetchone()
print(f"Tue 5 Jan (school holidays): {total} trips | identical to a 15 Dec trip: {shared/total:.1%} | 15 Dec trips missing: {(tuesday-shared)/tuesday:.1%}")
