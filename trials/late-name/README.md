# A tapped spot gets its name even when the walks come late

A spot tapped before the walks of its area had arrived kept its coordinates as a title ("52.5259° N, 13.3710° E" at Berlin Hauptbahnhof): its name was asked for once, too early, and never again. Now the card asks again each time it is drawn, until the name is there.

`live-late-name.patch` is for the source of the published page: `patch -p1` on `web/` of 1b816bc2 with `trials/shared-words/live-words.patch` and `trials/same-tile-names/live-names.patch` already in it. The interface branch has the change already.

Check: `node checks/site/late_name_check.js <site folder> <page> [phone|laptop]`; it needs a page with trials. It fails on the trial page without the change and passes with it (Chromium, phone and laptop size). Not tried on the packed published page.
