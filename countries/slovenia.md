# Slovenia: waiting for the file

- The national timetable (trains and buses) is on dujpp.si. The site shows a browser check, so a person has to save the file. It goes to `data/slovenia/raw/sources/ijpp.zip`; the settings are in `countries.json` and `slovenia-sources.json`.
- Then: `./build_country_of_many_files.sh slovenia complete`, after the outline and walking paths exist. This has not been run: names of columns, dates, platforms and the outline relation are to be checked with the real file.
- The licence has to be read on the same page before anything is published.
- The OpenStreetMap extract for the walking paths is also missing: Geofabrik reset the connection and openstreetmap.fr has none for Slovenia.
- Not looked into: whether Ljubljana's city buses (LPP) are in the file.
