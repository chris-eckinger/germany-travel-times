# One file of known towns, for the interface branch

Made for claude/equal-countries-ui at 0db21335, without the trials `townlist` and `limits`. Lines that change: in `web/main.js` the import, `loadTowns`,
two times `loadTowns:` ("between", "scale") and the credits; one line in `web/legal-notice.html`; the list of files in `prototype/pack_trial.py`.

    git mv web/towns.json prototype/known_towns.json
    git checkout origin/claude/join-norway -- web/listtowns.json
    git apply trials/known-towns/known-towns.patch

Simpler, if both trials are wanted as well (off by default): merge claude/join-norway. It contains 0db21335 and changes nothing in `docs/`.
Checks: `known_towns_check.js` (its first scene needs `townlist` only as a further trial that must not load anything), `town_for_address_check.js`,
`second_list_check.js` (the tapped spot near Coventry is now called after Royal Leamington Spa, which is nearer and has over 50,000 people).
