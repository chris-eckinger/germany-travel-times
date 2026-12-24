# After a good area is found: what next?

Research note, 24 December 2026. What do people do right after the map has shown them a good area, and does the page leave them stuck? Nothing was built.

> **The five rules below no longer hold** (24 December 2026, corrected by the owner). What the visitor copies or saves on purpose may hold the name of every place and its exact time as the card shows it, also for a single place.
> **Why:** a group that looks for a place to meet knows where everybody lives, and the times are the point of the message. And the places on the map need not be anybody's home; they can be any places.
> **What stays:** the page sends nothing by itself, names go without house numbers, "My location" becomes the town, and one short line says before sharing what is in it. The link to one spot is dropped. The calculations of how much times give away stay below as a record; they are no reason for a rule any more.

## Rules for everything that is shared

Agreed with the lead session on 24 December 2026. Hold every new feature against these five lines; the reasons are in [How much do times to several spots give away?](#how-much-do-times-to-several-spots-give-away) and [What does a saved picture give away?](#what-does-a-saved-picture-give-away).

1. **Never one person's times**, not even rounded.
2. **A number only as the average** of at least two people, in steps of 30 minutes, and only in a message about one spot.
3. **Several spots: names and links, no times.** Everybody sees their own time on their own device.
4. **A visitor's own places never go along exactly:** none in a link, no coordinates, no house numbers; in a saved picture the town instead of the street, unless the visitor typed the name ([patch ready](#the-town-instead-of-the-street)).
5. **Named exception, the saved picture:** with one place it shows where that is, almost to the street, and the page says so before saving. Whatever is shared, the visitor sees it first and sends it; the page sends nothing by itself.

**In short, two proposals:**

1. **Living: "Names of these places".** Today I see a blue area but have to collect the names of its towns one by one. Then I could copy them all and go on in a flat search.
2. **Meeting, or two people looking for a home: "Copy my marked spots".** Today I can send the others one spot at a time. Then I could send three in one message, numbered, and they answer "2". **Worked out since: yes, but without anybody's times** ([below](#how-much-do-times-to-several-spots-give-away)).

One single spot is *not* where people get stuck: in Germany the card names the town and the stop.

## What people do next

| Finding | Source | How good |
|---|---|---|
| Before looking at homes, people choose areas. Asked to shade them on a map, they drew two separate areas on average. The most common reason for an area, by far, was being able to reach certain places, mostly work | [Pushkar 1998](https://utoronto.scholaris.ca/bitstreams/c9023dae-0739-4380-9cef-d4c7829836f4/download), English, chapter on search areas read | 253 households around Toronto drew areas; before online portals |
| 40% look in one municipality, another 20% in two, few in more than four. About two thirds want only certain neighbourhoods there. They filter the offers above all by rent, municipality and number of rooms, less often by neighbourhood | [RIGO 2014](https://www.rigo.nl/wp-content/uploads/2018/02/20140501-Hoe-zoeken-woningzoekenden-versie-regio-Rijnmond.pdf), Dutch, parts read | 10,281 people, but social housing only, three regions |
| A large British portal takes a town, a postcode, a station, or an area drawn on its map. Half of the drawn areas in London are 5 km² or smaller, most drawn with few corners | [Rae & Sener 2016](https://doi.org/10.1016/j.cities.2015.12.002), English, read in full | Almost 100,000 drawn areas; one city, one month. Who drew them and why is not known |
| People end up less central than they first looked. In the outer parts they move on along the railway lines, from one town to the next | [TU Munich 2013](https://arc.ed.tum.de/fileadmin/w00cgv/re/Aktuelles/Management_Summary_Wohnungsnachfrage_TUM_01.pdf), German, first half of the summary read | About 1,800 people who had found a home; paid for by housing companies |
| Couples who disagree look in a larger area | [Chen & Lin 2012](https://doi.org/10.1080/02673037.2012.725827), English | 82 households, New York. Abstract only |
| Groups of friends talk less about it than families, decide late, and need somebody who leads. Keeping the peace matters more than the best choice | [Decrop & Pecheux 2004](https://openalex.org/W2140740985), English | 18 groups. Abstract only; leisure in general |
| A good choice is one that leaves nobody unhappy. A summary of where things stand eases the worry of forgetting what somebody needs. Groups prefer their usual messenger to a separate tool | [Delić and others 2024](https://doi.org/10.1145/3640544.3645220), English, read in full | Small group interviews, number not given; the last point is the authors' view |

A personal account from Beijing ([sspai 2020](https://sspai.com/post/59189), Chinese) has the same order: budget, then area by travel time to work, then the search on a portal. It is one person's story.

## Where the page leaves them

Tried on the published page, laptop and phone size, with Frankfurt main station as the only place.

- **One spot: fine.** Sixteen taps around Frankfurt; every card named a stop, 15 of them with a town or district in front ("Near Rodgau-Dudenhofen Hügelstraße"). Exception: "Near Roßbach, Wanderparkplatz", a name that exists many times; the trial "Whereabouts" helps there. Other countries were not tried.
- **An area: names are missing just when its shape is visible.** Left: the whole hour's reach, but most blue islands have no name. Right: the names are there, but a part of the area is out of the picture. On a phone the difference is greater still.
- **Several spots: one at a time.** The trials "Show this spot to others" and "Copy as text" both hold one spot. "Mark this spot" keeps several, but only on one's own device.

![The same area far out, with few names, and closer, with names but cut off](after-the-spot/names.jpg)

## Proposal 1: names of these places

> **Today I'm stuck here:** I see where I could live within an hour. The flat search wants names. I zoom in, write down Egelsbach, Langen, Walldorf, go back, look for the next island.
> **Then I could go on:** I set "Show tiles" to 1 hour, tap "Names of these places" and get "Bad Homburg, Bad Vilbel, Dietzenbach, Egelsbach, Langen ..." to copy.

- Shown only while a time limit is set, for the part of the map in view. In order of the alphabet, without times and without a ranking.
- **Is that a shortlist?** `SPEC.md` rules one out. I think it is not: the visitor sets the limit, and the list says in words what the map shows in colour. But it comes close, so **the owner has to decide**.
- **Effort: medium.** The page's own list of towns is too thin: around Frankfurt it lacks Bad Homburg, Langen and Rodgau, among others. A fuller one could be made from OpenStreetMap, which the page uses and credits already.
- **Against it:** some portals let people draw the area on a map ([ImmoScout24](https://www.immobilienscout24.de/wissen/mieten/immobiliensuche-tipps.html) does, and takes several places at once); then the names are not needed. With a limit of 2 hours the list would be endless, so beyond about 40 names it should only say "zoom in". A town can be half inside; it would count if its centre is.

## Proposal 2: copy my marked spots

> **Today I'm stuck here:** I have three towns in mind for our meeting. I send three links or three texts; in the chat nobody knows any more which is which.
> **Then I could go on:** one message: "1 Kassel, 2 Fulda, 3 Göttingen", each with a link. Everybody opens it, sees their own time, and answers "2".

- Joins two trials that exist, "Mark this spot" and "Show this spot to others". The visitor chooses the spots; the page proposes none and does not sort them. Seen and editable before copying; the page sends nothing.
- It also serves two people looking for a home: three areas, one message.
- **Effort: small**, if both trials are kept.
- **Against it:** each person has to put in their own place once. And the message no longer says how long the others travel; two phrases could say whether it is [about the same for everyone](#can-the-message-still-say-whether-a-spot-is-fair).

**Would a visitor notice, and miss it?** Proposal 1: yes for people looking for a home who do not know the region; those who know it need no list. Proposal 2: only the person who organises the meeting.

## How much do times to several spots give away?

**Rounding to 15 minutes is not enough outside cities, from three spots on.** Whoever has the message can look for all homes in Germany from which the times fit. How many residents live in what is left:

| Times to each spot, as "Copy as text" writes them now (every person and the average, in steps of 15 minutes) | 1 spot | 3 spots | 5 spots | 10 spots |
|---|---|---|---|---|
| Home in a city | 611,000 | 51,000 | 16,000 | 3,600 |
| Home in between | 349,000 | 9,800 | 2,500 | 800 |
| Home in the country | 309,000 | **1,500** | **480** | **220** |

These are medians. In the country, with three spots, fewer than 1,000 residents are left for 38% of the homes. With exact minutes it would be about 130.

**Three messages with one spot each give away as much as one message with three.** So this also concerns the trial "Copy as text" as it is.

**"Only the average" is no way out by itself.** Somebody who knows the other person's home can work back from it. With two people and three spots, country: exact average 185 residents, in steps of 15 minutes 9,400, of 30 minutes 73,000.

What would be enough? My yardstick, not a standard: at least 1,000 residents left even for the worst-off tenth of the homes in the country. Residents left for that tenth:

| In the message | 3 spots | 5 spots | 10 spots |
|---|---|---|---|
| Every person's time and the average, steps of 15 minutes (now) | 180 | 70 | 30 |
| Every person's time, full hours, no average | 6,700 | 1,400 | 210 |
| Average only, steps of 15 minutes | 1,600 | 320 | 80 |
| Average only, steps of 30 minutes | 6,400 | 1,400 | 210 |
| Average only, full hours | 22,000 | 5,700 | 1,100 |
| **Names and links, no times** | **nothing from times** | **nothing from times** | **nothing from times** |

**Advice:**

1. Several spots: names and links, no times. Everybody sees their own time on their own device.
2. If a number has to be in it: only the average, in steps of 30 minutes, for at most three spots and at least two people. With one person the average is that person's time.
3. "Copy as text" for one spot: the same, only the average in steps of 30 minutes, because nobody can know how many such messages somebody sends.

### Can the message still say whether a spot is fair?

**Yes, with one of two phrases for each spot and nothing else:** "about the same for everyone" when the longest and the shortest trip are at most 30 minutes apart, otherwise "some travel clearly longer". Without saying who.

Residents left in the worst-off tenth of the homes in the country, when the reader knows all the others' homes (the lower value of spots within 20 and within 40 km):

| In the message | 3 spots | 5 spots | 10 spots |
|---|---|---|---|
| Two phrases, two people | 27,000 | 10,000 | 1,000 |
| Two phrases, three people | 75,000 | 45,000 | 11,000 |
| Three phrases (up to 30, up to 90 minutes, more), two people | 11,000 | 4,100 | 260 |

- So two phrases stay above the yardstick of 1,000, for up to ten spots; for two people and ten spots only just. At most five spots leaves room. Three phrases do not hold for ten.
- **Never together with an average:** the two were not calculated together.
- **Would a visitor miss it?** Somewhat. Each person sees only their own time and cannot know that another one travels twice as long. But across Germany, with three people, nearly every spot drawn at random gets the second phrase, and then it says little.
- **Advice:** not needed for a first version. If the message with several spots is built and people ask "and for the others?", this is the safe way. The wording was not tried on anybody.

200 homes per group, otherwise as below. Script: [`words_left.py`](after-the-spot/words_left.py).

**How it was worked out.** The page's own engine and timetable, Monday to Thursday, usual parts of the day: times from all 785,379 inhabited tiles in Germany to 1,594 spots. Homes drawn by residents, 300 per group; city means at least 200,000 residents within 5 km, country fewer than 20,000. The tables show spots drawn from the towns within 40 km. With large cities within 300 km as spots, about 6,700 residents are left in the country after three spots and 980 after five (as the text is now); with spots within 20 km, 2,600 and 770. The rows with an average assume two people, and a reader who knows the other one's home exactly.

**Limits.** This is the worst case: the reader knows the exact tile of the spots, the settings and the timetable, and takes the trouble to calculate. The page is public, so it can be done. The other person's home was drawn at random. Whoever puts in a station instead of the home gives away the station. The choice of spots itself hints at a region, with or without times. Germany only. Scripts: [`times_to_spots.mjs`](after-the-spot/times_to_spots.mjs), [`pick_spots.py`](after-the-spot/pick_spots.py), [`residents_left.py`](after-the-spot/residents_left.py).

## What does a saved picture give away?

The trial "Save as picture" protects a lot already: the plate stands in the middle of a field of about 2 km, house numbers are left out, close in no picture is made while a place is in view. **With one place the colours undo most of that, and the title may print the street.**

What the page says before saving: "with the names of your places, without house numbers". Somebody can take that to mean that the home is protected. It says nothing about the colours.

**One place**

| Way to find it | City | In between | Country |
|---|---|---|---|
| **By eye:** middle of the palest green (15 minutes and less), distance from the real place, median | 90 m | 50 m | 100 m |
| **By calculation:** residents left when the colours of up to 400 towns within 60 km are right, median | 2,300 | 850 | 290 |
| The same if one colour in ten may be wrong | 54,000 | 8,700 | 1,400 |
| The same, one in ten wrong, **home outside the picture**, towns 60 to 150 km away | 200,000 | 18,000 | 3,400 |

- By eye it is less exact in practice: far out a pixel is several hundred metres, and the plate covers most of the palest green. In the picture tried, light green still showed above and below the plate.
- The title of that picture read "How long from Kesselbachstraße", an address put in as an example. A street often has only a few hundred residents, so there the name says more than the colours.
- Whoever leaves the home outside the picture is not fully hidden either, but that takes a calculation.

![Detail of a saved picture: light green shows around the plate](after-the-spot/picture-detail.png)

**Two or more places:** no such middle. What is left is mainly the field of about 2 km that the plate shows: 25,000 residents in a city, 1,100 in the country (median). The test with one wrong colour in ten did not narrow that down noticeably. A stricter one was not tried.

**Does the visitor expect it?** Roughly, yes: a map "from my home" shows where it is. Down to the street, after the words "without house numbers", probably not. That is my judgement; nobody was asked.

**Advice: words, no lock.** Many places are a town or a station, and then nothing is given away.

- One place, instead of today's words: **"Shows where your place is, almost to the street. To hide your home, start from a station nearby."**
- Several places: today's words, with "and roughly where they are".
- **Not advised:** one green instead of two (the middle still gives the place away, about 90 m in the country and 460 m in a city), or grey around the place (takes away what the picture is for).
- An ordinary screenshot shows at least as much, and the page cannot say anything there.

**How it was worked out.** 100 homes per group, drawn by residents; the same engine, day and hours as above. "By eye" is the middle by area over all tiles, without the plate and at full sharpness. Script for the colours: [`colours_of_a_picture.py`](after-the-spot/colours_of_a_picture.py). One example was saved on the published page, laptop size, at four zoom levels.

### The town instead of the street

**Patch:** [`town_and_name_alert_c5d0fa03.patch`](after-the-spot/town_and_name_alert_c5d0fa03.patch), for `c5d0fa03` (branch `claude/research-walks-tiles`). It includes the trial "Same names" (`ideas/medical-imaging/name_alert.patch`), which touches the same lines.

| Place | In the saved picture (title and marker) |
|---|---|
| found as a street or an address | its town: "Wiesbaden" |
| two of them in one town, in different districts | "Westend (Wiesbaden)", "Biebrich (Wiesbaden)" |
| spot chosen by tapping | the nearest town of the page's own list: "near Nidda"; "Göttingen" alone within 3 km of its middle (large cities 5 km) |
| two with the same name | the numbers of their markers in the title: "Göttingen (1) and Göttingen (2)" |
| station, town or named place found by searching | its name, as before |
| name typed by the visitor | that name, without house numbers, as before |

On the page itself the street stays. The town is kept beside the place in the browser, also in the visitor's own lists, and is in no link. With "Same names" on, the list says "Wiesbaden, Lindenweg" and the picture still only "Wiesbaden".

**Checked** with `checks/site/town_for_address_check.js` (in the patch), phone view, search answers made up: all 14 passed.

**Not covered:**

- **Places kept from before the change** still show their street or stop until they are searched or tapped again.
- **"Copy as text"** still uses the street wherever it names a place.
- Real answers of the search service were not tried: it cannot be reached from here.

**Why a tapped spot does not keep the name of its nearest stop.** That name gives away much, in cities even more than in the country. Residents who remain (median, and lowest tenth of the homes):

| Home | The marker's field of 2 km alone | Field and stop name together | Called after a street (rough count by word endings) |
|---|---|---|---|
| city | 24,800 (11,100) | 1,300 (440) | 72% |
| between | 6,900 (1,600) | 590 (220) | 49% |
| country | 1,100 (310) | 390 (130) | 36% |

- It matters most for **several places**, where the colours give little away. With one place the colours already show it almost to the street; there the name mainly makes it easy to read off.
- The nearest town comes from `towns.json` (5,977 cities and towns). For these homes it is typically 4 to 6 km away, at most 21 km. A station or stop found by searching keeps its name, as the visitor chose it.
- 100 homes per group, Germany only. Scripts: [`stops_of_tiles.mjs`](after-the-spot/stops_of_tiles.mjs), [`stop_names.py`](after-the-spot/stop_names.py).

## Dropped

- **Restaurants, hotels or flats on the map:** a second outside service, and advertising for single companies.
- **A vote on the page:** needs a server or an account; the chat already does it.
- **A link straight into a flat search:** favours one company.

## Limits

No study was found of people who carry a result from a travel-time map into a flat search or a group chat; the step from the studies to our page is my own. The table is about homes more than about meeting places, where the research is thin. Searched: OpenAlex by meaning, six searches in English; the web in German, Dutch and Chinese.
