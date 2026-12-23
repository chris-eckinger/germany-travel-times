"""Joins all countries again in one run, after new days, walks or rules. Steps that do not need each other run side by side; what is done and unchanged is skipped.

  python3 -I rebuild_all.py <data folder> <delivered folder> [--only country,country] [--steps days,links,walks,again,rewalk,ticket,groups] [--memory 11] [--threads 3] [--list]

<delivered folder>/<country>/ holds what a country's own session finished: built/ (stations, the four days, change times, trip facts), and when its walks are
new: tiles/, border-strip.bin, land.geojson or land.geojson.gz. A country without a folder there is taken as it lies in the data folder.

  days     check-in of long ferries (prep/ship_check_in.py, countries/ship-check-in.json) put into a copy    per country
           of the delivery, which has its repairs already; then unpacks it (prep/unpack_built.py;
           walking/unpack_country.py when it brings walks). The delivery itself is not changed
           and reports areas where a timetable is missing on some days or lies there twice (checks/legs_by_day.py); it stops nothing
  links    pairs stations and trips with every country before it (build_country.sh <country> joining)      per country, after the days of both
  walks    what crosses its borders, and its own walks where they are not delivered (... walking)          per country, after its links and the walks of the countries before it
  again    the pairing a second time, now that the links with third countries are there: a coach stop    per country with two neighbours or more, after all walks
           beside a station of a third country stays apart from it (kept_apart_there in link_countries.py)
  rewalk   the step walks once more where that changed which stations are one                             per country, after its second pairing
  ticket   walks to stations with the Deutschlandticket (... ticket)                                       per country, after its walks
  groups   trains through three countries and more (prep/link_groups.py)                                   once, after all links

Every step writes <data folder>/<country>/work/log-<step>.txt and a mark with the content of its inputs: running the command again repeats only what failed or
changed. --list shows the plan with memory and state and starts nothing. A failed step stops only what depends on it. Exit code 1 if anything is missing.
Afterwards: read the reports of the links, checks/countries_lost.py for every pair, package, checks/countries_changes.mjs and last
python3 -I checks/countries_near_stops.py <site folder>: no stops beside each other in two joined countries without a walk.
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import threading

arguments = argparse.ArgumentParser()
arguments.add_argument("data"), arguments.add_argument("delivered")         # build_country.sh knows only the name data/, so the first is "data", a folder or a link
arguments.add_argument("--only"), arguments.add_argument("--steps", default="days,links,walks,again,rewalk,ticket,groups")
arguments.add_argument("--memory", type=float, default=11), arguments.add_argument("--threads", default="3")
arguments.add_argument("--list", action="store_true")
options = arguments.parse_args()
settings = json.load(open("countries.json"))["neighbours"]
have = lambda key: os.path.exists(f"{options.data}/{key}/built/stations.bin") or os.path.exists(f"{options.delivered}/{key}/built/stations.bin")
countries = [key for key in settings if have(key)]
chosen = set(options.only.split(",")) if options.only else set(countries)
assert chosen <= set(countries), f"not there: {chosen - set(countries)}"
ships = json.load(open("countries/ship-check-in.json", encoding="utf-8"))
partners = {key: [other for other in ["germany"] + countries[:countries.index(key)] if other in settings[key].get("links", ["germany"])] for key in countries}


def tile_count(key):
    for folder in (f"{options.delivered}/{key}/tiles", f"{options.data}/{key}/tiles", f"country-data/{key}/tiles"):
        if os.path.exists(f"{folder}/tiles.json"):
            counts = json.load(open(f"{folder}/tiles.json"))["counts"]
            return counts["coarse"] + counts["fine"]
    return 0


# Memory in GB, on the safe side: measured 8.9 for Germany's 3.8 million tiles, and joint graphs with Germany take about 4 whatever the neighbour.
def memory(step, key):
    if step in ("walks", "rewalk"):
        return round((4 if "germany" in partners[key] else 1.5) + tile_count(key) / 1e6 * 2, 1)
    return {"days": 1.5, "links": 3, "again": 3, "ticket": 4, "groups": 3}[step]


class Step:
    def __init__(self, name, key, command, needs, inputs):
        self.name, self.key, self.command, self.needs, self.inputs = name, key, command, needs, inputs
        self.memory, self.state, self.folder = memory(name, key), "waiting", f"{options.data}/{key}/work"
        self.mark = f"{self.folder}/done-{'walks' if name == 'rewalk' else name}.txt"          # rewalk is the same work: nothing to do if walks has seen these inputs

    def fingerprint(self):
        found = hashlib.sha256(json.dumps([self.command, settings.get(self.key)]).encode())
        for path in self.inputs:
            for folder, _, files in sorted(os.walk(path)) if os.path.isdir(path) else [(os.path.dirname(path), [], [os.path.basename(path)])]:
                for file in sorted(files):
                    if os.path.exists(f"{folder}/{file}"):
                        found.update(file.encode() + hashlib.sha256(open(f"{folder}/{file}", "rb").read()).digest())
        return found.hexdigest()

    def is_done(self):
        return os.path.exists(self.mark) and open(self.mark).read() == self.fingerprint()

    def run(self):
        os.makedirs(self.folder, exist_ok=True)
        if os.path.exists(self.mark):
            os.remove(self.mark)
        with open(f"{self.folder}/log-{self.name}.txt", "w") as log:
            good = all(subprocess.run(part, stdout=log, stderr=subprocess.STDOUT, env={**os.environ, "THREADS": options.threads}).returncode == 0 for part in self.command)
        if good:
            open(self.mark, "w").write(self.fingerprint())
        return good


built = lambda key: "data/built/native" if key == "germany" else f"{options.data}/{key}/built"
days_of = lambda key: [f"{built(key)}/stations.bin"] + [f"{built(key)}/service-day-{kind}.bin" for kind in ("weekday", "friday", "saturday", "sunday")]
steps, wanted = {}, options.steps.split(",")
for key in countries:
    delivery, work = f"{options.delivered}/{key}", f"{options.data}/{key}/work"
    if os.path.exists(f"{delivery}/built/trip-facts-weekday.tsv.gz"):              # without trip facts it cannot be joined, and is taken as it lies in country-data/
        shipped, parts, rules = f"{delivery}/built", [], []
        if key in ships and not os.path.exists(f"{delivery}/built/ship-check-in.json"):                # with that file the check-in is in the delivery already
            shipped, rules = f"{work}/built-with-check-in", ["countries/ship-check-in.json", "prep/ship_check_in.py"]
            parts = [["python3", "-I", "prep/ship_check_in.py", key, f"{delivery}/built", shipped]]
        parts += [["python3", "-I", "prep/unpack_built.py", shipped, built(key)]]
        if os.path.isdir(f"{delivery}/tiles"):
            parts += [["cp", "-rT", f"{delivery}/tiles", f"{options.data}/{key}/tiles"]]
        if os.path.exists(f"{delivery}/border-strip.bin"):                         # its own walks stay; otherwise the whole path network has to lie in work/walk_graph
            parts += [["python3", "-I", "walking/unpack_country.py", delivery, work]]
        steps["days", key] = Step("days", key, parts, [], [delivery] + rules)
    elif key in ships and not os.path.exists(f"{built(key)}/ship-check-in.json"):
        print(f"WARNING: {key} has long ferries, but no trip facts in {delivery}/built: nobody has to check in there", flush=True)
    if partners[key]:
        steps["links", key] = Step("links", key, [["./build_country.sh", key, "joining"]], [("days", other) for other in [key] + partners[key]], [path for other in [key] + partners[key] for path in days_of(other)])
        if len(partners[key]) > 1:
            steps["again", key] = Step("again", key, [["./build_country.sh", key, "joining"]], [(name, other) for name in ("links", "walks") for other in countries if partners[other]] + [("again", other) for other in partners[key]],
                                       [path for other in [key] + partners[key] for path in days_of(other)] + [f"{options.data}/{one}/link-{other}/link-{name}.bin" for one in [key] + partners[key] if one != "germany"
                                        for other in partners[one] if one != key for name in ("stations", "footpaths")])
        steps["walks", key] = Step("walks", key, [["./build_country.sh", key, "walking"]], [("links", key), ("days", key)] + [("walks", other) for other in partners[key]],
                                   [f"{options.data}/{key}/link-{other}/link-stations.bin" for other in partners[key]] + [f"{work}/tiles/tiles.bin", f"{work}/walk_graph/nodes.bin"])
        walks = steps["walks", key]
        steps["rewalk", key] = Step("rewalk", key, walks.command, [("again", key), ("walks", key)] + [("rewalk", other) for other in partners[key]], walks.inputs)
        if "germany" in partners[key]:
            steps["ticket", key] = Step("ticket", key, [["./build_country.sh", key, "ticket"]], [("walks", key), ("rewalk", key)], days_of(key) + [f"{options.data}/{key}/link-germany/link-stations.bin"])
steps["groups", "groups"] = Step("groups", "groups", [["python3", "-I", "prep/link_groups.py", f"{options.data}/groups", "germany"] + [key for key in countries if partners[key]]], [(name, key) for name in ("links", "again") for key in countries],
                                 [f"{options.data}/{key}/link-{other}/link-relations-{kind}.json" for key in countries for other in partners[key] for kind in ("weekday", "friday", "saturday", "sunday")])
steps = {at: step for at, step in steps.items() if step.name in wanted and (step.key in chosen or step.key == "groups")}
for step in steps.values():
    step.needs = [need for need in step.needs if need in steps]

if options.list:
    for step in steps.values():
        print(f"{step.name:7} {step.key:22} {step.memory:5} GB  {'done' if step.is_done() else 'to do':6} after {', '.join(' '.join(need) for need in step.needs) or '-'}")
    sys.exit()

change, free = threading.Condition(), options.memory


def work_on(step):
    global free
    good = step.is_done() or step.run()
    if good and step.name == "days":                 # places where a timetable is missing on some days, or in twice: a report to be read, it stops nothing
        with open(f"{step.folder}/legs-by-day.txt", "w") as report:
            subprocess.run(["python3", "-I", "checks/legs_by_day.py", built(step.key)], stdout=report, stderr=subprocess.STDOUT)
        named = [line for line in open(f"{step.folder}/legs-by-day.txt") if line.startswith("-- ") and not line.endswith(": 0 areas\n")]
        print(f"{step.key}: " + ("; ".join(line[3:].strip() for line in named) or "no area named by legs_by_day.py") + f" ({step.folder}/legs-by-day.txt)", flush=True)
    with change:
        step.state, free = "done" if good else "failed", free + step.memory
        print(f"{step.state}: {step.name} {step.key}" + ("" if good else f", see {step.folder}/log-{step.name}.txt"), flush=True)
        change.notify_all()


with change:
    while any(step.state in ("waiting", "running") for step in steps.values()):
        for step in steps.values():
            if step.state != "waiting":
                continue
            states = {steps[need].state for need in step.needs}
            if states & {"failed", "left out"}:
                step.state = "left out"
                print(f"left out: {step.name} {step.key}, it needs a step that failed", flush=True)
            elif states <= {"done"} and (step.memory <= free or free == options.memory):
                step.state, free = "running", free - step.memory
                threading.Thread(target=work_on, args=[step]).start()
        if any(step.state == "running" for step in steps.values()):
            change.wait()
missing = [step for step in steps.values() if step.state != "done"]
print("ALL DONE" if not missing else f"{len(missing)} steps are missing")
sys.exit(bool(missing))
