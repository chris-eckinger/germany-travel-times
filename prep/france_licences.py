"""Reads the official page of every file in use at transport.data.gouv.fr: the licence stated there, and what the publisher writes about it.

  python3 -I prep/france_licences.py <catalogue.json> <sources.json> <output.json>

One page every two seconds, and the end after three failures in a row. Prints every page whose licence is not Licence Ouverte 2.0 although the
catalogue says so, and every sentence of a publisher that speaks of a licence or of conditions.
"""
import html
import json
import os
import re
import sys
import time
import urllib.request

catalogue, sources, output = sys.argv[1:4]
known = json.load(open(output)) if os.path.exists(output) else {}
used = [entry["file"] for entry in json.load(open(sources))["files"] if any(entry["used"].values())]
dataset_of = {str(resource.get("id")): dataset for dataset in json.load(open(catalogue)) for resource in dataset.get("resources", [])}
failures = 0
for file in used:
    dataset = dataset_of[file]
    address = f"https://transport.data.gouv.fr/datasets/{dataset['slug']}"
    if address in known:
        continue
    try:
        with urllib.request.urlopen(urllib.request.Request(address, headers={"User-Agent": "transit-map-data-prep/1.0"}), timeout=30) as answer:
            page = answer.read().decode()
        text = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"(?s)<(script|style).*?</\1>", " ", page))).split())
        said = [text[max(0, found.start() - 100):found.end() + 160] for found in re.finditer(r"(?i)licen[cs]e|ODbL|conditions (générales|d.utili|de réuti)|usage commercial", text)]
        known[address] = {"file": file, "catalogue": dataset["licence"], "says_open_2": "version 2.0" in text and "Licence Ouverte" in text, "said": said, "read": time.strftime("%Y-%m-%d")}
        failures = 0
    except Exception as error:
        failures += 1
        print(file, error, flush=True)
        if failures == 3:
            break
    json.dump(known, open(output, "w"), indent=1, ensure_ascii=False)
    time.sleep(2)
print(f"{len(known)} pages read; not stating Licence Ouverte 2.0:", [(entry["file"], entry["catalogue"]) for entry in known.values() if not entry["says_open_2"]])
for entry in known.values():
    for sentence in entry["said"]:
        print(entry["file"], sentence)
