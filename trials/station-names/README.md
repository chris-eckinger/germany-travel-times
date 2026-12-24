# A tap on a main station names the station

`git apply trials/station-names/station-names.patch` (only `web/main.js`, made for the page packed in 081b19ae); the check goes to `checks/site/`.

The page names a spot after the first stop in its tile's list, often a neighbouring stop. With the patch the train station with the most trains within 300 m of the tap gives the name; the farther away, the less its trains count (half at 120 m); stations with fewer than 30 trains a weekday do not count. It uses the small station lists the search has already (328 KB compressed, fetched with the first tap, in the background). No new data.

31 places at main stations in 20 countries, laptop and phone size: 30 of 31 show one of the names the check looks for, before 14 of 31.

- The one that fails is Dublin Connolly: the point used is 302 m from the station's point in the list, 2 m beyond the limit. The check therefore ends with FAILED 1. The limit was not stretched to fit.
- "Before" is counted a little too low: of the 17 at least four named the station in other words (Marseille "Gare St Charles", Praha "Main Railway Station", København "Hovedbanegården", London "King's Cross Stn").
- The words are loose for some cities (Göteborg, Luxembourg, Tallinn, Vilnius: any stop with the city's name passes).

Two spots away from stations keep their stop. Checked in Chromium only.
