"""Downloads every timetable file (GTFS) the French national access point lists, each into its own new folder.

  python3 -I prep/france_download.py <catalogue.json> <output folder> [<resource id> ...]

<catalogue.json> is https://transport.data.gouv.fr/api/datasets. Per file: <output>/<resource id>/feed.zip, and one line in
<output>/index.json: dataset, publisher, licence, area, addresses, the validator's dates, HTTP status, size, SHA-256.
A file that is there already is not asked for again. Each site gets one connection and a pause between two files, and is left
alone for the rest of the run after three failures in a row. With twelve connections data.gouv.fr cut us off for a while, so it gets
the longest pause, and a rest of ten minutes instead of the end.
Files kept elsewhere are asked for there and not through data.gouv.fr. A site that refuses (401, 403, a page instead of a
file) is noted and left alone.
"""
import concurrent.futures
import hashlib
import json
import os
import subprocess
import sys
import time
import zipfile
from collections import defaultdict
from urllib.parse import urlparse

catalogue, output, *only = sys.argv[1:]
CLIENT = "transit-map-data-prep/1.0"
# Copies made by others whose address carries an access key that is not ours. The one for Lyon would also get round the
# account its publisher asks for. The keys in addresses the publishers themselves list are meant for everyone.
LEFT_OUT_SITES = {"gtech-transit-prod.apigee.net"}
jobs, seen = [], set()
for dataset in json.load(open(catalogue)):
    if dataset["type"] != "public-transit":
        continue
    for resource in dataset["resources"] + dataset["community_resources"]:
        number = str(resource["id"])
        if (resource.get("format") or "").upper() != "GTFS" or number in seen or (only and number not in only):
            continue
        seen.add(number)
        if urlparse(resource["original_url"]).netloc in LEFT_OUT_SITES:
            continue
        metadata = resource.get("metadata") or {}
        jobs.append({"resource": number, "dataset": dataset["slug"], "dataset_title": dataset["title"], "title": resource["title"],
                     "publisher": (dataset.get("publisher") or {}).get("name"), "licence": dataset["licence"], "page": dataset["page_url"],
                     "area": [place.get("nom") for place in dataset["covered_area"]], "url": resource["url"], "original_url": resource["original_url"],
                     "community": resource in dataset["community_resources"], "kind": resource.get("type"), "available": resource.get("is_available"),
                     "start": metadata.get("start_date"), "end": metadata.get("end_date"), "updated": resource.get("updated"), "tags": dataset["tags"]})


PAUSE_SECONDS, SLOW_SITES, FAILURES_IN_A_ROW = 1.5, {"static.data.gouv.fr": 6, "www.data.gouv.fr": 6}, 3
LONG_BREAKS = 6                      # data.gouv.fr: ten minutes of rest after three failures, at most this often


def fetch(job):
    """True unless the site failed or refused."""
    path = f"{output}/{job['resource']}/feed.zip"
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        done = subprocess.run(["curl", "-sSL", "--max-time", "240", "-A", CLIENT, "-o", path + ".part", "-w", "%{http_code}", job["original_url"].replace(" ", "%20")],
                              capture_output=True, text=True)
        time.sleep(SLOW_SITES.get(urlparse(job["original_url"]).netloc, PAUSE_SECONDS))
        job["status"] = (done.stdout or "0") + (" " + done.stderr.strip()[:160] if done.returncode else "")
        if done.returncode or not zipfile.is_zipfile(path + ".part"):
            job["status"] += "" if done.returncode or done.stdout != "200" else " not a zip file"
            return not done.returncode
        os.rename(path + ".part", path)
    job["status"], job["bytes"] = "200", os.path.getsize(path)
    job["sha256"] = hashlib.sha256(open(path, "rb").read()).hexdigest()
    return True


def fetch_site(site_jobs):
    failures, breaks = 0, 0
    for job in site_jobs:
        if failures >= FAILURES_IN_A_ROW and breaks < LONG_BREAKS and urlparse(job["original_url"]).netloc in SLOW_SITES and not os.path.exists(f"{output}/{job['resource']}/feed.zip"):
            time.sleep(600)
            failures, breaks = 0, breaks + 1
        if failures >= FAILURES_IN_A_ROW and not os.path.exists(f"{output}/{job['resource']}/feed.zip"):
            job["status"] = "not asked: the site had failed three times in a row"
            continue
        failures = 0 if fetch(job) else failures + 1


sites = defaultdict(list)
for job in jobs:
    sites[urlparse(job["original_url"]).netloc].append(job)
with concurrent.futures.ThreadPoolExecutor(8) as pool:
    list(pool.map(fetch_site, sites.values()))
done = jobs
if not only:
    json.dump(done, open(f"{output}/index.json", "w"), ensure_ascii=False, indent=1)
print(f"{len(done)} files asked for, {sum('bytes' in job for job in done)} received, {sum(job.get('bytes', 0) for job in done) / 1e6:.0f} MB")
for job in done:
    if "bytes" not in job:
        print(job["resource"], job["dataset"][:60], "|", job["title"][:40], "|", job["status"], "|", job["original_url"][:110])
