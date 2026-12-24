# A last safety net for a calculation that stands still

Finished and checked, but not part of the page: the cause of the page that stayed at "Calculating" is repaired in 714e386e. Kept for the case that another one turns up.
`git apply --index trials/standstill/on-714e386e.patch` on 714e386e.

**What it does.** If a calculation is open and nothing has been heard for 8 seconds, the page asks every worker whether it is busy or loading. Only if all of them
answer twice in a row that they have nothing to do, new workers take their place and what is open begins again; what is finished stays. A worker in the middle of a
calculation does not answer and counts as busy. If it stands still a third time without anything finished in between, the visitor is told, with "Try again".

**Checked** (`checks/site/standstill_check.js`, in the patch; 11 of 11 in Chromium at phone and at laptop size, with a worker made to hang on purpose): a tile worker, the search or a helper of the
search hangs, with two places and with a list of 24; afterwards the same values at four points as undisturbed. A processor slowed six times and files that take 2 seconds to answer did not set it off.
Finished 12 to 16 seconds later than undisturbed with two places on a laptop; 12 to 34 with the list.
Moving (laptop) and failed files pass. The check of the stopped search was cut off by a time limit after 7 of 12, all good until then. Not tried in WebKit or on a real phone.
