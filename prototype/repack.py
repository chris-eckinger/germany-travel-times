"""The last step of the packing: every data file of a packed page packed more tightly, in the same format (deflate in a zlib wrapper), so the page reads it as before.
    python3 prototype/repack.py <packed page>
Needs the package "deflate" (libdeflate, MIT): pip install deflate. Every stream is unpacked again and compared before anything is written. The files get new names,
as these come from their content, and all that names them is changed too. Files named in manifest.json and countries.json (stations, walks between countries) stay as they
are: the page works out from their names whether the regions belong to them (web/regions.js: markOf), and they would gain 2 percent. So all marks stay, and with them what
returning visitors have kept in their browser. Idea and first version: the astronomy session (ideas/astro-physics.md, section 48)."""
import hashlib, json, pathlib, re, struct, sys, zlib
from multiprocessing import Pool
import deflate

NAME = re.compile(r"[\w\-.]+[-.][0-9a-f]{10}\.bin")


def smaller(old):
    raw = zlib.decompress(old); new = bytes(deflate.zlib_compress(raw, 12))
    if zlib.decompress(new) != raw: raise SystemExit("A stream did not come back as it was")
    return new if len(new) < len(old) else old


def repacked(data):
    if data[:8] != b"GTTDATA1":                                                    # one packed stream, or something not packed at all
        try: return smaller(data)
        except zlib.error: return data
    count, isPacked = struct.unpack_from("<2I", data, 12); head = bytearray(data[:64 + 40 * count]); parts = []; position = end = len(head)      # layout: prep/container.py
    for entry in sorted(range(count), key=lambda entry: struct.unpack_from("<I", data, 64 + 40 * entry + 32)[0]):
        at = 64 + 40 * entry; begin, size = struct.unpack_from("<2I", data, at + 32); stored = data[begin:begin + size]
        if begin < end: raise SystemExit("Streams of a file lie over each other")
        end = begin + size; padding = -position % 8; parts.append(bytes(padding)); position += padding
        new = smaller(stored) if isPacked else stored; struct.pack_into("<2I", head, at + 32, position, len(new)); parts.append(new); position += len(new)
    return bytes(head) + b"".join(parts)


def work(path):
    old = path.read_bytes()
    if not re.search(r"[-.]" + hashlib.sha256(old).hexdigest()[:10] + r"\.bin$", path.name): return path, None, len(old), len(old)      # not named by its content
    new = repacked(old)
    return path, new if len(new) < len(old) else None, len(old), min(len(new), len(old))


def changed(value, names):
    """The same JSON content with the new names, as values and as keys."""
    if isinstance(value, dict): return {changed(key, names): changed(one, names) for key, one in value.items()}
    if isinstance(value, list): return [changed(one, names) for one in value]
    return NAME.sub(lambda found: names.get(found[0], found[0]), value) if isinstance(value, str) else value


def main():
    folder = pathlib.Path(sys.argv[1]); names, before, after = {}, 0, 0
    fixed = {name for file in ("manifest.json", "countries.json") for name in NAME.findall((folder / file).read_text())}; everything = sorted(folder.rglob("*.bin"))
    with Pool() as pool:
        for path, new, old_size, new_size in pool.imap_unordered(work, [path for path in everything if path.name not in fixed], chunksize=4):
            before += old_size; after += new_size
            if new is None: continue
            digest = hashlib.sha256(new).hexdigest()[:10]; name = path.name[:-14] + digest + ".bin"
            if (path.parent / name).exists(): raise SystemExit("Two files would get the name " + name)
            (path.parent / name).write_bytes(new); path.unlink(); names[path.name] = name
    for path in [*folder.rglob("*.json"), *folder.glob("*.js")]:
        text = path.read_text()
        if not NAME.search(text): continue
        if path.suffix == ".js": new = NAME.sub(lambda found: names.get(found[0], found[0]), text)
        else: content = json.loads(text); new_content = changed(content, names); new = text if new_content == content else json.dumps(new_content, ensure_ascii=False, separators=(",", ":"))
        if new != text: path.write_text(new)
    missing = {name for path in [*folder.rglob("*.json"), *folder.glob("*.js")] for name in NAME.findall(path.read_text())} & set(names)
    if missing: raise SystemExit("Still named by their old names: " + ", ".join(sorted(missing)[:5]))
    print(f"packed more tightly: {len(names)} of {len(everything)} data files, {before / 1e6:.1f} -> {after / 1e6:.1f} MB")


if __name__ == "__main__": main()
