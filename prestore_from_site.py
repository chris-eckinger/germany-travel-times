"""The ready-made lists for a finished site, from the site's own files: after package_countries.py and after the useless walks are taken out.

  python3 -I prestore_from_site.py inputs <site folder> <work folder>       writes what prestore_lists.mjs reads
  node prestore_lists.mjs --tile-set mixed --data <work folder> [...]       calculates (sh engine/build.sh first)
  python3 -I prestore_from_site.py results <site folder> <work folder>      puts the results into the site and names them in its manifest.json

The results can only be read with the tile files they were made for. This way needs none of the build folders, so the lists can follow a
publish later: the page calculates a list as long as the site has no result for it. "results" stops if the site has other files than "inputs" read.
"""
import glob
import hashlib
import json
import os
import shutil
import sys

import numpy as np

REPOSITORY = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
from container import content_hash, read_container, write_container

KINDS, TILES_PER_PART = ("weekday", "friday", "saturday", "sunday"), 600000
sha256_of = lambda path: hashlib.sha256(open(path, "rb").read()).hexdigest()
mode, site, work = sys.argv[1:4]
manifest = json.load(open(f"{site}/manifest.json"))
inputs = {"tiles": [part["file"]["file"] for part in manifest["tiles"]["parts"]], "split": [part["file"]["file"] for part in manifest["finer_tiles"]["groups"]["split"]["parts"]],
          "days": {kind: manifest["days"][kind]["file"]["file"] for kind in KINDS}, "stations": manifest["stations"]["file"]["file"], "footpaths": manifest["footpaths"]["file"]["file"]}
native, walking, mixed = (f"{work}/{name}" for name in ("built/native", "walking/germany", "walking/germany-mixed"))


def raw(file, target):
    header, streams = read_container(f"{site}/{file}")
    write_container(target, header["content"], streams, False, **{key: value for key, value in header.items() if key not in ("content", "compression")})


if mode == "inputs":
    for folder in (native, walking, mixed, f"{work}/built/site", f"{work}/raw/vendor"):
        os.makedirs(folder, exist_ok=True)
    shutil.copyfile(f"{site}/vendor/h3-js.umd.js", f"{work}/raw/vendor/h3-js@4.5.0_dist_h3-js.umd.js")
    raw(inputs["stations"], f"{native}/stations.raw.bin")
    raw(inputs["footpaths"], f"{walking}/footpaths.raw.bin")
    for kind, file in inputs["days"].items():
        raw(file, f"{native}/service-day-{kind}.raw.bin")
    json.dump({"days": {kind: {"site": {"file": file}} for kind, file in inputs["days"].items()}}, open(f"{work}/built/site/manifest.json", "w"))
    json.dump({"stations_file": {"sha256": sha256_of(f"{native}/stations.raw.bin")}, "footpaths": {"native": {"file": "footpaths.raw.bin", "sha256": sha256_of(f"{walking}/footpaths.raw.bin")}},
               "tile_parts": []}, open(f"{walking}/manifest.json", "w"))
    # The mixed tile set as in walking/make_mixed_tiles.py: large tiles with enough residents give way to their small ones, in the order of the hexagon tree.
    names = ("h3_low", "h3_high", "latitude_e7", "longitude_e7")
    parts = [read_container(f"{site}/{file}")[1] for file in inputs["tiles"] + inputs["split"]]
    tiles = {name: np.concatenate([part[name] for part in parts]) for name in names}
    stations, seconds = (np.concatenate([part[name] for part in parts]) for name in ("access_stations", "access_seconds"))
    before = np.cumsum([0] + [len(part["access_stations"]) for part in parts])
    starts = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + first for part, first in zip(parts, before)])
    lengths = np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in parts])
    identifiers, large = tiles["h3_high"].astype(np.uint64) << np.uint64(32) | tiles["h3_low"], sum(len(part["h3_low"]) for part in parts[:len(inputs["tiles"])])
    parents = (identifiers[large:] & ~np.uint64(0xF << 52)) | np.uint64(8 << 52) | np.uint64(7 << 18)
    split = np.isin(identifiers[:large], parents)
    assert split.sum() * 7 == len(parents) and np.all(np.isin(parents, identifiers[:large])), "the small tiles are not the seven children of large ones"
    chosen = np.concatenate([np.flatnonzero(~split), np.arange(large, len(identifiers))])
    keys = (identifiers[chosen] & np.uint64((1 << 52) - 1)) >> np.uint64(18)
    chosen = chosen[np.argsort(keys, kind="stable")]
    summary = {"least_residents": manifest["finer_tiles"]["least_residents"], "tiles": len(chosen), "parts": []}
    for first in range(0, len(chosen), TILES_PER_PART):
        part = chosen[first:first + TILES_PER_PART]
        ends = np.cumsum(lengths[part])
        entries = np.repeat(starts[part] - np.concatenate([[0], ends[:-1]]), lengths[part]) + np.arange(ends[-1])
        file = f"tiles-{len(summary['parts']):03d}.raw.bin"
        write_container(f"{mixed}/{file}", "tiles", {**{name: tiles[name][part] for name in names}, "access_offsets": np.concatenate([[0], ends]).astype("<u4"),
                                                     "access_stations": stations[entries].astype("<i4"), "access_seconds": seconds[entries]}, False)
        summary["parts"].append({"file": file, "tiles": len(part), "sha256": sha256_of(f"{mixed}/{file}")})
    json.dump(summary, open(f"{mixed}/summary.json", "w"), indent=1)
    json.dump(inputs, open(f"{work}/inputs.json", "w"), indent=1)
    print(f"{summary['tiles']:,} tiles in {len(summary['parts'])} files, {len(stations):,} walks in the site's files")
else:
    assert mode == "results", mode
    assert json.load(open(f"{work}/inputs.json")) == inputs, "the site has other files than the results were made from"
    described = json.load(open(f"{work}/prestored-mixed/manifest.json"))
    assert described["built_for"]["lists_sha256"] == sha256_of(f"{site}/lists.json"), "the site has other lists"

    def publish(source, name, extension):
        file = f"data/{name}.{content_hash(source)}.{extension}"
        shutil.copyfile(source, f"{site}/{file}")
        return {"file": file, "bytes": os.path.getsize(source)}

    old = set(glob.glob(f"{site}/data/prestored-*") + glob.glob(f"{site}/data/list-reader.*"))
    lists = {one["key"]: {"name": one["name"], "files": {view: publish(f"{work}/prestored-mixed/{file['file']}", f"prestored-{one['key']}-{view.replace('|', '-')}", "bin")
                                                         for view, file in one["files"].items()}} for one in described["lists"]}
    files = [file for one in lists.values() for file in one["files"].values()]
    manifest["prestored"] = {"reader": publish(f"{REPOSITORY}/engine/list_file.wasm", "list-reader", "wasm"), "bytes": sum(file["bytes"] for file in files), "lists": lists}
    for path in old - {f"{site}/{file['file']}" for file in files + [manifest["prestored"]["reader"]]}:
        os.remove(path)
    json.dump(manifest, open(f"{site}/manifest.json", "w"), indent=1)
    print(f"{len(files)} ready-made results, {manifest['prestored']['bytes'] / 1e6:.1f} MB; complete: {described['complete']}")
