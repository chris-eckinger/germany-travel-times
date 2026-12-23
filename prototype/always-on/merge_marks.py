# merge_marks.py --pack <dump folder> <result folder> <name>     packs the marks of a dump folder
# merge_marks.py <dump folder> <result folder> ...               puts the results of several machines together: a ride is in the table when one of them wants it
import glob, os, re, sys, zlib, numpy as np
names = lambda: [f"marks-{kind}{ticket}" for kind in ("weekday", "friday", "saturday", "sunday") for ticket in ("", "-ticket")]
if sys.argv[1] == "--pack":
    dump, result, name = sys.argv[2:5]
    for marks in names():
        if os.path.exists(f"{dump}/{marks}"): open(f"{result}/{marks}.from-{name}.zz", "wb").write(zlib.compress(open(f"{dump}/{marks}", "rb").read(), 9))
else:
    dump, folders = sys.argv[1], sys.argv[2:]
    done = {kind for folder in folders for file in glob.glob(f"{folder}/marks-*.zz") for kind in re.search(r"from-(.*)\.zz", file)[1].split("-")}      # a share also holds rides of the days beside it, so a file alone does not prove that its day was done
    missing = [kind for kind in ("weekday", "friday", "saturday", "sunday") if os.path.isdir(f"{dump}/{kind}") and kind not in done]
    if missing: raise SystemExit("nobody has done: " + ", ".join(missing))
    for marks in names():
        files = sorted(file for folder in folders for file in glob.glob(f"{folder}/{marks}.from-*.zz")); kind = marks[6:]
        if not files: print(marks, "none"); continue
        rides, total = os.path.getsize(f"{dump}/{kind}/hop_flags.Uint8Array"), None
        for file in files:
            one = np.frombuffer(zlib.decompress(open(file, "rb").read()), "u1")
            if len(one) != rides: raise SystemExit(f"{file} has {len(one)} rides, the timetable {rides}: made from other timetables")
            total = one.copy() if total is None else np.maximum(total, one)
        total.tofile(f"{dump}/{marks}"); print(marks, int((total > 0).sum()), "rides from", ", ".join(re.search(r"from-(.*)\.zz", file)[1] for file in files))
