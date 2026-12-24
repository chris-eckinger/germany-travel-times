# Joined trains: does one stay seated? (prepared 24 December 2026)

`joined.py <dump before> <dump after>` lists every trip that was two trips before. Dumps come from `any_dump.mjs`. From that list about 20 trains are looked up in these official sources, all valid from 13 December 2026:

| Country, place | Source | How it says "one train" |
|---|---|---|
| Germany, S5 at Hamburg-Neugraben | hvv, line timetable S5 | one column from Elbgaustraße to Stade; on the first page every second or third train ends at Neugraben |
| Germany, S5 at Gößnitz | Die Länderbahn, notice on the works at Werdau | "run through between Halle / Leipzig and Zwickau by way of Glauchau", with train numbers of both parts |
| Germany, RB2 at Zwickau | Die Länderbahn, timetable RB2 | one column |
| Germany, S31/S32 at Ubstadt, RE22 at Regensburg | no timetable for 2027 found yet | |
| Denmark, Varde and Herning | DSB, tables 84 and 71 | an "s" beside the time means change of train; none means the train goes on |
| Czechia | line tables 190, 199, 220 | "2146 / 8056 České Velenice - Dívčice" with days |
| South Tyrol, San Candido and Brenner | südtirolmobil, tables 400 and 100 | one column with one train number |
| Spain | nothing readable found yet | |

The national Czech file (`cz_through.py`) keeps the two parts of all 267 listed pairs apart, so it neither confirms nor denies them.
