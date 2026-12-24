"""New program files on data that is packed already: the program of <source folder> packed by its own pack_trial.py, every data file taken unchanged from <packed page>.
    python3 -I prototype/program_files_anew.py <source folder> <packed page> <new folder>
<source folder>: web/, prototype/, prep/ and walking/ of the commit. First prove it: with the commit's own docs/trial as <packed page> the result must be that same folder (diff -rq).
Same data keeps its names, so an update of the page alone adds about 1 MB to the repository."""
import json, pathlib, re, shutil, sys, os, tempfile
source, packed, target = (pathlib.Path(one).resolve() for one in sys.argv[1:4])
code = (source / "prototype/pack_trial.py").read_text()
fixed = code.replace(r'([a-z]+\.js)"', r'([a-z_]+\.js)"'); assert fixed != code or "[a-z_]+" in code          # the repair for modules with an underscore
marker = '# The licences kept on this site'; assert fixed.count(marker) == 1; fixed = fixed.split(marker)[0]
ofRegions = next(packed.glob("regions-*-*/")); regions = pathlib.Path(tempfile.mkdtemp(dir=target.parent))
for path in ofRegions.iterdir():
    (regions / path.name).write_text(path.read_text().replace('"../tiles/', '"')) if path.suffix == ".json" else None
work = pathlib.Path(target); work.mkdir(exist_ok=True)
sys.argv = ["pack_trial.py", str(packed), str(regions), str(work), "--other-days"]; script = source / "prototype/pack_trial.py"
exec(compile(fixed, str(script), "exec"), {"__file__": str(script), "__name__": "__main__"})
script_ = work / "regionmap.js"; text_, times_ = re.subn(r'folder = "regions-(\w+)-\w+/"', lambda found: f'folder = "{ofRegions.name}/"' if found[1] in ofRegions.name else found[0], script_.read_text()); assert times_ == 1; script_.write_text(text_)      # the folder keeps the name it has in the packed page
assert folder if (folder := ofRegions.name) in (work / "regionmap.js").read_text() else False, "another folder of the regions"
program = {path.name for path in work.iterdir() if path.is_file()}
for path in packed.rglob("*"):                    # the data: the same files as before
    name = path.relative_to(packed)
    if path.is_file() and str(name) not in program and not (len(name.parts) == 1 and path.suffix == ".js"): (work / name).parent.mkdir(parents=True, exist_ok=True); os.link(path, work / name)
shutil.rmtree(regions); print(len(program), "files of the program and lists,", sum(1 for one in work.rglob("*") if one.is_file()), "in all")
