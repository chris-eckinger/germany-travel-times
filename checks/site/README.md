# Checks of the website (step 2)

```
python3 -I package_site.py        # build site/ first
node checks/site/site_check.js    # all checks, laptop size then phone size; about 4 minutes
node checks/site/site_check.js phone    # one size only
```

Needs Node with Playwright and its Chromium. The script serves `site/` itself on port 8791, prints one line per check and ends with `PASSED` or `FAILED`. It writes `results.json` (timings per calculation, memory, zoom levels) and screenshots at twice the pixel density into `screenshots/`.

What it does at each size: search "Oberursel Bahnhof", add it; add Frankfurt Hbf through the station-name search; add a third place by a tap on the map; wait for three calculations to the places, look at Germany, a region and the city (screenshots 4, 5 and 11) and check the fixed colour ranges and the legend, then three from the places (Monday–Thursday); change the daypart; set two weights to 0 and run one Friday calculation, then one Sunday calculation (Sunday's tables need the most engine memory of the four kinds of day), and count the tiles without a connection on Sunday; flip the switch to "D-Ticket only" (one new calculation; no tile may get faster, the Berlin Hbf tile must be at least an hour further away and still connected; legend, status line and About text must say so) and back to "All connections" (the earlier result must come back without a calculation); reload and confirm that no data file is downloaded again. A last run blocks the map service and the search service.

**Tested against a supplied answer only:** the Photon address search. Photon cannot be reached from the build machine, so the script answers the page's request itself with a reply in Photon's GeoJSON format. The fallback over the station names, the background map (OpenFreeMap) and everything else are tested for real.

**Memory figures:** "engine memory" is the size of the WebAssembly memory. "Largest page process" is the peak resident memory of the browser process that holds the page and its worker, read from the system; in this headless Chromium the map is drawn by software, so the figure is higher than on a device with a graphics chip.
