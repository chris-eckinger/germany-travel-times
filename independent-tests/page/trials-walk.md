# A newcomer's walk through the 44 trials (version 2e9ccb0b, 24 December 2026)

Chromium, phone size 390 x 844 and laptop size 1366 x 768. Every trial opened by its link and "Show me" pressed; about half also used by hand. No page error.

| Trial | Phone | Laptop | What a newcomer stumbles over |
|---|---|---|---|
| times | broken | clear | no time appears on a touch device that does not name its network, nor on mobile data; the strip promises it |
| tapped | broken example | phone only | the example's spot lies under the card; tapping by hand works |
| card | laptop only | unclear example | the example's spot is not to be seen beside the card |
| before | broken example | broken example | no line; by hand it works |
| around | poor example | poor example | "Nobody lives within 1 km" |
| window | unclear | clear once pressed | button has another name than in the strip; on the phone 6 to 7 s without a sign; neither button chosen at first |
| longwalk | unclear | unclear | "most of the trip" is promised, 1 h 33 of 6 h 19 shown |
| firsttap, tidy, level | unclear | unclear | "Example places" without any place |
| waiting | unclear | unclear | the fading is over before one looks |
| all others | clear | clear | |

Several links one after another in the same tab, a new link while an example is calculated, loading again and closing: own places always kept, only the trial of the last link on, also with the list of 49 places.
Not tested: a real phone, Safari, Firefox.

Scripts, copied into `checks/site` of the published version: `walk_trials.cjs <docs> <pictures> phone|laptop [keys]`, `try_trials.cjs` (the same, does what the strip says), `trial_links.cjs` and `trial_links_49.cjs <docs> <pictures>`.
