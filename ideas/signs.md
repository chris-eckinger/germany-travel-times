# Signs: which information belongs at which decision

24 December 2026. Field: signs in airports and hospitals. Question: what can the page leave out? Nothing was built; the "after" pictures are made by changing the finished page in the browser (`signs/walk.js`).

**The principle.** The handbook for American airports: a traveller gets information "on a need-to-know basis". At the gate only baggage claim and ground transport are signed; exit, taxis and car parks follow at baggage claim, where they are decided. Overload is "too much information on one sign" or "too many signs in a given area" ([FAA Advisory Circular 150/5360-12F](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150_5360_12f.pdf), sections 1.5.3 and 1.5.4 and passages found by word search). It also asks to say important things more than once along the way. So a repetition at the *next* decision is fine, a repetition on the *same* sign is not.

**Looked at:** the live page 34573cc0 without trials, 390 px and laptop (1366 x 800). Path A: a place to meet for three friends (Köln, Leipzig, Stuttgart). Path B: living near work (Darmstadt).

## Step by step

| Step | What is decided | What is needed | Too early, twice or needless |
|---|---|---|---|
| Page opens | whose place first? | search field, map | phone: nothing. Laptop: direction, day, slider, hours, two notes on them, countries, "Clear" and "Save as": 22 controls, 202 words |
| Result chosen | is this the spot? | name, blue button | residents in this tile; town buses in Delmenhorst |
| First map | A: who is next? B: where is it quick? | map, legend, search | the card of the visitor's own place with a grey button that does nothing; the question about weights, with one place |
| Second, third place | A: which area suits all? | map, legend, slider | nothing on the phone |
| A tile tapped | is this one good? | time, each person's time, "quicker than here?" | town buses in Delmenhorst, every time; with one place the same time twice |
| Panel opened (phone) | other day, direction, longest trip? | the switches; they are first | nothing at the top; below, 5,900 of 6,750 to 7,060 pixels are "About" |

## Five things to remove or move, in order of gain

### 1. Close the card of the first place once its map is there

The visitor has just added the place. The card says "This is your place", the residents, Delmenhorst, and a grey button that cannot be pressed. On a phone it covers 185 pixels of the new map, at the moment the map is meant to speak. After the second place no card stays open (decided on 23 December); this is the same rule for the first.
**Watch out:** the dot on the spot goes with the card; from far out nothing then marks the place. That is so today from the second place on; the trial `dots` mends it.

### 2. On the card, only what concerns this trip

Three lines go: the sentence on town buses where none are missing, the residents, and "← Darmstadt Hauptbahnhof: 1 h 19" directly under "1 h 19" when there is only one place. The card shrinks from 265 to 211 pixels, before the first place from 167 to 112. With several places each person's time stays, and so does "Where is it quicker than here?".
**Exists already:** `gaps=near` says the sentence only where it is true; it must stay there. Earlier readers named the same three lines (`research/averages.md`, branch research-reading-maps). The wording of the card is with the owner.

![Phone, before and after in pairs: spot chosen, first map, tile tapped](signs/2-phone-cards.jpg)

### 3. "About" and all sources behind one line

Seven eighths of the panel are one text with the sources of 22 countries, and it grows with every country. Folded, the panel on a phone is 995 instead of 6,858 pixels long with one place. Legal notice and privacy stay in view.
**Watch out:** "timetables and all sources" in the legend must open the fold and lead there. Whether one tap is enough for each licence has to be checked before building.

![End of the panel on a phone, before and after](signs/3-end-of-panel.jpg)

### 4. Laptop: before the first place only what already works

Direction, day, slider and hours change nothing while there is no place. Without them, "Countries" and "Calculations": 9 instead of 22 controls, 124 instead of 202 words.
**Exists in part:** trial `level=first`. **Found on the way:** alone it makes the first screen *fuller* in words: 307 instead of 202 (with the trial section itself hidden, as it would be later), because "Calculations" and the long "About" text move up into the free space. So number 3 has to come first or together with it, and "Countries" and "Calculations" have to go too.

![First screen on a laptop, before and after](signs/1-first-screen.jpg)

### 5. Ask for weights from the second place on

"How many people, or how many trips, for each place? Only the ratio counts." With one place there is no ratio. The question and the field with the 1 can wait; the name of the place then has room ("Darmstadt Hauptbahnhof" instead of "Darmstadt Hauptba").

![Laptop, first map, before and after; also shows number 1](signs/4-laptop-first-map.jpg)

## Left as it is

- The three switches at the top of the phone's panel, the legend, the slider: each is needed at its step.
- The time by part of the day on the card: the owner's decision.
- The pointer's label on a laptop repeats the card after a click. It disappears with the next movement.

## Limits

One walk each by somebody who knows the page; no visitor was watched. Chromium, no real phone. Words and controls are counted by a program: what is in view and not covered. That fewer words help here is the handbook's view, not measured on this page.
