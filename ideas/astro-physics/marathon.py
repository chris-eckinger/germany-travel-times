"""Idea 55: how many state capitals in one day? python3 marathon.py <engine.c> <inputs.h> <folder where hits.py has built> <input folder>. Main stations: the stop with the most train calls within 1 km."""
from hits import *
C = {"Stuttgart": (48.784, 9.182), "Munich": (48.140, 11.558), "Berlin": (52.525, 13.369), "Potsdam": (52.391, 13.067), "Bremen": (53.083, 8.814), "Hamburg": (53.553, 10.007), "Wiesbaden": (50.071, 8.243), "Schwerin": (53.635, 11.407), "Hanover": (52.377, 9.741), "Duesseldorf": (51.220, 6.794), "Mainz": (50.001, 8.259), "Saarbruecken": (49.241, 6.991), "Dresden": (51.040, 13.732), "Magdeburg": (52.130, 11.627), "Kiel": (54.315, 10.132), "Erfurt": (50.973, 11.038)}
mode = stream(IN + "/weekday.bin", "trip_mode", "u1"); arrive = stream(IN + "/weekday.bin", "hop_arrival_station", "<i4"); hm = np.repeat(mode, length); w = np.bincount(arrive[hm == 2], minlength=S)
ids = []
for n, (y, x) in C.items():
    d = np.hypot((sla - y) * 111.2, (slo - x) * 111.2 * .63); k = np.flatnonzero(d < 1); b = k[np.argmax(w[k])]; ids.append(int(b)); print(n, "train calls a day", w[b], f"{d[b]:.1f} km")
subprocess.run(["clang", "-O3", "-msse4.1", "-w", "-I", W, "-o", W + "/marathon", HERE + "/marathon.c", "-lm"], check=True); names = list(C)
ticket = stream(IN + "/weekday.bin", "trip_deutschlandticket", "u1"); (ticket != 0).astype(np.uint8).tofile(W + "/ticket.keep"); print("trips with the D-Ticket", (ticket != 0).mean(), np.unique(ticket))
import re
for title, env in (("ALL TRAINS", {}), ("D-TICKET ONLY", {"KEEP": W + "/ticket.keep"})):
    r = subprocess.run([W + "/marathon", IN, ",".join(map(str, ids))], capture_output=True, text=True, env=dict(os.environ, **env)); print(title); print(re.sub(r" (\d+)@", lambda m: " " + names[int(m[1])] + " ", r.stdout), r.stderr[-200:] if r.returncode else "")
