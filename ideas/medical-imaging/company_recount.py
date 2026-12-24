"""python3 company_recount.py W PROGRAM OUT.json: what the page counted for the trial "company" (checks/site/company_page_check.js, out=OUT.json) beside the recount from the timetable (company_recount.c). W: export_fine.mjs, days and tiles, with a link "in" to itself."""
import json, subprocess, sys, numpy as np
W, program, out = sys.argv[1:4]; b = np.memmap(W + '/ids.bin', 'u1', 'r'); u = lambda at: int.from_bytes(bytes(b[at:at + 4]), 'little'); A = {}
for k in range(u(12)):
    at = 64 + 40 * k; name = bytes(b[at:at + 24]).rstrip(b'\0').decode()
    if name in ('low', 'high'): A[name] = np.frombuffer(b, '<u4', u(at + 28), u(at + 32))
ids = (A['high'].astype('u8') << np.uint64(32)) | A['low']; order = np.argsort(ids); ids = ids[order]
def tile(text): at = int(np.searchsorted(ids, np.uint64(int(text, 16)))); assert ids[at] == int(text, 16), text; return int(order[at])
for one in json.load(open(out)):
    people = [tile(p['id']) for p in one['people']]; text = subprocess.run([program, W, str(one['limit'] // 3600), str(tile(one['id']))], input='\n'.join(map(str, people)), capture_output=True, text=True, check=True).stdout
    rows = [[int(x) for x in line.split()] for line in text.splitlines()]; page = [p['seconds'] for p in one['people']]; count = [r[2] for r in rows]
    print(f"{len(page)} people: at least half an hour with others: page {sum(x >= 1800 for x in page)}, recount {sum(x >= 1800 for x in count)}")
    for p, r in zip(one['people'], rows):
        if (p['seconds'] >= 1800) != (r[2] >= 1800) or abs(p['seconds'] - r[2]) > 900: print(f"   {p['name']}: page {p['seconds'] / 60:.0f} min, recount {r[2] / 60:.0f}, sets off {(p.get('leaves') or 0) / 3600:.2f} / {r[1] / 3600:.2f} h")
