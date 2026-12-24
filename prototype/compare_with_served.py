"""python3 -I prototype/compare_with_served.py <docs of the published state> <address of the site, with / at its end>
After a publication: every file the page names, the root, vendor/ and classic/ byte for byte against what is served. data/ of the classic page is left out."""
import concurrent.futures, hashlib, json, pathlib, sys, time, urllib.request
site, address = pathlib.Path(sys.argv[1]), sys.argv[2]; names = sorted({"page/" + n for n in json.loads((site / "page/files.json").read_text())} if isinstance(json.loads((site / "page/files.json").read_text()), list) else {"page/" + n for n in json.loads((site / "page/files.json").read_text())["files"]})
names += [str(p.relative_to(site)) for p in site.iterdir() if p.is_file()] + [str(p.relative_to(site)) for part in ("vendor", "classic") if (site / part).exists() for p in (site / part).rglob("*") if p.is_file()]
names += [n for n in ("page/index.html",) if (site / n).exists()]
def look(name):
    for turn in range(4):
        try:
            with urllib.request.urlopen(address + urllib.request.quote(name) + "?compare=" + str(int(time.time())), timeout=60) as answer: return name, "" if answer.read() == (site / name).read_bytes() else "DIFFERENT"
        except Exception as error: fault = str(error); time.sleep(2)
    return name, fault
with concurrent.futures.ThreadPoolExecutor(8) as pool: found = list(pool.map(look, dict.fromkeys(names)))
bad = [one for one in found if one[1]]; print(len(found), "files compared,", len(bad), "wrong", bad[:15])
