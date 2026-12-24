# After a good area is found: what next?

Research note, 24 December 2026. What do people do right after the map has shown them a good area, and does the page leave them stuck? Nothing was built.

**In short, two proposals:**

1. **Living: "Names of these places".** Today I see a blue area but have to collect the names of its towns one by one. Then I could copy them all and go on in a flat search.
2. **Meeting, or two people looking for a home: "Copy my marked spots".** Today I can send the others one spot at a time. Then I could send three in one message, numbered, and they answer "2".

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
> **Then I could go on:** one message: "1 Kassel, 2 Fulda, 3 Göttingen", under each the rough time of every person. They answer "2".

- Joins two trials that exist, "Mark this spot" and "Copy as text". The visitor chooses the spots; the page proposes none and does not sort them. Seen and editable before copying; the page sends nothing.
- It also serves two people looking for a home: three areas, one message.
- **Effort: small**, if both trials are kept.
- **Against it, and to be settled first:** times to several spots can give away where somebody lives. "Copy as text" rounds to 15 minutes for that reason. Several spots in one message reveal more than one, so this has to be worked out again. If it is too much, only the names and the average go in.

**Would a visitor notice, and miss it?** Proposal 1: yes for people looking for a home who do not know the region; those who know it need no list. Proposal 2: only the person who organises the meeting.

## Dropped

- **Restaurants, hotels or flats on the map:** a second outside service, and advertising for single companies.
- **A vote on the page:** needs a server or an account; the chat already does it.
- **A link straight into a flat search:** favours one company.

## Limits

No study was found of people who carry a result from a travel-time map into a flat search or a group chat; the step from the studies to our page is my own. The table is about homes more than about meeting places, where the research is thin. Searched: OpenAlex by meaning, six searches in English; the web in German, Dutch and Chinese.
