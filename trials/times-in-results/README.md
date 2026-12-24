# Travel times beside the search results

`times_in_results.patch` is a trial switch (`times=results`, off by default) for `web/`; pack afterwards. It also fits after `trials/outlines-in-pieces/outlines_in_pieces.patch`. `phone.jpg` shows it: one place (Göttingen), search for "Neustadt", on Wi-Fi.

`times_in_results.mjs <served folder> <off|results> <laptop|phone> <Mbit/s, 0: no limit> <places: 1|3> <none|wifi|cellular|save>` types four names, watches the list every 30 ms and compares the times with the card. The served folder is `docs` with the patch in its packed page.

Results and limits: `ideas/genetics-search.md`, "The answer already in the list of results".
