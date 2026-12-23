"""Adds a country that was packaged and checked before to the website, without building anything again.

Usage, from the repository folder:   python3 -I add_prepared_country.py <prepared folder> <site folder> <country>
For example, once the publisher of a timetable has agreed:   python3 -I add_prepared_country.py ../prepared docs switzerland

The prepared folder is what package_countries.py writes: countries.json and data/countries/. From it come the country, its links and the
groups it is part of. A link or group with a country the site does not have is left out and named. Everything a link or group was built
on must be in the site with the very same files (names carry a content hash); otherwise this stops and says what has to be joined again.
Nothing is written before all checks have passed. The other countries, manifest.json and the program files stay as they are.
"""
import datetime
import json
import os
import shutil
import sys

REPOSITORY = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))

from container import content_hash

ENGINE_TRIP_LIMIT = 8388608                 # as in package_countries.py
LARGEST_SITE_FILE_BYTES = 25 * 1000 * 1000
KINDS = ["weekday", "friday", "saturday", "sunday"]


def files_in(described):
    """All file names below an entry of countries.json."""
    if isinstance(described, dict):
        own = {described["file"]} if isinstance(described.get("file"), str) else set()
        return own.union(*(files_in(value) for value in described.values()))
    return set().union(*(files_in(value) for value in described)) if isinstance(described, list) else set()


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    prepared_folder, site_folder, country = sys.argv[1:]
    read = lambda folder, name: json.load(open(os.path.join(folder, name), encoding="utf-8"))
    prepared, site, manifest = read(prepared_folder, "countries.json"), read(site_folder, "countries.json"), read(site_folder, "manifest.json")
    if country not in prepared["countries"]:
        sys.exit(f"STOPPED: {prepared_folder} holds no {country}")
    if prepared["format"] != site["format"]:
        sys.exit("STOPPED: the prepared folder has another format than the site")
    entry = prepared["countries"][country]
    last = entry.get("shown_until")
    if last and datetime.date.fromisoformat(last) < datetime.date.today():
        sys.exit(f"STOPPED: {country} may only be shown until {last}. Prepare it again with a new timetable.")
    german = {"stations": manifest["stations"]["identifier"], "days": {kind: manifest["days"][kind]["file"]["file"] for kind in KINDS}}
    present = {"germany", country, *site["countries"]}

    def same_country(name, what):
        """The days of a country a link or group was built on are the ones in the site. They hold its station numbers. Its stations file may
        differ: the change times of stations abroad depend on the countries it was packaged with (package_countries.py)."""
        if name in ("germany", country):
            return
        there, here = site["countries"][name], prepared["countries"].get(name)
        if not here or files_in(here["days"]) != files_in(there["days"]) or here["stations"]["count"] != there["stations"]["count"]:
            sys.exit(f"STOPPED: {what} was built for other files of {name} than the site has. Join them again (build_country.sh) and prepare it again.")

    def usable(joined, what):
        missing = [name for name in joined["countries"] if name not in present]
        if missing:
            print(f"left out: {what}, the site does not have {', '.join(missing)}")
            return False
        if "germany" in joined["countries"] and joined["built_for"] != german:
            sys.exit(f"STOPPED: {what} was built for other German files than the site has. Join them again and prepare it again.")
        for name in joined["countries"]:
            same_country(name, what)
        return True

    key = lambda joined: tuple(joined["countries"])
    links = [link for link in prepared["links"] if country in link["countries"] and usable(link, "link " + " - ".join(link["countries"]))]
    kept_links = [link for link in site["links"] if country not in link["countries"]]
    links_after = {key(link): link for link in kept_links + links}
    groups = []
    for group in prepared.get("groups", []):
        what = "group " + " - ".join(group["countries"])
        if country not in group["countries"] or not usable(group, what):
            continue
        for source in (tuple(source) for source in group["sources"] if isinstance(source, list)):
            before = next((joined for joined in prepared["links"] + prepared["groups"] if key(joined) == source), None)
            after = links_after.get(source) or next((joined for joined in site.get("groups", []) + groups if key(joined) == source), None)
            if not before or not after or files_in(before["days"]) != files_in(after["days"]):
                sys.exit(f"STOPPED: {what} was built for another version of {' - '.join(source)} than the site has. Run prep/link_groups.py and prepare it again.")
        groups.append(group)
    # a group of the site that was built on an older version of this country would close the wrong trips
    kept_groups = [group for group in site.get("groups", []) if country not in group["countries"]]

    new_files = files_in(entry) | files_in(links) | files_in(groups)
    for name in sorted(new_files):
        path = os.path.join(prepared_folder, name)
        if os.path.normpath(name) != name or not name.startswith("data/countries/") or not os.path.isfile(path):
            sys.exit(f"STOPPED: {name} is missing in the prepared folder")
        if content_hash(path) != name.split(".")[-2] or os.path.getsize(path) > LARGEST_SITE_FILE_BYTES:
            sys.exit(f"STOPPED: {name} is damaged or above 25 MB")

    countries = {**site["countries"], country: entry}      # the page works in this order, so the others keep their place
    result = {**site, "countries": countries, "links": kept_links + links, "groups": sorted(kept_groups + groups, key=lambda group: len(group["countries"]))}
    for kind in KINDS:
        trips = manifest["days"][kind]["trips"] + sum(value["days"][kind]["trips"] for value in countries.values()) + sum(joined["days"][kind]["trips"] for joined in result["links"] + result["groups"])
        print(f"{kind}: {trips:,} trips with every country on, {trips / ENGINE_TRIP_LIMIT:.1%} of what the engine holds")
        if trips > ENGINE_TRIP_LIMIT:
            sys.exit("STOPPED: more trips than the engine holds")

    for name in new_files:
        shutil.copyfile(os.path.join(prepared_folder, name), os.path.join(site_folder, name))
    with open(os.path.join(site_folder, "countries.json"), "w", encoding="utf-8") as handle:
        json.dump(result, handle, ensure_ascii=False, separators=(",", ":"))
    outdated = files_in(site) - files_in(result)      # files of this country's former version
    for name in outdated:
        if os.path.exists(os.path.join(site_folder, name)):
            os.remove(os.path.join(site_folder, name))
    print(f"{country} added: {len(new_files)} files, {sum(os.path.getsize(os.path.join(site_folder, name)) for name in new_files) / 1e6:.1f} MB; {len(links)} links, {len(groups)} groups; {len(outdated)} older files removed")


if __name__ == "__main__":
    main()
