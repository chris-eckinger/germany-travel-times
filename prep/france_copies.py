"""Loads the French files whose own address does not answer from the copy the national access point keeps.

  python3 -I prep/france_copies.py <feeds folder> <order.json>

The page of a file, transport.data.gouv.fr/resources/<id>, links to the copy that was checked last ("le fichier GTFS en vigueur").
<order.json> is a list of resource ids; they are asked for in this order, one at a time with pauses. Only files with a cleared
licence. Any refusal or broken connection ends the run. Written: <feeds>/<id>/feed.zip, <feeds>/copies.json (address and date of
each copy) and the entry of the file in <feeds>/index.json.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import zipfile

feeds, order_path = sys.argv[1:]
CLIENT, PAUSE_SECONDS, CLEARED = "transit-map-data-prep/1.0", 2.5, {"lov2", "fr-lo", "odc-odbl"}
COPY = r"https://transport-data-gouv-fr-resource-history-prod\.cellar-c2\.services\.clever-cloud\.com/%s/%s\.(\d{8})\.[0-9.]+\.(?:zip|gtfs)"
index = json.load(open(f"{feeds}/index.json"))
entries = {entry["resource"]: entry for entry in index}
copies = json.load(open(f"{feeds}/copies.json")) if os.path.exists(f"{feeds}/copies.json") else {}


def fetch(address, path):
    done = subprocess.run(["curl", "-sS", "--max-time", "240", "-A", CLIENT, "-o", path, "-w", "%{http_code}", address], capture_output=True, text=True)
    time.sleep(PAUSE_SECONDS)
    if done.returncode or done.stdout in ("401", "403", "429") or done.stdout.startswith("5"):
        sys.exit(f"stopped at {address}: {done.stdout} {done.stderr.strip()[:200]}")
    return done.stdout == "200"


for number in json.load(open(order_path)):
    entry, folder = entries[number], f"{feeds}/{number}"
    if entry["licence"] not in CLEARED or os.path.exists(f"{folder}/feed.zip"):
        print(number, "not asked for:", "there already" if entry["licence"] in CLEARED else f"licence {entry['licence']}", flush=True)
        continue
    os.makedirs(folder, exist_ok=True)
    page = f"{folder}/page.html"
    found = fetch(f"https://transport.data.gouv.fr/resources/{number}", page) and re.search(COPY % (number, number), open(page, encoding="utf-8", errors="replace").read())
    if not found:
        print(number, "no copy linked", entry["dataset_title"], flush=True)
        continue
    part = f"{folder}/feed.zip.part"
    if not fetch(found[0], part) or not zipfile.is_zipfile(part):
        print(number, "the copy is not a zip file", entry["dataset_title"], flush=True)
        continue
    os.rename(part, f"{folder}/feed.zip")
    copies[number] = {"address": found[0], "date": found[1]}
    entry.update(status="200", bytes=os.path.getsize(f"{folder}/feed.zip"), sha256=hashlib.sha256(open(f"{folder}/feed.zip", "rb").read()).hexdigest())
    print(number, found[1], entry["bytes"], entry["dataset_title"], flush=True)
    json.dump(copies, open(f"{feeds}/copies.json", "w"), indent=1)
    json.dump(index, open(f"{feeds}/index.json", "w"), ensure_ascii=False, indent=1)
print(f"{len(copies)} copies in all")
