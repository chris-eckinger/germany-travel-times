"""Puts a country's tiles into the packed form (engine/TILE-FILE.md) that the page downloads. The packaging scripts call it; as a command
it packs the tiles of a finished site folder in place and removes the files it replaces:

    python3 prep/pack_tiles.py <site folder> [country ...]        (germany for Germany; without names: every country that is not packed yet)

The work is done by prep/pack_tiles.mjs, which also reads everything back and stops when a single number differs. Needs node.
"""
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile

REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def pack_groups(site_folder, name, groups, publish, population=None):
    """groups: {"coarse", "split"} as in countries.json, their files already in the site folder. Returns both groups packed and
    published, and removes the files they replace. publish(path, name) copies a file into the site and returns its description."""
    if groups["coarse"].get("form") == "packed":
        return {size: groups[size] for size in ("coarse", "split")}
    paths = {size: [os.path.join(site_folder, part["file"]["file"]) for part in groups[size]["parts"]] for size in ("coarse", "split")}
    with tempfile.TemporaryDirectory() as folder:
        described = {size: {"files": files} for size, files in paths.items()}
        if population:
            described["population"] = os.path.join(site_folder, population)
        with open(f"{folder}/description.json", "w") as handle:
            json.dump(described, handle)
        done = subprocess.run(["node", "--max-old-space-size=7000", os.path.join(REPOSITORY, "prep", "pack_tiles.mjs"), f"{folder}/description.json", folder, name], stdout=subprocess.PIPE, text=True,
                              env={**os.environ, "H3_LIBRARY": os.path.join(site_folder, "vendor", "h3-js.umd.js")})
        if done.returncode:
            sys.exit(f"STOPPED: the tiles of {name} could not be packed.")
        packed = json.loads(done.stdout)
        for size, group in packed.items():
            if (group["tiles"], group["access_entries"]) != (groups[size]["tiles"], groups[size]["access_entries"]):
                sys.exit(f"STOPPED: the packed tiles of {name} are not as many as before.")
            for part in group["parts"]:
                part["file"] = publish(part["file"]["file"], os.path.basename(part["file"]["file"]).removesuffix(".bin"))
    for path in paths["coarse"] + paths["split"] + ([os.path.join(site_folder, population)] if population else []):
        os.remove(path)
    return packed


def pack_germany(site_folder, manifest, publish):
    """Germany's tiles are described in manifest.json: the large ones under "tiles", the small ones under "finer_tiles"."""
    tiles, finer = manifest["tiles"], manifest["finer_tiles"]
    if tiles.get("form") == "packed":
        return
    packed = pack_groups(site_folder, "germany", {"coarse": {"tiles": tiles["count"], "access_entries": tiles["access_entries"], "parts": tiles["parts"]}, "split": finer["groups"]["split"]}, publish,
                         tiles["population"].pop("file")["file"])
    tiles.update(form="packed", parts=packed["coarse"]["parts"])
    finer["groups"]["split"] = packed["split"]
    finer["bytes"] = sum(part["file"]["bytes"] for part in packed["split"]["parts"])


def main():
    site_folder, wanted = os.path.abspath(sys.argv[1]), sys.argv[2:]
    paths = {name: os.path.join(site_folder, name) for name in ("manifest.json", "countries.json")}
    texts = {name: open(path, encoding="utf-8").read() for name, path in paths.items()}
    manifest, index = json.loads(texts["manifest.json"]), json.loads(texts["countries.json"])

    def publisher(folder):
        def publish(source, name):
            hashed_name = f"{name}.{hashlib.sha256(open(source, 'rb').read()).hexdigest()[:10]}.bin"
            shutil.copyfile(source, os.path.join(site_folder, folder, hashed_name))
            return {"file": f"{folder}/{hashed_name}", "bytes": os.path.getsize(source)}
        return publish

    unknown = set(wanted) - {"germany", *index["countries"]}
    if unknown:
        sys.exit(f"STOPPED: the site has no country named {', '.join(sorted(unknown))}.")
    if not wanted or "germany" in wanted:
        pack_germany(site_folder, manifest, publisher("data"))
    for country, described in index["countries"].items():
        if wanted and country not in wanted:
            continue
        tiles = described["tiles"]
        size_of = lambda size: sum(part["file"]["bytes"] for part in tiles[size]["parts"])
        before = {size: size_of(size) for size in ("coarse", "split")}
        tiles.update(pack_groups(site_folder, country, tiles, publisher("data/countries")))
        less = {size: before[size] - size_of(size) for size in ("coarse", "split")}
        described["download_bytes"]["coarse"] -= less["coarse"]
        described["download_bytes"]["fine"] -= less["coarse"] + less["split"]
    for name, content in (("manifest.json", manifest), ("countries.json", index)):
        indent = 1 if texts[name].startswith("{\n \"") else 2 if texts[name].startswith("{\n") else None
        with open(paths[name], "w", encoding="utf-8") as handle:
            handle.write(json.dumps(content, ensure_ascii=texts[name].isascii(), indent=indent, separators=None if indent else (",", ":")) + ("\n" if texts[name].endswith("\n") else ""))


if __name__ == "__main__":
    main()
