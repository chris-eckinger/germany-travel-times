# A tap on a main station names the station

`git apply trials/station-names/station-names.patch` (only `web/main.js`, made for the page packed in 081b19ae); the check goes to `checks/site/`.

The page names a spot after the first stop in its tile's list, often a neighbouring stop. With the patch the train station with the most trains within 300 m of the tap gives the name; the farther away, the less its trains count (half at 120 m); stations with fewer than 30 trains a weekday do not count. It uses the small station lists the search has already (328 KB compressed, fetched with the first tap, in the background). No new data.

31 main stations in 20 countries, laptop and phone size: right names 31 of 31, before 14 of 31. Two spots away from stations keep their stop. Checked in Chromium only.
