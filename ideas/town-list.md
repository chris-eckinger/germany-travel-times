# The list of towns: find it, and send it to a chat

![Three screens: the line under the filters, the list with ticks, the message in a chat](town-list/town-list.jpg)

A drawing, not built. Times are read from the page (Mon–Thu, by day); values marked * are made up.

## What the numbers say first

From Leipzig, Kassel and Hannover, without a filter:

| | Average | Leipzig | Kassel | Hannover |
|---|---|---|---|---|
| Kassel (1st) | 1 h 50 | 3 h 48 | 9 min | 1 h 32 |
| Hannover (2nd) | 1 h 53 | 3 h 57 | 1 h 36 | 5 min |
| Fulda (about 6th) | 2 h 09 | 2 h 56 | 1 h 25 | 2 h 05 |

- **The top of the list is often the starting places themselves**, then their suburbs. With 49 places, eight of the first twelve towns lie in and around Frankfurt.
- **The average hides the long trip.** Fulda is 19 minutes behind on average and saves Leipzig almost an hour. So each place's own time belongs in the message.

## 1. Where

**As the end of the sentence: a fifth row below "whole map shown, no filters", with › instead of ▼.** From where, when, how, which areas, and then the result. Whoever has just set a filter has the finger there. It appears once the map has colours. Phone and laptop alike. The entry behind "⋯" goes, so there is still only one.

Price: about 40 pixels of map on a phone. If that is too much: a line of text in the legend box, which already explains the colours. Less visible.

## 2. Name

**"Show the towns as a list"**. My first try was "19,465 towns as a list". Both readers would have found it, but the number put them off: "who reads that?", "sounds like a phone book". The number now stands inside the list.

## 3. What lands in the chat

**Ticked towns.** Each row has a box; the button says "Copy the 3 ticked towns". Nothing ticked: "Copy the 5 quickest", and the 5 can be changed: 5, 10, 50, all. The list itself has no rule; only the message is short.

**One button for both.** A copy can carry two forms at once: plain lines and a table. A chat takes the lines, a spreadsheet the table, with the same towns and one column for each place. Tried in Chromium: a plain text field got the lines, a field that takes formatting got the table. Not tried: WhatsApp, Signal, Telegram, Excel, an iPhone. Mail and Teams will probably show the table, which is fine there.

**Each place's own time: up to 6 places, else the longest and its place.** Settings in one line, the plain address of the page at the end, no link that promises the same map.

### 3 friends, no filter, nothing ticked

> The 5 quickest of 19,465 towns, one way from Leipzig, Kassel and Hannover
> By public transport, door to door, waiting included. Usual time by day, Mon–Thu
>
> Kassel
> Leipzig 3 h 48 · Kassel 9 min · Hannover 1 h 32
> average of the 3: 1 h 50
>
> Hannover
> Leipzig 3 h 57 · Kassel 1 h 36 · Hannover 5 min
> average of the 3: 1 h 53
>
> Göttingen
> Leipzig 3 h 53 · Kassel 1 h 06 · Hannover 1 h 01
> average of the 3: 2 h 00
>
> Guxhagen
> Leipzig 3 h 45 · Kassel 44 min · Hannover 1 h 55
> average of the 3: 2 h 08
>
> Fulda
> Leipzig 2 h 56 · Kassel 1 h 25 · Hannover 2 h 05
> average of the 3: 2 h 09
>
> Map: [address of the page]

With three ticks it is the message in the picture.

### 49 places, three towns ticked

> 3 towns, one way from 49 places
> By public transport, door to door, waiting included. Usual time by day, Mon–Thu
>
> Frankfurt: average 3 h 24, longest 6 h 50*, from Greifswald*
> Köln: average 3 h 39, longest 8 h 05*, from Greifswald*
> Fulda: average 3 h 40 (the list gave it only as "about"), longest 6 h 35*, from Greifswald*
>
> Map: [address of the page]

### One person, to three places

> 3 towns, one way to Köln, Bonn and Düsseldorf
> By public transport, door to door, waiting included. Usual time by day, Mon–Thu
>
> Brühl
> Köln 40 min · Bonn 36 min · Düsseldorf 1 h 13
> average of the 3: 50 min
>
> Leverkusen
> Köln 38 min · Bonn 1 h 14 · Düsseldorf 40 min
> average of the 3: 51 min
>
> Troisdorf
> Köln 46 min · Bonn 51 min · Düsseldorf 1 h 16
> average of the 3: 58 min
>
> Map: [address of the page]

## 4. List and map

- **To the map:** tap the name. The map goes there and its card opens. The card then has "‹ Back to the list".
- **Back:** the same scroll position, the ticks kept. The browser's back button does the same.
- **Ticked towns get a small mark on the map**, so one sees whether three ticks are three areas or one. The page has "☆ Mark this spot" already; the tick could be the same thing.
- The list covers the whole map and does not change when the map moves.

## 5. What not to do

- **No numbers 1, 2, 3 before the towns, no "best", "top" or "recommended".** Both readers felt that the first row is the best one even so. The line "longest 3 h 57, Leipzig" in each row works against it.
- No average without the single times. No message of thousands of lines unless "all" was chosen.
- No poll, no ready question ("Which one?"). The group writes that itself, and it may be one person.
- No "about 2 h 10" next to "2 h 09": work out the exact times of the rows in view and of the towns to be copied.
- No two spellings: the list says "Hanover" where the visitor's place is called "Hannover". Use the visitor's.
- No rule that leaves out suburbs or the starting places.

## The two readers

Two simulated readers (a language model, not people) saw the first drawing.

| What they misunderstood | Changed |
|---|---|
| "19,465" feared as endless; with nothing ticked, all of them would be copied | number out of the name; the button says how many |
| "First 5" of what? | "the 5 quickest" |
| "Average of the day without nights": of people or of times? My 7:30 train? | "average of the 3", "usual time by day" |
| One way or both? With waiting? | "one way", "waiting included" |
| A blue underlined name could open Wikipedia; are the ticks lost? | open: a pin instead of the underline would help |
| For a spreadsheet they expected a mess in one column | open: they cannot know about the table. "Also for a spreadsheet" in small print below the button |
| Mon–Thu, for a weekend trip | not a matter of the list: they had not set "When" |

Both understood the single times at once. The one from Leipzig answered with "Fulda please, it's under 3 h for me", which is what the message should bring about. The new wording has not been tried on readers.

## What it rests on

- [Parady and others 2023](https://doi.org/10.1007/s11116-023-10426-9): 217 groups of 3 to 5 chose a restaurant in their chat. They compared concrete places, and access for the group counted for more than one's own (77% against 59%).
- [Romero and others 2017](https://doi.org/10.1145/3018661.3018725), 1.3 million Doodle polls: early answers steer the later ones. Hence several towns in one message. That step is my conclusion.
- A WhatsApp poll takes at most 12 answers, according to several guides (not checked with WhatsApp). A handful of towns fits, a long list does not.

## Weakest point

Ticking is work, and whoever does not tick sends the five quickest, which are often the starting places and their suburbs. The page could only avoid that with a rule, and rules are not wanted.
