"""The packed trial without the country files that the page for everyone has as well: it reads those from there.
    python3 prototype/share_with_page.py <packed trial, such as docs/trial> <folder of the page for everyone, such as docs/page> <target folder>
The target folder has to be published beside the page's folder, under any name but the page's. A file of data/ or tiles/ is left out only if the page has the very
same bytes under the same name; every other file comes along. If the page for everyone gets other country files, run this again: the old names are gone then."""
import filecmp, json, pathlib, shutil, sys
trial, page, target = (pathlib.Path(one).resolve() for one in sys.argv[1:4])
if target.exists() and any(target.iterdir()): sys.exit("The target folder is not empty")
size, shared, own = 0, 0, []
for file in sorted(one for one in trial.rglob("*") if one.is_file()):
    name = file.relative_to(trial).as_posix(); other = page / name; isCountry = name.startswith(("data/", "tiles/"))
    if isCountry and other.is_file() and filecmp.cmp(file, other, shallow=False): shared += 1; size += file.stat().st_size; continue
    if isCountry: own.append(name)
    (target / name).parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(file, target / name)
# The names stay as they are in all lists; only the address of a file is another one, in the one place that makes addresses.
before = "const addressOf = (file) => new URL(file, import.meta.url).href;"; code = target / "data.js"; text = code.read_text()
if text.count(before) != 1: sys.exit("data.js makes its addresses in another way now")
code.write_text(text.replace(before, f"const OWN_FILES = new Set({json.dumps(own)}), HERE = new URL(\"./\", import.meta.url).href;\n" + f"const addressOf = (file) => {{ const address = new URL(file, HERE).href, name = address.startsWith(HERE) ? address.slice(HERE.length) : \"\"; return /^(data|tiles)\\//.test(name) && !OWN_FILES.has(name) ? new URL(\"../{page.name}/\" + name, HERE).href : address; }};"))
files = [one.stat().st_size for one in target.rglob("*") if one.is_file()]; print(f"read from {page.name}/: {shared} files, {size / 1e6:.1f} MB; the trial's own: {len(files)} files, {sum(files) / 1e6:.1f} MB")
