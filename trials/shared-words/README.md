# Saved picture and copied text: which trips they show

With "D-Ticket only" chosen, the title of the map says so, but the saved picture and the copied text did not. `ticket-in-picture-and-text.patch` adds the words to both, on the published state: it applies to `web/main.js` of 1b816bc2 (`patch -p1`). The interface branch has the same change already, with "longer changes" as well.

Check: `node checks/site/shared_words_check.js <site folder> <page>`. Tried in Chromium on a copy of the published page, laptop size.
