"""Puts the residents counted by the census into a packaged site, for all countries at once. Nothing else changes: walks, stops, tiles and timetables stay byte for byte.

  python3 -I residents/replace_residents.py <site folder, e.g. docs> [--dry-run] [--list residents/tiles-to-split.tsv]

package_countries.py runs it at its end, so a new country gets it by itself. A second run changes nothing. About two minutes; needs numpy and h3.

Written: every tile file with residents of a country (<country>-coarse-*, <country>-split-*), under the name of its new content; the region files of the page
that shows all countries (a-*, b-*, c-*.bin beside an index.json and shapes.bin), under the same name; every countries.json (names and sizes of these files,
source of the residents); licences-residents.txt. The versions in countries.json stay, as they mark travel times, and those do not depend on residents.
Checked before anything is put in place: each new file against the old one, stream by stream; totals of every country; small tiles against their large one.
If one fails, the site stays as it was. At the end every file of the site is compared with its content before: only those named above may differ.

residents/kontur/<country>.bin keeps Kontur's figures (and those by the census) for the tiles: the census only says how many live in a square kilometre, Kontur
shares them out, and after the first run the site no longer has its figures. Commit it with the site. NOT for a country whose data may not be public.
--dry-run: calculates and checks everything, changes nothing. --list: the large tiles that would now deserve small ones, for the next time walks are calculated.
"""
import argparse
import glob
import hashlib
import json
import os
import re
import shutil
import struct
import sys
import tempfile
import zlib

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
sys.path.insert(0, HERE)
from container import ENTRY_BYTES, HEADER_BYTES, content_hash, read_container, write_container
from repair_residents import read_squares, repair

CREDITS_FILE = "licences-residents.txt"
EUROSTAT, BRITISH = "Eurostat (census grid 2021)", "UK Centre for Ecology & Hydrology (gridded population 2021)"
ADDRESSES = {EUROSTAT: "https://ec.europa.eu/eurostat/web/gisco/geodata/population-distribution/population-grids", BRITISH: "https://doi.org/10.5285/7beefde9-c520-4ddf-897a-0167e8918595"}


# --- ids of tiles: a small tile (resolution 9) and the large one around it (8) ---
def parents_of(small):
    return (small & ~np.uint64(0xF << 52)) | np.uint64(8 << 52) | np.uint64(7 << 18)


def child_number(small):
    return ((small >> np.uint64(18)) & np.uint64(7)).astype(np.int64)


class Figures:
    """The new residents of any tile of our countries, large or small; -1 for other tiles."""
    def __init__(self, tiles, people):
        order = np.argsort(tiles)
        self.tiles, self.people = tiles[order], people[order]

    def of(self, wanted):
        is_small = (wanted >> np.uint64(52)) & np.uint64(15) == 9
        large = np.where(is_small, parents_of(wanted), wanted)
        at = np.minimum(np.searchsorted(self.tiles, large), len(self.tiles) - 1)
        people = np.where(self.tiles[at] == large, self.people[at], -1)
        # shared out as make_country_tiles.py does: evenly, what is left over first to the middle (child 0), then in the order of the ids
        shared = people // 7 + (child_number(wanted) < people % 7)
        return np.where(is_small & (people >= 0), shared, people)


# --- container files with some streams replaced; all other streams are taken over as they are stored ---
def replace_streams(data, fresh):
    count, = struct.unpack_from("<I", data, 12)
    offset, directory, blobs, replaced = HEADER_BYTES + ENTRY_BYTES * count, [], [], 0
    assert struct.unpack_from("<I", data, 16)[0] == 1, "expected a compressed file"
    for index in range(count):
        name, width, kind, spare, length, start, size = struct.unpack_from("<24sBBHIII", data, HEADER_BYTES + ENTRY_BYTES * index)
        stored, raw = data[start:start + size], fresh.get(name.rstrip(b"\0").decode())
        if raw is not None:
            before = zlib.decompress(stored)
            assert len(raw) == len(before) == length * width
            stored, replaced = stored if raw == before else zlib.compress(raw, 9), replaced + 1
        padding = -offset % 8
        offset += padding
        directory.append(struct.pack("<24sBBHIII", name, width, kind, spare, length, offset, len(stored)))
        blobs.append(b"\0" * padding + stored)
        offset += len(stored)
    assert replaced == len(fresh)
    return data[:HEADER_BYTES] + b"".join(directory) + b"".join(blobs)


def assert_only_residents_differ(old_path, new_path, residents_of):
    """residents_of(name, array of bytes) -> where in a stream residents stand (a slice of its bytes), or None. Everything else has to be the same."""
    (old_header, old), (new_header, new) = read_container(old_path), read_container(new_path)
    assert old_header == new_header and list(old) == list(new), new_path
    for name in old:
        one, other = (values[name].view(np.uint8) for values in (old, new))
        assert old[name].dtype == new[name].dtype and len(one) == len(other), (new_path, name)
        place = residents_of(name, one)
        if place is None:
            assert (one == other).all(), (new_path, name)
        else:
            assert (one[:place.start] == other[:place.start]).all() and (one[place.stop:] == other[place.stop:]).all(), (new_path, name)


def ids_of(streams):
    return streams["h3_high"].astype(np.uint64) << np.uint64(32) | streams["h3_low"].astype(np.uint64)


def hashes_of(folder):
    return {os.path.relpath(path, folder): hashlib.sha256(open(path, "rb").read()).hexdigest() for path in glob.glob(f"{folder}/**", recursive=True, include_hidden=True) if os.path.isfile(path)}


# --- Kontur's figures, kept beside this program ---
def kontur_figures(country, tiles, people):
    """The figures by Kontur for these tiles. The site's file holds either these or, after a run, those by the census."""
    path = f"{HERE}/kontur/{country}.bin"
    if not os.path.exists(path):
        return people, True
    kept = read_container(path)[1]
    known = np.cumsum(kept["steps"].astype(np.int64)).astype(np.uint64) << np.uint64(21) | np.uint64((1 << 21) - 1)
    at = np.minimum(np.searchsorted(known, tiles), len(known) - 1)
    found = known[at] == tiles
    kontur, census = np.where(found, kept["kontur"][at], people), np.where(found, kept["census"][at], people)
    if (people == kontur).all() or (people == census).all():
        return kontur.astype(np.int64), bool(found.sum() != len(known) or not found.all())
    differ = found & (kontur != census)
    share = float((people == census)[differ].mean()) if differ.any() else 0.0
    assert share < 0.5, f"{country}: {share:.0%} of its figures are those by the census, the others neither these nor Kontur's. Build its tiles with Kontur's figures again."
    print(f"{country}: new figures by Kontur in the site, taken over")
    return people, True


def keep_figures(country, tiles, kontur, census):
    order = np.argsort(tiles)
    os.makedirs(f"{HERE}/kontur", exist_ok=True)
    write_container(f"{HERE}/kontur/{country}.bin", "residents", {"steps": np.diff(np.r_[0, (tiles[order] >> np.uint64(21)).astype(np.int64)]).astype("<u8"),
                                                                   "kontur": kontur[order].astype("<u4"), "census": census[order].astype("<u4")}, True)


def source_of(facts, up):
    counted_by = ([EUROSTAT] if not facts["british_only"] else []) + ([BRITISH] if facts["british"] else [])
    return {"publisher": " and ".join(counted_by) + ", shared out among the tiles with Kontur Population; combined and changed for this site", "url": ADDRESSES[counted_by[0]],
            "licence": "licences and notices", "licence_url": up + CREDITS_FILE}


def main():
    arguments = argparse.ArgumentParser()
    arguments.add_argument("site"), arguments.add_argument("--dry-run", action="store_true"), arguments.add_argument("--list")
    options = arguments.parse_args()
    site = os.path.abspath(options.site)
    before = hashes_of(site)
    index = json.load(open(f"{site}/countries.json", encoding="utf-8"))
    # A country whose tiles come with its own register (residents_source in countries.json) keeps these figures; its files stay as they are.
    settings = json.load(open(os.path.join(HERE, "..", "countries.json"), encoding="utf-8"))["neighbours"]
    own_register = {country for country in index["countries"] if "residents_source" in settings.get(country, {})}
    countries = {country: entry for country, entry in index["countries"].items() if country not in own_register}
    left_alone = {part["file"]["file"] for country in own_register for group in ("coarse", "split") for part in index["countries"][country]["tiles"][group]["parts"]}

    # --- the figures ---
    page, news, today = {}, {}, {}
    for country, entry in countries.items():
        parts = [read_container(f"{site}/{part['file']['file']}")[1] for part in entry["tiles"]["coarse"]["parts"]]
        tiles, people = np.concatenate([ids_of(part) for part in parts]), np.concatenate([part["population"] for part in parts]).astype(np.int64)
        kontur, news[country] = kontur_figures(country, tiles, people)
        page[country], today[country] = (tiles, kontur), people
        assert kontur.sum() == people.sum() == entry["residents"], (country, kontur.sum(), people.sum(), entry["residents"])
    census, facts = repair(page, {country: entry["search_code"] for country, entry in countries.items()}, read_squares(f"{HERE}/census-squares.bin"))
    for country, entry in countries.items():
        facts[country]["british_only"] = entry["search_code"] == "gb"
        assert census[country].sum() == entry["residents"]
    figures = Figures(np.concatenate([page[country][0] for country in page]), np.concatenate([census[country] for country in page]))
    was = Figures(np.concatenate([page[country][0] for country in page]), np.concatenate([today[country] for country in page]))

    # --- the new files, in a folder of their own ---
    with tempfile.TemporaryDirectory(dir=os.path.dirname(site)) as fresh:
        renamed, same_name, uneven, split_people = {}, [], 0, {}
        owner_of_file = {part["file"]["file"]: (country, group) for country, entry in countries.items() for group in ("coarse", "split") for part in entry["tiles"][group]["parts"]}
        for path in sorted(glob.glob(f"{site}/**/*.bin", recursive=True)):
            if os.path.relpath(path, site) in left_alone:
                continue
            with open(path, "rb") as handle:
                data = handle.read()
            if data[:8] != b"GTTDATA1":
                continue
            names = {data[HEADER_BYTES + ENTRY_BYTES * at:][:24].rstrip(b"\0").decode("latin1") for at in range(struct.unpack_from("<I", data, 12)[0])}
            if not {"population", "h3_high", "h3_low"} <= names:
                continue
            streams = read_container(path)[1]
            tiles = ids_of(streams)
            people = figures.of(tiles)
            if (people < 0).all():                                                # Germany's
                continue
            assert (people >= 0).all(), f"{path}: a tile is in no country's large tiles"
            uneven += int((was.of(tiles) != streams["population"]).sum())
            name = os.path.relpath(path, site)
            start, old_hash = re.fullmatch(r"(.*)\.([0-9a-f]{10})\.bin", name).groups()
            assert content_hash(path) == old_hash, f"{name}: its content does not fit its name"
            temporary = f"{fresh}/{len(renamed)}.bin"
            with open(temporary, "wb") as handle:
                handle.write(replace_streams(data, {"population": people.astype("<u4").tobytes()}))
            assert_only_residents_differ(path, temporary, lambda stream, content: slice(0, len(content)) if stream == "population" else None)
            assert (read_container(temporary)[1]["population"] == people).all()
            renamed[name] = (f"{start}.{content_hash(temporary)}.bin", temporary)
            if name in owner_of_file:
                split_people[owner_of_file[name]] = split_people.get(owner_of_file[name], 0) + int(people.sum())
        assert set(owner_of_file) <= set(renamed), "a tile file of countries.json was not found"
        for country, entry in countries.items():
            large = [ids_of(read_container(f"{site}/{part['file']['file']}")[1]) for part in entry["tiles"]["split"]["parts"]]
            parents = np.unique(parents_of(np.concatenate(large))) if large else np.zeros(0, np.uint64)
            assert split_people[country, "coarse"] == entry["residents"] and split_people.get((country, "split"), 0) == figures.of(parents).sum(), country

        # --- the region files: residents are the first three byte planes behind twelve bytes, in the order of shapes.bin (prototype/build_regions.mjs) ---
        region_folders, others = [], 0
        for shapes_path in sorted(glob.glob(f"{site}/**/shapes.bin", recursive=True)):
            folder = os.path.dirname(shapes_path)
            regions, shapes, blocks = json.load(open(f"{folder}/index.json"))["regions"], read_container(shapes_path)[1], {}
            region_folders.append(os.path.relpath(folder, site))
            for number, region in enumerate(regions):
                if not region["tiles"]:
                    continue
                planes = shapes[str(number)].reshape(4, -1).astype(np.uint64)
                kinds, positions = planes[0], np.cumsum(planes[1] | planes[2] << np.uint64(8) | planes[3] << np.uint64(16))
                high = int(region["cell"][:7], 16) & 0x000FFFF0 | 0x08000000
                resolution = np.where(kinds & np.uint64(1) == 1, 9, 8).astype(np.uint64)
                tiles = np.uint64(high) << np.uint64(32) | resolution << np.uint64(52) | positions << np.uint64(18) | np.uint64(0x3FFFF)
                people, german = figures.of(tiles), kinds & np.uint64(2) > 0
                first7, first8 = (np.r_[True, np.diff((positions >> np.uint64(bits)).astype(np.int64)) != 0] for bits in (6, 3))
                for name, chosen in (("a", first7), ("b", ~first7 & first8), ("c", ~first8)):
                    if chosen.any():
                        blocks.setdefault(region[name], {})[str(number) if name == "a" else "block"] = (people[chosen], german[chosen], was.of(tiles[chosen]))
            for file, wanted in blocks.items():
                path, temporary, streams = f"{folder}/{file}", f"{fresh}/region-{len(same_name)}.bin", read_container(f"{folder}/{file}")[1]
                assert set(streams) == set(wanted), path
                raw = {}
                for stream, (people, german, had) in wanted.items():
                    block, count = streams[stream].copy(), len(people)
                    assert int(block[[0, 3, 6, 9]].astype(np.int64) @ [1, 1 << 8, 1 << 16, 1 << 24]) == count, path
                    old = block[12:12 + 3 * count].reshape(3, count).astype(np.int64)
                    old = old[0] | old[1] << 8 | old[2] << 16
                    change = ~german & (people >= 0)
                    others += int((change & (old != had)).sum())
                    new = np.where(change, people, old)
                    assert new.max(initial=0) < 1 << 24
                    block[12:12 + 3 * count] = np.concatenate([new & 255, new >> 8 & 255, new >> 16]).astype(np.uint8)
                    raw[stream] = block.tobytes()
                with open(temporary, "wb") as handle:
                    handle.write(replace_streams(open(path, "rb").read(), raw))
                assert_only_residents_differ(path, temporary, lambda stream, content: slice(12, 12 + 3 * len(wanted[stream][0])))
                same_name.append((os.path.relpath(path, site), temporary))
        if uneven or others:
            print(f"figures that were not what the large tile's gives: {uneven:,} in tile files, {others:,} in region files (built from an earlier state of the site); now they are")

        # --- every countries.json: names, sizes, sources ---
        texts, outdated = {}, []
        for path in sorted(glob.glob(f"{site}/**/countries.json", recursive=True)):
            name = os.path.relpath(path, site)
            content = json.load(open(path, encoding="utf-8"))
            up = "../" * name.count("/")
            for country, entry in content.get("countries", {}).items():
                if country not in countries:
                    continue
                named = [part["file"]["file"] for group in ("coarse", "split") for part in entry["tiles"][group]["parts"]]
                if not all(file in renamed for file in named):             # out of date already: a page that names files the site no longer has
                    outdated.append(f"{name}: {country}")
                    continue
                grown = {}
                for group in ("coarse", "split"):
                    for part in entry["tiles"][group]["parts"]:
                        new_name, temporary = renamed[part["file"]["file"]]
                        size = os.path.getsize(temporary)
                        grown[group] = grown.get(group, 0) + size - part["file"]["bytes"]
                        part["file"] = {"file": new_name, "bytes": size}
                if "download_bytes" in entry:
                    entry["download_bytes"]["coarse"] += grown["coarse"]
                    entry["download_bytes"]["fine"] += sum(grown.values())
                if facts[country]["by_census"]:
                    entry["residents_source"] = source_of(facts[country], up)
            texts[name] = json.dumps(content, ensure_ascii=False, separators=(",", ":"))
        assert "countries.json" in texts and not any(line.startswith("countries.json") for line in outdated)
        if outdated:
            print("left alone, as it names tile files that are not in the site (it did so before): " + ", ".join(outdated))

        # --- the list for the next walks ---
        if options.list:
            with open(options.list, "w", encoding="utf-8") as handle:
                handle.write("country\ttile\tresidents\tresidents_by_kontur\n")
                listed = listed_people = too_few = 0
                for country, entry in countries.items():
                    tiles, kontur = page[country]
                    split = np.concatenate([ids_of(read_container(f"{site}/{part['file']['file']}")[1]) for part in entry["tiles"]["split"]["parts"]] or [np.zeros(0, np.uint64)])
                    is_split, least = np.isin(tiles, parents_of(split)), entry["tiles"]["least_residents"]
                    chosen = np.flatnonzero(~is_split & (census[country] >= least))
                    listed, listed_people, too_few = listed + len(chosen), listed_people + int(census[country][chosen].sum()), too_few + int((is_split & (census[country] < least)).sum())
                    for at in chosen[np.argsort(-census[country][chosen], kind="stable")]:
                        handle.write(f"{country}\t{int(tiles[at]):x}\t{census[country][at]}\t{kontur[at]}\n")
            print(f"{options.list}: {listed:,} large tiles with {listed_people:,} residents would deserve small ones; {too_few:,} split tiles would no longer")

        changed = sum(old != new for old, (new, _) in renamed.items()), sum(content_hash(path) != content_hash(f"{site}/{name}") for name, path in same_name)
        print(f"{len(renamed)} tile files ({changed[0]} with new residents), {len(same_name)} region files ({changed[1]}) in {', '.join(region_folders) or 'no folder'}: everything but the residents is the same, all totals stay")
        if options.dry_run:
            assert hashes_of(site) == before
            print("dry run: nothing changed")
            return

        # --- put in place ---
        for name, (new_name, temporary) in renamed.items():
            shutil.copyfile(temporary, f"{site}/{new_name}")
        for name, temporary in same_name:
            shutil.copyfile(temporary, f"{site}/{name}")
        for name, text in texts.items():
            with open(f"{site}/{name}", "w", encoding="utf-8") as handle:
                handle.write(text)
        shutil.copyfile(f"{HERE}/{CREDITS_FILE}", f"{site}/{CREDITS_FILE}")
        named = "\n".join(open(path, encoding="utf-8", errors="replace").read() for ending in ("json", "js", "html", "txt") for path in glob.glob(f"{site}/**/*.{ending}", recursive=True))
        gone = {name for name, (new_name, _) in renamed.items() if new_name != name and os.path.basename(name) not in named}
        for name in gone:
            os.remove(f"{site}/{name}")
        for country in countries:
            if news[country]:
                keep_figures(country, *page[country], census[country])
        for country, entry in countries.items():                         # figures by the census may have moved a little at a border when a neighbour is new
            kept = read_container(f"{HERE}/kontur/{country}.bin")[1]
            if not news[country] and not (kept["census"] == census[country][np.argsort(page[country][0])]).all():
                keep_figures(country, *page[country], census[country])

        # --- the whole site against what it was ---
        after = hashes_of(site)
        allowed = {name for name, _ in same_name} | set(texts) | {CREDITS_FILE}
        assert set(before) - set(after) == gone
        assert set(after) - set(before) <= {new_name for new_name, _ in renamed.values()} | {CREDITS_FILE}
        assert {name for name in before if name in after and before[name] != after[name]} <= allowed
        print(f"done: {len(set(after) - set(before))} files new, {len(gone)} gone, {sum(before[name] != after[name] for name in before if name in after)} changed under their name, "
              f"{sum(before[name] == after[name] for name in before if name in after):,} byte for byte as before")


if __name__ == "__main__":
    main()
