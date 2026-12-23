"""Small invented cases for prep/line_days.py:  python3 -I checks/line_days_test.py"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from line_days import calls_of, choose, twins

trip = lambda name, *calls: [(name, station, time, time) for station, time in calls]
day = lambda *trips: calls_of([row for one in trips for row in one])


def run(what, own, other, elsewhere=None):
    return choose("test", what, own, lambda date: other[date], elsewhere or {})[:2]


def fails(*arguments):
    try:
        run(*arguments)
    except AssertionError:
        return True
    return False


ferry = day(trip("a", ("port", 100), ("island", 130)))
assert run("d", {}, {"d": ferry}) == (set(), {"a"}), "no trip on our day: all of the date"
# the line serves another island on our day: that one keeps its trip
ours, theirs = day(trip("x", ("port", 100), ("west", 150))), day(trip("y", ("port", 200), ("east", 260)), trip("z", ("port", 300), ("west", 350)))
assert run("d", ours, {"d": theirs}) == (set(), {"y"}), "only the trip that calls at the cut-off place"
# the same tour with a call more replaces ours, under another trip id
longer = day(trip("n", ("port", 100), ("west", 150), ("east", 190)))
assert run("d", ours, {"d": longer}) == ({"x"}, {"n"}), "same tour: replaced"
# the same tour, but ours alone calls at a further station: both stay
ours_further = day(trip("x", ("port", 100), ("west", 150), ("north", 170)))
assert run("d", ours_further, {"d": longer}) == (set(), {"n"}), "the last trip of a station stays"
assert run("d", ours_further, {"d": longer}, {"north": 1, "port": 1, "west": 1}) == (set(), {"n"}), "also if another line serves it: it would run less often there"
# other times at a shared station: another tour
assert run("d", ours, {"d": day(trip("n", ("port", 100), ("west", 155), ("east", 190)))}) == (set(), {"n"})
# the place has other service of its own, so its stops must be named
assert fails("d", ours, {"d": theirs}, {"east": 3}), "no station to be found"
assert run({"date": "d", "stops": ["east"]}, ours, {"d": theirs}, {"east": 3}) == (set(), {"y"})
assert fails({"date": "d", "stops": ["south"]}, ours, {"d": theirs}), "no trip calls there"
assert fails("d", {}, {"d": {}}), "no trip on the date"
# two dates, one after the other
assert run(["d", {"date": "e", "stops": ["east"]}], {}, {"d": ours, "e": theirs}) == (set(), {"x", "y"})
# the same trip runs on both days
assert run("d", ours, {"d": {**ours, **theirs}}) == (set(), {"y"})
# one line under two route_ids: named, if three stations agree
assert len(twins("test", longer, day(trip("o", ("port", 100), ("west", 150), ("east", 190), ("north", 200))))) == 1
assert not twins("test", longer, ours), "two stations only"
assert not twins("test", longer, day(trip("o", ("port", 100), ("west", 150), ("east", 195)))), "another time"
print("OK")
