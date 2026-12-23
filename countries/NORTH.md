# Joining the north: handover

Released: Sweden with Denmark and Germany (`countries/sweden.md`). Being released: Latvia with Estonia (`countries/estonia.md`).
**Open:** Norway with Sweden, Denmark, Germany and Finland; Finland with Sweden and Estonia. Calculated links lie in `country-data/<later>/links-to-check/link-<earlier>`; packaging does not see them there. When checked, move them one folder up.

1. **Unpack**, once per country: `python3 -I prep/unpack_built.py country-data/<c>/built data/<c>/built`, then `python3 -I walking/unpack_country.py country-data/<c> data/<c>/work`. This needs `border-strip.bin` and `tiles_on_land`, only on the branches that delivered them: `country-sweden` 539ce7e, `country-norway-sweden` 6b0e989, `country-finland-baltics` 22dd1be. Links with Germany or Denmark also need their own full files, which are not in the repository.
2. **Link:** `PARTNERS="finland" ./build_country.sh sweden joining walking`. The later country in `countries.json` holds the link; keep that order. To use a finished link instead, copy it to `data/<later>/link-<earlier>`. The finished walks (`link-tiles.bin`, `link-footpaths.bin`) can be used as they are.
3. **Groups:** `python3 -I prep/link_groups.py data/groups germany denmark sweden norway` (all countries in use).
4. **Check:** `checks/countries_lost.py <countries>` must end with 0; then `countries_doubles.py`, `countries_seams.py`, `countries_through.py`. Package, then `checks/site/country_check.js <country> laptop` and `phone`. Compare the page with and without the new country: no tile may get slower.

**Time and memory:** Norway with three neighbours: joining 11 minutes, walks 14. Lost check with four countries about 10 minutes.
**Clock:** the files of Finland, Estonia and Latvia are already on the German clock, one hour earlier. Do not shift them again. **Days:** in `countries.json`; Norway's Saturday buses are of 9 January.
**Limits:** stations up to 3 km off still match as a trip's last stop (Kalmar in the Danish file). Walks over the sea and of 18.2 hours or more are left out. Tiles out of reach within 24 hours from Hamburg: Sweden 46.3 %, Norway 66.4 % (`empty` in `country_check.js`).

- **Norway:** 0 rides lost, page visits pass. Not released, because 5,592 tiles between Malmö and Ystad get up to 29 minutes slower from Stockholm: Malmö C takes the change times of a German coach stop. Measure again once the page takes the change times of the station's own country. Two groups: `denmark-sweden-norway`, `germany-sweden-norway`. Twice, harmless: bus 111 Halden - Strömstad, coaches Oslo - København.
- **Norway - Finland:** trips compared, 8 buses a day cross, none in both files. Walks not calculated: stopped after more than 15 minutes.
- **Finland - Sweden:** ships Helsinki, Turku, Mariehamn - Stockholm only in Finland's file; its two harbour stops, both named plainly "Stockholm", have walks to tiles (14 and 9) but **no footpath to a Swedish stop**, so nobody can change there yet: solve this first. Haparanda/Tornio: one common station, 24 footpaths each way. Not checked further.
- **Finland - Estonia:** 17 ships a weekday Helsinki - Tallinn, only in Finland's file; walk of 342 s to Vanasadam. No tile gets slower from Helsinki is still to be measured.
- **In no file:** Eckerö Line, Eckerö Linjen, Vaasa - Umeå, Paldiski - Kapellskär, Color Line, Helsingborg - Helsingør, Göteborg - Frederikshavn, Trelleborg - Germany.
