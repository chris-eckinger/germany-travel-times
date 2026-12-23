"""Joins all countries again in one run, after new days, walks or rules. Steps that do not need each other run side by side; what is done and unchanged is skipped.

  python3 -I rebuild_all.py <data folder> <delivered folder> [--only country,country] [--steps days,links,walks,ticket,groups] [--memory 11] [--threads 3] [--list]

<delivered folder>/<country>/ holds what a country's own session finished: built/ (stations, the four days, change times, trip facts), and when its walks are
new: tiles/, border-strip.bin, land.geojson or land.geojson.gz. A country without a folder there is taken as it lies in the data folder.

  days     unpacks the delivery (prep/unpack_built.py; walking/unpack_country.py when it brings walks)     per country
  links    pairs stations and trips with every country before it (build_country.sh <country> joining)      per country, after the days of both
  walks    what crosses its borders, and its own walks where they are not delivered (... walking)          per country, after its links and the walks of the countries before it
  ticket   walks to stations with the Deutschlandticket (... ticket)                                       per country, after its walks
  groups   trains through three countries and more (prep/link_groups.py)                                   once, after all links

Every step writes <data folder>/<country>/work/log-<step>.txt and a mark with the content of its inputs: running the command again repeats only what failed or
changed. --list shows the plan with memory and state and starts nothing. A failed step stops only what depends on it. Exit code 1 if anything is missing.
Afterwards: read the reports of the links, checks/countries_lost.py for every pair, package, checks/countries_changes.mjs.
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
arguments.add_argument("--only"), arguments.add_argument("--steps", default="days,links,walks,ticket,groups")
arguments.add_argument("--memory", type=float, default=11), arguments.add_argument("--threads", default="3")
arguments.add_argument("--list", action="store_true")
options = arguments.parse_args()
settings = json.load(open("countries.json"))["neighbours"]
have = lambda key: os.path.exists(f"{options.data}/{key}/built/stations.bin") or os.path.exists(f"{options.delivered}/{key}/built/stations.bin")
countries = [key for key in settings if have(key)]
chosen = set(options.only.split(",")) if options.only else set(countries)
assert chosen <= set(countries), f"not there: {chosen - set(countries)}"
partners = {key: [other for other in ["germany"] + countries[:countries.index(key)] if other in settings[key].get("links", ["germany"])] for key in countries}


def tile_count(key):
    for folder in (f"{options.delivered}/{key}/tiles", f"{options.data}/{key}/tiles", f"country-data/{key}/tiles"):
        if os.path.exists(f"{folder}/tiles.json"):
            counts = json.load(open(f"{folder}/tiles.json"))["counts"]
            return counts["coarse"] + counts["fine"]
    return 0


# Memory in GB, on the safe side: measured 8.9 for Germany's 3.8 million tiles, and joint graphs with Germany take about 4 whatever the neighbour.
def memory(step, key):
    if step == "walks":
        return round((4 if "germany" in partners[key] else 1.5) + tile_count(key) / 1e6 * 2, 1)
    return {"days": 1.5, "links": 3, "ticket": 4, "groups": 3}[step]


class Step:
    def __init__(self, name, key, command, needs, inputs):
        self.name, self.key, self.command, self.needs, self.inputs = name, key, command, needs, inputs
        self.memory, self.state, self.folder = memory(name, key), "waiting", f"{options.data}/{key}/work"

    def fingerprint(self):
        found = hashlib.sha256(json.dumps([self.command, settings.get(self.key)]).encode())
        for path in self.inputs:
            for folder, _, files in sorted(os.walk(path)) if os.path.isdir(path) else [(os.path.dirname(path), [], [os.path.basename(path)])]:
                for file in sorted(files):
                    if os.path.exists(f"{folder}/{file}"):
                        found.update(file.encode() + hashlib.sha256(open(f"{folder}/{file}", "rb").read()).digest())
        return found.hexdigest()

    def is_done(self):
        mark = f"{self.folder}/done-{self.name}.txt"
        return os.path.exists(mark) and open(mark).read() == self.fingerprint()

    def run(self):
        os.makedirs(self.folder, exist_ok=True)
        mark = f"{self.folder}/done-{self.name}.txt"
        if os.path.exists(mark):
            os.remove(mark)
        with open(f"{self.folder}/log-{self.name}.txt", "w") as log:
            good = all(subprocess.run(part, stdout=log, stderr=subprocess.STDOUT, env={**os.environ, "THREADS": options.threads}).returncode == 0 for part in self.command)
        if good:
            open(mark, "w").write(self.fingerprint())
        return good


built = lambda key: "data/built/native" if key == "germany" else f"{options.data}/{key}/built"
days_of = lambda key: [f"{built(key)}/stations.bin"] + [f"{built(key)}/service-day-{kind}.bin" for kind in ("weekday", "friday", "saturday", "sunday")]
steps, wanted = {}, options.steps.split(",")
for key in countries:
    delivery, work = f"{options.delivered}/{key}", f"{options.data}/{key}/work"
    if os.path.exists(f"{delivery}/built/trip-facts-weekday.tsv.gz"):              # without trip facts it cannot be joined, and is taken as it lies in country-data/
        parts = [["python3", "-I", "prep/unpack_built.py", f"{delivery}/built", built(key)]]
        if os.path.isdir(f"{delivery}/tiles"):
            parts += [["cp", "-rT", f"{delivery}/tiles", f"{options.data}/{key}/tiles"]]
        if os.path.exists(f"{delivery}/border-strip.bin"):                         # its own walks stay; otherwise the whole path network has to lie in work/walk_graph
            parts += [["python3", "-I", "walking/unpack_country.py", delivery, work]]
        steps["days", key] = Step("days", key, parts, [], [delivery])
    if partners[key]:
        steps["links", key] = Step("links", key, [["./build_country.sh", key, "joining"]], [("days", other) for other in [key] + partners[key]], [path for other in [key] + partners[key] for path in days_of(other)])
        steps["walks", key] = Step("walks", key, [["./build_country.sh", key, "walking"]], [("links", key), ("days", key)] + [("walks", other) for other in partners[key]],
                                   [f"{options.data}/{key}/link-{other}/link-stations.bin" for other in partners[key]] + [f"{work}/tiles/tiles.bin", f"{work}/walk_graph/nodes.bin"])
        if "germany" in partners[key]:
            steps["ticket", key] = Step("ticket", key, [["./build_country.sh", key, "ticket"]], [("walks", key)], days_of(key) + [f"{options.data}/{key}/link-germany/link-stations.bin"])
steps["groups", "groups"] = Step("groups", "groups", [["python3", "-I", "prep/link_groups.py", f"{options.data}/groups", "germany"] + [key for key in countries if partners[key]]], [("links", key) for key in countries],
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
