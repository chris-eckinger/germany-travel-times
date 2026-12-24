# Ideas from medical imaging: a full picture from few measurements

23 December 2026. `SPEC.md` ranks above this note. Nothing here is on the page. Programs: `ideas/medical-imaging/` (`run.sh` says how).

## In short

| | Idea | Kind | Outcome |
|---|---|---|---|
| 1 | **Reading the data like an X-ray:** compare each area with itself on another day | method | found areas on the live map whose service is missing on some days |
| 2 | **"Longest trip" for long lists** from 2 to 9 places instead of all 49 | method | 99.8 to 100% the same colour |
| 3 | **A subtraction picture:** "Sunday minus weekday" as a view | inspiration, became a method | picture made; evidence from radiology is good; not tried with visitors |
| 4 | **How exact is exact enough:** compare with how unsure the walking speed is | yardstick | walking 4.2 instead of 4.8 km/h changes 6% of the colours |
| 5 | **Motion correction:** a finished picture moved to a neighbouring place | method | 1 km away 98%, 3 km 96 to 97%, 10 km 90 to 93% the same colour |
| 5b | **Golden order:** calculate the places of a long list in an order in which every stage is already a balanced picture | method | after 4 places 89% the same colour and next to nothing off by two; 20 places in any order do not reach that (87%) |
| 5c | **Shared day shapes:** a tile keeps its mean and the number of a shape that its neighbours share | method | all 24 hours of a place in about 2 to 3.6 bytes a tile instead of 48, never more than one colour step off; another part of the day 4 to 18 times as fast as today |
| 5d | **Three areas instead of one number:** within the limit whenever you leave, only at a well-chosen time, never | inspiration, became a view | two pictures made, one with a limit, one without (what a well-chosen time gains); with a limit "well-chosen time" adds about half as many tiles again to what is always within 2 or 3 hours; not tried with visitors |
| 5e | **Supply areas:** block one main station after the other and see which tiles lose time | method, new view | picture made; from Göttingen 16 stations feed 78% of the tiles, 18% of those hang on two; 1.5 to 2 seconds per station here; not tried with visitors |
| 5f | **A small town in a large tile:** start the walk of a large tile where its residents are, not at its centre | method | middle error 0.8 to 1.1 instead of 2.2 to 2.8 minutes, 9 of 10 tiles within 3 instead of 7 to 8; costs the visitor nothing. **Dropped by the owner**, who sees no gain in it |
| 5g | **Nerve bundles:** all quickest trips from one place to every resident, laid on top of each other | method, new picture | picture made; 12 stretches carry half of all kilometres; 7 seconds for each departure minute here; not tried with visitors |
| 5h | **Travelling together:** the same bundles for a group on its way to a meeting: who sits in the same train? | **built as a trial** (`company.patch`), off by default | 20 people from 20 places share 61% of the riding time at the quickest meeting place, 5 people 21%; the card says "10 of 12 can travel at least half an hour with others", 5 to 29 seconds after a press; not tried with visitors |
| 5i | **The way home, minute by minute:** one row per person, across it the minute the meeting ends | method, suggestion | the right minute saves the group of 47 in Göttingen 14 to 21 minutes a head against ending on the full hour, for nothing; in six towns 0 to 41; not tried with visitors |
| 5j | **"Half an hour less for this one":** a direct wish instead of a weight | method, suggestion | counting one person double changes nothing for them in 44% of groups of 5, 70% of 10, 91% of 20; the wish does what it says and names its price; not tried with visitors |
| 5k | **Hear the map:** a pulse that is high and quick where it is near, low and slow where it is far | method, trial page | runs by finger, mouse and arrow keys, no errors; nobody has listened yet |
| 5l | **Late for its distance:** what is surprisingly near, what surprisingly far? | method, suggestion | from Göttingen München is reached 2 h 44 sooner than usual for its distance, Prüm in the Eifel 3 h 42 later; 71% of this belongs to the region, whatever the start; not tried with visitors |
| 5m | **A map to hold in the hand:** each colour a terrace, the start is the summit | method, suggestion | printable model made and checked by program (closed, 114 x 150 x 18 mm); not printed yet |
| 5n | **The ranking from 256 searches** instead of about a million | method, for "average time to everybody" only | 160 tiles checked against the full count: off by 1.1 minutes in the middle case, order practically the same (0.9998). Local measures need a search from each tile, but one that stops after two hours: 6 to 7 times cheaper and practically exact |
| 5o | **A growth chart for places:** how quickly the country opens up from here, against bands of all homes | method, suggestion | picture for four cities made; needs no extra search for the chosen place, only a small stored table |
| 5p | **The window:** all colours for the few minutes that decide, counted from the best place | method, suggestion as a second view | picture for five places made; within an hour of the best place 7 colours instead of 2; no new calculation |
| 5q | **Every resident the same room:** the map stretched the way the brain draws the body | method, a picture beside the map | from Göttingen 19% of the land but 31% of the residents are within 4 hours; the stretched picture shows 27%; 3 seconds of work once for all places; the shape takes getting used to |
| 5r | **A peephole through the colours:** hold a spot, and the streets below stand clear | method, suggestion | mock-up from the real page: street names of the background nearly vanish under the colours, inside the hole they are as clear as on a street map; no calculation |
| 5s | **The best-connected tile stands for its group:** zoomed out, good spots are no longer overlooked | method, measured | of the areas with a really good tile the zoomed-out map shows 13 to 23% today, 92 to 100% with a stand-in fixed beforehand; price: land within an hour of one place looks 1.6 times its size (today 0.96) |
| 5t | **A railway line pulled straight:** the travel time as a mountain profile, every station a valley | method, picture, suggestion | Göttingen to Basel, 570 km: 33% of the way is over half an hour slower than some point farther on; one sees at once that farther can be quicker |
| 5u | **"Better like this, or like this?"** One question between two towns instead of a setting for fairness | method, tested by calculation, suggestion | between "only the average" and "only the longest trip" there are usually just 2 places to choose from; showing both, the better one is on average 0.5 to 2 minutes from the best for the group's wish, the best average alone 5 to 32 |
| 5v | **The scout view first:** all trains plus the buses within 30 km, the rest by a stored extra time | method, tested by calculation | Germany: a search in 0.04 instead of 1.0 s (to the places 0.07 instead of 1.5); right colour for 92 to 93% of the tiles, both ways; Sweden 91% and Spain 92 to 93% if long-distance buses count too, but single places clearly worse; useless for naming the best tile |
| 5w | **Does the quick picture know where it is wrong?** As in elastography, hide what was measured badly | method, half failed | on average yes (promised 85%, kept 81 to 87%), but it does not notice its bad places (promised 86%, true 55%). Their cause: the first bus to the main line is missing; 60 instead of 30 km around the place helps |
| 5x | **Trips you know on the time scale:** "Hamburg" and "Berlin" stand at the colour of their time | suggestion, picture | 5 to 8 known towns find a place on the scale for each of 47 places, without a further search |
| 5y | **Ten people instead of a curve:** ten residents of Germany, each in the colour of their trip | suggestion, picture | two of 47 places differ in 6 of the 10 people on average, only 2% of the pairs look alike; no further search |
| 5z | **Which way out?** Germany coloured by the line on which one leaves the place, as doctors colour the brain by its arteries | method, new picture, suggestion | picture for three places; three ways serve nearly all of Germany from Göttingen; one quick search per hour of start |
| 5za | **Where does the time go?** The way in tenths, and the minutes each tenth takes, as heart doctors look for the narrow spot in an artery | method, for the card, suggestion | picture; on trips of 3 to 4 hours the first 10 km are 3% of the way and 14% of the time |
| 5zb | **Where should I pick you up?** The best station for guests to a place, a short drive included, as a doctor tries out beforehand which narrow spot is worth opening | method, new answer for the card, suggestion | with 15 minutes at the wheel six in ten longer trips get at least 10 minutes shorter, typically 21; the nearest station gives 15 minutes on average, the best one 27 |
| 5zc | **Where could we stop on the way?** Two maps added, from the start and to the goal, as a program finds the course of an artery between two points | method, new answer for two places, suggestion | 1,720 trips between cities: the cheapest city costs 6 minutes more on the way, the one nearest to the straight line 51; works with the maps the page has. As a list of names, not as a colour |
| 5zd | **A rule of thumb:** a minute per kilometre, and something for each end, as emergency doctors guess a child's weight from its age | one sentence for the page's explanation, suggestion | within a quarter of the calculated time in 79% of 186,330 trips; two small towns cost as much as 180 km |
| 5ze | **How long can I stay in my seat?** The longest stretch in one vehicle, as sleep doctors ask for the longest unbroken sleep | one line in a trip's details, suggestion | of two trips equally long (4 to 6 h) one has 50 minutes more in one seat (middle); a gentler hour costs up to 15 minutes and gives 30 or more in one seat for 10% of trips |
| 5zf | **The week at a glance:** all hours of all days as a small coloured grid, and one figure, "within an hour in 118 of 168 hours". From the one-page report for diabetes | picture in a tile's card, suggestion | two homes with the same average (45 to 55 min) differ by 16 hours a week in the middle, by over 42 in every tenth pair |
| 5zg | **Say only what is unusual:** instead of many extra lines in a tile's card, one line, and only where something is out of the ordinary. From laboratory reports | rule for the card, suggestion | six possible lines, 260,000 pairs of home and place: 81% need none, 12% one, 7% more |
| 5zh | **The grain of the country:** which way is it quick from here? Little dashes over the map point along the quicker direction. From pictures of nerve paths in the brain | method, works as a picture, suggestion | from 2,801 starts in Germany: along is 13% quicker than across in the middle case, 27% in every tenth; two halves of the data agree to 6 degrees. The Upper Rhine, the Lower Elbe and the star around Berlin appear by themselves |
| 5zi | **The right section of the map:** show a single place closer than now. From setting the length of a CT scan by the patient | method, clearer picture; **trial built, off:** `opening=closer` | places whose view is over 80% one colour range: phone 42% -> 6%, laptop 43% -> 22%. No slower |
| 5zj | **All places at once, not one after the other:** the page's quick way for long lists already from 3 places on. From ultrasound that lights up the whole picture in one go | method, speed, measured in the page | the same picture. Laptop, 8 places: complete after 14 to 15 instead of 30 to 31 s; phone size, 6 places: 14 instead of 33 s; less memory. Price: a changed weight takes 2 to 4 s instead of 0.2 to 0.4 |
| 5zk | **The machine's settings measured again:** six limits of the page that were set once. From CT, where the dose differs up to fourfold because of settings | check, measured in the page | the other limits are well set. Left over: a third search helper on phones, 5 places 9.8 instead of 11.8 s for 130 to 170 MB more; only with 5zj and after a try on a real phone |
| 5zl | **No reading, no needle:** the filter slider shows no knob before the first result. From the displays of measuring devices | small repair, checked in the page | today the knob stands in the middle while the first map is calculated, as if a filter were set, then jumps. With three lines it appears where it belongs |
| 5zm | **Still moving:** after a place is added with Enter, the map stays at street level instead of showing the travel times. From an irradiation machine that did not notice changes while its magnets were moving | repair, checked in the page | one Enter: today 500 m on the scale bar, repaired 10 km (laptop) or 20 km (phone). Two lines. The published page has the fault too |
| 5zn | **Same setting, same map?** Random presses in the middle of calculations, then the same setting in a fresh browser. From the check of infusion pumps | check, in the page | 36 of 36 random sequences end in exactly the same map. On the way: one rare script error with two quick presses at the start, one-word repair |
| 5zo | **Where on the scale am I?** A test result is understood better as a mark on a coloured scale than as a number alone. From letters with laboratory results | trial, in the page | the field of the tapped tile is framed in the legend; right in 14 of 14 tries; picture. Effect on people not tested |
| 5zp | **Handed over completely?** Does whoever opens a link see what the sender saw? From handing over patients between shifts | check and repair, in the page | "Longest trip" and the time filter are lost without a word, and an old filter of the receiver changes the sent map; small repair, all cases right after it |
| 5zq | **Does the count come out?** Counting to the end, as with the sponges before a wound is closed | check and repair, in the page | in three of the six ready-made lists the finished map keeps saying "at least 7 of your 8 places so far"; one line, right after it |
| 5zr | **A photo beside the name.** Search results with a small outline of the country and a dot, as hospitals show the patient's photo so that nobody mixes up two people | trial, in the page | works on laptop and phone for all countries, no extra data; which "Mühlhausen" is meant is seen without reading |
| 5zs | **Which mode am I in?** Every setting that changes the map is named in the heading of the panel. From a defibrillator that did nothing and did not say why | check and repair, in the page | every control answers when pressed; but on a phone with the panel open nothing named the part of the day, "Longest trip" or the time filter; now the heading does |
| 5zt | **The window of a CT image:** a step of the filter slider only changes a small colour table, no tile is looked at again | method, quicker, in the page | a step holds a slow phone for 37 to 49 instead of 121 to 173 ms; 696 steps in seven settings, every picture the same |
| 5zu | Zooming out: a wide picture underneath, and rough painting while the map moves | both | **tried, not taken over.** After three seconds of rest nothing is empty when zooming out by three steps (0 of 3 runs), so there is little to repair; rough painting halves the time of a painting (68 to 30 ms), but the page as a whole became no smoother on a computer without a graphics chip. Worth one try on a real phone |
| 5zv | A drill for the day the system fails: the connection goes in the middle of a visit | method | **a gap found, repair ready.** Today the page stays on "Stopped" when the connection is back, until somebody presses "Try again", and the red note hides the first search result. With `goes_on_by_itself.patch` it goes on by itself, also after a tunnel in which the browser noticed nothing |
| 5zw | Letter by letter only among what fitted before | literal | **works, small:** when the address search does not answer, each further letter costs 0 instead of about 500 ms (computer slowed four times), 1,388 answers the same. When it answers, typing was already free |
| 5zx | A wait announced too short annoys: does "about 2 min left" come true? | check | yes, as far as seen: the rule was never more than a second or two short. Nothing to change |
| 5zy | Short forms: "Göttingen Bf" led to Hattingen. From abbreviations in patient records | method, small repair | 60 short forms typed while the address search is silent; four that led to the wrong town or nowhere now find their station |
| 5zz | The name alert: two places of one name in the list both say where they are. From patients with the same name | method, taken for everybody | "Bahnhofstraße 5" twice becomes "Kassel, Bahnhofstraße 5" and "Göttingen, Bahnhofstraße 5"; unique names stay as they are |
| 5zza | The numbers in the legend: the unit of the label above, and a tick at the border, as on a syringe | method, trial ready | "30–60 min" over 40 and 50 instead of "½–1 h"; fits on phones from 320 points; not yet read by anybody |
| 5zzb | "Back" closes the card instead of leaving the map | inspiration, trial ready | today "Back" with a card open leaves the map, and the zoom is lost; works with Esc, a real Android phone is still to be tried |
| 5zzc | Buttons for an unsteady hand | checked, nothing to do | on a phone the important buttons are at least 32 points; only zoom and source links are smaller, and a miss there does no harm |
| 5zzd | The same grey looks different beside other colours | calculation, confirms the trial `legendcolours=map` of the reading-maps session | today half of the colours on open land are nearest to a shorter time in the legend; with that trial none |
| 5zze | The warning that comes every time (medicine warnings in hospitals) | support for the trial `gaps=near` of the astronomy ideas | the sentence about Delmenhorst takes a third of the card's text, in Göttingen too; a study with 112 doctors and nurses shows that repeated warnings are heeded less |
| 5zzf | **Other hours for each place of a list,** as neighbouring slices in MRI leave out different lines | method, works, but no gain over the golden order (5b) | one hour for each of 47 places: 93 to 95% of the colours right, with the same hour for all 88 to 92%; the golden order gets there with 6 searches |
| 5zzg | **Known walks tell when something is in the way:** the direct walk from door to door (line × 1.33) kept between what the known walks to shared stops allow | method, truer times, no new data | 1 to 3 km: off by over 5 minutes in 6.7 instead of 14.5% of the walks; for 25 of 96 homes ten or more tiles change by 5 minutes or more. From home to home, in three countries: 21 to 24 instead of 28 to 33%. **Built, as a patch** |
| 6 | Few hours, few numbers, average body, double reading | methods | four failures or near misses, below |

Unless noted: Germany, Monday-Thursday, "Overall" without the night, colours = the page's steps, every 81st tile (19,989).

## 1. Reading the data like an X-ray

**Principle.** A radiologist looks for what does not match: left against right, today's picture against the earlier one. An artefact that looks like a finding is the worst case, and so is a fault that nobody sees. Scanners are therefore tested with an object whose inside is known.

**Here.** Two ways of comparing, on all 19 countries of the live data:
- **There against back** and **weekday against weekend**, from 32 cities to 59,849 tiles that can be reached.
- **Counting only:** stops made by vehicles, per area of about 10 km and kind of day (`service_by_day.py`). Seconds, no search.

**Found by counting** (stops made, Mon-Thu / Friday / Saturday / Sunday):

| Area | Stops made | My reading |
|---|---|---|
| Ærø, Danish island (54.88, 10.40) | **0 / 0** / 190 / 9 | No bus or ferry in the week. From the cities 839 minutes in the week, 587 on Saturday. Almost certainly a gap |
| Grimsby and Cleethorpes, England (53.56, -0.08) | 26,921 / **688** / 28,809 / 12,525 | Friday 93 trips instead of 718. Almost certainly a gap |
| Havant and Basingstoke, England (50.81, -0.96; 51.28, -1.10) | 983 / 983 / 7,049 / 3,732 and 1,928 / 1,961 / 17,428 / 9,121 | Probably one company missing in the week |
| Korbach and surroundings, Hesse (51.29, 8.83) | 26,768 / 26,767 / 44,696 / 48,130 | Sunday has more than the week. Gap, or dial-a-bus trips that exist only at the weekend. Not settled |
| Rottweil (48.18, 8.63) | 3,789 / 4,203 / 6,319 / 8,231 | the same question |
| Hamm, Westphalia (51.69, 7.84) | 8,579 / 8,468 / 19,340 / 13,056 | the same question |

In all: 58 areas with nothing in the week but something at the weekend (many are single ferries or special trips), 35 where the week has less than 70% of the weekend, 17 where Friday and Monday-Thursday differ by more than half. None of the six areas above is mentioned in the project's notes. I had no source timetables here, so **none of these is confirmed at the source.**

**The good news from the comparison there and back:** 0.9% of the tiles differ by more than 90 minutes, mostly thinly served places in Finland, Estonia, Latvia and Sweden. No city stands out.

**Tested with planted errors.** 40 spots in Germany lost one direction of their buses. There-against-back found 12 of 40 at a limit of 30 minutes (2 of them looked odd before) and flagged 4.5% of ordinary spots; at 60 minutes 6 of 40 and 0.1%. So it misses most such errors: walks and other lines hide them.

**Counting, tested the same way:** at 198 spots in Germany weekday bus trips were taken out.

| Missing | All of them | 70% | 50% |
|---|---|---|---|
| within 8 km | 189 found | 103 | 26 |
| within 3 km | 85 | 30 | 12 |

One of the 198 was flagged before. So counting reliably finds an area that has lost its buses, half of the cases where a large company is gone, and little below that. A quiet result is no proof of clean data.

### Second reading: every leg, not every total

**Principle.** Two pictures of one patient are not compared by their average brightness but point by point. Here: a leg (stop to next stop) that runs on Friday or Saturday normally runs in the week too. In an ordinary area 0 to 4% of the legs' service differs, so the exceptions stand out.

`legs_by_day.py` needs no names of companies, runs in seconds per country, and names the companies and lines where the files hold them. `one_area.py` and `two_timetables.py` then compare to the minute and tell a **missing** timetable from one that is **in twice**.

**Tested with planted gaps** (40 areas each in Ireland / Denmark / Great Britain, whole lines removed Monday to Thursday):

| Removed | Found by legs | Found by the older count |
|---|---|---|
| all | 40 / 40 / 40 | 40 / 40 / 40 |
| 70% | 38 / 37 / 40 | 34 / 35 / 38 |
| 50% | 34 / 33 / 39 | 23 / 23 / 25 |
| 30% | 19 / 23 / 26 | 10 / 3 / 12 |

With Friday missing as well, half gaps are found in 32 / 25 / 29 of 40. A gap on all four kinds of day stays invisible to both.

**The coming state, 15 countries** (branch `claude/common-rebuild`; stops made Mon-Thu / Fri / Sat / Sun):

| Where | What | My reading |
|---|---|---|
| Great Britain, about 20 bus companies: First in Leeds, Bradford, Halifax, Bristol, Bath, Essex, Aberdeen, York, Leicester, Worcester, Somerset, Dorset; Blackburn, Burnley, Keighley, Harrogate, Team Pennine, Safeguard, Flyer | Monday to Thursday a quarter to three quarters more trips than Friday; 93 to 100% of the extra trips stand in the weekend timetable to the minute. Leeds, line 24: 227 trips against 139 | **The Saturday timetable lies on top of the weekday one.** About 13,500 trips too many, 3% of the British week. Buses seem to come up to twice as often as they do |
| Basingstoke, Andover, Havant, Petersfield | 1,744 / 1,772 / 17,006 / 8,757 around Basingstoke; lines 1, 2, 6, 7, 8, 20, 23, 39 of Stagecoach South have no trip in the week | **Real gap**, the week lacks a company's town buses |
| Grimsby, Cleethorpes | 9,303 / 277 / 9,743 / 4,099; Stagecoach East Midlands 0 of 607 on Friday | **Real gap**, Friday |
| Aylesbury, Thame | line X20 (Redline) 0 in the week, 63 on Saturday | Probably a gap |
| West Midlands | 22,310 trips in the week, 17,760 on Friday; half of the extra ones in the weekend timetable | Something is in twice; cause open |
| Rokiškis, Lithuania | 437 / 811 / 559 / 371 | Open: buses on single weekdays, or a gap |
| Halland (line 651) and Ljustorp (line 611), Sweden; Terschelling (lines 2, 9), Berwick (B1, 60) | small, only at the weekend | Open, small |
| Norway: Troms on Friday, 57 areas with more on Sunday than Saturday; Finland the same in Kainuu and North Karelia; ski buses in Czechia; dial-a-bus around Hilversum | | Looks like real country life |
| Cyprus, Denmark, Estonia, Iceland, Ireland, Latvia, Luxembourg, South Tyrol | nothing, or single small areas | No sign of a gap |

**The published state** has the British faults too. Luxembourg's south (12,420 / 12,420 / 26,288 / 9,343) is a gap there and is gone in the coming state. Belgium, Slovakia, Slovenia: no sign beyond ordinary differences.

**Germany, published state:** 59 areas where the week lacks what Saturday has.
- Hamm and Kamen (51.69, 7.81; 51.59, 7.63) and Haltern (51.81, 7.31; 96% of Friday's extra stops are also Saturday's): gaps.
- Friedrichshafen (47.69, 9.56): 23,790 in the week, **39,228 on Friday**. Every leg is there on both days, and only 2% of the extra stops occur at the weekend. So Friday probably holds a second timetable, perhaps from the stand-in day before Christmas. The same around Grafenau (48.79, 13.56).
- Korbach, Rinteln, Rottweil: at the weekend an even number of trips in every hour, 45 or 30, on routes that do not exist in the week. That looks like dial-a-bus, so probably real.

Nothing here was checked against a company's own timetable.

### Missing on every day: measured by where people live

**Principle.** An organ that is missing from every picture is not noticed by comparing the pictures. It takes an outside idea of what should be there.

`residents_without.py` takes the residents per tile that the page has anyway. Per square of about 5 km it compares the departures within 15 minutes' walk with those in squares of about as many residents within 80 km. Named is what has less than a fifth. About a minute per region, no outside source.

**Planted** (60 squares each in Germany / the British Isles, all four kinds of day): everything gone 60 / 60 found, 80% gone 26 / 18, half gone 2 / 3. So it finds towns whose buses are missing, not thinned ones.

**Published state. Where company names could be looked at, they are from the coming state:**

| Where | What | Reading |
|---|---|---|
| Telford (52.68, -2.46), about 106,000 residents in two squares | 61 and 92% without any departure; our data has 139 trips there, 115 of them trains and none by Arriva | **Gap.** Arriva and "Travel Telford" run there by their own pages |
| North Wales: Wrexham, Rhyl, Colwyn Bay, Llandudno, Mold, about 317,000 residents | "Arriva Wales" has 3 trips around Llandudno, none in the other places | **Very probably a gap** |
| Ipswich and around, 166,000 | no company "Ipswich Buses" in the data | **Very probably a gap** |
| High Wycombe, Chesham, Amersham, Beaconsfield | few town buses; no company "Carousel" | Probably a gap |
| Tamworth, Cannock, Stafford, the south of Derby | thin | Open |
| Delmenhorst (53.05, 8.62), 93,000 with surroundings | 38 and 124 departures against 1,100 in like places | **Gap:** the town buses. A public notice names Delbus as their operator since June 2025 |
| Emsland and northern Cloppenburg (Meppen, Haren, Papenburg, Friesoythe), 184,000 | 0 to 32 departures against 90 to 280 | Probably a gap |
| Westerwald (around Montabaur), 150,000 | the same | Probably a gap |
| Ostallgäu (Füssen, Marktoberdorf, Buchloe), 83,000; Nördlingen; Mühldorf am Inn; around Sömmerda; Osterode; Kevelaer | the same | Open; a list for the German session |
| Žilina and around, Slovakia | nothing | Known: listed as missing in `countries/slovakia.md`. The gauge found it unaided |
| Northern Cyprus | nothing | Expected |
| Netherlands, Belgium | 149 squares with the German border strip | **False alarms from the resident data**, see below. The timetables are there |

**All other published countries** (France and Spain included, 23 December 2026):

| Country | Flagged | Judgement |
|---|---|---|
| France without the Paris region | 414 squares with 3.7 million residents, 2.4 million of them without any departure within 15 minutes | Timetables known to be missing, no new fault: Valenciennes, Nîmes, Belfort, Montbéliard, Valence, Douai, Arras, Compiègne, and also Saint-Quentin, Cambrai, Soissons, Menton, Grasse, Auxerre, Cluses, Mâcon, Castres, Albi, Carcassonne, Dax, Alès, Lunel, Le Creusot-Montceau. All but Compiègne are in the list of files not fetched in `countries/france.md`; Compiègne's file has no trips on our days. **But the page's note on France names only Corsica, some on-demand buses and Paris and Lyon as a set of their own.** Slovakia, Slovenia, Latvia and Spain say that town buses are missing; France does not |
| France, open | Vitrolles (43.42, 5.23), Salon (43.64, 5.08), Sens (48.20, 3.29) | Not in that list. Two files of the Aix-Marseille region have no trips on our days; whether they are these towns was not checked |
| Spain | 95 squares, 2.4 million residents | Known and on the page: Madrid, around Barcelona, Murcia, Granada, Pamplona, Santander, Terrassa, Fuengirola and others. The gauge is weak here, because the neighbours lack their buses too |
| Slovakia, Slovenia, Latvia, Cyprus | Žilina, Považská Bystrica, Čadca; Maribor; Jelgava, Liepāja; the north of Cyprus | Known and on the page |
| Ireland | Letterkenny, Newbridge, Tullamore, Killarney, Midleton, Gorey | Buses are there, few of them. Probably real |
| Lithuania | Eastern edge of Vilnius, south of Kaunas | Buses are there, fewer than in the city. Probably real |
| Denmark, Sweden, Norway, Iceland, Czechia | Hadsten, Holstebro, Kävlinge, Köping, Åstorp, Osby, Bryne, Akranes, Ostrava-Bartovice | Buses are there. Small towns measured against a large city near by |
| Finland, Estonia, Luxembourg, South Tyrol | nothing above 8,000 residents | Nothing to do |

France and Spain were also compared leg by leg between the kinds of day (coming state): no whole network is missing on a day. What stands out is mostly ski buses that run more on Saturdays, as they should.

**Residents in harbours.** The first explanation for the Dutch hits, large tiles that blur the walk, was wrong: Zaandam has as many tiles as Telford, and nobody within 250 m of a served stop has a stored walk over 15 minutes except 0.2 to 0.4%. The resident data are the cause. They put about 121,000 people into the port of Amsterdam, 79,000 into the port west of Rotterdam and 79,000 into the docks of Antwerp, where the stops are called "Kaai 210" and "6e Havendok" (rough rectangles, a few real villages included). It is the same fault as the one known around Copenhagen. Every figure "so many residents within ..." counts them. Whether the source or our splitting puts them there was not checked.

**Stops in OpenStreetMap** whose line no trip of ours serves would be the sharper gauge, because they name the line. Not tried: the OpenStreetMap servers cannot be reached from this working environment.

### After a repair: each company against its own previous value

**Principle.** Laboratories compare a new blood value with the same patient's last one. A jump means a real change or a swapped sample, and either way somebody looks. This "delta check" and the running averages over all patients find faults without any test sample.

`delta_check.py OLD NEW` does it per company and kind of day and names whoever loses or gains more than 30%. A few seconds per country. Tried on the pairs of states at hand: France, Spain, the Netherlands and Sweden, no false alarm. It now also compares stops made per square of about 5 km, which works where the company is not recorded. It cannot see what was missing before.

**First real use:** the published state against the rebuilt one of 23 December, 19 countries.
- **Luxembourg:** weekday stops 347,540 → 383,135, squares in the south doubled. The gap is filled, and `legs_by_day.py` finds nothing left.
- **Denmark:** 95 more weekday trips, six squares around the island of Ærø gain service, mostly on Monday to Friday. Nothing left either.
- **The other 17:** no square changed by more than 30%. That is a comparison only: it does not say these countries are complete.
- **No square lost more than 30%,** so an accidental loss has still not been caught in real use.

`legs_by_day.py` still lists on-call buses in the Netherlands (around Hilversum, Kollumersweach, Luttelgeest) and two Swedish lines. The Swedish lines (651, 611) run about as often on weekdays as at weekends, only on other routes. The listed Dutch on-call lines have more trips on Saturday or Sunday (line 6401: 7 on weekdays, 30 on Saturday; line 7581: 5 on weekdays and Saturday, 26 on Sunday), and Friday has as many as the week, so they probably stand in for regular buses. That is a conclusion from the counts, not checked with the companies.

Sources, abstracts only: [Patient-Based Real-Time Quality Control: Review and Recommendations](https://doi.org/10.1373/clinchem.2019.305482) (2019, names the delta check beside averages over patients), [Benefits, limitations and controversies](https://doi.org/10.1515/cclm-2021-0072) (2021), [simulation with 460,000 past values per measurement](https://doi.org/10.1093/clinchem/hvaa094) (2020: "not always able to detect" a tolerable error, false alarms rise when the mix of patients changes).

**Proposal.** Run `legs_by_day.py` before every publish and read the list, `two_timetables.py` for countries with trip facts, and `residents_without.py` once per new country or source.

**Where it breaks down.** A body is nearly symmetrical and hardly changes. A timetable may really be one-sided (school buses, tides), so the list needs a reader and must not block anything by itself.

## 2. The longest trip of a long list

**Principle.** A scanner with 32 receivers is calculated from about 6 combined ones, chosen from a small calibration measurement. For the average our earthquake session has found the same thing. The *longest* trip is even kinder: it is decided by the outermost places alone.

**Here.** Of 49 places only 6 are ever the longest anywhere, and 3 to 5 decide 99% of the tiles. Two ways to find them:
- **From the map alone:** the corners of the outline around all places. No calculation.
- **Control tiles:** 16 opposite searches show who is longest there; take these, and whoever is within 10 minutes.

| List, direction | Outline: places, same colour | 16 control tiles: places, same colour (worst of 12 draws) |
|---|---|---|
| ESN 49, from / to | 9: 99.96 / 100.00% | 3.8: 99.91 (99.85) / 2.6: 99.88% (99.77) |
| 47 random tiles, from / to | 8: 98.94 / 99.48% | 5.4: 99.86 (99.60) / 5.0: 99.95% (99.89) |
| 25 random tiles, from / to | 7: 99.24 / 99.67% | 4.2: 99.99 (99.95) / 4.1: 99.97% (99.92) |

**Whole map, ESN 49, all 1,619,098 tiles, real control searches:** from: 3 places, 99.87% the same colour, largest error 34 minutes. To: 2 places, 99.79%, largest 136 minutes. The best tile was the right one both times. Natively about 3 s of computing for the chosen places instead of 51 s (from) and 77 s (to) for all; the 16 control searches cost about 12 to 16 s more. So the outline is the cheaper and simpler way, and good enough.

**What it would mean.** The page offers "Longest trip" for up to 12 places, 6 on phones. With this it could offer it for any list, the ready-made ones included, by calculating 5 to 9 places.

**Where it breaks down.** The error always goes one way: the shown time can be too short, never too long. An outer place is not always the slowest; a village in the middle with two buses a day can be, and the outline misses it (hence 98.94%). Only Germany and only Monday-Thursday tried. A remote control tile, where all places are equally far, first made the rule choose 40 places; it is now left out when more than 6 come close.

**The same trick for each single place failed:** from 16 places and 16 control tiles, the times of the other 33 are right in 84 to 86% (nearest calculated place alone: 53 to 57%). Fine for no card. One opposite search from the tapped tile gives them exactly.

## 3. A subtraction picture

**Principle.** To see what has changed, doctors subtract the earlier X-ray from the new one, and what stayed the same vanishes. In a study with 11 readers the hit measure rose from 0.89 to 0.98 and reading took 19% less time.

**Here.** "Sunday minus Monday-Thursday" from one place: grey where nothing changes, orange where Sunday costs more. From Kassel: 15 minutes longer in the middle, more than 30 minutes on 23% of the tiles, more than 10 minutes *shorter* on 3%.

![Sunday minus Monday-Thursday, from Kassel](medical-imaging/sunday-minus-weekday.png)

For whoever looks for a home it answers "where am I stuck at the weekend?" The page already has the colours and the words for shorter and longer ("Compare with here"). Blue patches are also where a timetable may lack its weekdays, so the picture helps idea 1.

**Where it breaks down.** Two days need two calculations. One more switch. The studies were with trained readers and one narrow question.

## 4. How exact is exact enough

**Principle.** A measurement in medicine is repeated on the same person. Only a change larger than that scatter counts, and nobody asks for more digits than the scatter allows.

**Here.** We cannot repeat a journey, but the walking speed is a chosen number:

| Instead of 4.8 km/h | Same colour, one place (worst of 32) | List of 17 |
|---|---|---|
| 4.7 | 99.2% (98.5) | 99.4% |
| 4.6 | 98.0% (96.4) | 98.5% |
| 4.2 | 94.4% (90.3) | 95.9% |

So the yardstick of 95% is about as strict as not knowing whether somebody walks 4.8 or 4.2 km/h. An estimate with 98% or more is as good as a small change of that number. **But** a change of speed shifts everything a little, while an estimate can be far off at a single tile. The largest error has to be named beside the share.

## 5. Motion correction: move the finished picture to the neighbour

**Principle.** A patient breathes between two pictures. The second is not made anew; the first is shifted until the two fit.

**Here.** Somebody moves a place by a few streets, or adds one beside an earlier one. The new picture is nearly the old one plus a constant: how much longer or shorter the way to the next good station is. That constant can be read from the surroundings of the new place, which the search by region has first. 20 random places, each with a neighbour at 1, 3 and 10 km:

| Distance | Old picture unchanged | Moved, surroundings up to 150 min (worst) | Up to 240 min (worst) | 99% within |
|---|---|---|---|---|
| 1 km | 94% (83) | 98% (84) | 98% (93) | 43 / 23 min |
| 3 km | 88% (61) | 96% (67) | 97% (88) | 78 / 38 min |
| 10 km | 77% (46) | 90% (40) | 93% (77) | 141 / 64 min |

Middle place of 20; tiles in the surroundings are counted as exact (1 to 5% of all). It needs no file, only a result that is there already, in memory or kept in the browser. That beats a map known beforehand (80 to 87%, below) wherever a neighbour exists. Reading the constant from 8 opposite searches works as well (98, 96 and 93%), but costs more than calculating the place.

**Where it breaks down.** The worst cases are bad: a neighbour on another line or with a single bus is not a shifted copy. So up to about 3 km, marked as an estimate, no minutes in the card. The surroundings were cut out of finished results here, not taken from the search by region; speed in the page was not measured. How often visitors add a place within 3 km of another is unknown.

**Taken further by others** (their figures, not repeated here):
- `ideas/astro-physics.md`, idea 1 (branch `claude/ideas-astro-physics`): one shift per direction and distance instead of a single one. Wrong colours fall from 3.6-4.0 to 2.2-2.6% at 3 km and from 5.8-5.9 to 3.6-3.9% at 10 km.
- `ideas/games-film.md`, idea 1 (branch `claude/ideas-games-film`): the old picture's fine detail on newly calculated coarse tiles. 95 to 100% the same colour even 150 to 600 km apart, but only after the new search is finished. The moved picture can fill the time before that.

## 5b. Golden order: every stage already a balanced picture

**Principle.** Some MRI scanners turn each measurement by the "golden angle" against the last. However early one stops, the directions so far are spread evenly, so a picture can be made at any moment.

**Here.** The average of a long list is already calculated from about 12 to 16 weighted places, chosen at 16 control tiles (note of the earthquake and weather session). New is the **order**: always take next the place that brings the picture so far closest to the average at the control tiles, with fresh weights at each stage. No calculation is wasted, and it needs no more searches than the choice itself.

30 lists (the ESN 49; draws of 49, 30 and 20 out of 96), "Overall", 16 control tiles, from / to:

| Places done | Any order, plain average | Golden order | worst list | Off by two colours or more |
|---|---|---|---|---|
| 2 | 48 / 47% | 75 / 75% | 65% | 1.7 / 1.9% |
| 4 | 61 / 60 | 89 / 89 | 82 | 0.03 / 0.08 |
| 6 | 70 / 69 | 93 / 93 | 87 | 0.00 |
| 8 | 76 / 75 | 94 / 94 | 90 | 0.00 |
| 12 | 79 / 78 | 96 / 97 | 92 | 0.00 |
| 16 | 86 / 85 | 97 / 97 | 95 | 0.00 |

- **Control tiles:** 12 do almost as well (86% after 4 places, 96% after 12). With 8 it is 84 and 93%, with 4 it fails (72 and 87%, up to 12% off by two).
- **Stopping by a check** (8 further control tiles must agree within 1%): 16 to 17 places on average, always above 95%. That is no better than a fixed 16, and costs 8 searches more. **Not worth it.**
- **Stopping by a free signal** (`stop_when_sure.py`, 240 lists of 22 to 45 places): newer scanners stop when the picture hardly changes any more, with the limit calibrated on earlier patients. Goal here: 95% of the colours right in 9 of 10 lists. A fixed **10 places** does it; stopping when few tiles change colour takes 10.4 to 11.2 places for the same. **Not worth it either:** the lists need 6 to 10 places (from the easiest tenth to the hardest), much more alike than patients. What stays is the number: 10 places instead of 12 to 16 if 95% is enough.
- **Which tiles are settled?** Limits set on 15 lists, judged on 15 others. By the distance to the next colour border alone, 43 to 51% of the tiles count as settled after 4 places and are 99.1 to 99.3% right (worst list 97.3%); after 8 places 78 to 81%, 99.6% right (worst 98.6%). How much a tile still moves from stage to stage, which newer MRI work uses as a warning sign, adds nothing here.

**Where it breaks down.** A patient's directions are all alike; the places of a list are not, so the order must be worked out for each list. Settled is not certain: 1 tile in 250 is wrong, so the picture must still look unfinished until all is done. Germany only, Monday to Thursday, every 81st tile, control values taken from the finished results instead of real opposite searches. Programs: `golden_order.py`, `settled.py`.

Sources for stopping: [Conformalized Rate-Adaptive Sensing](https://arxiv.org/abs/2607.26887) (2026, method and results read), [How many posterior samples?](https://arxiv.org/abs/2609.21813) (2026, full text): a threshold on agreement is no guarantee until it is calibrated; [CUTE-MRI](https://arxiv.org/abs/2508.14952) (2025, abstract).

## 5c. Shared day shapes: the whole map in a phone's memory

**Question** (from the lead session): 12 million tiles in a phone's memory, and a change of the hours, weights or direction stays fast. A far tile takes 24 bytes today and has let go of its hours.

**Principle.** In a film of the heart, neighbouring points brighten and fade in the same rhythm, only one is brighter than the other. So the rhythm is stored once for all of them. And doctors accept a smaller picture only if a limit is guaranteed for every single point, not just a good average.

**Here (a literal method).** Neighbouring tiles use the same stop, so their 24 hours differ mostly by the walk. Per tile: the mean (2 bytes, practically exact) and the number of a shape (1 byte). A shape may be shared only while every hour and every part of the day stays within a limit; otherwise the tile gets a new one, whole (26 bytes) or as small steps from a similar one (14 bytes). Changing the hours costs one sum per shape and one addition per tile; nothing is unpacked.

Limits used below: an hour at most 3 minutes or 4% off, a part of the day at most 1.5 minutes or 1.5%.

| | Bytes a tile, from the place | Bytes a tile, to the place |
|---|---|---|
| Today, with hours | 48 | 48 |
| 7 places across the live map, average | **1.3** | **2.1** |
| the best connected of them (half of all tiles reached) | 2.2 | 3.6 |
| Germany, every tile reached, 8 places | 4.0 | 6.4 |
| Germany, a list of 8 packed once as its mean | 3.4 | 5.2 |

| Germany, tiles in another colour | From | To |
|---|---|---|
| Overall | 0.2% | 0.2-0.3% |
| 6 to 9 | 1.5% | 1.1% |
| A single hour | 2.2% | 2.9% |
| List of 8, places packed one by one, 6 to 9 | 0.9% | 0.6% |

**Largest error: one colour step, in every view, for single places and lists, at all four settings tried.** In minutes a single hour can be up to 57 off, on trips of about a day.

| Milliseconds per million tiles (Node, this computer) | From | To |
|---|---|---|
| Another part of the day, today's way (24 numbers a tile) | 34-37 | 34-37 |
| The same with shapes | 2-5 | 4-9 |
| Packing (WebAssembly), live map to Germany alone | 160-750 | 670-2,500 |

**For 12 million tiles (calculated, not run):** a well-connected place about 27 MB from and 43 MB to, both together 70 MB, every hour included. Tile positions: neighbouring numbers differ by less than 128 in 99% of the cases, so about 1 byte a tile, once for all places. So about 80 MB instead of the 288 MB that 24 bytes a tile would take without any hours. The positions on the map and the colours then have to be worked out when a region is drawn.

**Tighter or looser** (Germany, from / to): 1 minute or 1%: 7.3 / 14.0 bytes, 6 to 9 other colour 0.4 / 0.3%. 2 minutes or 2%: 5.2 / 10.1 bytes, 0.8 / 0.5%. 5 minutes or 6%: 3.6 / 4.9 bytes, 2.1 / 1.6%.

**Where it breaks down**
- *To* the place costs more: whoever lives farther from the stop has to leave for an earlier bus, so the waiting changes too, not only the walk.
- Several places cost their bytes each. A long list should be packed once as its mean; then the hours can change, but a changed weight needs the places again.
- The hours are estimates within a limit. The tile card and the tiles in close view should keep the exact numbers, and the small form is for what is far or out of view.
- Tiles far apart (every 30th only, roughly as sparse as the coarsest class) take 3.6 / 5.1 bytes.
- Not measured: a phone, the page itself, the 12 million tiles, the page's own order by classes.

**Several places and a changed weight** (`list_check.mjs`, Germany, from / to). Two ways: every place packed on its own, or together: one mean per place and one common day of the whole list.

| | 3 places, each on its own | 3 together | 8 places, each on its own | 8 together |
|---|---|---|---|---|
| Bytes a tile | 12.1 / 19.3 | 9.5 / 11.6 | 32.1 / 51.4 | 19.4 / 21.2 |
| 6 to 9, one weight doubled: other colour | **1.1 / 0.8%** | 5.9 / 5.8% | 0.9 / 0.6% | 3.3 / 3.4% |
| 6 to 9, one place removed | **1.3 / 0.9%** | 11.7 / 11.3% | 0.9 / 0.6% | 4.0 / 4.4% |
| Largest error, any change tried | **1 step** | 2 steps | 1 step | 1 step |

"Overall" stays right in all of them (0.0 to 0.2%). **So: up to a few places each on its own; together only for long lists, and there as a first picture after a changed weight.** With three places the common day saves little and is wrong too often.

**In small portions.** A portion is a block of up to 4,096 tiles, fewer when its 255 shapes are used up. On this computer it takes 1.8 to 2.5 ms, 9 of 10 below 3.1, the longest 5.3. A worker can look for new work after every portion. How long it takes on a phone was not measured.

**Tried on the way:** plain compression of the 24 hours (deflate): 22 bytes, differences between the hours 14, and it has to be unpacked. Idea 6 (a few basic shapes for the whole map) had 87 to 94% right for single hours at 8 numbers a tile: shapes have to be local.

**Programs:** `small-tiles/`: `shapes.h` (the method), `trial.c` (all views, lists, largest errors), `small.c` and `small.wasm` (packer for a worker, 4 KB), `reader.mjs` (20 lines), `list_check.mjs` (lists and changed weights), `weights.py` (the first quick look at them), `page_check.mjs` (packs in WebAssembly, reads in JavaScript, compares with the exact values). Input: `sample.c` with whole blocks of 4,096 neighbouring tiles.

**Sources**
- [Near-lossless coding of CT and MRI](https://doi.org/10.1109/tip.2012.2186147) (2012), abstract only: a limit for every point instead of a good average.
- [Cluster globally, reduce locally](https://arxiv.org/abs/2411.07415) (2024), full text: signals sorted into groups, each with its own few shapes, lose far less than one common set of the same size (error 0.03 instead of 0.33).
- [HoSZp](https://arxiv.org/abs/2408.11971) (2024), abstract: adding and averaging on the compressed numbers without unpacking them.
- [TOPIQ](https://arxiv.org/abs/2608.26912) (2026), abstract: a limit for each number does not say how far an average is off. Hence the second limit for the parts of the day.
- [Near-lossless compression for a hospital archive](https://doi.org/10.11834/jig.20130612) (2013, in Chinese), abstract: the diseased area exact, the background rougher; the same split as close view and far tiles here.

## 5d. Three areas: whenever, at a well-chosen time, never

**Principle.** After a stroke, doctors do not ask how bad the blood flow is on average. They split the brain into three areas: healthy, in danger but still to be saved, and lost. The middle one is what a decision can change.

**Here (inspiration).** With a limit such as 2 or 3 hours, the map has the same three areas: within the limit **whenever you leave**, only **at a well-chosen time**, or **never**. The mean hides the middle one: a village with three good trains a day and one with a slow bus every hour can have the same colour.

![From Göttingen: green whenever you leave, orange at a well-chosen time](medical-imaging/chosen_time.png)

Measured from the 96 places, Monday-Thursday, leaving between 6 and 20 h (`chosen_time.py`). "Whenever" = in at least 12 of the 14 hours, "well-chosen" = in at least one.

| Limit | Tiles whenever / well-chosen | Residents whenever / well-chosen |
|---|---|---|
| 1 h 30 | 0.4 / 0.2% | 1.3 / 0.4% |
| 2 h | 0.9 / 0.5% | 2.7 / 0.7% |
| 3 h | 3.2 / 1.9% | 7.1 / 2.3% |
| 4 h | 8.0 / 4.6% | 15.0 / 5.1% |

- In the middle area, 4 to 5 of the 14 hours are within the limit.
- About a quarter of the middle area (22 to 24% for 2 to 4 hours) looks fine in the mean, although it is too slow in at least three hours. The rest looks too slow, although it can be reached in time.
- A second look at the same thing without a limit (`mismatch.py`, 8 places in Germany): the best hour is quicker than the mean by 31 to 130 minutes (middle tile), mostly because the trip is long. Among trips of 3 to 4 hours it ranges from about 5 to 50 minutes, so the timetable itself makes a difference too.

**Without a limit: what a well-chosen time gains** (`gain_picture.py`). The limit is a rigid edge, so here is a form without one: at each tile, how much quicker the best hour is than the middle hour of the day (half are quicker, half slower).

![From Göttingen: minutes and share of the trip that a well-chosen time saves](medical-imaging/gain_picture.png)

- Pale = no need to plan (Hamburg, Berlin, Hanover, the Ruhr). Dark = look at the timetable first (Lower Bavaria, the north-east, the Emsland).
- The middle tile gains 32 minutes or 8% of the trip; one in ten gains more than 93 minutes or 17%.
- **A trap found on the way:** compared with the *mean*, the gain is 67 minutes, but more than half of that only says "do not leave in the evening, when the last connection is gone". Leaving 6 to 16 h it is 26. So compare with the middle hour, not the mean.
- Minutes still follow the length of the trip (rank correlation 0.62), the share hardly does (0.27). The share says more about the timetable, minutes are easier to understand.
- It is a second picture beside the travel time, not a replacement: a pale tile can be far away.

**Cheap with the shared day shapes (5c):** the best hour and the third-worst hour belong to the shape, so a tile needs one addition and one comparison. Not built.

**Where it breaks down**
- In medicine the picture was not enough: according to the reviews below, trials that chose patients by it were negative at the time, and one fixed limit was one of the reasons given. Here the limit is the visitor's own wish, not a guess about nature, but the edge is just as hard: 2 h 01 counts as "never".
- For a meeting of many people nobody chooses the time freely. It fits one person, or the question where to live.
- An hour is the mean of its 12 moments. A single departure can be better, so "never" really means "in no hour on average".

**Sources** (from PubMed, abstracts only)
- [Refining the mismatch concept in acute stroke](https://doi.org/10.1038/jcbfm.2012.54) (2012): what the three areas mean, and why single limits are a problem.
- [The ischemic penumbra: the location rather than the volume](https://doi.org/10.1097/WCO.0000000000000047) (2014): trials negative; where the saved area lies matters more than how large it is. Here: residents rather than tiles.
- [Imaging evaluation of acute ischemic stroke](https://doi.org/10.1161/STROKEAHA.110.599555) (2011).

## 5e. Supply areas: which main station feeds which area

**Principle.** To see which artery feeds which part of the brain, doctors can mark the blood in one artery, or block it for a moment, and look where something changes. Some areas hang on one artery, others have a second one that takes over.

**Here (a literal method).** Changing at one main station takes an hour, everything else stays, and the search runs again (`block_station.py`, `supply_areas.py`). Tiles that lose time are fed by this station; how much they lose says how good the way around is.

![From Göttingen: which main station feeds which area](medical-imaging/supply_areas.png)

From Göttingen, Monday-Thursday, leaving 6 to 20 h, 16 main stations, 19,989 tiles:

| Blocked | Tiles more than 5 min slower | Their mean loss | Residents |
|---|---|---|---|
| Hanover | 26.6% | 29 min | 31.7% |
| Frankfurt | 10.3% | 18 min | 15.8% |
| Nuremberg | 8.3% | 42 min | 4.9% |
| Hamburg | 8.1% | 19 min | 6.2% |
| Munich | 7.0% | 33 min | 6.6% |
| Würzburg | 5.6% | 36 min | 4.4% |

- 78% of the tiles hang on at least one of the 16, 18% of those on two.
- The areas are clear pieces of land, although nothing in the method asks for that.
- **Nuremberg and Frankfurt differ in kind:** without Nuremberg an area loses 42 minutes, without Frankfurt 18, because there are ways around.
- Checks: no tile gets quicker in any run, and blocking Göttingen itself changes nothing, as nobody changes at the start.

**What it could be good for:** a picture of "where you change" for one place; where a missed connection hurts; for a meeting place, how much hangs on one station.

**Where it breaks down**
- Blood does not wait for a connection. The loss is an hour of changing at most turned into the next best way; late in the day it can mean the next morning, which pulls the mean up.
- Only one station at a time. Two stations that can replace each other both look unimportant (light grey between Hamburg and Berlin may be that, not checked).
- The choice of the 16 stations is mine; another choice gives other grey areas.
- One place, one direction, one kind of day. For a list of places it would need a run per place and station.

**Two mistakes on the way:** the first run blocked the bus stops at the stations instead of the trains, as I had read the kinds of vehicle the wrong way round. And the pictures of 5d were first labelled "from Kassel": Kassel is not among the 96 places, and the program took the nearest one, Göttingen, without saying so. The zero for Göttingen gave it away. It now stops if the place is more than 3 km off.

**Sources** (from PubMed, abstracts only)
- [Vertebral artery territories](https://doi.org/10.1002/jmri.21462) (2008): each area gets a share from each artery, not one owner.
- [Planning-free territory mapping in patients](https://doi.org/10.1177/0271678X16657573) (2017) and [its reproducibility](https://doi.org/10.3174/ajnr.A2410) (2012): a fixed set of measurements for everybody works. Here: the same 16 stations for every place.

## 5f. A small town in a large tile

**Decided: not wanted.** The owner had looked at the start of the walk before and sees no gain in moving it. Kept as a measurement only.

**Principle.** In a PET scan a small tumour is blurred with the healthy tissue around it when it is not much larger than a picture point, so its value comes out wrong ("partial volume"). The cure is to use a second, sharper picture that shows where the small thing sits.

**Here (method).** A large tile (H3 size 8, as shown first outside Germany) counts from its centre. That may be a field, while everybody lives in the village at its edge. The sharper picture is the count of residents on the small tiles.

Tested in Germany, where the small tiles tell what the residents really have: 14,050 large tiles with 4.8 million residents, 8 places, "Overall", Monday-Thursday (`small_town_big_tile.py`). From / to the place, against the mean of the residents in minutes:

| The walk starts at | Always too slow by | Middle error | 9 of 10 below | Other colour |
|---|---|---|---|---|
| **the centre (today)** | 1.9 / 2.5 | 2.2 / 2.8 | 7 / 8 | 3 / 3% |
| **the small tile nearest to the middle of the residents** | -0.2 / -0.3 | **0.8 / 1.1** | **3 / 3** | **1 / 1%** |
| the small tile with most residents | -0.4 / -0.5 | 0.9 / 1.2 | 3 / 4 | 1 / 1% |

- The gain is largest under 200 residents a tile (2.6 to 0.7 and 3.3 to 0.9 minutes). Above 2,000 the centre is as good.
- Large tiles are on average a little too slow today, so countries with large tiles look slightly worse than Germany with its small ones.
- Nothing changes on the page: same tiles, same size, same speed. Only the start of the walk moves when the data are made.

**Where it breaks down**
- Few colours change, because the 8 places are far away for most tiles. Near a place, where a few minutes are a colour step, it should count more (not measured).
- A tile without residents keeps its centre. Two villages at opposite edges have their middle in the field between them; the *small tile nearest to that middle* is then also a poor start. The third row avoids that and is almost as good.
- The walks of all large tiles would have to be calculated anew, and whoever taps a tile should learn where the walk starts.
- In medicine the correction is not a clear success: a review of 31 studies does not recommend it as routine. There the sharp picture has to be guessed or fitted; here the residents are counted.

**Source** (from PubMed, abstract only): [Impact of partial-volume correction in oncological PET studies](https://doi.org/10.1007/s00259-017-3775-4) (2017).

## 5g. Nerve bundles: how a place hangs in the network

**Related:** `ideas/living-navigation.md` (section 5, "Veins of a leaf") drew the main branches from average times and noted that a real version would need the real trips. This one uses them.

**Principle.** Nobody can see a single nerve fibre in a brain scan. So hundreds of thousands of paths are traced through the picture and laid on top of each other; where many run, a bundle lights up, finer than the scan itself.

**Here (method).** From one place the quickest trip to every resident of Germany is traced, leaving every 5 minutes from 6 to 20, and the residents are added up on every stretch they ride (`bundles.c`, `bundles_picture.py`).

![The quickest trips from Göttingen to everybody in Germany, laid on top of each other](medical-imaging/bundles.png)

- The map of times says *how long*, this one says *by which way*. Göttingen hangs on two stems: Kassel (49% of all residents of Germany are reached that way, going on by Fulda or by Frankfurt) and Hanover (34%). The small line towards Erfurt has 11%.
- **Few stretches carry nearly everything:** half of all kilometres run over 12 stretches, 80% over 93, 90% over 424, out of 370,000 in use. So a drawing with a few hundred lines is enough, light on every phone.
- **Corrected: one departure minute an hour is not enough.** The first version left only on the full hour and gave the Erfurt line 23%. Leaving 20 or 40 minutes later it has 7 to 10%; on the hour its train just happens to be the next one. The picture now lays 12 departure minutes an hour on top of each other (as the engine does), 14 hours a day. A longer time for changing (5 instead of 2 minutes) changes hardly anything.

**Check** (made with the full hours). The tracing is a plain scan of its own, not the engine. Mean time over 14 hours and all sampled tiles: 278 minutes, engine 281; correlation of the tiles 0.96. The two do not measure quite the same: here one moment an hour, there the mean of 12.

**Where it breaks down**
- Only one quickest trip counts, even if another is a minute slower. In a brain scan many paths per point are drawn, so near-ties share. Laying many departure minutes on top of each other does part of that.
- Stretches are straight lines between stops, a fast train between two far stops cuts across the land.
- Simplified: every change 2 minutes, no riding on past the end of the timetable day (1.8% of the residents not reached), rules for getting on and off left out.
- It weighs by residents. A meeting of 20 people needs their 20 places instead; then it shows where they meet on the way.

**Source** (from PubMed, abstract only): [Track-density imaging](https://doi.org/10.1016/j.neuroimage.2010.07.024) (2010).

## 5h. Travelling together

**Principle.** Single nerve fibres join into bundles on their way. So do the trips of a group that travels to one meeting.

**Here (method, a suggestion).** Everybody of a list wants to be at the meeting place by 14 h and leaves as late as possible. For every stretch: how many of the group sit in the same vehicle? (`together.c`, `together_groups.py`; Monday-Thursday, the 47 different places of the ESN list, one person each.)

![A group from 47 places travels to Göttingen](medical-imaging/together.png)

| People (each from another place) | Shared riding time at the quickest meeting place | People who share at least half an hour | Best place up to 15 minutes slower |
|---|---|---|---|
| 47 | 73% | 87% | +6 points for 14 minutes |
| 20 | 61% | 82% | +7 points for 8 minutes |
| 12 | 47% | 71% | +4 points for 4 minutes |
| 8 | 37% | 51% | +7 points for 5 minutes |
| 5 | 21% | 33% | +18 points for 7 minutes |
| 3 | 3% | 7% | +8 points for 6 minutes |

**Corrected.** The programs of 5g, 5h, 5z, 5za, 5ze and 5zh took the time a train stands at a stop from the wrong place in the list: trains left the stops on the way some minutes too early. All were run again. The table above is new (before: 69, 53, 41, 33, 25 and 2% shared). In the others nothing moved by more than 4 points or 8 minutes, and no conclusion changed; their tables still show the first run.

- For a group of 8 or more the way there is already part of the meeting: a good part of them can sit in the same train. The page counts all travel time as lost.
- Example Göttingen: 48 travel, 47 of them at least half an hour with somebody of the group, together with 6 others on average.
- Meeting places far off share more (80% over all 47 places against 73% at the quickest one), so *shared time alone must never choose the place*. It can decide between places that are practically as good.

**Where it breaks down**
- Everybody takes the last trip that arrives in time. Who leaves earlier or books another train rides alone; so these are upper values for people who do not arrange it, and lower ones for people who do.
- Random groups out of one list, 1 to 20 for each row; people who live close to each other were not tried.
- Changes simplified to 2 minutes. One arrival hour only.
- Whether travelling together is wanted is a question for people, not for the timetable.

**Built as a trial** (`company.patch`, key "company", off by default; on claude/equal-countries-ui c44c3b41). It needs the trials "Who shares the ride?" and "When should it end?" of claude/additional-sets (f9222ba0) first; their patch no longer fits the newest page, so a fitted copy lies beside it: `card_trials_c44c3b41.patch`, then `company.patch`. From 5 places on the card has a button "How many travel together?". After the press it counts in percent and then says one sentence, for a meeting at 14:00 on the chosen kind of day; in the direction "to the places" for the way back from 18:00.

![The sentence on the card](medical-imaging/company.png)

- **No verdict:** the sentence always ends with "The farther away, the more travel together."
- **How it is counted:** everybody takes their own best trip and may lose one minute by it. Someone counts if they can sit in the same vehicle as another one of the group for the last (first) half hour or more. The parts come from the trial "Who shares the ride?" (`share.js`).
- **Time after the press** (Göttingen, a computer with 4 processors):

| Places | Laptop size | Phone size |
|---|---|---|
| 5 | 8 to 10 s | 5 to 7 s |
| 12 | 10 to 19 s | 10 to 11 s |
| 49 | 19 to 23 s | 26 to 29 s |

- For a long list the page keeps no times at the stations, so the list is searched once more in the background. The map always goes first; then the count begins again.

**Against a recount from the timetable** (`company_recount.c`, `company_recount.py`; every single train, nothing taken from the page), 14:00, Monday to Thursday. Page / recount:

| Meeting at | 5 places | 12 places | 49 places |
|---|---|---|---|
| Göttingen | 4 / 4 | 10 / 11 | 48 / 48 |
| Köln | 3 / 3 | 8 / 8 | 44 / 45 |
| München | 4 / 4 | 11 / 11 | 46 / 46 |
| Würzburg | 4 / 4 | 11 / 11 | 49 / 49 |
| Bremen | 5 / 5 | 10 / 11 | 47 / 48 |
| Strasbourg | 5 / 5 | 12 / 12 | 48 / 48 |
| Utrecht | 4 / 5 | 12 / 12 | 47 / 49 |

- The page never counted more than the recount, and the time at which each person sets off is the same in both.
- The missing ones: whoever has to leave the evening before (Utrecht three times, Bremen twice) is not looked at; the sentence then says "One has no trip on the same day." In Göttingen one ride begins at a coach stop, and only train stations with 20 trains a day and more are looked at. The one in Köln (from Koblenz) was not looked into.
- 14:00 is the clock at the meeting place. Tried in London (12 places): page 11, recount 12, again the one who leaves the evening before.
- The way back was not recounted, only checked in the page. Whether there are enough seats nobody knows.

## 5i. The way home, minute by minute

**Related:** `ideas/fair-division.md` (sections 13c and 20: the last good way home; how late can all leave to be there) and `ideas/perception.md` (section 8: does a journey repeat every hour?).

**Principle.** A heart moves too fast for a picture. So the ultrasound looks along one single line only, thousands of times a second, and draws what it sees side by side: the beat becomes a pattern ("M-mode").

**Here (method, a suggestion).** The line is the list: one row per person. Across it runs the minute at which the meeting ends, the colour says how long until that person is home. (`bundles.c` with LIST, `way_home.py`; Monday-Thursday, the 47 places of the ESN list.)

![Meeting in Göttingen: how long is everybody's way home, by the minute it ends?](medical-imaging/way_home.png)

Three things are seen at one glance:
- **The beat of the timetable.** Every two hours the same pattern. Ending at 13:45 the group is home after 202 minutes on average, at 14:00 after 231.
- **The edge of the evening.** Until 17:45 everybody still gets home the same day. Then one after the other drops out: Konstanz and the Bavarian Forest first, Hanover last.
- **Who carries the load:** the rows at the bottom.

**The full hour is a poor time to end.** Mean minutes a head that the best minute within half an hour before or after saves against the full hour, 8 h until the last hour when all get home:

| Meeting in | Saves (minutes a head) |
|---|---|
| Göttingen | 14 to 21 |
| Aachen | 11 to 27 |
| Frankfurt (Oder) | 18 to 41 |
| München | 10 to 14 |
| Bremen | 0 to 10 |
| Lübeck | 2 to 4 |

**Where it breaks down**
- Waiting for the train counts as lost here. If people like to stay and talk, ending on the hour costs nothing.
- Part of the gain is only a matter of ending *before* a train instead of after it. The walk from the room to the station is not in it: the meeting is taken to end at the tapped tile.
- Needs the real departures; the hourly values of the page cannot show it. Every 5 minutes from 6 to 24 h takes this simple program about a minute and a half for one place.
- "Dark" means not within this timetable day; the first train next morning is not looked at. Changes simplified to 2 minutes. No delays: the best minute is also the one with the least reserve.
- The session on fair division has the last good way home of each person as a line on the card; this is the same knowledge as a picture, for all at once.

**Sources** (from PubMed, abstracts): [colour M-mode as a map of place and time](https://pubmed.ncbi.nlm.nih.gov/9476564/) (1997, no DOI), [50 years from M-mode to MRI](https://doi.org/10.1016/j.jcmg.2016.05.003) (2016).

## 5j. "Half an hour less for this one"

**Principle.** Whoever plans radiation must spare the healthy organs. For long this was done with weights ("the kidney counts three times"), trying again and again, because nobody can say beforehand what a weight does. Newer programs let the doctor pull directly on one organ ("less here") and show at once what the others pay.

**Here (method, a suggestion).** The list has weights too. They are right for "four people come from there". They are the wrong tool for "spare this one", such as somebody with a small child. Tested: 400 random groups for each size out of the ESN list, "Overall", Monday-Thursday; the one is whoever has the longest trip at the quickest place (`pull_one.py`).

| People | Counting the one double: changes nothing | saves the one (middle half of the groups) | Wish "30 minutes less": saves the one (middle half) | the others pay, each |
|---|---|---|---|---|
| 3 | 20% | 62 to 224 min | 38 to 69 min | 67 min |
| 5 | 44% | 0 to 173 | 40 to 67 | 45 |
| 10 | 70% | 0 to 55 | 42 to 86 | 35 |
| 20 | 91% | 0 to 0 | 32 to 87 | 32 |

- **A weight does either nothing or a leap.** The larger the group, the more often nothing. Counting three times still does nothing in 45% of the groups of 10.
- The wish does what it says, and its price can be named beforehand, for example (average of the groups of 10) "30 minutes less for this one: 35 minutes more for each of the others". It could be met in every group; 60 minutes in all but one of 1,600. Then most people will probably leave it. That is an answer too.
- It needs only one more picture sum over times the page already has: the quickest place among those where the one arrives in time.

**Where it breaks down**
- A minute saved by a weight is cheaper (0.7 minutes saved for each minute the group pays, against 0.2 to 0.4), because a weight only acts where it is cheap.
- The meeting may be anywhere on every 81st tile; in the exact map there are more places in between, so the leaps are somewhat smaller.
- Lists that the page shows from their sums only do not keep the single places; there the wish needs one place calculated again.
- "At least 30 minutes less" is a rigid limit, and the price just beyond it is not seen. Pulling step by step (10, 20, 30 minutes) would show it.

**Sources** (OpenAlex): [first clinical trial of pulling directly](https://doi.org/10.1016/j.radonc.2007.06.020) (2007, title only), [the thesis behind it](https://kluedo.ub.rptu.de/files/1847/diss.pdf) (2006, abstract), [moving between plans in real time](https://doi.org/10.1118/1.3292636) (2010, abstract).

## 5k. Hear the map

**Principle.** In the operating theatre nobody has to look at the oxygen: the beep falls when it falls, while eyes and hands are busy.

**Here (method, a trial page).** [`hear_map.html`](medical-imaging/hear_map.html), one file, opens in any browser: travel times from Göttingen, "Overall", Monday-Thursday. Moving over the map gives a pulse, high and quick for near, low and slow for far; Enter says the time in words; "Fly to München" lets you hear a journey across the country. For visitors who cannot see the map, and for everybody else simply another feeling of far and near.

**What the literature changed.** With pitch alone, as in today's devices, 20 anaesthetists named the range rightly in 57% of cases; with a second trait of the sound (trembling, brightness) in 100%, and they noticed a change after 3 instead of 27 seconds ([2020](https://doi.org/10.1016/j.bja.2020.05.038); a [laboratory test](https://doi.org/10.1093/bja/aex343) before it, 57 against 83 and 96%, in 2017). So each range has its own sound here: soft up to 2 hours, fuller up to 5, rough beyond.

People who cannot see got a good picture of simple maps by sound: 20 blind and 10 blindfolded people picked the right one of four tactile maps equally well ([2007](https://doi.org/10.1037/e512682013-032)).

**Where it breaks down**
- Checked by program only: tones, keys, words, no errors. No person has listened, blind or not.
- The ear follows one point at a time. It cannot show the whole country at once, so it tells *how it changes on the way*, not where the good regions are.
- Every 81st tile only, so the times are those of the nearest sampled tile (München 4 h 31 instead of the time from its centre).
- Sound must never start by itself. Here it needs a press of the button.

**Sources:** the two on oxygen from PubMed, abstracts; the one on maps from OpenAlex, abstract.

## 5l. Late for its distance

**Found twice.** `ideas/earth-weather.md` (section 5) had the same idea a little earlier, from earthquakes ("a quarter quicker than usual for 250 km"), and also finds that it belongs mostly to the place. This section stands as a second, separate check; what it adds is the warning about neutral words.

**Principle.** After a stroke it says little when the blood arrives at a spot; everything far from the heart gets it later. What counts is where it arrives *later than it should*. So the scan is shown as a map of delay.

**Here (method, a suggestion).** "Should" is what is usual: the middle time of all inhabited tiles at about the same distance from the start (`late_for_distance.py`; "Overall", Monday-Thursday, every 81st tile).

![From Göttingen: minutes, and minutes later or sooner than usual for the distance](medical-imaging/late.png)

| From Göttingen to (tiles within 8 km) | Minutes | Against usual for the distance |
|---|---|---|
| München | 287 | **164 sooner** |
| Hamburg | 165 | 127 sooner |
| Frankfurt | 165 | 98 sooner |
| Berlin | 265 | 63 sooner |
| Köln | 259 | 34 sooner |
| Dresden | 312 | 24 sooner |
| Trier | 418 | 44 later |
| Freyung (Bavarian Forest) | 523 | 70 later |
| Prüm (Eifel) | 578 | 222 later |

- The ordinary map mostly says "far is far": distance alone explains 55% of the differences. This one takes that away and leaves the surprise.
- **The surprise belongs mostly to the region, not to the start** (`late_everywhere.py`, 94 starts): 71% of it is the same from everywhere, and any one start agrees with the mean of the others at 0.85 (0.70 to 0.91). So one single picture of Germany, good for every start, shows most of it.
- 17% of the inhabited tiles are more than an hour late from everywhere; 6% of the residents live there. Tiles with 200 residents or more are 45 minutes early, those under 10 residents 25 late.

**In the page** the small form is a sentence on the card, from values that are there already: "2 h 44 nearer than usual at this distance". A map of its own could be a switch, but it needs explaining.

**Where it breaks down**
- "Usual" counts tiles, not people, so cities look good by themselves: most tiles are country. Counted by residents they would stand out less.
- Usual for Germany is not usual elsewhere; near a border or the sea the ring of equal distance is cut short.
- In medicine the borders between "late" and "too late" [differ from program to program](https://doi.org/10.3390/diagnostics16121831). Here too any limit such as "one hour" is our choice.
- Red can hurt: nobody likes to read that their home is badly served. Neutral words and colours.

**Source** (from PubMed, abstract): the review of 2026 linked above. One search in Chinese found two clinical studies that use the same delay maps, nothing new for us.

## 5m. A map to hold in the hand

**Principle.** Before a difficult operation, surgeons have the organ printed from the scan and turn it in their hands. Fingers understand shapes that a picture only hints at.

**Here (method, a suggestion).** `touch_map.py` turns the travel times from one place into a printable model (STL). Each colour range is one terrace of 2 mm; the start is the summit, far land lies low. Because all of a colour lies at one height, a simple printer with one nozzle can do it by changing the colour between terraces.

![Travel times from Göttingen to hold in the hand](medical-imaging/touch.png)

- 114 x 150 x 18 mm, 6 km for each millimetre, 98 cm³. Checked by program: closed on all sides, volume as calculated. Ranges here: 1, 2, 3, 4, 5, 6 and 8 hours.
- Hanover, Hamburg, Frankfurt, Berlin and München can be felt as hills of their own.
- **For whom?** A present or a prize for a group ("your city as the summit"), a thing for a stand at a fair, and a map for people who cannot see: in a [study with 16 touch readers](https://doi.org/10.1145/3173574.3173772) (2018) printed models were preferred to raised paper, heights were understood more easily and more was remembered. Together with 5k one could touch and hear.

**Where it breaks down**
- Not printed yet. Thin ridges one millimetre wide and corners that only touch may break.
- Made from every 81st tile, so towns smaller than about 10 km are blurred. All tiles would allow a larger model.
- For touch alone the start needs a mark and the model a north corner; neither is there yet.
- One place and one kind of day for each model; in a year it is out of date.

**Sources** (OpenAlex, abstracts): the study above; [making one's own touch maps on the web](https://doi.org/10.1145/2982142.2982167) (2016). On printed organs nothing was read; that part is common knowledge.

## 5n. The ranking from a well-spread sample

**Principle.** A doctor who says "taller than 80 of 100 children" has not measured all children, only a well-chosen sample. And whoever counts cells under a microscope lays an even grid over the tissue instead of picking spots by chance: the same number of looks then says far more.

**Here (a literal method).** The ranking asks how well a tile reaches everybody in Germany. The plan is one search **from** every tile: 785,379 with residents today, 1,028,314 with residents or a stop within 10 minutes on foot (the 292,000 in the plan date from larger tiles). Turned round: one search **to** each of a few destinations drawn by residents, and every search serves all tiles at once. The destinations lie evenly along a path that winds through the whole country (`rank_draw.py`), in an order in which every beginning of the list is already a balanced sample. So one can stop anywhere, or go on later.

**Test** (`rank_truth.c`, `rank_sample.c`, `rank_check.py`). 160 tiles, 120 drawn by residents and 40 among all inhabited ones. Truth: a full search from each tile to all 785,379 tiles with residents. Monday to Thursday, the hours weighted as in "Overall", what is not reached counts as 24 hours. Truth ranges from 286 to 649 minutes.

| Searches | Off by (middle) | 9 of 10 below | Order | The same with destinations by plain chance: off by | Order |
|---|---|---|---|---|---|
| 32 | 7.3 min | 20.2 | 0.9965 | 21.2 min | 0.932 |
| 64 | 3.9 | 7.9 | 0.9986 | 13.2 | 0.973 |
| 128 | 1.6 | 4.1 | 0.9995 | 7.9 | 0.988 |
| **256** | **1.1** | **2.9** | **0.9998** | 7.4 | 0.990 |
| 1,024 | 0.2 | 0.7 | 0.9999 | 1.5 | 0.998 |

- **Time:** a search to one place, read at all 1.6 million tiles, took 3.7 s on one processor core. 256 of them: about a quarter of an hour. A full search from one tile took 2.3 s, so about 650 hours for 1.03 million tiles.
- **Spreading evenly is worth a lot:** 128 well-spread destinations are as good as about 1,000 by chance.

![Average time to everybody, from 256 searches](medical-imaging/ranking.png)

The picture shows every 81st tile, coloured by "better placed than so many of 100 residents". Two halves of 128 destinations, taken separately, differ by 0.7 points on average. Middle value of all residents: 402 minutes; the best-placed tenth is under 336.

**Where the sample fails: everything local.** "Residents within 45 minutes" cannot be had this way: with 1,024 destinations most tiles have none of them nearby (order 0.80). Within 2 hours: 0.96 with 256, 0.99 with 1,024, but single values are still off by 8%. Gravity with a half-life of 20 minutes: off by 23% with 256 and 10% with 1,024. These measures need all nearby destinations, so a search from each tile.

**The local measures with a stop** (`rank_local.c`, `rank_local_check.py`). For a group of neighbouring tiles, the quickest conceivable time to every station is worked out as if nobody ever had to wait. Rides that cannot be reached within the limit even then are left out; the search is the unchanged engine. Against the full count at the same 160 tiles:

| Stop after | Within 45 min | Within 2 hours | Gravity | Germany, 1.03 million tiles, one core | All countries, 2.57 million tiles |
|---|---|---|---|---|---|
| 2 hours | the same | the same (worst 0.3%) | 2% too low (worst 28%, remote places), order 0.9997 | about 100 hours | about 215 hours |
| 45 minutes | the same (worst 1.2%) | no | no | about 9 hours | about 15 hours |

Hours are projected from random blocks of 128 neighbouring tiles, Monday to Thursday, with four programs running at once in Germany and one for all countries; four cores need roughly a quarter. The engine's shortcut for the tiles (an average of 12 moments an hour) saves a third at most and is off by 5.6% within 45 minutes (worst 48%): not worth it. Filling up the gravity from the sample made it worse.

**All countries.** A search to one place takes 5.3 s for all 5 million tiles, so 256 take 23 minutes. Checked at 80 tiles against the full count: off by 2.2 minutes in the middle case, 9 of 10 below 7.5, order 0.9993. **But the measure itself says little there:** the middle tile needs 1,103 minutes "on average to everybody in all countries", because most people cannot be reached within a day and count as 24 hours. Better would be "to everybody in the same country", with a sample of its own for each country; not tried.

**What it means for the plan.** The average time to everybody could be shown soon, for all kinds of day, without the long run. The local measures need the run with the stop. The reach curve that the plan wants to keep can come from both: up to two hours from that run, beyond it from the sample; this joining is not tried. **An estimate must be called one:** with 256 searches places less than about 3 minutes apart are a tie.

**Limits.** One kind of day; 160 tiles; one draw of the well-spread list. The rows up to 128 are averages over 8 stretches of it, the row 256 over 4, the last is a single one. Sums over the whole country hide what matters to a single person.

**Sources** (OpenAlex, abstracts): [balanced samples in space](https://doi.org/10.1002/env.606) (2003), where spreading cut the uncertainty by 22 to 58%; [a program for it](https://doi.org/10.18637/jss.v105.i03) (2023). The sentence on children's growth charts and counting cells is common knowledge; one search on growth charts gave nothing useful. Related: `ideas/fair-division.md`, "residents within an hour" for a single home.

## 5o. A growth chart for places

**Principle.** On a child's growth chart, one line runs through shaded bands made from many children. One look shows whether the child is tall or small for its age, and also whether it is catching up.

**Here (a method, a suggestion).** One line for the chosen place: how many of Germany's residents are reached after so many hours. The bands come from the homes of all residents (the 256 searches of 5n). `growth_chart.py`, Monday to Thursday, "Overall".

![How quickly does the country open up from here?](medical-imaging/growth.png)

| From the main station of | Half of Germany after | Within 2 hours | Within 4 hours |
|---|---|---|---|
| Frankfurt | 4 h 20 | 9% | 44% |
| Göttingen | 4 h 34 | 3% | 32% |
| Berlin | 6 h 16 | 6% | 21% |
| Greifswald | 10 h 05 | 0.3% | 5% |
| the middle home of all residents | 6 h 45 | | |

- **The line says more than one number.** Göttingen has few people nearby, leaves the bands behind after about three hours and then keeps up with Frankfurt. Berlin is strong nearby, then only somewhat better than the middle.
- **Cost:** the line comes from the map that is already calculated for the place, if the residents of each tile are loaded. The bands are a table of some hundred numbers, the same for everybody, worked out once for each timetable. Neither was built into the page.

**Where it breaks down**
- The four places are main stations, the bands are homes. So city stations look better than most people in that city have it. A visitor's own address would be a fair comparison.
- A good line is no judgement about a place, just as a short child is not ill. Neutral words are needed (as in 5l).
- Bands from every 81st tile and 256 destinations; steps of 5 minutes. For other countries the bands would have to be made from their own residents.

**Related:** `ideas/living-navigation.md` ("Connected like …") uses such curves to find twin towns; `ideas/earth-weather.md` (section 5) compares with what is usual for the distance. **Source:** the growth chart is common knowledge; nothing read in full.

## 5p. The window: all colours where it is decided

**Principle.** A CT scan holds far more shades than an eye can tell apart. So doctors turn a knob: the whole scale from black to white is spent on a small range, for example only on brain tissue, and everything outside is plain. According to PubMed, two readers of 30 scans found 71% instead of 57% of fresh strokes this way, with no more false alarms ([1999](https://doi.org/10.1148/radiology.213.1.r99oc10150), abstract). A small study.

**Here (a method, a suggestion).** For a group from all over the country every place lies between three and eight hours away. Today's steps are an hour or two wide there, so the map turns orange. The window counts from the best place: 5, 10, 15, 20, 30, 45 minutes longer, and so on; what is far behind turns pale.

![A group from five cities: today's steps, and the window](medical-imaging/window.png)

Average from Aachen, Berlin, Munich, Hamburg and Dresden, Monday to Thursday, "Overall" (`window.py`; colours here are not the page's own). The window shows at once that Berlin, Leipzig with Halle, and Erfurt are ahead and that Hanover, Frankfurt and Nuremberg follow.

400 random groups for each size out of the 47 places of the list, every 81st tile:

| Group | Colours among the tiles up to an hour behind the best: today / window | Within the best tile's colour, 9 of 10 tiles are behind the best by at most | Land with that colour |
|---|---|---|---|
| 2 | 2 / 7 | 21 min | 0.1% |
| 3 | 2 / 7 | 29 min | 0.2% |
| 5 to 47 | 2 / 7 | 28 to 31 min | 0.1 to 0.2% |

**A first guess was wrong:** the best colour does not cover a large patch today, only a few hundred km². So today's map does not hide *where* the best area is. What it hides is how close the runners-up are.

**What it needs.** No new calculation: the averages are there, only the steps change. It has to know the best value, of the whole country or of what is in view.

**Where it breaks down**
- **The same colour then means something else.** A visitor could read "5 minutes" as the travel time. So only as a view one chooses, with other words in the legend ("longer than at the best place"), better with colours of its own, never by itself.
- If the best value is taken from the view, the colours change while moving the map. Fixed for the whole country is calmer.
- With one place it is useless: the best place is the place itself.
- The best tile is often a single main station. Counting from the average of the best few would be steadier; not tried.
- The pale grey beyond two hours is a hard edge; a soft fading would be better.

**Better words for the scale** (from the session on how people read such maps, `research/window-legend.md` on branch `claude/research-reading-maps`; read by five language-model helpers, not by people): write the real averages below the colours, "shortest 3 h 25 · 3 h 55 · 4 h 25 · over 5 h 25" (four numbers, more do not fit on a phone). The colours still count from the best place. With "longer than at the best place: 5, 10, 15" some took 20 for a trip of 20 minutes. "Far behind" should be the palest step of the scale's own colour, not grey, which means "no data" to readers. This replaces the legend and the grey in the picture above.

**Related:** "Where is it quicker than here?" on the page compares with a tapped tile. Whoever taps the best tile gets something similar, but has to find it first. The difference between two tiles in words: `research/difference.md`.

**Also read:** colours fitted to the data by a program ([2021](https://doi.org/10.1109/tvcg.2021.3109014), abstract, 25 people): by the authors' own words not better than other ways, one more option. One search in Chinese found nothing.

## 5q. Every resident the same room

**Principle.** The brain keeps a map of the body, but not to scale: hands and lips are huge, the back is tiny, because room goes by use and not by size. How the first such map of the human brain was drawn, long before the famous little man with the giant hands, is told in a paper from [2021](https://doi.org/10.3171/2020.10.JNS202651) (from PubMed, abstract).

**Here (a method, a picture beside the map).** On our map empty land takes most of the room, and the eye takes much colour for much reach. So the land is stretched until every resident has about the same room.

![From Göttingen: the land as it is, and stretched by residents](medical-imaging/homunculus.png)

From Göttingen, Monday to Thursday, "Overall" (`homunculus.py`, every 81st tile, cells of 2.6 km; the colours are not the page's own):

| Reached within | Share of the land | Share of the stretched picture | Share of the residents |
|---|---|---|---|
| 2 h | 1% | 2% | 3% |
| 3 h | 7% | 9% | 11% |
| 4 h | 19% | 27% | 31% |
| 5 h | 37% | 57% | 62% |
| 6 h | 56% | 75% | 80% |

The map as it is makes a place look worse connected to *people* than it is. The stretched one comes much closer, not all the way, because the densities are smoothed a little. The Rhine-Ruhr area fills the west, Berlin becomes a disc, and one sees that both are 3 to 5 hours away as a whole.

**Cost.** Stretching takes about 3 seconds in Python and is the same for every place, so it could be stored once as a small grid. The method is published and quick ([2018](https://doi.org/10.1073/pnas.1712674115), from PubMed, abstract); this is a version written anew, not the authors' program.

**Where it breaks down**
- **Nobody finds their village.** Göttingen lies squeezed in a corner, and streaks appear between the big cities. Stronger smoothing (about 10 km instead of 3) was tried: hardly calmer, and further from the residents (23% instead of 27% within 4 hours). So never instead of the map, at most a picture to look at beside it.
- For "where should we live or meet" the land counts, not the residents. It fits only "whom do I reach from here".
- Reading: `research/reading-maps.md` found stretched maps unsuited for several places at once. That was about maps stretched by *time*; this one is stretched by residents and works with any number of places. Studies disagree: [rectangles sized by value](https://doi.org/10.3390/ijgi12020039) were read more correctly than a coloured map (2023, abstract), while for Australia [equal hexagons](https://doi.org/10.1111/anzs.70058) were preferred, because stretching suits very uneven countries badly (2026, abstract).
- Tried with one place and shown to nobody.

**Relative:** the growth chart (5o) says the same as a curve, exactly and in less room. The stretched map says *where* the people are.

## 5r. A peephole through the colours

**Principle.** Doctors lay a coloured scan (where is the body busy?) over a grey one (what is where?). To know which organ glows, they let the colour fade for a moment, or push a small window over it in which only the grey picture shows. That such viewers exist is common knowledge; no study of them turned up in four searches. For maps, [a study from 2007](https://doi.org/10.1145/1322192.1322219) (abstract) found looking through a small moving window quicker than moving the map with a joystick, which is only a distant relative.

**Here (a method, a suggestion).** Somebody has found a good area and asks: what is there, streets, a park, a factory? The colours are 68% solid, decided for good reasons, and hide most of that.

![The page as it is, and with a peephole](medical-imaging/peephole.jpg)

Mock-up: two pictures of the public page (from Göttingen, Monday to Thursday), one with the colours made invisible, put together by hand. Not built. Street map: OpenStreetMap contributors, OpenFreeMap, OpenMapTiles.

**Two ways to build it**
- **Hold, and all colours fade** until the finger or the mouse button lets go. The page can already set the strength of the colour layer in one call (`setPictureOpacity`), so this is the small way, and the finger hides nothing important. Better for phones.
- **A round window** that follows the mouse, as in the picture. More work, because the layer has to be cut out; on a phone the finger lies on top of it. For laptops only.

**Where it breaks down**
- Holding a finger on the map may already mean something else, and nobody discovers a hidden gesture. It needs a small button or a word somewhere.
- It helps only close up; far out there are no streets to see.
- Shown to nobody.

**Seen on the way:** in the page of 23 December short pieces of main roads lie bright yellow *on top of* the colours (left picture, on the B 27 and the B 3). They are the bridges. `web/mapview.js` puts the colours below the first label layer, which in this street map is the arrow for one-way streets; 20 bridge layers, the buildings and the borders come after it. Putting the colours below the layer that follows the last `bridge_` layer would cover the bridges and leave buildings and borders as they are. Not tried. Passed on.

## 5s. The best-connected tile stands for its group

**Principle.** A lung scan is hundreds of thin slices, and small spots are easily overlooked. So several slices are laid together, and each point shows the *brightest* value of the pile, not the middle one or the mean. The small spot survives.

**Sources (from PubMed, abstracts only)**
- [Gruden and others 2002](https://doi.org/10.2214/ajr.179.1.1790149): 25 patients, 122 small spots, five readers. With the brightest-value pictures added they found clearly more of them, and experience mattered less.
- [Kawel and others 2009](https://doi.org/10.2214/AJR.08.1689): 88 patients. Piles of 8 mm were best (81 and 84% found); thicker and thinner ones were worse.

**Here (a method).** Zoomed out, the page that loads by region holds one tile for each hexagon of about 5 km2 (class "a": the first in the numbering, which is the middle one where it exists). A good spot is usually a few tiles around a station, and the middle tile often misses it. Taking the best tile of each group needs all tiles. But *which* tile of a group is best hardly depends on who asks: it is the one with the best connection. So it can be fixed beforehand.

![Middle tile and best-connected tile](medical-imaging/stand_in.png)

*Aachen, Berlin, Munich, Hamburg and Dresden together, zoomed out. The colours are for this picture only, not those of the page.*

**Test** (`every_tile.c`, `stand_in.py`): all 1,619,098 tiles in 77,779 groups, from 47 places, Monday to Thursday, "Overall"; 30 random sets of people per size. "Known" = the best tile of the group as seen from *other* places than those asked. An area is good if one of its tiles is within 15 minutes of the best tile of all.

| Stand-in | good areas shown as good: 1 / 2 / 3 / 5 / 10 people | best tile shown is behind the real best, usual case |
|---|---|---|
| middle tile (today) | 23 / 15 / 15 / 16 / 13% | 6 to 11 min |
| tile with most residents | 47 / 24 / 22 / 17 / 14% | 7 to 14 min |
| known, from 1 other place | 92 / 95 / 97 / 98 / 99% | 0 min |
| known, from 16 other places | 95 / 97 / 98 / 99 / 100% | 0 min |

There are few such areas per map (usually 4 to 25), which is why they are so easily missed.

**The price**

| Land within ... of one place looks | 1 h | 2 h | 4 h |
|---|---|---|---|
| middle tile (today) | 0.96 times its size | 0.98 | 0.99 |
| tile with most residents | 1.29 | 1.15 | 1.07 |
| known, from 1 other place | 1.64 | 1.32 | 1.15 |

And against the average of the residents of the group the stand-in is 9 to 10 minutes too quick (middle tile: 4 too slow); 88% instead of 93% of the residents see the same colour.

**So:** right for "where should we meet?", wrong for "how far do I get?". Three ways, none built:
1. The stand-in for several places only; one place keeps the middle tile. Needs both tiles of a group in the first file.
2. Colours stay as they are, and the known tiles serve only to *find* the best place: the mark for the best place and the start of the window (5p) could then come from the first, coarse stage. Today the page loads all tiles of the 4 most promising regions for that. How much time this saves is not measured.
3. The stand-in everywhere, with the words "best spot in each area". The land then looks too large, so I advise against it.

**Decided:** the colours stay as they are. The list serves only to find the start of the window (5p), if that view stays. For this it now exists for all countries.

### The list for all countries

`well_connected.py` writes it from the page's own data of 23 December (21 countries, 11,980,711 tiles); `well-connected/well-connected-7.bin` is ready to use. Read back with `read_list.mjs` against the region files of the page: 529 of 529 regions, 789,924 chosen tiles, none missing.

- **How a tile is chosen:** the smallest sum of the average times from and to 33 reference places: the tile with the most residents of each country, and 12 more for islands and other areas these do not reach. In 5.2% of the groups no reference arrives (mostly empty land in Norway, Iceland, Sweden, Finland, small islands); there it is simply the first tile.
- **When to make it again:** with every new timetable or new tiles; the file carries a mark of the tile numbers. About 11 minutes of searching on this computer, then under a minute.

**Test:** 8 random places, drawn by residents, in each of five countries; 28 groups each of 2, 3 and 5 people. How many minutes is the best tile found behind the best of all tiles? Usual case, and the case that 9 in 10 groups stay under; the ranges run over group sizes and both directions.

| Country | coarse tiles of today | with the list in the 4 most promising regions |
|---|---|---|
| Germany | 4 to 13, up to 14 | 0, up to 1 |
| France | 6 to 16, up to 20 | 0, up to 2 |
| Sweden | 6 to 22, up to 25 | 0 to 2, up to 6 |
| Great Britain | 0 to 4, up to 16 | 0, up to 1 |
| Spain | 7 to 12, up to 16 | 0, up to 1 |
| on Sundays, from: Germany, France, Great Britain | 0 to 10, up to 15 | 0 to 2, up to 2 |

**The lightest way to use it.** The page keeps its first two steps: load the coarse tiles, pick the 4 regions with the shortest times. Then it loads only the list's tiles of these regions, not all tiles: about 1,900 instead of 17,900 per region.

| | per region, on average |
|---|---|
| all other tiles (classes b and c, today) | 256 kB |
| the walks of the list's tiles, coded in the same way (calculated, no file yet) | about 19 kB |
| the list itself (441 kB for all) | under 1 kB |

One tile per larger hexagon makes the list smaller but worse: with one per 36 km2 the case 9 in 10 stay under grows to 8 minutes, with one per 250 km2 to 10.

**Not measured:** the time this saves in the page. The value is a start, not the final one: it can still sink by the minutes above when all tiles are there, so the page must not call it final before that.

**Seen on the way:** the 4 regions of today do not always hold the exact best tile (Germany, two people, trips *to* the places: missed in 36% of the groups; the list in these regions was still at most about a minute behind in 9 of 10).

**Where it breaks down.** The table with 13 to 23% above is for Germany, trips *from* the places, Monday to Thursday. Nights, Fridays, Saturdays, "D-Ticket only", groups spread over several countries and long lists are open for both. The value shown is a true value of a real tile, but not the one in the middle of the hexagon. The region files would have to be built again. The session on games and film looked at the tile with most residents for another goal (residents see their own colour), and there it is the better choice.

## 5t. A railway line pulled straight

**Principle.** A jaw is curved, so the dentist's panoramic X-ray unrolls it into a flat strip: all teeth side by side in one picture. Winding arteries are pulled straight in the same way, so that a narrow spot shows at a glance.

**Sources (abstracts only)**
- [Kanitsar 2004](http://hdl.handle.net/20.500.12708/14248), a dissertation: three ways to lay a cut along a vessel; "straightened" is the one used here.
- A Chinese study (*Journal of China Clinic Medical Imaging* 2006, "Spiral CT with curved planar reformations", 27 patients, 216 vessels): with such pictures added, the readers found 91.7 instead of 80.6% of the damaged vessels.
- [Ropinski and others 2009](https://doi.org/10.1109/TVCG.2009.169) (from PubMed): the straightened vessel stands *beside* the ordinary picture, linked with it.

**Here (a method, a suggestion).** Follow a railway from the chosen place, station by station, and draw the travel time along it.

![Göttingen to Basel, pulled straight](medical-imaging/straight_strip.png)

*Monday to Thursday, "Overall", from Göttingen; the colours of the page. Way along 150 stops, taken from the timetable.*

**What one sees**
- Every station is a valley, and the main stations are the deep ones. Between them the time rises.
- **Farther can be quicker:** 85% of the way is slower than some point farther on, 59% by more than 15 minutes, 33% by more than 30, 6% by more than an hour. Fulda (156 km along the line, 1 h 23) is closer than almost everything on the last 70 km before it.
- It answers a question that the map answers badly: "I look for a home along this line. Where?"

The lower strip (the same map, 20 km to each side) adds little and is hard to read. The profile is the picture to keep.

**If it were built:** no new search; the tiles are there. New is the way along the line: the page has no lines, only trips between stops, and a visitor would have to choose two ends. Simplest form: one picture for an article or for sharing.

**Where it breaks down.** One line, one place. The profile takes the best tile within 1 km of the track, so it is a little kinder than the map. The way follows the stops of slow trains; fast lines with tunnels of their own (Kassel to Fulda) are not what is drawn, though the times use them. Shown to nobody.

## 5u. "Better like this, or like this?"

**Principle.** The optician never asks how many dioptres you want. You look through two lenses and say which is better, and after a few such questions the glasses fit. Nobody has to know what a dioptre is.

**Sources (from PubMed, abstracts only)**
- [King-Smith and others 1994](https://doi.org/10.1016/0042-6989(94)90039-6): eyesight thresholds found with few questions, each chosen from all answers so far.
- [Vaisberg and others 2021](https://doi.org/10.1177/2331216521989900): 22 people set their hearing aid by comparing pairs, each question following from the answer before. Their wishes differed considerably from person to person, and from the standard setting for music.
- [Herrlin and others 2026](https://doi.org/10.1080/14992027.2025.2588295): 27 people, two hearing-aid programs in real conversations. For a single person only the comparison of pairs showed a difference, marks did not.

**Here (a method, a suggestion).** How much fairness does a group want? Today's trials answer with a second map and a figure in per cent. The optician's way: show the two towns and what each person gets, and let the group say which.

| Aachen, Berlin, Munich, Hamburg | average | Aachen | Berlin | Munich | Hamburg |
|---|---|---|---|---|---|
| Erfurt | 3:35 | **5:27** | 2:00 | 2:47 | 4:06 |
| Fulda | 3:43 | 4:06 | 3:49 | 3:33 | 3:25 |

| Berlin, Hamburg, Munich | average | Berlin | Hamburg | Munich |
|---|---|---|---|---|
| Berlin | 2:16 | 0:06 | 2:12 | **4:31** |
| Halle (Saale) | 2:52 | 1:31 | **3:44** | 3:20 |

**Test** (`this_or_that.py`). 1,000 random groups each of 3, 4 and 6 from 47 cities; 4,000 possible places; from the cities, Monday to Thursday, "Overall".

- **There is little to choose.** Slide from "only the average counts" to "only the longest trip counts": in 13 to 17% of the groups the best place never changes, in 46 to 52% there are two, in 26 to 30% three, in 8 to 10% more.
- **The two are really different:** about 120 km apart. The second one costs 23 to 27 minutes more on average and takes 46 to 52 off the longest trip.
- **One question is nearly enough.** Minutes worse than the best place for the group's own wish, on average (in brackets: 9 in 10 groups stay under). The wishes are of kinds the question knows nothing about:

| The group's wish | best average | best longest trip | the better of the two |
|---|---|---|---|
| long trips count more (squares) | 5 to 8 (up to 26) | 9 to 15 (up to 37) | 1 (up to 5) |
| "Short and fair" | 8 to 11 (up to 33) | 4 to 13 (up to 35) | 1 (up to 5) |
| the two longest trips count | 11 to 32 (up to 74) | 5 to 6 (up to 18) | 2 (up to 8) |

- With mistakes in the answers (a difference of 10 minutes is judged the wrong way round once in five times) a second question helps a little, a third hardly.

**What it would be:** no new map and no new setting. For several places, two lines in the card: "Quickest on average: Erfurt. Shortest longest trip: Fulda", with each person's time. Tapping one goes there. No new search; the list of well-connected tiles (5s) would find both at once.

**Where it breaks down.** Hard limits ("nobody over 4 hours") are not served: there the better of the two could still be far off (`fair-division`, section 27, does that). The wishes are invented, nobody was asked. Where one person has to agree, a comparison may feel like a vote against somebody. Only squares of 5 km with many residents were possible places. For homes the question would be a different one.

## 5v. The scout view first

**Principle.** Before a CT scan the machine takes one quick, flat picture with very little radiation, the scout view. It is not for the diagnosis. It shows where everything lies, and the real scan is planned on it.

**Sources (from PubMed, abstracts only)**
- [Montoya and others 2022](https://doi.org/10.1002/mp.15414): from two scout views and what was learnt from 4,214 earlier scans, a rough three-dimensional model of the patient; 95% of the points in the dose maps made from it were within the tolerance.
- [Peng and others 2017](https://doi.org/10.1097/MD.0000000000007324): a second scout view from the side (410 patients, drawn by lot) about halved the radiation of the scan after it, with similar picture quality.
- [Corwin and others 2014](https://doi.org/10.1097/RCT.0b013e3182ab5f35): bones on the scout view tell where the scan may begin and end; 18% less length.

**Here (a method).** The trains are the bones of the timetable: 308,000 of 15.9 million rides, 2%. Two steps:
1. Search with **all trains, and of the buses and trams only trips that stop within 30 km of the place**: on average 593,000 rides, 4%.
2. Far away, the last leg by bus is missing. Each tile therefore has two stored numbers: which of its 12 nearest train stations counts, and how many minutes longer the tile takes than that station. They are the same for every place.

Then the full search replaces the picture. The scout must look unfinished, like every estimate.

**Test** (`scout.c`, `scout.py`). 96 places in Germany (49 cities, 47 random ones), from the place, Monday to Thursday, "Overall", every 81st tile. The extra times are learnt from 48 places and judged on the other 48, six times over.

| | right colour: tiles | worst place | residents | two steps off | error: middle, 9 in 10 under |
|---|---|---|---|---|---|
| scout without the extra times | 63% | 56% | 57% | 14% | 37, 690 min |
| **with them** (gliding over from 15 to 35 km) | **92%** | 89% | 91% | 0.4% | 5, 23 min |

| true time | under 1 h | 1 to 2 h | 2 to 4 h | 4 to 6 h | over 6 h |
|---|---|---|---|---|---|
| right colour | 96% | 82% | 85% | 85% | 95% |

- **Search:** 0.04 instead of 1.0 seconds (this engine outside the browser, one core). With every trip in, the program gives exactly the known values.
- **Lists** (average time): 94% right for 2 places, 96% for 4, 97% for 8, 98% for 20.
- **Near the place** it is strong, where ready-made patterns are weak (`earth-weather`, 1d: 21% under 1 h; other places and tiles, so only roughly comparable).

**Second test: to the places, and other countries** (`scout_country.c`, `scout_country.py`). 96 places each (49 cities, 47 random tiles with a stop), about 20,000 tiles of the same country, the timetable of all 21 countries. Only tiles that the full search reaches (Germany practically all, Sweden 76 to 77%, Spain 83 to 84%). "Long-distance buses": every bus or tram that gets 60 km or more away from its first stop belongs to the bones too, and the busiest of their stops per square of 5 km may serve as a station for the extra times.

| right colour, to / from | scout alone | with extra times | worst place | two steps off | error: middle, 9 in 10 under |
|---|---|---|---|---|---|
| Germany, trains | 60 / 64% | **92 / 93%** | 89 / 90% | 0.3 / 0.2% | 6, 22 / 5, 20 min |
| Sweden, trains | 46 / 46% | 83 / 83% | 27 / 18% | 1.6 / 1.7% | 13, 73 / 11, 69 min |
| Sweden, and long-distance buses | 70 / 71% | **91 / 91%** | 73 / 59% | 0.6 / 0.6% | 7, 41 / 6, 39 min |
| Spain, trains | 87 / 87% | 90 / 91% | 57 / 42% | 0.7 / 0.7% | 11, 85 / 6, 74 min |
| Spain, and long-distance buses | 92 / 92% | **92 / 93%** | 75 / 78% | 0.4 / 0.4% | 9, 72 / 5, 61 min |

- **To the places it works as well as from them.**
- **Where trains are few, the long-distance buses are needed.** In Sweden half of the tiles are 20 km or more from a train station. The random places gain most: 72 to 73% become 89%.
- **In Spain the extra times hardly help;** the scout alone is as good. Probably because the timetable we have there holds few local buses. An easy case, no proof for countries with dense buses.
- **Single places stay bad** in Sweden and Spain, unlike in Germany. Why, and what helps: 5w.
- **Search with 21 countries loaded:** to 0.10 to 0.14 instead of 3.3 s, from 0.06 to 0.09 instead of 2.7 s (Sweden; Spain a little less). Bones: 1.16 million of 57.1 million rides with trains only, 1.56 million with the long-distance buses.
- Lists of 4 places: 96 to 97% (all tiles).
- Data: only the country files published in this repository, in the version of midday on 23 December 2026; newer timetables have been published since.

**Where it breaks down**
- **It must not name a best place.** The tile it calls best is on average 43 to 82 minutes behind the true best one. Small errors add up when one picks the luckiest of many tiles.
- **Data.** The trains alone take about 0.3 MB (simply packed). The two numbers per tile take up to 2.0 MB for Germany (each tile coded by itself; neighbours would save some). The buses around a place have to come from somewhere: that needs the timetable in pieces by region, which is the hard part. Not built.
- Only the search was timed, not loading, not colouring the tiles, nothing in the page.
- One kind of day only. Whether the extra times also hold for Sundays or single hours is open. In the second test places and tiles always lie in the same country; trips across borders were not judged. The 60 km are a first guess, no other value was tried.
- Learnt from only 48 places; more would probably help.

**Use:** if the timetable is ever loaded in pieces, trains first, then the pieces near the place, then the rest: the first picture could come after the second step.

## 5w. Does the quick picture know where it is wrong?

**Principle.** Elastography maps how stiff the liver is by sending waves through it. Where the waves were too weak, the number is worthless. So the device works out for every spot how far it can be trusted, and shows no colour below a limit.

**Sources (from PubMed, abstracts only)**
- [Kim and others 2024](https://doi.org/10.14366/usg.24054): leaving out spots of low quality made measurements in moving children steadier (4 instead of 14% scattered too much). Some plain errors, a striped pattern, still got through.
- [Nieves-Vazquez and others 2025](https://doi.org/10.1002/jmri.29490): two readers judged 914 pictures with such trust maps and nearly always agreed on which were usable.

**Here (a method).** For the scout view of 5v: a chance for every tile that its colour is right. It comes from how much the tile's extra time varied, how well its 4 best stations agree for this place, and how near the value is to a colour border.

**Test** (`scout_sure.py`; learnt on 48 places, judged on the other 48; long-distance buses count as bones in Sweden and Spain).

| shown: tiles with a chance of 90% or more; to / from | share shown | right among them | before |
|---|---|---|---|
| Germany | 78 / 80% | 98 / 98% | 92 / 93% |
| Sweden | 72 / 75% | 97 / 97% | 92 / 92% |
| Spain | 83 / 86% | 95 / 96% | 92 / 94% |

- **On average the chance is honest:** where it says about 85%, 81 to 87% are right.
- **The bad places it does not notice.** In Sweden it promises 86% for places where 55% are right. Like the striped pattern in the liver: an error that is the same everywhere looks like a good measurement.
- So it is no licence to show the scout as finished, and no reason to hide tiles (hiding by doubt was dropped before, see section 6; `astro-physics`, 5c, has the doubtful tiles for another quick picture).

**What the bad places have in common** (`scout_why.py`). At the stations themselves the scout is too slow for them nearly everywhere: by 20 to 70 minutes in Sweden, up to 115 in Spain, usually 0 to 8. The way from the place to the main line is missing a bus that runs farther out than 30 km.

**The cure: 60 instead of 30 km around the place** (to / from, tiles the full search reaches)

| | right colour | worst place | places more than 15 min too slow | rides |
|---|---|---|---|---|
| Sweden, 30 km | 91 / 91% | 73 / 59% | 2 / 4 of 96 | 1.66 million |
| Sweden, 60 km | 92 / 92% | 73 / 70% | 1 / 1 | 1.78 million |
| Spain, 30 km | 92 / 93% | 75 / 78% | 12 / 9 | 1.58 million |
| Spain, 60 km | 93 / 94% | 81 / 90% | 8 / 5 | 1.60 million |

The search takes practically as long as before. In dense countries 60 km bring in far more buses; Germany was already good with 30. So the radius should follow how densely buses run, not one number for all. That rule is not worked out.

## 5x. Trips you know on the time scale

**Principle.** A hearing chart has decibels on one side and pitch on the other; nobody can picture that. So many charts have small drawings in them: rustling leaves, a dog, a lawn mower. A parent sees at once what the child does not hear.

**Sources (from PubMed, abstracts only)**
- [Keller 2011](https://doi.org/10.1111/j.1539-6924.2010.01577.x): 68 people read a scale of risks with a risk they knew (smoking) marked on it. Those who are less at home with numbers looked at the known risk more closely.
- [Hillis and others 2023](https://doi.org/10.1055/s-0043-1764128): a warning. 36 hearing charts with familiar sounds were compared; they contradict each other widely, and can lead parents to very different ideas.

**Here (a suggestion).** Five hours are a number; "like to Saarbrücken" is a feeling. The scale carries a few large towns, each at its time from the chosen place.

![The time scale with known trips](medical-imaging/known_trips.png)

**Tried** (`known_trips.py`; 47 places, from them, Monday to Thursday, "Overall"; known = one of these 47 with 200,000 residents or more within 10 km, 36 towns).

- For every place 5 to 8 of the 8 rungs from 0 to 12 hours find a town, usually 7. Under one hour only 40% of the places have one; there a district or a smaller town would have to do.
- From Greifswald: Rostock 2:48, Berlin 3:17, Hamburg 5:03, Nürnberg 7:14, München 8:37.
- The names are calculated from the same map, never set by hand; that answers the warning above.
- No further search: these are tiles of the map like any other. The far ones may be finished late; a name should appear only when its tile is exact.

**Where it breaks down**
- **Our average contains the waiting for the next train.** People remember the ride. "Hamburg 2:19" will look long to somebody who thinks of the train alone. That can help to understand the map or annoy.
- Which trips somebody knows, we do not know. Large towns are a guess.
- With a list of places there is no trip to stand for the average. There a pair of towns would be needed ("as long as Hannover to Hamburg", 1:39); that is harder to read.
- The scale gets fuller; on a phone two or three names at most.
- Nobody was asked.

## 5y. Ten people instead of a curve

**Principle.** "A risk of 20%" says little to many patients. So doctors draw ten small figures and colour two of them. One sees people, not a percentage.

**Sources (from PubMed, abstracts only)**
- [Zipkin and others 2014](https://doi.org/10.7326/M14-0295), a review of 91 studies: rows of figures and bars improve understanding and are liked.
- [Tubau and others 2018](https://doi.org/10.1007/s00426-018-1041-4): figures help people see a share, where numbers mislead them.
- Against it: [Etnel and others 2020](https://doi.org/10.1016/j.ijmedinf.2019.104005), 393 people: no help in turning one percentage into another number. [Amelunxen and others 2024](https://doi.org/10.1002/cam4.70453), 136 doctors: a clear table was enough, figures added nothing.

**Here (a suggestion).** "Ten residents of Germany travel home from here." Each figure stands for a tenth of the residents and has the map's colour for its trip. It says in one look what the growth chart (5o) says with a curve.

![Ten residents travel home](medical-imaging/ten_people.png)

**Tried** (`ten_people.py`; 47 places, from them, Monday to Thursday, "Overall", all tiles of Germany).

- **It tells places apart:** two places differ in 6 of the 10 people on average; 2% of the pairs look exactly alike.
- **It shows more than an average.** Berlin's nearest tenth needs 1:09, less than Göttingen's (2:27). From the third person on Göttingen is ahead.
- **No further search:** the times come from the finished map, if the residents of each tile are loaded. While far tiles are still being calculated, their figures would have to stay grey.

**Where it breaks down**
- Few visitors want to meet "a resident of Germany". It answers "how central is this place", not "where do we meet". For a group the ten people should be the members themselves; the bars per person, on trial elsewhere, do that.
- The colours lie close together between 2 and 6 hours; the times below are needed.
- Without the word "tenth", ten people look like ten real ones. The sentence must not claim that.
- Nobody was asked.

## 5z. Which way out?

**Principle.** The brain is fed by three or four arteries in the neck. A scanner marks the blood in one of them after the other and colours each part of the brain by the artery its blood came through.

**Sources (from PubMed, abstracts only):** [Wong 2007](https://doi.org/10.1002/mrm.21293), all arteries at once in six minutes; [Berry and others 2014](https://doi.org/10.1002/mrm.25508), in which order to mark them.

**Here (a method, a suggestion).** Each tile is coloured by the line on which one leaves the chosen place: the first station at least 25 km away on the quickest trip there. Pale means: it depends on the hour. Grey: small ways with less than 2% of the residents.

![Which way out?](medical-imaging/which_way.png)

**Tried** (`which_way.c`, `which_way_picture.py`; Germany, Monday to Thursday, start at each full hour from 7 to 18; shares of the residents).

| From | Ways | The same way at 11 or 12 of the 12 hours |
|---|---|---|
| Göttingen | Kassel 41%, Hannover 34%, Leinefelde 23% | 75% |
| Frankfurt | Mannheim 25%, Fulda 25%, Limburg 23%, Kassel 15% | 80% |
| Berlin | Halle 51%, Wittenberge 18%, Potsdam 11%, Magdeburg 7% | 67% |

- **The areas are closed and have sharp borders,** though nothing in the program makes them so. From Göttingen much of Bavaria is reached mostly through Thuringia, not through Kassel.
- **What it is good for:** it explains the map. Who hears "the line to Kassel is closed" sees at once which part of the country that touches. For a meeting it shows who comes along the same line.
- **Cost:** the ordinary search has to carry one more number per station. The program here takes about 0.2 seconds for each start, without the averages of the page.

**Difference to 5e and 5g.** 5e blocks one station after the other and asks what is lost (16 stations, 1.5 to 2 seconds each). 5g draws the lines, thick or thin. This one colours the land, from one search for each hour.

**Where it breaks down**
- The search takes the quickest trip only. A second way two minutes longer is not seen; 5e shows such a reserve.
- Names come from the first *stop* beyond 25 km. A train that runs through Hildesheim without stopping counts for Hannover. Ways within 15 degrees count as one.
- Six other colours beside the map's own could confuse. It would have to be a view of its own.
- With several places each has its own ways; then the picture stands for one place only.
- Every change 2 minutes, no waiting before the start in the picture.

## 5za. Where does the time go?

**Principle.** A heart doctor pulls a pressure sensor slowly back through an artery and sees where the pressure is lost: at one narrow spot, or a little everywhere. Only the first can be helped with a small metal tube.

**Sources.** From PubMed, abstracts only: [review of the measure "one spot or everywhere", 2024](https://doi.org/10.31083/j.rcm2508278); [the loss drawn onto the picture of the artery, 2023](https://doi.org/10.1002/ccd.30635): treating only the part with the steep loss promised the same result with 14 instead of 35 mm of tube; [the same in 70 patients, 2021](https://doi.org/10.1007/s12928-020-00668-0): over a third of the narrow spots looked different once the loss was measured. In Chinese: [a comparison from 2014](https://doi.org/10.14725/gjccd.v2n3a501) (abstract): of 82 side branches that looked badly narrowed, only 20 really held the blood back.

**Here (a method, a suggestion for the card).** One trip as two bars: above the way in ten equal parts, below the same parts as wide as the minutes they take.

![Where does the time go?](medical-imaging/where_time_goes.png)

**Tried** (`whole_trip.c` with `POINTS`, `where_time_goes.py`, `where_time_goes_picture.py`): 600 homes drawn by residents, to Göttingen, Frankfurt and Berlin, there by 12 and by 18 h, Monday to Thursday; 3,481 trips over 20 km and 30 minutes. In brackets: every tenth trip below / above.

| Trip | Half of the time goes into ... of the way | The first 10 km are ... of the way | ... and take ... of the time |
|---|---|---|---|
| 1 to 2 h | 12% (6 / 26) | 11% | 33% (20 / 53) |
| 2 to 3 h | 21% (11 / 31) | 5% | 18% (12 / 26) |
| 3 to 4 h | 25% (13 / 34) | 3% | 14% (9 / 21) |
| 4 to 6 h | 28% (18 / 38) | 2% | 10% (6 / 16) |

- **The slowest part is nearly always at home.** The slowest tenth of the way takes about a quarter of the time, and in 93 to 96% of the trips it starts in the first fifth. The goals here are tiles in the middle of large towns; a village as the goal would have a second such spot at its end.
- **Two homes with the same total differ:** the time until one is 15 km away from home differs by 12 minutes in the middle, by more than 36 in every tenth pair.
- **This start belongs to the home more than to the goal:** towards two different goals it is within 5 minutes for 55% of the homes and within 10 for 74% (order agreement 0.72).
- **What it is good for:** it shows what could be changed. A long first part can shrink with a lift to the station or a bicycle; a trip that is slow everywhere cannot.

**Known already.** `ideas/living-navigation.md` (7) fits a "climb" to every place, the minutes to get away from there; here it is read off real trips. `ideas/games-film.md` (17) splits off the wait before setting out, which is left out here.

**Where it breaks down**
- The page keeps no ways, only times. The card would have to search the one trip when it is opened.
- Whether a lift would really help is worked out in 5zb; the bicycle is in `ideas/earth-weather.md` (12).
- It is one trip at one hour, while the page shows averages. It would have to say so.
- The way is measured straight from stop to stop; waiting at a change counts for the part of the way where it happens.
- Every change 2 minutes.

## 5zb. Where should I pick you up?

**Principle.** Before a heart doctor widens an artery, a program tries it out on the picture: if this narrow spot were open, how much would arrive? Often a short piece in the right place does as much as a long one.

**Source.** From PubMed, abstract only: [Dai and others 2023](https://doi.org/10.1002/ccd.30635), 329 arteries; the forecast agreed well with what was measured afterwards. See also 5za, which finds the narrow spot: it is nearly always at the village end.

**Here (a method, a suggestion).** Friends come to visit, and somebody has a car. At which station should they be picked up? For every station within a short drive: the time there, plus the drive. The smallest sum wins.

![Where to pick up five guests](medical-imaging/picked_up.png)

**Tried** (`picked_up.py`, `picked_up_picture.py`): 47 places, 4,000 homes drawn by residents, all trips of an hour and more, average "Overall", Monday to Thursday. Drive: straight line x 1.3 at 45 km/h, and 3 minutes. Stations: at least 30 trains a day, or 12 if there are more trains than buses or the name says station (`common.py`).

| Drive at most | Trips that get at least 10 min shorter | By how much (every tenth less / middle / every tenth more) | Average gain: best station | Nearest station |
|---|---|---|---|---|
| 10 min | 38% | 11 / 18 / 35 min | 22 min | 14 min |
| 15 min | 59% | 12 / 21 / 49 min | 27 min | 15 min |
| 20 min | 73% | 13 / 24 / 60 min | 31 min | 16 min |
| 30 min | 84% | 14 / 29 / 76 min | 38 min | 17 min |

**Corrected.** The first version of this table gave 20, 36, 48 and 62%. Its check for real train stations asked for more trains than buses and so left out 1,335 stations, nearly every main station among them.

- **The nearest station is often the wrong one.** That is what one would ask for by habit, and it leaves a third to over half of the gain behind. A little farther lies the line with the fast or frequent trains.
- **One station does for everybody.** Five guests from five directions, all picked up at the same station, gain only a minute less on average than each at their own best one. So one name is enough as an answer.
- **Example:** Gerbershausen, five guests from Berlin, München, Köln, Frankfurt and Hamburg: 5 h 52 on average without a lift. The nearest station, Arenshausen, 5 h 03; Eichenberg, three minutes farther by car, 4 h 26.
- **It works without new data.** The times from the places to every tile are there already; only the stations around the chosen tile are compared. One line on the card would do: "With a lift from Eichenberg (13 min drive): 4 h 26".
- The other way round it answers "to which station should I drive?" for whoever lives in the village; the times "from" the tile were not tried.

**Where it breaks down**
- The drive is a rough guess without roads. A river or a mountain in between makes it wrong; the card must say "about".
- The driver spends the drive twice, there and back, and that is not counted.
- Averages include the wait for a next bus. Guests who plan by the timetable gain less.
- The guests arrive at different times; one lift for all works only if they come together.
- Some buses are marked as trains in the timetables (seen in Dinkelsbühl). The check above keeps most of them out; a few may remain.
- The map is about bus and train. Whether a car belongs on it at all is for the owner to say.

## 5zc. Where could we stop on the way?

**Principle.** To find the course of an artery between two points, a program makes two maps: how hard every spot is to reach from the one end, and from the other. It adds them. Where the sum is lowest runs the artery; everything else is a detour, and the sum says how large.

**Sources.** From PubMed, abstracts only: [Deschamps and Cohen 2001](https://doi.org/10.1016/s1361-8415(01)00046-9), a path through bowel and vessels from one or two end points; [Metz and others 2009](https://doi.org/10.1118/1.3254077), arteries of the heart, one or two clicks each; [Wang and others 2013](https://doi.org/10.1007/978-3-642-40763-5_70), vessels of the eye between two points, with the warning that the cheapest path likes to take short cuts. The adding of two maps is general knowledge of the field; the abstracts do not spell it out.

**Here (a method, a suggestion).** "We go from Hamburg to München. Where could we have lunch, or meet a friend?" The map from Hamburg plus the map to München, minus the direct trip: that is what a stop costs, for every place at once.

![What a stop costs on three trips](medical-imaging/stop_on_the_way.png)

**Tried** (`stop_on_the_way.py`, `stop_on_the_way_picture.py`). 1,720 trips of 3 hours and more between 47 cities, Monday to Thursday; leave between 8 and 11, stay 3 hours, go on; compared with the direct trip at the same hour. The stay is not counted.

| Which city to stop in | More on the way (every tenth less / middle / every tenth more) |
|---|---|
| the cheapest of the 47 | -7 / 6 / 23 min |
| the one the page's plain averages would pick | -6 / 8 / 25 min |
| the one nearest to the straight line on the map | 7 / 51 / 149 min |

- **The eye picks the wrong city.** What lies on the line on the map is often not on the way of the trains. Köln to Berlin over Frankfurt costs nothing, although it looks like a large detour; over Hannover 33 minutes.
- **There is nearly always one.** A city for at most 30 minutes more exists in 89% of the trips of 3 to 4 hours and in 96 to 97% of the longer ones.
- **The page needs nothing new to calculate.** Adding the "Overall" averages of the two maps picks nearly the same city. The minutes come out about 10 too low (middle), because on a long direct trip some late departures wait out the night. So: "about", or the hours of the morning.
- **A list, not a colour.** Coloured by tiles the map stays grey: at most 30 minutes more holds for about 0.1% of the residents or fewer. A stop is cheap only right at certain stations. So a line of names: "On the way: Hannover +20, Nürnberg +25, Würzburg +30".
- The way back often costs about the same, 15 minutes in the middle for stops that cost at most 30, but not always the same city is best.

**Close relatives.** `ideas/fair-division.md` (37) looks for a station where several people *join up* on the way; there the connection must fit, and averages promise too much. Here one stays for hours, so averages are good enough.

**Where it breaks down**
- A ticket tied to one train does not allow a stop; a second ticket can cost more. Fares are not on the map.
- A stay of 3 hours and departures in the morning only. Below 0 means: the later train after the stop happened to fit better.
- Cities were the 47 of the first list; the picture uses all train stations and finds more, such as Erfurt, Kassel or Würzburg.
- The page would need one place marked as start and one as goal. Today all places of a list count the same way. Whether two roles belong on this map is for the owner to say.

## 5zd. A rule of thumb

**Principle.** In an emergency nobody can weigh the child, but the dose depends on its weight. So doctors learn a sum they can do in their head, for example three times the age plus seven.

**Sources.** From PubMed, abstracts only: [Kelly and others 2011](https://doi.org/10.1111/j.1742-6723.2010.01351.x), that sum: 45% of the guesses within a tenth of the true weight. [Graves and others 2014](https://doi.org/10.1016/j.resuscitation.2013.11.024), 37,114 children: another sum is best at each age. [Shah and Bavdekar 2017](https://doi.org/10.4103/ijmr.IJMR_837_14): a tool made in one country guesses too high in another.

**Here (inspiration, one sentence).** How long does bus and train take in Germany, door to door?

> **A minute per kilometre. For each end add: city nothing, town 1 hour, small town 1 1/2 hours, country 2 hours.**

Kilometres as the crow flies. By residents within 5 km: city over 100,000, town over 20,000, small town over 5,000. Göttingen to Berlin, 260 km: 4 h 20 (calculated: 3 h 58). Small town to small town, 100 km apart: 4 h 40.

![The rule against the calculated times](medical-imaging/thumb.png)

**Tried** (`thumb.py`, `thumb_picture.py`). 94 places (47 cities, 47 random ones), 4,000 homes drawn by residents, trips over 20 km, average "Overall", Monday to Thursday, waiting included. Fitted on half of the places, judged on the other 186,330 trips; the numbers were then rounded by hand with both halves in view.

| | Within a quarter of the calculated time | Middle error |
|---|---|---|
| the rule | 79% | 14% |
| the same with the best fitting numbers | 83% | 12% |
| one sum for all ends (80 min + 0.9 per km), from cities only | 69% | 17% |

- **What it shows:** the kilometres cost about the same everywhere. The ends make the difference: two small towns cost 3 hours, as much as 180 km. Idea 5za found the same from the other side: the slowest part is nearly always at home.
- **For the page:** a sentence in the explanation, or a guess to make before the map answers. It gives a feeling for the scale without a map.
- **Not for calculating:** only half of the trips get the right colour. As a first picture it would be a false one.

**Where it breaks down**
- Germany only. Other countries need other numbers, as the tape for children does.
- **Fast lines.** From main station to main station it can be far too long: Frankfurt to Berlin 7 hours, calculated 4 h 30. Between the centres of the 47 cities, over 100 km, that happens in 17% of the trips (over a quarter too long); 73% are right within a quarter. These are the very trips many people know, so the sentence would need "on a fast line up to a third less".
- Between cities it is too short under 100 km and mostly too long over 400.
- One in ten trips takes over 1 h 40 longer than the rule says, one in ten is that much shorter.
- With waiting for the departure. Who leaves by the timetable is quicker.

## 5ze. How long can I stay in my seat?

**Principle.** Two people sleep equally little, but one goes to bed late and the other is woken again and again. The second one has the worse mood afterwards: it is not only the sum that counts, but also the unbroken stretch.

**Sources.** From PubMed, abstracts only: [62 people, three nights, 2015](https://doi.org/10.5665/sleep.5154): about the same loss of sleep, but less good mood after being woken than after a short night; [45 people, one night, 2017](https://doi.org/10.1093/sleep/zsw017): the good mood suffers, the bad one does not grow. Two short searches for studies on undisturbed time in trains: no hit.

**Here (a suggestion).** Beside the total, one more figure: "3 h 38 of it in one seat". Read, work, sleep, watch a film: that needs a long piece, not many short ones. Two trips to Göttingen, both 4 hours, there by 14 and 12 h:

| From | Total | Vehicles | Longest stretch in one seat |
|---|---|---|---|
| Munich, near Harras station | 4 h 01 | 2 | **3 h 37** |
| Billerbeck in the Münsterland | 3 h 55 | 6 | **51 min** |

**Tried** (`undisturbed.py`, on the trips of `whole_trip.c`): 2,400 homes in Germany drawn by residents, 10 goals, there by 10, 12, ... 20 h, Monday to Thursday, quickest trip each; 128,893 trips. In brackets: every tenth below / above.

| Trip | Vehicles | Longest stretch | Share of the trip | Two trips equally long (within 10 min) differ by |
|---|---|---|---|---|
| 1 to 2 h | 3 (2 / 4) | 40 min (23 / 73) | 46% | 14 min (2 / 39) |
| 2 to 3 h | 3 (2 / 5) | 78 min (46 / 123) | 52% | 28 min (5 / 67) |
| 3 to 4 h | 4 (2 / 5) | 106 min (56 / 155) | 51% | 36 min (6 / 86) |
| 4 to 6 h | 4 (3 / 6) | 147 min (88 / 226) | 49% | 50 min (9 / 124) |

- **The total says only part of it** (order agreement 0.71). Half of the trip in one seat is usual.
- **The hour matters:** same home, same goal, the six arrival times: the longest stretch changes by 25 minutes (0 / 104).
- **A gentler hour is sometimes nearly free:** trips of 2 h and more, against the quickest of the six: with at most 15 minutes more, 10% gain 30 minutes or more in one seat and 5% an hour; with at most 30 minutes more, 16 and 9%.

**Kind.** Inspiration. One line in the details of a trip, not a colour on the map: the map shows times, and a second scale would have to be learned.

**Where it breaks down**
- The program looks for the quickest trip only. Among equally quick ones it does not choose the one with fewer changes, so the true stretches can be longer.
- A seat is assumed; a bus counts like a train. Waiting and walking are part of the total.
- Every change 2 minutes, only six arrival times, only Germany.
- The page keeps no ways, only times. The figure needs a search for the one trip, as in 5za.

## 5zf. The week at a glance

**Principle.** An average blood sugar can be fine although it is far too high after every dinner. So doctors look at one page: all hours of the day laid out in colour, and one figure, the share of time in which the value is where it should be ("time in range").

**Sources.** From PubMed, abstracts only: [international agreement on "time in range", 2019](https://doi.org/10.2337/dci19-0028); [one page for everything, like a heart trace, 2021](https://doi.org/10.1089/dia.2020.0622); from the study of sleep and body clocks [days as rows, hours as columns, value as colour, 2019](https://doi.org/10.3390/mps2040081).

**Here (a suggestion).** In the card of a tapped tile: four rows (Mon-Thu, Friday, Saturday, Sunday), 24 fields each, in the colours of the map. Above it one sentence.

![Two homes near Dresden with the same average, week by hours](medical-imaging/week.png)

Both homes are "about 50 minutes" on the map. From Coswig one is in Dresden within the hour on every day until 21 h. In Freital (Schafberg) it is a little quicker in the daytime from Monday to Friday, but over an hour every evening from 19 h on, and at weekends in most hours.

**Tried** (`week_strip.py`): 96 places in Germany, 19,989 tiles, *to* the place, weighted by residents. Monday to Thursday counts four times, so 168 hours. In brackets: every tenth home below / above.

| Average on the map ("Overall") | Hours of the week within 1 h | Two homes with the same average (3 min) differ by |
|---|---|---|
| 25 to 35 min | 158 (146 / 168) | 10 h, every tenth pair over 22 |
| 35 to 45 min | 148 (134 / 168) | 11 h, over 27 |
| 45 to 55 min | 129 (94 / 147) | 16 h, over 42 |
| 55 to 65 min | 57 (0 / 110) | 22 h, over 57 |

With a limit of 2 hours and an average of 90 to 110 minutes: 124 of 168 hours (102 / 140), a difference of 12 hours, over 33.

**Kind.** Inspiration. Nearest relatives: the bars of "best hour to leave" (`astro-physics.md`, 21: one kind of day, heights) and "what the night takes away" (`living-navigation.md`, 8: one figure). New is the whole week in one picture, and the figure.

**Where it breaks down**
- Blood sugar has a healthy range that doctors agree on. For trips the limit is a matter of taste; an hour is my assumption. A trip of 61 minutes counts like one of 5 hours, and rigid limits are not wanted elsewhere on the page. **So the picture matters more than the figure.**
- 56 of the 168 hours lie between 22 and 6 h, when few people travel.
- The page holds one kind of day at a time. The other three need three more searches for the place, or the views it prepares in the background. Until then the rows would have to stay grey.
- One place only. For a list each field would be the average over the places. Not built, not shown to anybody; Germany only.

## 5zg. Say only what is unusual

**Principle.** A blood test has dozens of values. The report marks only those outside the normal range, and the doctor looks there first. The opposite fails: the more warnings a program gives, the fewer are read.

**Sources.** From PubMed, abstracts only: [112 doctors, 2017](https://doi.org/10.1186/s12911-017-0430-8): with every further reminder in the same visit, the chance that one is followed falls by 30%; [a hospital, 2022](https://doi.org/10.1186/s12911-022-01783-z): 88% of 38,409 "very severe" warnings about medicines were clicked away.

**Here (a suggestion).** The sessions have proposed many lines for the card of a tapped tile: last trip home, Sundays, best hour, one way longer than the other. Each is useful somewhere, all together nobody reads. So: work them all out, compare each with what is normal *for trips of this length*, and show only the one that stands out most. Nothing stands out: no line.

Examples (tile beside the stop named, average of both directions):

| Home and place | On the map | The one line |
|---|---|---|
| Elz near Limburg, Frankfurt | 1 h 57 | "Home late in the evening takes over 5 hours longer." |
| Waldernbach in the Westerwald, Frankfurt | 2 h 28 | "On Sundays 1 h 16 longer." |
| Hildesheim (Mittelallee), Göttingen | 1 h 46 | "At the best hour 38 minutes quicker than usual." |

**Tried** (`only_the_unusual.py`): 96 places, 19,989 tiles in Germany, all kinds of day, weighted by residents. "Unusual" means longer than 19 of 20 trips of the same length, and at least 10 minutes. Limits taken from 48 places, tried on the other 48.

| Trait | Unusual from: trips of 30 to 60 min | 1 to 2 h | 2 to 4 h |
|---|---|---|---|
| Home at 21 and 22 h, longer than on average | 22 min | 115 | 284 |
| Sunday longer | 17 | 24 | 39 |
| Saturday longer | 10 | 13 | 22 |
| Worst hour of the day (7 to 19 h) against the middle one | 10 | 19 | 57 |
| Best hour against the middle one | 10 | 13 | 28 |
| One direction longer than the other | 10 | 10 | 19 |

- **81% of the pairs of home and place need no line, 12% one, 7% two or more.** Short trips hardly ever need one: 1% under half an hour, 7% up to an hour, 18 to 20% beyond.
- No trait wins everywhere: the one line is about the best hour in 24% of the cases, Sunday 23, Saturday 21, the evening 17, the direction 9, the worst hour 6.

**Kind.** Inspiration, and a way to keep several of the other ideas without a longer card.

**Where it breaks down**
- **"Normal" is not "good".** On trips of 2 to 4 hours it is normal that the way home at 21 or 22 h takes 142 minutes longer. The rule stays silent there, although a visitor would want to know. The evening therefore needs a fixed rule of its own, for example always from an hour on.
- No line must not read as "all is well". It means "nothing unusual", and the other kinds of day may not have been worked out yet.
- Sunday and Saturday need further searches for the place; the other four traits need both directions of one day.
- 19 of 20 is my choice; Germany only; the wording has not been shown to anybody.

## 5zh. The grain of the country

**Principle.** Water in the brain moves more easily along the nerves than across them. A scanner measures this at every spot in several directions, and a picture of the directions shows the nerve paths, although no single nerve can be seen.

**Sources.** From PubMed, abstracts only: [colours for directions, 1999](https://pubmed.ncbi.nlm.nih.gov/10467297/) (no choice of colours shows all directions fairly, so here dashes instead); [the same for tissue beside tumours, 2005](https://doi.org/10.1196/annals.1340.037): colour for the direction, brightness for how clear it is; [how noise pretends a direction, 2018](https://doi.org/10.1016/j.ejrad.2018.02.034): averaging over an area helps, so here over 20 km.

**Here (a literal method).** From about 3,000 tiles in Germany, spread evenly: the time to and from all goals 15 to 80 km away. Taken out first: the distance, how well the start is served as a whole, and how well each goal is. What is left is compared by direction.

![Which way is it quick?](medical-imaging/grain.png)

**What it shows** (`appointment.c`, `grain.py`; Monday to Thursday, there by 9, 13 and 17 h and back from then)
- **Along is 13% quicker than across in the middle case,** 27% or more in every tenth.
- **It is no accident:** worked out from one half of the goals and then from the other, the direction differs by 6 degrees in the middle (45 would be chance), by 3 where the grain is strong.
- Railway lines nobody drew appear: the Upper Rhine (37% around Offenburg, north to south), the Lower Elbe (26% around Stade), the Ems (43% around Meppen). Berlin is a star. Around Göttingen (2%) and Kassel (2%) no direction wins.
- An example, from Offenburg: Karlsruhe 66 km in 72 minutes, Freiburg 53 km in 68; but Freudenstadt 33 km in 129, Horb 53 km in 173.

**What it could be.** A picture for "About" or for the start, before a place is entered: it belongs to the country, not to the visitor. Or a sentence in the card: "From here it is quick to the north and south, slow to the east and west." The numbers are the same for everybody and could be worked out ahead (about half an hour of one processor for Germany).

**Where it breaks down**
- Water moves the same way forth and back; so do these dashes. A place that only leans *towards* one city (first measured by the earth and weather session as wind roses, section 9 there, and dropped) is something else and is taken out here. That is why this picture says more than the roses did: it compares places after removing how good they are.
- Near borders and the sea there are goals on one side only, and goals abroad are missing here. The dashes are longer there (9% against 7% after averaging over 20 km), partly for that reason. Read Aachen (45%) and Görlitz with care.
- It does not say whether somewhere is well served, only whether one direction is better. Two poor directions give no dash.
- Related: `ideas/hidden-borders.md` on branch `claude/ideas-genetics-search` draws where it is *hard to get across*. This one draws where it is easy to get along.
- Not shown to anybody; Germany only.

## 5zi. The right section of the map

**Principle.** A CT scan of the heart must not begin too far up or end too far down, or the patient gets rays for nothing. So a quick overview picture comes first, and from it a program sets the section, for each patient anew.

**Sources.** From PubMed, abstracts only: [the section set by a program, 2024](https://doi.org/10.1007/s00330-023-09971-9): as good as the doctors', 10 to 13% less dose than by hand; [overview of what CT scanners set by themselves, 2025](https://doi.org/10.1093/bjr/tqaf129).

**Here.** After a searched place is added, the page keeps 0.6 degrees of longitude and 0.4 of latitude free around it, always. That gives zoom 7.5 on a phone (106 km from side to side) and about 8.6 on a laptop (124 km). But the region that matters differs tenfold: nine tenths of the tiles within 90 minutes lie inside 5 km around some places, 54 km around others.

![Three places, each now and closer](medical-imaging/right_section.png)

*The page itself on a phone, each place now and with the trial: Lüdenscheid, Nässjö in Sweden, Paris. The background map was switched off for the check.*

**How often is the view nearly one colour?** (`right_section.py`; 96 places in Germany, both directions, usual average; "small places" have fewer than 50,000 residents within 5 km.)

| One place | From side to side | Over 80% of the view in one of the five colour ranges | Small places alone | Within an hour, share of the view (middle) |
|---|---|---|---|---|
| Phone, zoom 7.5 (now) | 106 km | 42% | 70% | 2% |
| Phone, zoom 9 | 38 km | 25% | 55% | 9% |
| **Phone, zoom 9.5 (trial)** | 27 km | 6% | 10% | 18% |
| Phone, zoom 10 | 19 km | 5% | 0% | 34% |
| Laptop, zoom 8.6 (now) | 124 km | 43% | 85% | 2% |
| **Laptop, zoom 10 (trial)** | 48 km | 22% | 48% | 11% |

On the phone 9.5 and not 10: nearly the same gain, and more of the land around stays in view.

**The trial** (`opening.patch`, on e61d6e95; on 4ab0d4b7 with `git apply --3way`; off by default; `#trials=1&opening=closer`). Looked at in the page itself, Chromium, phone and laptop size:

| Looked at | Result |
|---|---|
| Time until first colours and until done (Lüdenscheid, Berlin, Paris; 6 rounds each, middle) | the same within 0.5 s, except Lüdenscheid on the laptop: done after 3.2 instead of 3.9 s. Phone: first colours 2.2 / 1.8 / 5.4 s, now 2.5 / 1.6 / 5.5 s |
| Places abroad: Paris, Nässjö, Prague | as in Germany |
| Added by tap | the visitor's own view does not move |
| Added from the card of a found place | from street level back to the closer view |
| A second place | exactly the view of today, both places in it. From one place to two the map therefore goes out farther than now |
| Page opened again with one place | the closer view again |
| Trial switched on or off while a place is there | the view stays, the next place shows it |
| Together with `firsttap=closer` | no conflict. That one is about finding a town by tapping before there is a place, and ends at about zoom 8; the view is then the visitor's own and stays. This one is about the view after a search |

`opening_check.js` repeats the look at the view (`node opening_check.js SITE REPOSITORY`; the site has the page in `trial/`).

**Kind.** Method; setting the section by itself was the inspiration, a better fixed number does most of it.

**Where it breaks down**
- My first version of this note compared with zoom 9, because the settings name it. In the page the free room around the place wins, and the view is much wider. Only the look at the page showed it.
- "Nearly one colour" is my measure for "says little". Somebody may want to see the next city, which is out of view more often. One pinch shows it.
- For big cities the phone gains less: 21% -> 4%, and the middle of the city fills more of the view.
- Computer with a phone's screen size, not a real phone. The table rests on every 81st tile, at zoom 9.5 on some 66 tiles per place, and on Germany only.

## 5zj. All places at once, not one after the other

**Principle.** Ordinary ultrasound draws its picture line by line, one sound beam for each. The quick kind sends one broad wave through everything and works out all lines from the one echo; a few waves from different angles laid together give back the sharpness.

**Sources.** From PubMed, abstracts only: [laying together a few broad waves, 2009](https://doi.org/10.1109/TUFFC.2009.1067) (a tenth of the shots for a picture as good); [review, 2014](https://doi.org/10.1109/TUFFC.2014.6689779) (over 1,000 pictures a second).

**Here.** The page has both ways already. Up to 12 places (6 on phones) it searches one place after the other and keeps each one's times. Above that it takes all places in one pass and keeps only the sums. The odd result on the page of 4ab0d4b7: **12 places are complete after 42 s, 13 after 19 s.**

**Tried** (`all_at_once_check.js`): only the number in `web/settings.js` changed (`severalMostPlaces`, `severalMostPlacesOnPhones` to 1), so that every list goes the long lists' way. Places in Germany, whole list in view, Chromium, 4 cores. Laptop two rounds, phone size one.

| Seconds: now -> all at once | First colours | Complete | Then Friday | Then a closer view | Then another weight | Most memory |
|---|---|---|---|---|---|---|
| Laptop, 3 places | 3.0 to 3.1 -> 6.0 to 6.5 | 12 -> 9 | 12 to 13 -> 6 to 7 | 3 -> 4 to 5 | 0.2 to 0.3 -> 2.1 to 2.3 | 2.0 -> 1.2 GB |
| Laptop, 5 | 3.1 to 3.5 -> 7.1 to 7.6 | 19 to 20 -> 12 to 13 | 20 -> 9 | 5 -> 5 to 6 | 0.2 to 0.4 -> 3.2 to 3.5 | 2.2 -> 1.7 GB |
| Laptop, 8 | 3.2 to 3.5 -> 8.0 to 9.2 | 30 to 31 -> 14 to 15 | 33 to 35 -> 11 | 10 -> 7 | 0.2 to 0.4 -> 3.5 to 3.6 | 2.5 -> 1.9 GB |
| Phone size, 3 | 3.2 -> 3.7 | 17 -> 10 | 18 -> 7 | 4 -> 4 | 0.2 -> 3.1 | 1.5 -> 1.0 GB |
| Phone size, 6 | 3.5 -> 4.2 | 33 -> 14 | 35 -> 10 | 8 -> 6 | 0.3 -> 4.2 | 1.7 -> 1.5 GB |

**The picture was the same to the last pixel** in all steps of all lists (checksum of the map, 4 pictures per run).

- "First colours" now are those of one place alone, not of the list. All at once, a region gets its colours from the pass over all places; that follows from how the pass is built (`web/listmap.js`), I did not look at it separately.
- 2 places: complete after 7.5 instead of 9.1 s, first colours after 5.4 instead of 3.0 s (one run). Not worth it.
- The session on perception has a trial that puts up to 3 places into one search ("together", its section 6b): 5 places 7.4 instead of 8.9 s, 12 places 16 instead of 22.6 s. It compared the long lists' way only from 25 places on.

**Proposal.** The long lists' way from 3 places on, while the map shows the average. On phones first, where the gain is largest and the first colours hardly later.

**What it costs, and has to be solved first**
- A changed weight: 2 to 4 s instead of at once. Way out: once the map is complete, work out the single places in the quiet time behind it. Not built.
- "Longest trip" needs the single places' times. It would have to go today's way when it is chosen.
- The card of a tile names each place's time all the same, with the same numbers: with 5 places 1.6 instead of 1.0 s after the tap (one run).

**Kind.** The ultrasound was the reminder to look; the method was in the page.

**Where it breaks down.** In ultrasound one broad wave blurs and costs sharpness. Here nothing is lost, it is the same sum in another order.

## 5zk. The machine's settings, measured again

**Principle.** The same CT examination gives a patient up to four times the dose from one country to the next. Most of that comes neither from the patient nor from the machine but from settings somebody once chose. So hospitals compare their settings and try them again.

**Sources.** From PubMed, abstracts only: [2 million examinations in seven countries, 2019](https://doi.org/10.1136/bmj.k4931) (fourfold for the abdomen, put down to how the machines are used); [908,000 examinations, 1,767 ways of setting the machine, 2025](https://doi.org/10.1007/s00330-025-12131-w) (threefold; groups of similar settings, the frugal ones as a model).

**Here** (`limits.js`, `idle.js`). After the odd limit of 5zj: which other limits of the page were set once? One changed at a time, page of 4ab0d4b7, Chromium, 4 cores, all places at once as in 5zj. Every changed setting painted the same map in `limits.js` (checksums). In `idle.js` the map right after the third place differed from run to run, with today's setting too; the later steps were the same. Probably the view was still moving; not looked into.

| Limit today | Tried | 5 places complete | Verdict |
|---|---|---|---|
| Laptop: 3 search helpers | 1, 2, 4, 5 | 18.2, 14.3, 11.0, 11.3 s; today 11.4 s (one run each) | well set |
| Laptop: up to 4 tile workers, here 3 | 1, 2, 4 | 11.7, 10.9, 11.3 s; today 11.4 s (one run each) | makes no difference here; 1 takes 160 MB less |
| Phone size: 2 tile workers | 1, 3 | 11.9, 13.3 s; today 11.3 to 12.2 s (one run each) | well set |
| Phone size: the search is let go after 1.5 s of rest | 60 s | second place 3.4 to 3.8 instead of 3.8 to 3.9 s; other direction and Friday no quicker (two runs) | well set: keeping it costs 220 to 440 MB |
| Phone size: 2 search helpers | 1, 4 | 15.0, 9.9 s (one run each) | see next line |
| | **3** | **9.5 to 10.2 instead of 11.3 to 12.2 s** (three runs) | small gain, 130 to 170 MB more |

With one place the third helper gains nothing certain on the first map (4.3 to 6.0 against 4.8 to 5.4 s); Friday after it comes after 3.4 to 3.8 instead of 4.3 to 5.3 s.

**Proposal.** The third helper on phones only together with 5zj, which frees 0.2 to 0.5 GB, and only after a try on a real phone: this computer has four equal cores, a phone has few fast ones and closes pages that take too much.

**Not tried:** a computer with more than four cores, where the 3 helpers may be too few; places per bundle and results waiting (long lists only); downloads side by side (need a real line).

**Where it breaks down.** Hospitals can learn from each other's settings. We have one page and one test computer.

## 5zl. No reading, no needle (a literal method)

**Principle.** A device that has not measured yet shows dashes, not some number in the middle of its scale. Otherwise the empty display is taken for a value. (General knowledge, no source read.)

**Found** by using the page like a visitor, phone size, two and four places. While the first map is calculated, the slider "Show tiles" is grey, but its knob stands in the middle: the browser's own starting position. It looks as if half of the tiles were filtered out. When the map is ready, it jumps to "all", or to the filter kept from the last visit.

**Repair** (`first_knob.patch`, one line in `main.js`, two in `style.css`; made for 56b66084). The slider has no knob until its true place is known. The later rule stays: when the day is changed, the knob waits where it was.

![Left while calculating, right when ready. Rows: before and after without a filter, before and after with a kept filter](medical-imaging/first_knob.png)

**Checked** (`first_knob.js`): with and without a kept filter, and after a change of day; no script errors. The finished legend looks the same. **Limits:** Chromium only; the rule for Firefox is in the patch, but was not tried.

## 5zm. Still moving (a literal method)

**Principle.** The Therac-25, a machine for radiation treatment, gave six massive overdoses between 1985 and 1987 ([Leveson and Turner 1993](https://doi.org/10.1109/mc.1993.274940), abstract read). One of its faults, as commonly told: what a quick operator changed while the magnets were still moving was not noticed. The lesson: do not ask for the state of a thing that is still moving; ask where it is going. (Here nobody comes to harm; only the kind of fault is the same.)

**Found** by using the page like a visitor: type "Göttingen", press Enter, and the map stands so close that only the own quarter is in view.

**Why.** After a search the map flies to street level, and once the place is added it should fly back out to where the colours say something. That happened only if the map was "close" at that moment. After Enter it has just taken off, is still far out, and so nothing brings it back.

| First place added by | Scale bar today, laptop / phone | Repaired |
|---|---|---|
| Enter in the search | **500 m / 500 m** | 10 km / 20 km |
| ＋ beside the result | 10 km / 20 km | the same |
| the card, at once or after 2 s | 10 km / 20 km | the same |
| the card, after the visitor moved the map | stays where the visitor put it | the same |

![Left: today after Enter. Right: repaired](medical-imaging/after_adding.png)

**Second fault of the same kind.** One Enter does two different things. If the results are listed already, it chooses the place **and** adds it: the key press passes on to the button "Add as place", which gets the focus in the same moment. If Enter comes before the results, it only shows the place. Repaired, one Enter always shows it and a second one adds it.

**Repair** (`after_adding.patch`, two lines in `main.js`, made for 00b2973c). The first line is enough for the zoom (tested alone in all five ways) and is being taken over, with the knob of 5zl. **The second stays an open choice** and is left out for now, because Enter adding a listed place at once is the quick way visitors have today. If it is taken up: Enter could also always add at once; only the same key should always do the same.

**Checked** (`after_adding.js`, `enter_key.js`): five ways of adding, two sizes, no script errors. **Limits:** Chromium only, one place name, no background map. The published page (the start page of the same state) shows the first fault too.

## 5zn. Same setting, same map? (a literal method)

**Principle.** A nurse is interrupted while setting an infusion pump and comes back. What the display shows must be enough: the same display and the same key must always give the same result, whatever was pressed before. [Masci and others 2013](https://doi.org/10.1007/s11334-013-0200-4) (first half read in full) checked the number keys of two common pumps this way; both failed, because one kept a hidden number in its memory and the other changed its step with how long a key was held.

**Here.** The switches of the page are the display, the map is the result. A program presses 6 to 11 random things while the page is still calculating: day, direction, hours, average or longest trip, weights, taking a place out, the slider, moving the map. Then the same setting is opened in a fresh browser, and the two painted maps are compared point by point (by a checksum).

**Result** (20 sequences at laptop size, 16 at phone size, state f2de36dd): **the map was the same in all 36**, so were the switches in view and the legend. In two phone runs the slider had one step more or fewer at its far end. Probably it depends on which far regions are calculated already; not followed up.

**Found on the way: a script error with two quick presses.** When a place is there and the search is only just starting, there is a gap (some tens of milliseconds here, probably longer on slow devices) in which the page already believes a search is running, but its worker does not exist yet. A switch pressed in this gap ends in an error. With the gap made 600 ms long to hit it every time (`two_quick_presses.js`, "Saturday", then a second press):

| Second press | Today: ready after, last words | Repaired |
|---|---|---|
| Friday | 18.9 s, right words | 19.7 s, right words |
| to the places | 21.4 s, stays at **"Stopped"** | 15.3 s, right words |
| a place taken out | 11.7 s, right words | 5.6 s, right words |
| D-Ticket only | 12.0 s, stays at **"Stopped"** | 12.2 s, right words |
| Night | no error, 10.0 s | 12.2 s |

One run each, two at a time, so the seconds are rough. The map was finished in all of them; the harm is the wrong word and perhaps some lost time. **Repair:** `not_yet_there.patch`, one condition in `web/regionmap.js`. No error in five of five.

**Noticed, no judgement:** "Longest trip" is not remembered when the page is opened again, direction, day, ticket, hours and filter are.

**Limits.** Chromium only; at most four places; compared at one view of Germany; loading a list, own hours and the comparison were not pressed. 

**As a check of the page** (`same_setting_check.js`, tidied up from the program above, wanted by the lead): copy it to `checks/site/`, then `node checks/site/same_setting_check.js docs`. Four sequences each at laptop and phone size, about half a minute per sequence; exit code 1 if anything differs or a script error occurs. Tried on bf719b06: 4 of 4 the same. Tried on a page broken on purpose (the direction is not kept): 2 of 2 found. Which presses a number stands for is not the same as in the 36 above.

Line for `checks/README.md`: | `node checks/site/same_setting_check.js docs [laptop\|phone\|both] [how many] [first number]` | Random presses while the page calculates, then the same setting in a fresh browser: the same map, legend and switches, no script error. |

## 5zo. Where on the scale am I? (literal method)

**Principle.** A patient reads "creatinine 1.3" and does not know whether that is bad. If the same number is a mark on a coloured scale, people see at once whether it is far out or only just beside the normal range.

**Sources.** [Zikmund-Fisher and others 2016](https://doi.org/10.1093/jamia/ocw169) (abstract; 1,620 adults): results on a coloured line instead of in a table made people less alarmed about nearly normal values, and no less about extreme ones; the line with smooth colours made them most sensitive to differences. [2018](https://doi.org/10.2196/jmir.8889) (abstract; 1,618 adults): a second mark, "many doctors are not concerned until here", calmed further for two of three tests. [Scherer and others 2018](https://doi.org/10.2196/11027) (abstract; 6,776 people): the scale that fits the person should replace the general one, not stand beside it. From PubMed: [Trevena and others 2013](https://doi.org/10.1186/1472-6947-13-S2-S7) (the part on numbers in context read): unfamiliar numbers without help are hardly used in decisions; words like "poor" or "excellent" help, but are to be used with care. From PubMed: [Kunneman and others 2020](https://doi.org/10.1016/j.pec.2019.08.035) (abstract): people understand words like "often" very differently, so never words alone.

**Here.** The page has the coloured scale (the legend) and the number (card, box beside the mouse), but nothing joins them: whoever reads "6 h 19" looks for the colour among 15 small fields. In the trial the field of the tile under the mouse, or else of the tapped one, is framed. No new words, no new place on the screen.

**Result** (`legend_mark.js`, state bf719b06, trial `legendmark=on`): 14 points at phone and laptop size, the framed field had the colour of the shown time in all 14; no script error. Off by default nothing changes. `legend_mark.png`: left as now, right with the frame. `legend_mark.patch` is for `web/`; the same for `docs/trial/` (`git apply --directory=docs/trial -p2`).

**Limits.** That it helps people is taken over from the studies, not tested here. In the other views (comparing, fairness, best areas) there is no frame. Under the narrow violet fields the "8" stands a little left of its border, because the numbers need more room than the fields; beside a frame that may be noticed more. Not looked at: the dark page, very narrow phones.

**Not taken over.** Words such as "good" or "far": what is far is for the visitor to say.

## 5zp. Handed over completely? (a literal method)

**Principle.** At the end of a shift one doctor tells the next about the patients. What is missing is noticed by nobody: the one who tells believes it was said, the one who listens does not know that something is missing. A fixed list of what belongs to every handover helps.

**Sources.** From PubMed, abstracts: [Chang and others 2010](https://doi.org/10.1542/peds.2009-0351), 72 patients: the most important point did not arrive in 60% of the cases although the teller believed so, and both sides still rated the handover as good. [Starmer and others 2014](https://doi.org/10.1056/NEJMsa1405556), nine hospitals, 10,740 admissions: with a fixed list 23% fewer errors, without taking longer. [Siddiqui and others 2012](https://doi.org/10.1097/eja.0b013e3283543e43) (abstract, OpenAlex): of 29 points only two were told in more than 90% of 526 handovers.

**Here.** "Copy link" is the page's handover. The fixed list is: everything that changes the colours. One browser loads a ready-made list, sets the page and copies the link; a fresh browser opens it; the painted maps are compared at the same view (`handed_over.js`, state bf719b06, laptop size, list "ESN East").

| What the sender had set | Today | With the repair |
|---|---|---|
| as loaded | same map | same map |
| Saturday, to the places | same map | same map |
| morning | same map | same map |
| **Longest trip** | **other map** | same map |
| **only tiles within 5 h** | **other map** | same map |
| **both, to the places** | **other map** | same map |
| nothing, but the **receiver** once left the filter at 3 h | **other map** (within 3 h) | same map |
| zoomed in | same colours, the whole list in view | the same as today |

`handed_over.png`: left what the sender sees with "Longest trip", right what arrives today. No word says that something is missing; the legend's heading is right for what is shown.

**Repair** (`handed_over.patch`, for `web/`): the link also carries `trip=longest` and `within=300` (minutes). A link without them means the page's standard, as the comment in the code already says for the other parts; so the receiver's old filter no longer mixes in. Links already sent keep working. The address bar follows "Longest trip" too.

**Limits.** One list, laptop size, Chromium. Opening a link now also ends a filter the receiver had set before; that is meant. The place and zoom on the map are still not carried: the whole list in view is a good start for others. Not tried: "Short and fair" and the other trials (a link does not carry them either; as long as they are trials that seems right). Hours the sender changed are not carried and the link opens the whole day; seen in the code, not tried.

## 5zq. Does the count come out? (inspiration)

**Principle.** Before a wound is closed, sponges and instruments are counted, and the count must come out. A count that does not is never waved through: mostly something really is in the wrong place.

**Source.** From PubMed, abstract: [Greenberg and others 2008](https://doi.org/10.1097/SLA.0b013e318181c9a3), 148 operations: in one of eight the count did not come out at some point; 59% of these were a misplaced item, only 3% a miscount.

**Here.** While places are worked in, the legend counts: "at least 5 of your 8 places so far". With the list "ESN East" it ends at 7 of 8 and stays there, although the map is finished and the line above says "From 8 places". Whoever reads it waits for something that never comes, or trusts a finished map less than it deserves. The map itself is right.

**Why.** HTW Dresden and TU Dresden stand on the same tile and share one search. The legend compares the searches that are in (7) with the places (8).

**Who sees it.** Three of the six ready-made lists: ESN Germany (HTW and TU Dresden; MESA and TUMi in Munich), ESN South-East, ESN East, and every own list with two places on one tile. Seen with ESN East at laptop size; the other lists follow from the shared stations and were not opened. On the phone, all eight were counted together and the line did not appear at all.

**Repair** (`two_on_one_tile.patch`, for `web/`, one line): finished means that all different searches are in. Tried (`counted_to_the_end.js` writes down every change of the line for 95 seconds; state 422363ed):

| After about 24 s, map finished | Legend |
|---|---|
| today | From at least 7 of your 8 places so far |
| with the repair | From your places |

**Where the comparison breaks down.** Nobody is hurt by a wrong line in a legend. **Limits.** While it is still counting, two places on one tile count as one; "at least" stays true.

## 5zr. A photo beside the name (a literal method)

**Principle.** Doctors sometimes order a medicine for the wrong patient: two people have similar names, two windows are open. A photo of the patient beside the name helps without asking anybody anything.

**Sources.** From PubMed, abstracts: [Salmasian and others 2020](https://doi.org/10.1001/jamanetworkopen.2020.19652), 2.6 million orders in an emergency department: with a photo 28% lower odds of an order for the wrong patient, 43% after allowing for other differences (observed, not drawn by lot). [Hyman and others 2012](https://doi.org/10.1542/peds.2011-2984), a children's hospital: after a check screen with photo came in, none of the reported mix-ups by a wrong order concerned a child with a photo. [Adelman and others 2013](https://doi.org/10.1136/amiajnl-2012-001055), drawn by lot, 4,028 users: a mere question "is this the right patient?" lowers the odds by 16%, typing the name again by 40%. The photo costs nobody a step.

**Here.** Places have namesakes too. For "Mühlhausen" the search offers seven stops in Germany, three of them called exactly that. The page says "stop near Bad Schussenried Bahnhof", which helps those who know Bad Schussenried. A place's photo is where it lies in its country.

**Trial** (`result_maps.patch` for `web/`, off by default, `#trials=1&resultmaps=on`): beside each result a small outline of the country with a dot. Picture: `result_maps.png` (left as now, then with the outline; right on a phone).

| Checked (state 422363ed, laptop and phone size) | Result |
|---|---|
| searches for ten names in many countries | every result had its picture, no script errors |
| data | none extra: the rough outlines (63 kB) are loaded at the start anyway; for the countries missing there (France, Great Britain, Spain and others) the finer outlines the search needs anyway are used |
| time for seven results on a computer slowed down four times | 11 to 25 ms (at first up to 136 ms; now each country is drawn once and used again) |
| height of a row | 51 instead of 52 points; long names wrap a little earlier |

**First try, dropped:** a letter for each result, in the list and on the map. At the first view all of Europe is on the screen, and seven letters in Germany lie on top of each other; on a phone the list covers half the map.

**Where the comparison breaks down.** A face is known, a dot in an outline only to those who know the country's shape. For several stops in the same town the dots are equal, which is true but does not help. A wrong place here costs a tap, not a life.

**Limits.** No test with people. Only the search among stops was seen, because the address search was cut off in the test; its results take the same way through the program. Chromium only; not looked at on the dark page. The names of the countries stay for screen readers and for everybody else.

## 5zs. Which mode am I in? (a literal method)

**Principle.** A device can be in different modes, and the same button then does different things. Who does not see the mode makes a mistake that looks like their own fault but is the device's.

**Source.** From PubMed, abstract: [Fairbanks and Caplan 2004](https://doi.org/10.1016/s1549-3741(04)30068-7), a case put together from real events: a paramedic presses the button of a defibrillator, and nothing happens. The device was in another mode and did not tell why it held back.

**Two questions to the page** (state 2f23ef95).

1. **Does every control answer when it is pressed?** `does_it_answer.js` presses every button without a place, with one and with two, on a laptop, and with two on a phone with the panel open, and compares words and picture 0.9 seconds later; `does_it_answer.py` counts how much of the screen has changed apart from the button. **Yes.** Only what is already chosen stays silent. Not pressed: buttons that remove something, the lists, the slider; one link at the foot could not be reached by the program on the phone.
2. **Is it said which setting is on?** On a phone the open panel covers the legend, and its heading is all that names the view. It named direction, places, day and ticket. **It left out three settings that change the colours.**

| Phone, panel open, after | Heading today | With the repair |
|---|---|---|
| Morning | From 2 places, Mon–Thu | From 2 places, Mon–Thu, morning |
| Longest trip | the same | Longest trip from 2 places, Mon–Thu, morning |
| D-Ticket only, and tiles within 10 h | From 2 places, Mon–Thu, D-Ticket only | Longest trip from 2 places, Mon–Thu, morning, D-Ticket only, within 10 h |

The switches show the setting too, but most are out of sight as soon as the panel is scrolled. Picture: `panel_says.png` (left today, right repaired).

**Repair** (`panel_says.patch` for `web/`, also fits `docs/trial/`): the heading names all of them. When everything is calculated it may take two lines; while calculating it stays on one, as now. "Overall" and "On average" are the standard and not named, so for most visitors nothing changes. Screen readers hear the time filter from the legend as before, not twice.

**Where the comparison breaks down.** Nobody's life hangs on it. But "why does my map look so different from yours?" is the same question.

**Limits.** Chromium, two places. "Fairness", "Now" and the other trials were not tried with it; "Now" keeps its own word.

## 5zt. The window of a CT image (a literal method, quicker)

**Principle.** A CT image holds far more shades than an eye can tell apart, so doctors slide a "window" over them. The values stay as they are; each pixel only goes through a small table that says which grey it gets now, and that is why the picture follows the hand.

**Sources.** From PubMed, abstracts: [Gillespy and Rowberg 1994](https://doi.org/10.1007/BF03168474) describe two ways, converting all values again ("a delay after each adjustment that some users may find objectionable") or changing the colour table only, which works in real time, and join both. How long a delay may be: a [review on operating from afar](https://doi.org/10.1007/s11701-025-02333-1) names less than 200 ms as ideal.

**Here.** `how_long_deaf.js` goes through a visit on a phone-sized page, computer slowed four times, and lists every stretch in which the page's own code runs and a finger gets no answer. Nobody had measured that. One run, longest stretches:

| Step | Longest stretch | What it does |
|---|---|---|
| Opening | 0.3 to 0.4 s | building the map, first tiles |
| Typing a place | 0.3 s | going through all station names, again at every letter |
| Adding a place | 0.3 s | painting |
| Zooming out by 3 | **1.0 s** | handing times to the helpers for many regions at once |
| **Each step of the filter slider** | **0.25 to 0.3 s** | colouring every tile, stamping the whole picture again |

The slider is moved in dozens of small steps, so it was taken first. It can stop at 114 times only, so one byte per pixel is enough: at the first step the pixels are sorted by the stop their tile lies under, and from then on only the table changes.

**Test** (`slider_steps.js`): all stops to the right and back, today's page and the repaired one, time of the page's own work per step and a fingerprint of the picture after each.

| Setting (computer slowed 4 times unless noted) | Today, middle step | With the table | First step, today / table |
|---|---|---|---|
| Phone, Halle and Jena, own view | 144 ms | **37 ms** | 165 / 152 ms |
| Phone, the same, zoom 5 | 141 ms | **42 ms** | 184 / 214 ms |
| Phone, the same, "Longest trip", zoom 8 | 121 ms | **49 ms** | 153 / 187 ms |
| Phone, Halle and Dublin, zoom 5 | 173 ms | **39 ms** | 210 / 270 ms |
| Laptop, Halle, own view | 167 ms | **40 ms** | 232 / 280 ms |
| Laptop not slowed, all of Europe | 87 ms | **15 ms** | 109 / 144 ms |

At zoom 11.5 the tiles are drawn as hexagons with lines; there the page paints as before. **In all 696 steps of the seven settings the picture and the words beside the slider were the same**, "not connected yet" included.

**Patch:** `slider_table.patch` for `web/` (also fits `docs/trial/`), about 50 lines in three files. It was made for state 0ec65d18; `slider_table_with_heading.patch` is the same for state 11fcd0d2, where the heading of the open panel names the filter too. Checked once more on both:

| State, phone, computer slowed 4 times | Today, middle step | With the table | Other pictures or words |
|---|---|---|---|
| 0ec65d18, three places | 193 ms | **43 ms** | 0 of 120 |
| 11fcd0d2, two places, "Longest trip" | 167 ms | **51 ms** | 0 of 84 |

The trial "Play" shows 19 instead of 13 pictures in its six seconds (three places, one run each, no graphics card).

**Limits.** The first step is up to 60 ms slower. The page keeps the sorted picture, about 5 bytes per pixel (10 MB on a phone), until the next painting, at the latest three seconds after the last step. Measured with three places at phone size (`slider_play_memory.js`, one run each), the page's process did not grow beyond that of today: at most 1,183 MB while sliding against 1,242 MB, 978 against 960 MB afterwards; differences of this size come and go by themselves. In "Fairness %", "Compare with here" and "Best areas in detail" the page paints as before. Chromium only, no real phone.

**Dropped on the way:** the page works out today's date in Germany at the start, 45 ms on the slowed computer. Without it the first tiles came no earlier (five openings each).

Zooming out and the letters of the search have been looked at since (5zu, 5zw).

### 5zu. Zooming out: what is empty, and for how long

**The principle.** A pathologist moves through a scanned slice of tissue that is far too large to load at once; the viewer keeps small pictures of the wider surroundings ready, so that zooming out never ends in white. Viewers for CT volumes paint coarsely while the body is being turned and sharply once it stands still.

**Read.** From PubMed, abstracts only: a viewer that loads the neighbouring pieces in advance ([2019](https://doi.org/10.1016/j.cmpb.2019.104983)); pathologists in three laboratories rated the delay when zooming 2.39 of 3 ([2018](https://doi.org/10.1111/his.13673)); adaptive detail for large volumes ([2011](https://doi.org/10.1109/TVCG.2011.214)). From OpenAlex, abstract only: low resolution while the direction of view changes, full resolution once it is fixed ([2001](https://doi.org/10.1117/12.428090)).

**What was measured.** Phone size, two places, from zoom 9 to 6 in 0.7 s, computer slowed four times, state 0ec65d18 with the colour table of 5zt.

| Rest before the zoom | Part of the screen without colours, at worst |
|---|---|
| about 1 s | 33 to 41% (for about 0.3 s) |
| 3 s | **0** in all three runs |
| 8 s | **0** in all three runs |

- **The page already does what the pathologists' viewers do:** while it rests it fetches the surroundings and the coarsest tiles.
- **A wide picture underneath** (`wide_picture.patch`): the last finished wider picture fills the edges. In the first second it helped in some runs only (0, 15 and 40% empty), because the next exact painting takes it away again. Dropped.
- **Rough painting while moving** (`rough_while_moving.patch`, made for 502b4f62): one pixel per point of the screen while the map moves, sharp when it rests or the finger holds still. One painting costs 30 instead of 68 ms at zoom 9, and about half at the four other zooms tried; the picture at rest is the same. But the longest silence when zooming out stayed the same (334 to 472 ms before, 407 to 504 ms with it; six runs each), and so did dragging (three runs each). Without a graphics chip most of the time goes into the background map.
- **Handing over the times** to the helpers, the first suspicion, takes about 0.1 s and is the same in 502b4f62. Spreading it over several pictures would gain at most that.

**Where the comparison breaks down.** Tissue lies finished on a server; our tiles have to be worked out first.

**A mistake on the way.** My first test at the sharpness of a phone showed a silence of a whole second. That was the test itself: it had the whole map object handed back at the end of the zoom.

**Limits.** The computer was slowed only after the rest, and only the page itself, not its helpers: on a slow phone, or with a slow line, three seconds may not be enough. No graphics chip. Real phone, Safari, Firefox: not tried. **Open:** the rough painting on a real phone, where the background map costs little.

### 5zv. The drill: the connection goes in the middle of a visit

**The principle.** Hospitals practise the day on which their computers fail: what still works, what does everybody see, and how does it go on afterwards? What was never practised usually fails at the return to normal.

**Read.** From PubMed, abstracts only: 96% of 50 large health systems had an unplanned failure within three years, and few followed all the recommended practices ([2014](https://doi.org/10.1016/j.ijmedinf.2014.07.007)); a copy of the most needed lists outside the main system, with the familiar look, tried with 16 clinicians ([2025](https://doi.org/10.1055/a-2620-6221)); an intensive care checklist that names regular drills ([2026](https://doi.org/10.5005/jp-journals-10071-25203)); an app for malaria workers in Cambodian villages that works without a connection and sends later by itself ([2026](https://doi.org/10.1371/journal.pdig.0001626)).

**What it means here.** Many visitors sit in a train. The drill (`connection_drill.js`, phone size, state 0ec65d18): add Halle, cut the connection, move the map, zoom out, look at Paris, come back, add Jena, bring the connection back, touch nothing.

| Step | Today | With the repair |
|---|---|---|
| Connection gone, map moved, zoomed out, Paris, back | colours were there everywhere; the page says "There is no connection at the moment" | the same |
| Second place added | the red note lies over the search result and its button; then "Something went wrong" | the result lies over the note; "There is no connection at the moment" |
| Connection back, nothing touched | **stays on "Stopped"** (20 s), also after moving to Paris and back | **goes on by itself** and finishes both places |

![Left today: the note hides the search result. Right: with the repair](medical-imaging/goes_on_by_itself.png)

**The repair** (`goes_on_by_itself.patch`, for `web/` and `docs/trial/` of 0ec65d18): when the browser reports the connection, or the visitor comes back to the page, it does what "Try again" does.

**Second drill: the tunnel** (`tunnel.js`). In a tunnel a phone often still says "connected", and no sign comes at its end. For 40 s nothing arrives, the browser says "connected" all the time. The first version of the repair failed here: "Stopped" after 8 s and still 45 s after the tunnel. The patch now also asks unseen, after 5 s and then with longer pauses up to a minute, whether the site answers. With it the map goes on 8 s after the end of the tunnel and is ready 1 s later. A file that is really broken (the site answers, this file does not) is asked for five times within about 80 s, then the page stays on "Stopped", for the four minutes watched. One run each.

**Where the comparison breaks down.** Nobody is harmed here, and a map without a connection can simply wait.

**Limits.** One route, one run before the repair and two with it, a clean cut by the test program. The tunnel too is one made by the test program, no real train. After a long tunnel up to a minute can pass before the page asks again. Safari and Firefox not tried.

### 5zw. Typing: letter by letter only among what fitted before

**The principle.** A receptionist who has the files of everybody called "Mei" on the desk looks for "Meie" among those, not in the whole cellar.

**Measured** (phone size, computer slowed four times, state 0ec65d18, "Göttingen", two runs). When the address search answers, only the first search costs something (about 0.14 s, once), every later letter nothing: the 0.3 s per letter noted under 5zt was the case without an answer. Without one, the page goes through 944,750 names itself: about 500 ms per letter from the seventh letter on. With `letter_by_letter.patch` the first of these stays (about 370 ms), the next ones cost no measurable time.

**Is it exact?** Whatever fits a longer word has fitted the shorter one. The patch uses that only if every spelling of the new word contains a spelling of the old one and no city is named; otherwise it looks through everything. 19 names typed letter by letter and partly deleted again, in both lists, with and without "only trains": 0 of 1,388 answers differ.

**Worth it?** Only for the rare hour in which the address search is silent. No reading for this one; the idea is an old one of looking things up.

### 5zx. A wait announced too short

**The principle.** In an emergency room, what people were told to expect weighs more than the minutes themselves. A wait announced too short annoys more than one announced too long, so a forecast should err on the long side.

**Read.** From PubMed, abstracts only: 1,631 patients, content when the wait was shorter than expected, while the real length did not predict it ([1996](https://doi.org/10.1016/s0196-0644(96)70090-2)); a forecast that takes this into account had 42% fewer patients with a wait far longer than announced ([2021](https://doi.org/10.1016/j.ijmedinf.2020.104303)). Against it: a small trial with 190 patients in which showing the expected wait changed nothing ([2025](https://doi.org/10.4103/jfcm.jfcm_173_24)).

**Measured** (`countdown.js`, laptop size, state 0ec65d18, one run each). With 7 or more places calculated one after the other the page says how long is left. Its rule: places left times the mean of the last five.

| Eight places, beginning of number | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|
| The rule says, seconds left | 31 | 22 | 19 | 14 | 11 | 6 | 3 |
| Really left | 23 | 20 | 16 | 14 | 10 | 7 | 3 |

On the page it read "under a minute left" all the time, which was true.

**Left as it is.** Seen by the way: eight places one after the other took 27.5 s, twenty places together 26.5 s. That is the finding of 5zj (all at once, already for short lists), already passed on.

**Limits.** A quick computer; a wait of several minutes, for which the forecast was made, was not seen here. The seconds in the table are worked out from the measured times, the page shows only minutes.

### 5zy. Short forms: "Göttingen Bf" led to Hattingen

**The principle.** In hospitals, short forms are written quickly and read wrongly. Whoever reads must know what the writer meant, or ask.

**Read.** Full text: 60 patients read ten common short forms from health records. With the short forms they understood 62%, with the words written out 95% ([2022](https://doi.org/10.1001/jamanetworkopen.2022.12320)). From PubMed, abstracts: three hospitals, error-prone short forms at 77% of the patients ([2012](https://doi.org/10.1111/j.1445-5994.2011.02697.x)); a Danish study: writing them saved 20 seconds, reading them cost 12 to 85 ([2022, PubMed 36510812](https://pubmed.ncbi.nlm.nih.gov/36510812/)). One search in Japanese (nothing fitting on the first page), one in German (no hit).

**What it means here.** People write towns in short: "Frankfurt/M", "Rothenburg o.d.T.", "Göttingen Bf". `short_forms.js` types 60 such forms into the search (state c646b15d) while the address search is silent. Most work. These did not:

| Typed | Today | With the patch |
|---|---|---|
| Göttingen Bf | **Hattingen Bf., Mettingen Bf** | Göttingen |
| Göttingen Bhf., Bhf Göttingen | **Hettingen Bhf** | Göttingen |
| München Ostbf | nothing | München, Ostbahnhof |

Why: the timetable says only "Göttingen", without a word for station. Nothing fits, and then the help for typing errors takes the nearest name.

**The patch** (`short_forms.patch`, for `web/` and `docs/trial/` of c646b15d; does not fit the older search of the other branches). Only when nothing is found and a word asks for a station: "Ostbf" is read as "Ostbahnhof", or the word is left out and the train stations whose name begins with the rest are shown.

**Tried and dropped:** taking only the first word for "Mülheim/Ruhr Hbf". It found Mülheim, but it also led "Neustadt/Holst. Hbf" to the Neustadt on the Weinstraße. Nothing is better than the wrong town.

**Left open:** nothing for "Mülheim/Ruhr Hbf", "Ludwigshafen/Rh. Hbf", "Ffm Hbf", "HH Hbf"; stops in other places for "Marburg/Lahn", "Landsberg a. Lech", "Weiden/Opf.".

**Checked.** In the list of short forms only these four answers changed. Typing letter by letter still gives the same answers as typing at once (`same_letters.js`: 0 of 1,388 differ).

**Limits.** The forms are my own list, not what visitors really type. The address search could not be reached from here. When it answers, it may know these forms itself; when it answers with nothing, the page falls back on its own names, and then the wrong town appears too (read in the code, not tried).

### 5zz. The name alert: two places of one name in the list

**The principle.** When two patients on a ward have the same name, a "name alert" goes on both files. Nobody is marked as long as a name is unique.

**Read.** From PubMed, abstracts only. In a ward for newborns, not one day of a year was free of patients who could be confused; on average half of them were at risk ([2006](https://doi.org/10.1542/peds.2005-0291)). Of 132 mix-ups before the laboratory test, 31 came from picking the wrong file in a menu of similar names ([2010](https://doi.org/10.5858/134.2.244)). An eye clinic checks its daily list for equal and similar names ([2017](https://doi.org/10.1016/j.jcjo.2017.05.004)). A hospital in Brazil had patients with the same first and last name on at least one day a week ([2018](https://doi.org/10.1590/0034-7167-2017-0134)).

**What it means here.** The search tells places of one name apart (the perception session's "exchanged card"). The list of places does not: the page forgets the town at the moment of choosing. Whoever adds friends' addresses can get this (state c5d0fa03, `namesakes_in_list.js`, address search simulated):

| Chosen in the search | In the list today | With the patch |
|---|---|---|
| Bahnhofstraße 5 (34117 Kassel) | Bahnhofstraße 5 | Kassel, Bahnhofstraße 5 |
| Bahnhofstraße 5 (37073 Göttingen) | Bahnhofstraße 5 | Göttingen, Bahnhofstraße 5 |
| Neustadt (Rhineland-Palatinate) | Neustadt | Neustadt (Rhineland-Palatinate) |
| Neustadt (Thuringia) | Neustadt | Neustadt (Thuringia) |
| Bahnhofstraße 7 (Kassel) | Bahnhofstraße 7 | Bahnhofstraße 7 |

**The patch** (`name_alert.patch`, fits `web/` and `docs/trial/` of c5d0fa03). The lead session decided: for everybody, without a switch. Only when a name appears a second time do both say where they are. The town stands in front of a street, because the field cuts off the end. A place now keeps what the search said about it (town, region or "near ..."), in this browser only, also in saved lists.

**The saved picture** leaves out house numbers, so number 5 in one town and number 7 in another had the same name there. Now it reads "How long from Bahnhofstraße (Kassel) and Bahnhofstraße (Göttingen)". A mark on the picture cuts long names: "Bahnhofstraße (Götting…".

**Checked** (`namesakes_in_list.js`, one run): both ways of adding; a second place of the name added after loading the page again; a third Neustadt; two stations called Lens from the page's own names ("Lens near Sallaumines", "Lens near Jurbise"); a saved list cleared and loaded again; the words of the picture, before and after that. (The first version of the patch, fd6d57c1, lost the town in saved lists; this one keeps it.) `checks/site/remembered_check.js` passes.

**Limits.** Places kept before this change have no town, so of two only the new one gets it. Names that are merely similar are left alone. Two streets of one name in the same town stay alike in the picture. The answers of the address search were made up in its format. How often it happens to visitors is not known.

### 5zza. The numbers in the legend: the unit of the label, and a tick at the border

**The principle.** Parents measure medicine wrongly more often when the label and the measuring tool speak of different units. A syringe has a line at every mark, so it is clear where "5" is.

**Read.** From PubMed, abstracts only. In a trial with 491 parents, labels with two units led to more errors than one unit throughout, and to more than twice the odds of a large one ([2017](https://doi.org/10.1542/peds.2016-3237)). With 2,110 parents, a label in teaspoons with a tool in both units: somewhat more errors ([2016](https://doi.org/10.1542/peds.2016-0357)). In an earlier survey of 287, parents who thought in spoons had about twice the odds of an error ([2014](https://doi.org/10.1542/peds.2014-0395)). A case report: a point and a zero read over in a fax became ten times the dose ([PubMed 11931498](https://pubmed.ncbi.nlm.nih.gov/11931498/)).

**What it means here.** The legend says "½–1 h" and under it "40 50": hours above, minutes below. Then "1.5", which is an hour and a half and elsewhere on the page "1 h 30". The genetics session found that six of six computer helpers stumbled over these numbers. It tried a unit behind the last number: no gain with two helpers, and no room on a laptop. Its guess: nobody sees that the numbers mark the borders between two shades. They also do not stand there: "8" stands beside the border of 8 hours, not under it.

**The trial** (`legend_units.patch`, fits `web/` and `docs/trial/` of c5d0fa03, `#trials=1&legendunits=one`, off by default):
- "30–60 min" above "40 50", and "1½" instead of "1.5";
- a small tick at every border, the number under it;
- of three borders the middle one has only its tick, because "3 4 5" would run together to 345. Left out are 4 h and 12 h.

![In pairs, first as now, then with the trial: laptop, phone 360 wide, phone 320 wide](medical-imaging/legend_units.png)

**Checked** (`legend_units.js`): on a laptop and on phones 412, 360 and 320 points wide the labels stay in one line and do not touch. The last version was looked at on all but 412.

**Limits.** Nobody has read it yet, neither people nor helpers, so whether it is clearer is open. The room comes from the yellow and the red range, which are narrower now. The saved picture draws its own legend and stays as it is. The other legends (comparison, best areas, fairness) are unchanged and were not tried together with it.

### 5zzb. "Back" closes the card instead of leaving the map

**The principle.** A device should let people take back their last small step without losing everything before it. That was the question taken along from the reading on pumps and monitors. Four searches in PubMed for a study on exactly this found nothing, so the idea has no source here and stands on the measurement below.

**What happens today** (`back_now.js`, c5d0fa03, a simulated phone). Somebody comes from another page, adds a place, zooms in and taps a tile. The card covers part of the map. "Back", the usual way on Android to close such a card, leaves the map. Coming forward again, the place is still there, but the card is gone and the view has jumped from zoom 9 to 7.1.

**The trial** (`back_closes.patch`, fits `web/` and `docs/trial/` of c5d0fa03, `#trials=1&backcloses=on`, off by default). Browsers have a part for this, `CloseWatcher`: the Back key on Android and Esc on a keyboard close what is open. A second "Back" leaves the page as always. No extra steps are put into the browser's history and the address stays as it is. Where the part is missing, everything stays as today.

**Checked** (`back_closes.js`, phone and laptop size, pressed with Esc, which works through the same part of the browser): the card closes and the map keeps its zoom; again after several cards and after the ✕; the number of steps in the history stays the same. Esc in the search field and Esc under a view lying over the map leave the card alone. That view was a stand-in, not the real one. No script errors.

**Limits.** The Back key of a real Android phone was not pressed; that is the one thing to try. A view over the map without a card open still leaves with "Back", and so does an open settings part. iPhones are not helped if their browser lacks the part; not checked. The lost zoom after leaving and coming back is repaired by `come-back.patch` of the perception ideas, which came first.

**Both trials in one patch:** `legend_and_back.patch` (5zza and 5zzb, for c5d0fa03; `name_alert.patch` fits on top). Both programs were run again on it, with the same results.

### 5zzc. Buttons for an unsteady hand: nothing to repair

**The principle.** People with a tremor, or simply on a shaking bus, land beside the point they aim at. A button is safe when it is large enough, or when nothing harmful lies next to it.

**Read.** From PubMed, abstracts only. Forty older and forty younger people did better with buttons above 15.9 × 9 mm on large touch screens ([2015](https://doi.org/10.1177/0018720815581293)). With 52 people, 37 of them with a disability of movement, smaller buttons were pressed harder ([2012](https://doi.org/10.1177/0018720811433831)). Both used large screens, not phones.

**Measured** (`button_sizes.js`, c5d0fa03, phone 360 points wide, first view, two places, a card, and the whole opened panel). No control reaches 44 points in both directions, a size often recommended. But apart from the four kinds below, everything on the way through the page is at least 32 points high and wide, and hardly ever has another control within reach.
- Zoom in and out: 30 points, directly on top of each other. With an assumed spread of 1.5 mm, about 5 in 100 taps would hit the other one. Two fingers do the same job.
- "timetables and all sources" under the legend: 14 high, nothing beside it.
- Two choices among the trial switches: 26 and 30 high.
- The links in the list of sources: 16 high, up to a quarter of the taps on a neighbour. The wrong licence page opens, nothing else.

**What comes of it.** No change suggested. The spread is an assumption, not measured on people, and larger buttons would take room from the map.

### 5zzd. The same grey looks different: what lies around a tile, and what shines through it

**The principle.** The eye judges a colour against its surroundings: a grey spot looks lighter on black than on white. In X-ray pictures this has led to wrong findings, so doctors are told to measure instead of trusting the eye.

**Read.** From PubMed, abstracts only: [1976](https://doi.org/10.1148/121.1.9), [1980](https://doi.org/10.2214/ajr.134.2.261) (measure with the computer), [2013](https://doi.org/10.1148/rg.337125204), [review 2025](https://doi.org/10.1111/1754-9485.13810). From OpenAlex, abstracts only, on maps: [Ware 1988](https://doi.org/10.1109/38.7760), surroundings can be a major source of error; [Brewer 1997](https://doi.org/10.1111/0033-0124.00077), a simple model foretold which colours are misread, and after changing them people were quicker and made fewer errors.

**Calculated** (`surroundings.mjs`, no people). For each of the 16 legend colours: which legend colour is nearest to what is on the screen? Surroundings push a colour away by a share of the difference; how large that share is for our map is not known, so three were tried. The four grounds (land, forest, water, town) are typical colours chosen by hand. Tiles lie at 68% over them.

| Cases misread, of 184 | no push | 10% | 20% |
|---|---|---|---|
| Legend at full strength, as now | 78 | 91 | 107 |
| Legend as on the map (trial `legendcolours=map`) | 0 | 0 | 15 |

**What it means.** The surroundings alone are a small matter: with equal strength in map and legend nothing is misread up to a push of 10%. The large error is that the tiles let the street map shine through and the legend does not. On open land 8 of the 16 colours are nearest to another legend colour than their own, and always to a shorter time: 40–50 min looks like 30–40, 5–6 h like 4–5. **The reading-maps session found this first and built the repair**, `legendcolours=map`. This calculation reaches the same result with other means and adds that the repair also leaves room for the illusion.

**Together with 5zza:** both trials switched on at once fit and work ([picture](medical-imaging/legend_both.png): repair alone, 5zza alone, both).

**Where it breaks down.** Nearest colour in a formula is not what a person picks; people also use the order of the colours and the neighbouring tiles. The cases count all neighbours in the legend alike, not how often they occur on the map.

### 5zze. The warning that comes every time

**The principle.** Hospital computers warn doctors about medicines. The more often the same warning returns, the less it is heeded, also when it matters.

**Read.** From PubMed, abstract only ([2017](https://doi.org/10.1186/s12911-017-0430-8), a correction was published in 2019 and not read): 112 doctors and nurses over three and a half years. With each further reminder in one visit the chance that it was accepted fell by 30%, and by 10% for every five points more of repeated ones. New warnings did not wear out over time by themselves; it was the repeating.

**Measured** (`notes_seen.js`, c5d0fa03, phone size): one visitor comes five times, taps a tile near Göttingen and opens the panel. One note stands out. "Germany: Town buses are missing in some towns, for example Delmenhorst; trips there can be quicker in reality." is on every card tapped in Germany in the test, takes 51 of the 145 points of its text, and says nothing about the place tapped. The other notes that return stand inside the panel, which one has to open, and most are a line or two. The longest is the one about clocks (73 points).

**Already built elsewhere.** The trial `gaps=near` of the astronomy ideas (their section 29) says the sentence only where the town's buses really are missing, for the same reason. The study above speaks for it; nothing built here.

**Where the comparison breaks down.** A doctor must answer a warning, our reader only skips a sentence. And the sentence must not vanish without the town list being good: a town missing from the list would then be silent.

### 5zzf. Other hours for each place of a list

**The principle.** An MRI scanner takes neighbouring slices of the body. If each slice leaves out other measurements, the gaps do not fall on the same spot, and the slices help each other.

**Read.** Full text: a scanner program that decides for all slices together where and how much to measure ([2026](https://arxiv.org/abs/2611.24081), preprint); neighbouring slices take different lines. Main parts of the full text: a comparison of ways to choose the next measurement ([2026](https://arxiv.org/abs/2611.37548), preprint). An order fixed beforehand for all patients did as well as one that looks at each patient, and always taking the best next step did as well as planning ahead. Both agree with the golden order (5b): it takes the best next step.

**Here.** Every place of a long list is calculated for a few hours only, each place for other hours, so that their errors do not add up (`different_hours.py`). 12 lists out of 96 places in Germany, Monday to Thursday, every 81st tile, "Overall" (14 hours). Tiles in the right colour, lists of 47, from / to:

| Hours per place | The same for all | Other hours for each | For comparison: one place alone |
|---|---|---|---|
| 1 | 88 / 92% | **93 / 95%** | 77 / 80% |
| 2 | 96 / 96 | 97 / 97 | 88 / 89 |
| 3 | 98 / 97 | 98.5 / 99 | 92 / 92 |
| 4 | 99 / 97 | 99 / 99 | 95 / 95 |

A single hour for each of 47 places gives nearly the whole day. As a principle it works.

**Against what we have, it does not win.** The golden order reaches 93% with 6 full searches; here it takes 47 short ones. Both together (`golden_and_hours.py`, 15 lists of 47): with 10 places in golden order 95.3 / 95.2% with all hours, 94.6 / 94.0% with the same 4 hours for all, 94.6 / 94.4% with other hours for each. So other hours for each add nothing "from" and little "to".

**What stays:** in golden order, 4 hours per place cost about one tile in a hundred. By the times of the astronomy ideas (their idea 2: "from" 38% shorter, "to" no shorter) 10 places with 4 hours take about as long as 6 with all, and have 95 instead of 93% right. Only for a first picture "from": the full hours have to be calculated afterwards. The time was not measured here.

**Limits.** The choice of hours was made once, on places some of which are also in the later lists; the weights of the hours were always learnt from places outside the list.

### 5zzg. Known walks tell when something is in the way

**The principle.** The map takes the walk straight from door to door as a line times 1.33. If a river or a railway lies in between, that is far too quick. But the real walks from both ends to the same stop are known. If the stop is 5 minutes from one end and 20 from the other, the two ends cannot be less than 15 minutes apart; and by way of the stop it is never more than 25.

**Where it comes from.** Not from one paper: it came up while I read about MRI reconstruction ([tutorial, 2025](https://arxiv.org/abs/2507.16715), a summary only), where what is measured may not be contradicted by what is assumed. The rule itself is old geometry (the triangle inequality) and common in route search. A literal method. `DECISIONS.md` (20 December) notes that real paths would be better for this walk, but that all pairs of tiles cannot be stored. This needs nothing new stored: the walks to the stops are in the tile files already.

**Is it right?** (`known_walks.py`) A stop with known walks to other stops stands for the home, and its own real walk to each tile is the truth. To be fair, only shared stops at least 4 minutes from it count. Germany, 521,349 pairs up to 12 km:

| Straight distance | Off by more than 5 minutes: line × 1.33 | Kept between the two bounds | Middle error, before / after |
|---|---|---|---|
| up to 500 m | 2.2% | 1.3% | 0.7 / 0.5 min |
| 500 m to 1 km | 2.1 | 1.2 | 1.0 / 0.6 |
| 1 to 3 km | 14.5 | 6.7 | 2.4 / 1.2 |
| 3 to 12 km | 71.9 | 34.8 | 8.0 / 3.5 |
| something in the way (real walk over twice the line) | 32.8 | 19.1 | 3.8 / 2.5 |

In fewer than 1 of 10,000 pairs a real walk broke a bound by more than 20 seconds.

**What it changes on the map** (`known_walks_map.c`; "to", Monday to Thursday, "Overall"; 96 homes drawn by where people live). It is very uneven. For 25 of the 96 homes ten or more tiles change by at least 5 minutes; for 36 not a single one does. On average 81 tiles change by a minute or more, 27 by five or more, 14 get another colour. It is mostly homes in thinly settled country (173 tiles within an hour's walk in the middle case, against 318 for the others), probably because in a city a bus or train is quicker anyway. Largest changes: 31 minutes slower, 24 quicker.

**In other countries, and from home to home** (`walks_between_homes.py`, `walks_between_homes.c`). A stop lies on better paths than a home does. So the test was repeated between tiles, with the real walks calculated over the path data kept for the borders. Homes drawn by residents, up to 400 tiles within 12 km each, only pairs with a shared stop:

| Where | Pairs | Share with a stop in common | Off by over 5 minutes at 1 to 3 km: line / between the bounds | At up to 1 km | A real walk broke a bound by over 2 minutes |
|---|---|---|---|---|---|
| Netherlands, near the border and the ferry ports | 50,074 | 63% | 28.2 / 21.4% | 16.2 / 10.4% | 0.04% |
| Norway, near the border and the ports | 12,946 | 54 | 29.8 / 22.9 | 19.8 / 12.4 | 0.06 |
| Northern France, near the border | 71,137 | 89 | 32.6 / 24.4 | 23.2 / 13.8 | 0.12 |
| From the Netherlands to Belgium and back | 45,638 | 74 | 47.5 / 39.3 | 56 pairs only | 0.00 |
| From Norway to Sweden and back | 3,938 (16 homes) | 97 | 44 pairs only | none | 0.00 |

So between homes about a quarter of the large errors go, not half as between stop and home. It helps with small tiles and with medium ones alike.

**When the bounds contradict each other** (the lower above the upper, from rounding or walks of different files): in 0.00 to 0.04% of the pairs between homes, 0.03 to 0.09% in the test with stops. Fixed rule: the way by the stop counts. In 1,194 such pairs its middle error was 0.4 (Netherlands), 0.6 (Norway) and 0.8 minutes (France), against 2.0, 1.7 and 3.9 for the straight line.

**Old walks against the new ones** (tiles starting at their houses, claude/always-on-timetables 6eb590f9, `known_walks_new.py`, then `known_walks.py`). Share of direct walks that are off by more than 5 minutes, measured on walks from stops to tiles with at least one shared stop 4 minutes or more away:

| Country | Old walks: straight line | with the known walks | New walks: straight line | with the known walks |
|---|---|---|---|---|
| Luxembourg | 13 % | 6 % | 16 % | 8 % |
| Slovenia | 33 % | 18 % | 41 % | 22 % |
| Belgium | 20 % | 10 % | 23 % | 11 % |

- The known walks help as much as before: they about halve the large errors. The new walks do not contradict each other in any of the three countries (in Belgium 0.004 % of the old ones did).
- The straight line fits the new walks a little worse. Part of it may be that the line still begins at the middle of the tile and the new walk at the houses; not separated here. The new tables also hold more walks (Slovenia 16 % more pairs), so the two columns are not exactly the same walks.

**On the packed page with the new walks** (claude/always-on-timetables 537a14a5): 8 places, both directions, laptop and phone size, 837,120 values against the search without regions, all equal.

The direct walks of that page against real paths from house to house, the same 32,000 pairs of tiles per country on both pages (`walks_two_pages.py`; 80 homes drawn by residents, tiles within 12 km, near the border and, in some countries, near the ports). Off by more than 5 minutes:

| Country | Up to 1 km: straight line | new page | 1 to 3 km: straight line | new page | Over 3 km: straight line | new page |
|---|---|---|---|---|---|---|
| Netherlands | 14 % | 8 % | 29 % | 21 % | 73 % | 66 % |
| Belgium | 16 % | 8 % | 29 % | 19 % | 77 % | 70 % |
| Luxembourg | 27 % | 12 % | 38 % | 27 % | 69 % | 66 % |
| Northern France | 18 % | 9 % | 30 % | 20 % | 74 % | 65 % |
| Norway | 19 % | 9 % | 33 % | 26 % | 77 % | 73 % |
| Slovenia | 37 % | 23 % | 50 % | 36 % | 72 % | 65 % |

- Over 3 km most of the direct walks stay off by more than 5 minutes: there few stops are shared.
- The paths are those of the earlier border strips, without the slopes that the new walks count. So in hilly countries part of the difference is the hill, not an error of the page.
- No way was found over these paths for 1,217 pairs in Norway and 213 in the Netherlands; they are left out.

**Built** (`known_walks.patch`, now the version joined by the tiles session: claude/always-on-tiles b063e63d to 3381705c).

- **Do not use the patch of 1e227bc9 or ac42fcfb.** It missed two of the five callers in `web/tileworker.js`: reading the hours of a tile stopped the map with an error. The check then compared only the tiles, not the card. Found and repaired by the tiles session, which also wrote a check for it (`checks/site/near_walks_check.js`).
- **Checked on 3381705c** with the timetables published at the time: 8 places, both directions, laptop and phone size, 837,120 values against the search without regions, all equal. Hours on the card and trips worth taking near a place in Köln: 161 tiles, all like the map, at both sizes. The first version of this note said it needs the engine. That holds only for the older page; the page of today has the walks at hand. No line of the engine changes, only the direct walks handed to it: in the map's worker, in long lists, in the search by regions, in the older page and in the native program for ready-made lists.
- *Same values everywhere.* 8 places in the Netherlands, Belgium, Norway, France and Germany, four of them at a border, both directions, 8,720 tiles around them, 24 hours: the page and the search without regions agree in all 418,560 values. Six places as an ordinary and as a long list: the same in 2,520 tiles. The native program agrees at five of the eight places. At the other three (Ålesund, Halden, Flensburg) it differs where the straight line crosses open water: it never had the page's rule for that.
- *Cost at phone size.* 6 to 25 ms more for all tiles of the picture together (90,000 to 198,000). First colours changed by -0.2 to +0.3 s, which is the usual spread of this measurement; memory is the same. Not measured on a real phone.
- *What browsers have kept* is calculated anew: the patch raises `resultsNumber`.

**Where it shows most: at night by the water.** Where the straight line crosses open water, the page used to offer no walk at all. If both ends share a stop, there is a way round, and now it counts. Near Ålesund a tile was 5 hours 5 minutes away at midnight, because one had to wait for the first bus; on foot it is 1 hour 9.

**Uphill and downhill.** The walks with slopes store the mean of up and down for both directions, so the bounds stay right. If the two ever differ, the place's walk to the stop and the tile's walk from it must be taken in the direction of the trip.

**When walks start at the houses** (planned) instead of the middle of a tile, the patch stays as it is. Both bounds are made of walks from the same starts, so they hold for the walk between those starts. The straight line still runs from middle to middle; it is only an estimate, and pulling an estimate into bounds that hold can never take it further from the truth. Widening the bounds for the shift would only lose accuracy. If the page ever knows the starts, the line itself gets a little better, also for tiles without a shared stop. Reasoned, not measured.

**Where it breaks down**
- Only tiles that share a listed stop with the home gain (listed are all stops within 800 m, the 3 nearest beyond, and the nearest train station). The others keep the line.
- The bounds are not the exact walk. Of the walks with something in the way, about every fifth is still off by over 5 minutes.
- In the first table pairs beyond 3 km are mostly a tile and one of its nearest stops, which favours short ways: that the line is 7 minutes too long there is no reason to change the 1.33.
- A station that two countries share has two points, one from each timetable, in the middle case 20 m apart. That was not looked at alone; the border tests above include such stations.
- `engine/tile_matrix.c` and `checks/tiles_host.mjs` have a direct walk of their own, without this rule.

## 6. Tried and dropped

**Coarse picture always, fine picture only near the places** (`near_and_far.py`). A new scanner program measures the coarse part of a picture first and completely, and then only the fine points that matter ([2026](https://arxiv.org/abs/2607.19779), full text, preprint). Here: a few places of a long list are searched to the end in golden order (5b), every other place only up to 45, 60, 90 or 120 minutes, for the surroundings where it counts most. Beyond that its times are put together from the finished places. 15 lists of 47 and 20 places in Germany, both directions. **No gain anywhere:** 8 of 47 places give 93.7% of the colours right as they are and 93.6% with all the short searches added (to 60 minutes). Even within an hour of the places not searched to the end it gets worse (90.4 to 89.0%). The reason: one place among 47 moves the average little, and its time put together from others is less exact than the golden order's own weights for the whole. The golden order is good near the places too: 82 to 83% after 4 places, 90% after 8, 93 to 94% after 12.

**"Quicker 800 m to the north"** (`quicker_next_door.py`). Some ultrasound devices tell a beginner on the screen which way to move the probe. In a trial with 44 students and interns (from PubMed, full text, [2025](https://doi.org/10.1186/s12909-025-06905-5)) the hints helped with the hardest view (88 against 76% of the points), not with the whole examination (67 against 64%, may be chance), and it took about a minute longer. Here: a line in the tile's card saying where it is clearly quicker close by. Counted for 17 places in Germany, "from", Monday to Thursday, all tiles up to 3 hours away; "clearly" means at least 10 minutes and 15%:

| Within | Tiles with a clearly quicker one | Of these: the map shows it by another colour |
|---|---|---|
| 0.6 km | 2% | 64% |
| 1.1 km | 11% | 65% |
| 2.1 km | 40% | 63% |

**Dropped.** A short way off, where the hint would be of use, it is rare, and in two of three cases the colours show it already: it would tell something new on about 4 of 100 tiles. Further off it is common, and probably mostly says "nearer to the station" (not checked). The colours are the hint. Not weighted by where people live; the direction "to" was not counted.

**Keeping the timetable in a phone's memory for longer** (`second_place.js`, c5d0fa03, phone size, Chromium on a computer with 4 cores). On phones the page lets go of the timetable search 1.5 seconds after its last work, on computers after 3 minutes. The thought: somebody adds a second place after 20 seconds and pays for loading it again. Göttingen added 20 seconds after Kassel was ready: 5.8 seconds as today, 5.7 when it is kept for a minute. One run each. With the processor slowed to a quarter, 10.6 and 11.4 seconds; there the first place was not finished yet when the wait began, so these two only say that no large gain hides there. The page's note said "ready" 20 seconds after the first place in both cases, so it is not certain that the search had really been let go in between. The short limit has a measured reason: together with other steps it brought the highest memory with three places from about 1.8 to 1.4 GB. It stays. Not tried on a real phone.

- **One number between average and longest trip** (`equal_dose.py`; "equivalent uniform dose" in radiotherapy, the power mean). Works, but is no news: `ideas/fair-division.md` (section 3) has shown that squaring leads to nearly the same places as "Short and fair". Left over: for large groups squaring does little (20 people: 10% of what is possible for the longest trip), the fourth power more (58%, for 15 minutes on average).
- **The few hours that differ** (`hours_that_differ.py`). Films of a swallowed camera are condensed to the few pictures that matter: 10 instead of 58 minutes, with 93% of the findings kept ([2025](https://doi.org/10.1016/j.ijmedinf.2025.105792), PubMed, abstract). Are there a few hours that stand for the whole day? No: two hours (7 and 20 h) still leave 28% of the tiles in another colour, five hours 19%. From one hour to the next 16 to 33% change, least from 6 to 11 h, most in the evening and at night. Left over: the map has a day face and an evening face, and the change lies between 16 and 19 h.

- **A line laid out straight** (`straight_line.py`). Radiologists lay a winding vessel out straight to see its whole length at once. Tried with Göttingen-Munich, 70 km on both sides: nothing is seen that the map hides, and every bend tears a hole on the outside and presses whole regions into one stripe on the inside. A vessel lies in tissue nobody needs to look at; here the land beside the line is the point. Left over: 5 km beside the line cost about 20 minutes, 10 to 20 km about 50. Sources (PubMed, abstracts): [Curved surface reformation](https://doi.org/10.1109/TVCG.2013.215), [two linked views](https://doi.org/10.1007/s11548-010-0534-4).

| Idea | Outcome |
|---|---|
| **For lists: work out other tiles for each place,** so that the errors do not add up, as ultrasound pictures from several angles are laid together (also on the untried list of `astro-physics.md`) | **Not worth building.** With 5 places in view of Germany the searches take about 16 of 19 s; the tiles are the small part. Looking for this led to idea 5zj |
| **Not finer than the screen shows** (`finer_than_the_screen.js`, page of 56b66084). A scanner's picture need not have more points than the eye can part. The page takes the smaller tiles as soon as they are 1.9 points wide; tried with 3 points, one place, then Friday, two runs | **Dropped.** Laptop 0.5 to 1.0 s sooner of 4, phone size nothing certain. But at zoom 7 a tenth of the picture gets another colour, and the thin arms along the railway lines, which make the map worth reading, turn into blots; at zoom 8.4 2 to 3%. The limit is well set, and single tiles at every zoom are the owner's rule |
| **Does a new day start from nothing?** (`new_day.js`, page of 56b66084, one place, one run). For another kind of day the page ends the search worker and starts a new one with other timetables, like a scanner that is set up again for every patient | **No brake found.** Complete after a change of direction, with the worker kept: close view 1.5 s, zoom 7 3.3 s, phone size close 2.3 s. After a change to Friday: 2.0, 4.1 and 2.5 s; to Saturday 1.7, 3.2 and 2.2 s. Back to a day seen before: 0.2 to 0.5 s |
| **Do quicker maps lose the small spots?** Eye tests got quicker by asking less and using the neighbouring points. On average they stay good, but a comparison of 2,519 eyes ([2026](https://doi.org/10.1002/ovs2.70032), PubMed, abstract) found that the quicker test misses 46% of the known blind spots of one point, the slower one 26% | **No, not when hours are left out** (`small_spots.py`, 96 places, Germany, both directions). A small spot is a tile at least 25% and 10 minutes quicker or slower than its surroundings: 0.5% and 0.4% of the tiles. From two hours (8 and 17 h) instead of 14, 98% of the quick and 93% of the slow spots are still seen, from five hours 100 and 99%; hardly any appear that are none. The slow spots have the wrong colour more often (25% with two hours, all tiles 12%). Reason: every tile is still calculated by itself. The danger lies in methods that fill in tiles **from their neighbours**: they should be judged on the small spots separately, not by the average |
| **Half a scan** (`half_scan.py`). In MRI one half of the measurement is nearly the mirror of the other, so many scanners measure little more than half and take the difference from the middle part ([2021](https://doi.org/10.1002/mrm.28417), from PubMed, abstract). So: "to" from the finished "from", another day from the finished Mon-Thu, corrected by the places of the list that are done | **Already there**, noticed too late: `astro-physics.md`, 14, and `earth-weather.md`, 3, with the same figures (one place 84%, lists 85 to 93% right without any work). Two additions. **Saturday:** 83% for one place (worst 63), 89% for the ESN list; with 5 of its 47 places finished 95%. **A careful start:** the correction from a single finished place makes the picture worse (ESN list, other direction: 84 instead of 88%, worst order 72). Taken only by the share k/(k+2) for k finished places it gives 90% (87), and it is as good as the full one later: 93% after 5, 95% after 11. Lists of 5 with one finished place gain nothing (89%, and a worst case of 74 instead of 82) |
| **How long am I away for an hour's appointment?** (`appointment.c`, `appointment.py`). Cancer patients say that short visits turn into whole days, with the way and the waiting ([2024](https://doi.org/10.1001/jamanetworkopen.2024.47649), 47 interviews, from PubMed, abstract). So: from setting out until being home again, for an hour in one of 96 places in Germany, starting at 8, 10, ... 18 h, Monday to Thursday, 19,989 homes | **The map already gives the right answer.** Its two averages plus the hour, against the real absence at the six starting times: for 30 to 90 minutes each way, the middle home is away 3 to 6 minutes *less* than that sum; every tenth is over 11 to 15 minutes longer away, every tenth over 21 to 22 minutes shorter. The averages include waiting before setting out, which stands in for being early and for waiting afterwards. A figure of its own is not worth it. Weak only on long ways: from 2 to 3 hours each way, the worst of the six starting times costs 28 minutes more than the best (middle), every tenth home over 68. Sundays not tried. By the way: one such question for all homes at once takes 0.17 s |
| **Start from the neighbour's finished search** (`moved_pin.c`, `moved_pin.py`). A slow picture calculation is quicker if it starts from a good guess ([2025](https://doi.org/10.1007/s10334-024-01222-2), from PubMed, abstract: 20 minutes instead of over 2 hours, but part of that comes from a better program). Here: the pin is moved a little; keep all the vehicles of the old search and exchange only the walk to the first or from the last stop. 12 places in Germany, both directions, Monday to Thursday | Moved by 0.3 km: same colour for 99% of residents in 0.12 to 0.14 s instead of 1.1 to 1.6 s. But the old picture, simply left standing, already has the same colour for 97%. From 1 km on the old picture is better (92 to 94 against 89 to 91%), at 10 km the exchange is useless (22 to 28%): the new spot has its own buses to the station, and the old search does not know them. Starting an exact search from the old one: at 1 km 99% of the entries (middle place) arrive with a vehicle the old search also had, but reading all rides and finding nothing already takes 0.46 to 0.50 s, so this way of searching could become 2 to 3 times as quick at best, never 10 times. **Worth keeping:** after a move of up to 1 km the old picture may stay, marked as not finished, until the new one is there; at 10 km it has the same colour for only 70% |
| **A place as a small disc** (`discs.py`). Heart doctors press the whole heart into a disc of rings and segments, the "bull's eye", so that hearts can be compared at a glance, also with what is normal ([1990](https://pubmed.ncbi.nlm.nih.gov/2362205/), [2016](https://doi.org/10.1120/jacmp.v17i5.6237), both from PubMed, abstracts). Here: rings up to 25, 50, 100, 200 and 400 km, eight directions, the time of the middle resident; a second disc shows quicker or slower than usual so far away | Pretty, but nobody can say what lies in "ring 4, south-west" without a map beside it, and the map shows it better. Coast and border leave half the disc empty. Like the wind roses in `ideas/earth-weather.md` (9), now also with rings and with what is usual. Worth keeping: across the 47 cities the direction makes more difference than the city, 21 against 14% around the usual time |
| **Peak and end.** Patients remember an examination by its worst moment and its end, hardly by its length ([1996](https://doi.org/10.1016/0304-3959(96)02994-6), 287 people); a longer one with a mild end is remembered as less unpleasant ([2003](https://doi.org/10.1016/s0304-3959(03)00003-4), 682 people, drawn by lot; both from PubMed, abstracts). For a trip: the longest break at a change, and the last one. (`whole_trip.c`, `peak_end.py`; 2,400 homes, 10 meeting places, 129,000 quickest trips taken apart) | **The map stays the same.** Counting the longest and the last break twice keeps the order of the homes (agreement 0.99) and changes the best of the 10 places for 8% of the groups of 5: 5 minutes longer, breaks 10 minutes shorter. Only when they count six times does it change (35%), at 22 minutes more. Third witness after `living-navigation` (changes) and `perception` (waiting). **Worth keeping:** single trips of the same length do differ. Between 3 and 4 hours the longest break says nothing about the length (0.07); the middle trip has 4 vehicles and a longest break of 12 minutes, every tenth 24 or more. That belongs in the card of a single trip, not in the colours. Our quickest trip is not always the one people take; a calmer one a few minutes later was not looked for |
| **The other day from the finished one.** A follow-up CT uses the earlier picture and measures only little anew ([Chen and others 2008](https://doi.org/10.1117/12.770532), from PubMed, abstract). Here: Friday, Saturday and Sunday from the picture of Monday to Thursday, with two stored numbers per tile and day (`other_day.py`; 96 places in Germany, judged on places not learnt from) | Too little gain for the data. Right colour, to / from: the old picture unchanged gets 92 / 92% on Friday, 82 / 82% on Saturday, 80 / 83% on Sunday; with the stored numbers 92 / 93, 88 / 87 and 91 / 90%. They need about 2 MB per kind of day for Germany, and within an hour of the place they do not help. The scout view (5v) gets 92 to 93% by searching anew, tested for Monday to Thursday only. **Worth keeping:** whoever leaves the old picture up while the day is switched shows four of five colours right already, on Friday nine of ten |
| **One test for a whole pool** (`pooled.c`, for speed). Laboratories mix several samples and test the mixture once; only if it is positive is each one tested ([2023](https://doi.org/10.1371/journal.pgph.0001793), from PubMed, abstract). Here: test a group of neighbouring tiles, and work each one out only if they do not all get the same colour | The best pool is small: with 8 tiles 63 to 85% of the tiles lie in pools of one colour, and 28 to 49% of the tests remain. The step to the tiles gets its speed from blocks of 128, and of those only 12 to 26% are of one colour (from and to Göttingen, Berlin, Frankfurt; Greifswald 53 to 54%). That assumes a perfect test for nothing. The page needs the single values anyway, for the card and for other hours. Not worth building |
| **Fewer rays where the body is thin** (`thin.c`, for speed). A CT turns its rays down where little stands in the way, and in a trial with a dummy the thyroid got 78% less ([2008](https://doi.org/10.1148/radiol.2492071430), from PubMed, abstract). Here: where the same line comes every few minutes, leave out trips in between | No gain. Germany is not dense enough: only 14% of the gaps between trips with the same stops are 10 minutes or less, 56% are 30 or less. Every 10 minutes turned into every 20: 6% fewer rides, 99.2 to 99.4% of the residents in the same colour. Up to 40 minutes between trips: 19% fewer rides, 97.3 to 97.7%, tiles within the hour 4 to 5 minutes too slow. The search did not get measurably quicker in any case (1.4 to 1.6 s "to", 1.0 to 1.1 s "from"). 12 places, Mon-Thu, "Overall", every 81st tile |
| **Bedtime:** until which hour can one leave and be there about as quickly as by day? (`bedtime.py`, from sleep research) | Too close to "until when to leave" in `ideas/earth-weather.md` ("two scenarios"), noticed only after calculating. It adds the short trips: for the middle resident up to 2 hours away, the first slow hour is 23 or 24 o'clock for 41 of 47 cities, 22 for three, 1 for three |
| **Measure some hours, fill in the rest** (heart films from few measurements) | 6 of the 14 hours: 94%; 3 hours: 89 to 90%. Below the yardstick, and one search gives all hours anyway |
| **Keep a result as a few numbers per tile** instead of 24 hours, with a common pattern for all places | 8 numbers: "Overall" 98%, but the morning 93% and a single hour 87 to 94%. Would cut memory to a third. Only worth it if memory becomes the limit |
| **The average body:** times from 256 big stations known beforehand, a new place = its exact surroundings plus these | 87% the same colour, though the file kept every tile. The living-things session's small file has 80% on another sample. Making the start exact therefore gains a few points at most; not enough |
| **Double reading:** estimate a list twice from two halves of the 16 places; where they disagree, the estimate is doubtful | The gap between the two says nothing about the error (correlation -0.01 to 0.22). Nearness to a colour border is better: the 20% of tiles nearest to one hold 98 to 100% of the wrong ones |

## What the field says about pictures that look finished

In a contest for quick MRI reconstruction, the best programs sometimes drew vessels that were not there, or turned a lesion into normal tissue, and the usual quality number hardly noticed. For us: a share of right colours does not show *where* an estimate is wrong. Every quick picture should also be judged by its largest errors and by whether it moves the best tile, and stay marked as an estimate.

## Showing doubt: what readers do with it

**Principle.** An estimate can be shown with its doubt as a number, as shading, as several possible pictures, or as a plain mark "not sure here". Studies measure which of these helps and which only costs trust.

- **On maps, for ordinary readers** ([161 people, 2026](https://arxiv.org/abs/2602.00248), main parts of the full text): maps with visible doubt got lower trust ratings (odds of a higher rating 0.37 times as large). The more of the map was doubtful, the stronger the effect. Where doubt was mostly low, no clear difference was found. Readers doubted the accuracy, hardly the honesty of the maker. One way of drawing doubt, invented doubt values, US states only.
- **A mark beats a number, for a program** ([2026](https://arxiv.org/abs/2607.20582), full text): the reader was a language model, not a doctor. With raw numbers it caught 63% of the errors, with a yes/no mark 79%. Whether people behave the same is not shown there.
- **Several possible pictures** ([six radiologists, 200 cases, 2026](https://doi.org/10.1117/1.JMI.13.S2.S22409), abstract from PubMed, full text not supplied): quality score 0.75 instead of 0.71 with one picture, significant only at the 10% level, and 35 to 56% more reading time than the plain picture.
- **Examples to compare with** ([69 doctors, 2024](https://arxiv.org/abs/2412.00372), full text): when the program was right, doctors were right in 69% with examples, 64% without. The ranges overlap widely. When it was wrong, nothing helped (25 to 27%).
- **Which doubt score is best** depends on what is checked, points or whole regions ([2026](https://arxiv.org/abs/2610.21616), abstract and passages).

**Here.** Our estimates last seconds and are replaced by the exact picture. So: one plain mark for the whole estimate, gone when the exact picture stands; no shading by degree of doubt and no several pictures. That is what the page's rule already asks for, so nothing to build. If a lasting gap has to be shown, mark the place itself and say why, instead of making the whole map look doubtful.

**Where it breaks down.** Doctors look for minutes and decide about one person; our visitors look for seconds. None of these studies tested a picture that corrects itself. Our recommendation is an inference, not a measured result.

## Sources

| Work | Read | What it gave |
|---|---|---|
| [Coil compression, 32 to 6](https://pmc.ncbi.nlm.nih.gov/articles/PMC3396763) | summary of the full text by a tool | idea 2; about 14 to 16 times less reconstruction time |
| [k-t PCA](https://www.pubmed.gov/19585603/) (2009) | search excerpt | few hours, few numbers |
| [Skeleton approximation with extra rows](https://arxiv.org/abs/2405.06375) (2024) | search excerpt | more control tiles than places |
| [Temporal subtraction](https://pubs.rsna.org/doi/abs/10.1148/radiology.202.2.9015072) (1997) | search excerpt; the page refused access | idea 3 |
| [Japanese reader study with 8 radiologists](https://kanazawa-u.repo.nii.ac.jp/record/17342/files/AN00044397-107-052.pdf) | search excerpt | hits 44 to 55%, false alarms about the same |
| [Comparing both breasts](https://pmc.ncbi.nlm.nih.gov/articles/PMC10201280) and related | search excerpts | idea 1 |
| [Repeatability coefficient](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3767825/) | search excerpt | idea 4 |
| [Reading with a checklist](https://pmc.ncbi.nlm.nih.gov/articles/PMC5681473) and related | search excerpts | speaks *against* checklists for trained readers: 0.68 against 0.75 |
| [fastMRI contest 2020](https://arxiv.org/abs/2012.06318) | passages on false structures | the section above |
| [Golden-angle radial MRI: review](https://doi.org/10.1002/jmri.28187) (2022) and [golden means in 3D](https://doi.org/10.1002/mrm.21837) (2009) | abstracts | idea 5b |
| [Conformalized rate-adaptive sensing](https://arxiv.org/abs/2607.26887) (2026) | abstract and opening | stop per picture instead of a fixed number; brought us nothing over 16 places |
| [Risk from the course of the reconstruction](https://arxiv.org/abs/2610.26558) (2026) | search excerpt | "how much does it still move": nothing gained here |
| [When uncertainty fails to localize error](https://arxiv.org/abs/2607.13682) (2026) | abstract | doubt maps look good over the whole picture and fail inside the body. Fits our failed "colour only certain tiles" |
| [Ultrafast ultrasound](https://doi.org/10.1109/tuffc.2014.2882) (2014) | abstract | a coarse picture of everything instead of a sharp one line by line; the same direction as 5b |
| [Doubt and certainty in reports](https://doi.org/10.1259/bjr.73.873.11064655) (2000) | abstract | 11 doctors read 18 words for likelihood very differently; steadiest were absent, excludes, unlikely, probable, certain, definite. So a plain word on the page rather than "possibly" or "may" |
| [Sorting the reading list by urgency](https://doi.org/10.1007/s00330-020-07480-7) (2020, simulation) | abstract | critical cases wait 36 instead of 80 minutes on average, but the longest wait grows from 890 to 1,293, until an upper limit is set. For tiles calculated in order of importance: none may wait without end |
| [Few-view CT with learning, review in Chinese](https://doi.org/10.3788/lop230488) (2023) | abstract | five families, all need training pictures; nothing for us beyond the failed atlas |

Searched in English, Chinese (few-view CT with an earlier picture as the base: faults of the earlier picture carry over, which fits our failed "weekday as a base for Sunday") and Japanese (subtraction of earlier pictures).

**Other languages, titles and abstracts only.** French: theses on [sampling along paths a scanner can really follow, denser where it matters](https://theses.hal.science/tel-01235202) (2015), [moving pictures without estimating the motion](https://theses.hal.science/tel-00842572) (2013) and [quality control in under ten minutes a week](http://www.theses.fr/2014LORR0002/document) (2014). German: a [thesis on one reconstruction that corrects several faults at once](http://publications.rwth-aachen.de/record/61970) (2003). Japanese: a [teaching series on few views](https://tokyo-metro-u.repo.nii.ac.jp/records/4284) (2014) and work on [missing data](https://openalex.org/W568180067) (1993). A second Chinese search brought [an earlier picture as a base](https://openalex.org/W967814322) (2013). All belong to families already tried or noted above; one or two searches per language, so a rare idea may have been missed.

**Map of the reading**

| Branch | State | Gave |
|---|---|---|
| Few-view CT, compressed sensing, low rank | classics and a review, mostly abstracts | failures and near misses (6) |
| Fewer receivers, control measurements | looked into | idea 2 |
| Subtraction, comparing sides and dates | looked into | ideas 1 and 3 |
| Order of measurements, stopping, course of the picture | first round | idea 5b |
| Doubt shown to doctors; wording | second round, three full texts or their main parts, rest abstracts | one plain mark rather than shading; doubt maps mislead |
| Ultrasound | second round, abstracts | M-mode: idea 5i. Laying several views on top of each other is what corrected idea 5g |
| Triage | one search | hints only |
| Radiotherapy planning | first round, titles and abstracts, English and one German thesis | idea 5j; equivalent uniform dose known already (6) |
| Perfusion, stroke | one review, two Chinese abstracts | idea 5l |
| Sounds of devices | first round, abstracts | idea 5k |
| Printed models, touch | first round, abstracts | idea 5m |
| Growth charts, counting cells (stereology), balanced samples | first round, two abstracts | ideas 5n and 5o |
| Part of the body only (interior tomography) | one search each in English and Chinese, one on preprints; abstracts | exact inside from part of the rays, if a little is known beforehand ([2011](https://doi.org/10.1118/1.3549763)). Our search by region already does this: everything within 100 km after 0.4 s (`ideas/astro-physics.md`, section 1) |
| Testing the field of vision with few points | one round, abstracts | guessing from neighbouring points saves 20 to 38% of the questions in healthy eyes and nothing in ill ones ([2016](https://doi.org/10.1167/tvst.5.2.7)); a quick method that leans on neighbours smears small defects ([2016](https://doi.org/10.1097/ijg.0000000000000456)). The same as in our own failures: neighbours help where nothing special happens. "Kept detail" in `ideas/games-film.md` is the better way |
| Capsule endoscopy | one round, abstracts; one search in Chinese without a hit | few hours do not stand for the day (6) |
| Nerve paths (tractography) | abstracts | ideas 5g and 5h |
| Nuclear medicine (partial volume) | abstracts | idea 5f, not wanted |
| Digital pathology: how slides are viewed and loaded | one round, abstracts, one search in Chinese (nothing) | no idea to test. [32 pathologists](https://doi.org/10.1016/j.jpi.2022.100104): more changes of zoom and longer looking go with better diagnoses; [88 students](https://doi.org/10.1186/s13000-014-0208-6): wrong answers go with longer, more scattered looking; so the two disagree. Loading the pieces beside the view first is [common there too](https://doi.org/10.1109/ichi69079.2026.00245) |
| Daily checks of scanners and laboratories | first round, abstracts | `delta_check.py` (1) |
| Time as an extra axis (k-t BLAST 2003, k-t PCA 2009, [review 2012](https://doi.org/10.1002/jmri.23640)) | abstracts | nothing new: a few hours stand for the whole day, which `ideas/astro-physics.md` has already tested on our hours |
| Maps of the brain, stretched maps | one round, four abstracts | idea 5q |
| Sleep rhythm; atlases of the body; screening in two steps; pooled tests | one or two searches each, mostly without a hit | "Bedtime" (6); nothing else to test yet |
| Saving rays (tube current modulation) | one round, two abstracts | tried for speed, failed (6) |
| Pooled tests | one round, two abstracts | tried for speed, failed (6) |
| Heart traces made small | one abstract ([2004](https://doi.org/10.1016/S0169-2607(03)00022-1)) | nothing new: store the usual beat once and only the difference for each beat. The file by line patterns (`engine/PATTERN-FILE.md`) does this with trips |
| Hearing tests that choose the next tone | one abstract ([2018](https://doi.org/10.3758/s13414-017-1460-0)) | nothing new: ask next where the answer is least certain, here "sharpen where a colour could still change" (`ideas/games-film.md`, section 3) |
| Two scans on top of each other (fusion, registration) | five short searches, one distant hit | idea 5r |
| Finding small spots in lung scans (brightest value of a pile of slices) | two searches, three abstracts | idea 5s |
| Unrolled pictures (jaw, vessels, bowel) | three searches in medicine and visualisation, seven abstracts, two of them Chinese studies | idea 5t |
| Scans that decide while they run what to measure next | 15 titles of 2025 and 2026 (list) | nothing new: "stop when it is enough" is with the session on fair division, the order of a long list with astronomy and in 5b |
| Remembered pain (the worst moment and the end count) | one search, no hit | open; the engine does not know the parts of a trip |
| Timing of contrast agents (a small test shot first) | one search, no hit used | open |
| Eye tests and hearing aids: finding a setting by comparing pairs | three searches, six abstracts | idea 5u |
| Remembered pain, second search; bottlenecks in vessels; keyhole pictures in MRI | one search each, no hit used | nothing new; speed by order in memory is done elsewhere (no gain) |
| Scout views before a CT scan | five searches, six abstracts | idea 5v |
| Elastography: trust maps | one search, six abstracts | idea 5w |
| Anaesthesia monitors: a little figure instead of numbers ("Visual Patient") | two searches, six abstracts from PubMed | not tried here. [Seen from the corner of the eye](https://doi.org/10.2196/13041) 30 people noticed 8 to 12 changes instead of 3. But [in 52 teams](https://doi.org/10.1016/j.bja.2021.01.015) the figure beside the numbers was no worse than the numbers alone, and people liked the figure alone less. For us: a sign may stand beside the minutes, not in their place; our day shapes are already such a sign |
| Hearing charts with familiar sounds, scales of risk | two searches, two abstracts | idea 5x |
| Thermography: the left side as a check on the right | one search, no abstract read | for us "there" against "back", done before |
| Loading of X-ray pictures step by step, smallest visible difference, follow-up scans with less dose, travel time to hospitals, blood supply areas | one search each, nothing or one hit | open; the queries were too long |
| Follow-up scans from an earlier picture | one search, three abstracts from PubMed | tried and dropped, section 6 |
| X-ray pictures sent step by step over slow lines | one search, four abstracts | rough first, then finer, the part looked at first: the page does this already ([1995](https://doi.org/10.3349/ymj.1995.36.5.426) over the telephone, [2007](https://doi.org/10.1109/IEMBS.2007.4353633)) |
| Who has found one thing stops looking ("satisfaction of search") | one search, two abstracts ([review 2021](https://doi.org/10.1186/s41235-021-00318-w)) | fits "a second area is often nearly as good", already found in `living-navigation`, 14: the visitor will stop at the first good area. Four more abstracts from PubMed ([2007](https://doi.org/10.1016/j.acra.2007.02.016), [2013](https://doi.org/10.1016/j.acra.2012.08.017), [2017](https://doi.org/10.1515/dx-2017-0001), [2021](https://doi.org/10.1016/j.joen.2020.11.001)): what helps doctors is a fixed list of what to look at |
| Apgar score: five simple signs, 0 to 2 points each | one search, one abstract ([2005](https://doi.org/10.1097/00000542-200504000-00022)) | only for a ranking, which waits for the owner. The lesson: five signs anyone can check, one look, three classes |
| Memory of pain: peak and end, duration neglect | six searches, five abstracts of use | tried and dropped, section 6; no study on travel found in PubMed |
| Testing the field of vision with few flashes | two searches, two abstracts | neighbours tell where to start guessing: 20 to 38% fewer flashes for healthy eyes, none saved for sick ones ([2016](https://doi.org/10.1167/tvst.5.2.7), simulation). The same as with us: easy where the picture is smooth, no help at the difficult spots |
| Smallest visible difference in compressed X-rays | one search, two abstracts | experts see nothing at 15:1, nearly always something at 60:1; others see less ([1994](https://doi.org/10.1007/BF03168505)). Our tiles are flat colours, so no use |
| Few blood samples instead of a whole day's curve | one search, no abstract read | our idea "few hours", section 6 |
| Sleep, social jetlag | one search, two abstracts | open; about people, not about maps |
| Risk shown as rows of small figures | two searches, seven abstracts | idea 5y |
| "Your heart is 60 years old" instead of a risk | one search, three abstracts ([review 2021](https://doi.org/10.2196/31056), 16 studies) | remembered better and felt more strongly, but believed less and not more exact. For us "München is as near as ..." exists already (5l, and `games-film`, 14). A warning: a translated number moves people more than it informs them |
| Heart mapping: which point to measure next | two searches, nothing fitting | dropped; the order of the tiles is worked on elsewhere |
| Arteries of the neck and the parts of the brain they feed | one search, three abstracts | idea 5z |
| Bolus timing: a small test dose tells when to take the picture | two searches, no fitting abstract | dropped: we would only learn how long the search still takes |
| Moving pictures from a rarely renewed fine part and an often renewed coarse one ("keyhole") | one search, no abstract read | the same as keeping the finished detail, worked on elsewhere |
| Skin marks: the "ugly duckling" | one search, no abstract read | the tile unlike its neighbours: ideas 1 and 5l |
| Rehabilitation; maps of the way to emergency rooms | one search each, nothing | open |
| Narrow spots in the arteries of the heart (pullback; trying the repair out beforehand) | three short searches, one in Chinese; seven abstracts | ideas 5za and 5zb |
| Showing blood flow as a film (view sharing) | three abstracts from PubMed ([2011](https://doi.org/10.1016/j.ejrad.2010.04.020), [2012](https://doi.org/10.1002/jmri.23640), [2024](https://doi.org/10.1016/j.mri.2024.02.011)) | nothing new: neighbouring moments share their measurements, here the hours do so already |
| Walking again (rehabilitation), slides under the scanner, in Chinese | one search each | no usable hit |
| Microscopes that choose what to look at | two abstracts from PubMed ([2025](https://doi.org/10.1038/s41467-025-67848-5), [2026](https://doi.org/10.1038/s41467-025-68168-4)) | watch gently, look closely only when something happens. Here: `ideas/games-film.md` (3, 10) already sharpens only where a colour could change |
| Seeing with few points of light (implants) | two abstracts from PubMed ([2026](https://doi.org/10.1088/1741-2552/aec048), [2020](https://doi.org/10.1088/1741-2552/abaf2e)) | the thing looked at drawn in full, the rest as faint edges: a small gain with eight people. Nothing to test yet |
| How fast an illness arrives (effective distance) | one abstract from PubMed ([2020](https://doi.org/10.1103/PhysRevE.102.042301)) | nothing new: distance measured by traffic, which the map already is; forecasts were worse than first reported |
| Several ultrasound views laid on top of each other | one abstract from PubMed ([1997](https://doi.org/10.1016/s1361-8415(97)85009-8)) | averaging helps only once the views are lined up exactly. Nothing to test yet |
| Course of a vessel between two points (minimal paths) | two short searches in English, one in Chinese (nothing usable); five abstracts | idea 5zc |
| Several slices at once (simultaneous multislice), pictures filled from an older one | three abstracts: [2016](https://doi.org/10.1002/mrm.25897), [2016](https://doi.org/10.1109/EMBC.2016.7591591), [2011](https://doi.org/10.1088/0031-9155/56/11/011) | nothing new: several places in one search and reusing old pictures exist already |
| Ambulances and hospitals, Japanese | one search; one abstract, [2004](https://doi.org/10.4091/iken.14.1_125): the doctor meets the ambulance on the way, 20 to 30% shorter | exists as "Where can we join up on the way?" in `ideas/fair-division.md` |
| Guessing a child's weight in an emergency | two searches, four abstracts | idea 5zd |
| Putting microscope pictures together | one search, three abstracts from PubMed ([2009](https://doi.org/10.1093/bioinformatics/btp184), [2017](https://doi.org/10.1038/s41598-017-04567-y), [2024](https://doi.org/10.1038/s41598-024-59626-y)) | nothing for us: the work is finding out where a picture belongs, and our tiles know that |
| Pictures sorted by breath or heartbeat (gating); many curves matched against a list (fingerprinting); kidney exchange in chains | one search each, one abstract each | nothing to test |
| The heart as a disc ("bull's eye") | four short searches, one in Chinese; five abstracts | tried and dropped, section 6 |
| Quicker pictures, Japanese; dentistry; organs shared out by travel time | one search each | Japanese PET, [2007](https://openalex.org/W7146594907), abstract: work out the fixed part once and store it without its zeros (140 petabytes become 25 gigabytes). Our prepared rides and walks are the same idea. The other two: no usable hit |
| Starting from a good first guess; coarse outside, fine where it matters | four short searches, one in Chinese; two abstracts | the first: tried and dropped, section 6. The second ([2016](https://doi.org/10.1088/0031-9155/61/20/7263), from PubMed: over 5 times as quick with fine points only in the part looked at) is what the page does with coarse and fine tiles |
| Safety margins around a tumour; quicker emission pictures from part of the data at a time | one search each, three abstracts | margins: independent errors are added as squares, not plainly ([2014](https://doi.org/10.1016/j.ijrobp.2013.08.028), from PubMed); no use here yet. Part of the data at a time ([1998](https://doi.org/10.1007/s002590050188), from PubMed): the same direction as 5b |
| When to stop calculating | one search, two abstracts from PubMed ([2019](https://doi.org/10.1117/12.2534896), [2019](https://doi.org/10.1002/mp.13321)) | go from coarse to fine as soon as the coarse picture is good enough. For our search, stopping early on the next day was tried on branch `claude/research-search` (`trials/window/`): exact where it says so, but the finished map comes later. Not repeated |
| Eye charts: size and spacing of letters | one search, two abstracts from PubMed ([1997](https://pubmed.ncbi.nlm.nih.gov/9196680/), [2003](https://doi.org/10.1136/bjo.87.10.1232)) | sizes in equal ratios, gaps as wide as a letter; nothing for the map |
| Explaining a dose by something familiar (days of natural radiation) | three searches, no abstract read | the same as "about as long as to X", tried in `ideas/living-navigation.md` (6) and `ideas/astro-physics.md`, and as 5x here |
| Broken sleep against short sleep | two searches, two abstracts from PubMed | idea 5ze |
| Time spent on treatment ("time toxicity") | two searches, two abstracts from PubMed | an hour's appointment: tried and dropped, section 6 |
| Medicines that forgive a missed dose | one search, two abstracts from PubMed ([2022](https://doi.org/10.1007/s10928-022-09808-w), [2023](https://doi.org/10.3390/antibiotics12050838)) | the same question as a missed change: `ideas/living-navigation.md` (12), late trains |
| Nurses interrupted at work; saving strength with rests | one search each, no hit | open |
| Half a scan (partial Fourier) | two searches, one abstract from PubMed | already covered by astronomy, 14; two additions in section 6 |
| How far old people get about ("life-space") | two searches, abstracts from PubMed: [2003](https://doi.org/10.1046/j.1532-5415.2003.51512.x), [2022](https://doi.org/10.1186/s12889-022-13033-y) | it counts how far, how often and with whose help; those who use the railway get about more. A question about people, not about the map; slow walkers are in `living-navigation.md`, 30 |
| Explaining risks in plain numbers; spread of epidemics by travel time; hospital visits by bus | one search each | no usable hit |
| Blood sugar over the day; body clocks drawn as rows of days | three searches, five abstracts from PubMed | idea 5zf |
| Hearing aids that squeeze loud and soft into what can still be heard | one search, one abstract from PubMed ([2012](https://doi.org/10.1044/1059-0889%282012/12-0013%29) | the same thought as the window, 5p |
| A runner's effort grows evenly to the finish | one search, one abstract from PubMed ([2013](https://doi.org/10.1016/j.physbeh.2013.05.031)) | nothing for the map |
| When has a laboratory value really changed? One's own earlier values say more than those of everybody | one search, one abstract from PubMed ([2004](https://doi.org/10.1515/CCLM.2004.128)) | the page compares with "here" already |
| Laboratory reports; too many warnings; charts at the bedside that warn early | four searches, six abstracts from PubMed | idea 5zg. Early warning scores: [the evidence is mixed](https://doi.org/10.1016/j.resuscitation.2014.01.013) (2014), and [nurses rely too much on the figure](https://doi.org/10.1016/j.ijnurstu.2019.03.012) (2019) |
| Labels on food | one search, two abstracts from PubMed ([2021](https://doi.org/10.1371/journal.pmed.1003765), 156 studies) | colours help people to choose the better, plain warnings to avoid the worse. Fits "say only what is unusual" |
| Tables that help patients to choose; heart traces of a whole day; hospitals for strokes; health care by public transport | one search each | not read or no hit; a shortlist of places is not wanted on the page |
| A usable picture from the first piece of data on (2026) | three new preprints, two in parts, one short one in full | nothing to test, two warnings that fit us. [Pieces that arrive in any order](https://arxiv.org/abs/2612.32616): one sum holds the picture, a wrong piece is taken out again by subtraction. "It hardly changes any more" is used as the sign for "finished", and it is fooled when one half of the data comes late: the picture was still clearly worse than the final one. So "finished" must come from the count of what is still missing, not from a picture at rest. [Guessing the error from how the picture settles](https://arxiv.org/abs/2610.26558): works on data like the training data, can turn into its opposite on others. [Which few views to take](https://arxiv.org/abs/2611.03322): depends on the object; for our hours see "Few hours" in section 6 |
| What patients remember | two searches, two reviews from PubMed ([2008](https://doi.org/10.1002/pon.1290), [2020](https://doi.org/10.1371/journal.pone.0231350)), abstracts | people keep what is about themselves (a recording of their own talk helped, a general one did not), and what they say back in their own words (helped in 19 of 20 studies). For us: the example in a help text should use the visitor's own places. The guessing game exists already |
| Planning operations on the liver | one search, [one abstract from PubMed, 2022](https://doi.org/10.6002/ect.2022.0053) | which vein drains which part, very different from person to person. Is 5z, "Which way out?" |
| Seeing one finding and missing the second; pictures of animals; older picture beside the new one | one search each | five hits not read, or no hit. "A second area nearly as good" exists already |
| Testing the field of view with fewer points of light | two searches, four abstracts from PubMed ([2016](https://doi.org/10.1167/tvst.5.2.7), [2017](https://doi.org/10.1371/journal.pone.0185049), [2024](https://doi.org/10.1371/journal.pone.0301419), [2026](https://doi.org/10.1002/ovs2.70032)) | measure the best few points, work out the rest: the same as the reduced basis in `ideas/astro-physics.md`. New is the warning about small spots, see section 6 |
| Finding one thing and missing the next | two abstracts from PubMed ([2021](https://doi.org/10.1016/j.joen.2020.11.001), [2017](https://doi.org/10.1515/dx-2017-0001)) | with a second, striking finding in the picture 20% of the first ones were lost; the edges of a picture get little attention. Speaks for the signs at the edge and the second area, which both exist |
| Displays for anaesthesia; sorting the injured | three abstracts from PubMed ([1997](https://doi.org/10.1023/a:1007395901610), [2009](https://doi.org/10.1097/ACO.0b013e32833269c1), [2021](https://doi.org/10.1097/MEJ.0000000000000771)) | shapes and colours instead of figures: trouble seen 2 to 3 minutes sooner, with ten doctors. Nothing for us to test |
| Direction of water in the brain, as a picture | four searches, three abstracts | idea 5zh. Nerve *paths* are 5g and 5h |
| Pictures with two energies; bones taken out of the X-ray | two searches, three abstracts from PubMed ([2021](https://doi.org/10.1148/rycan.2021200097), [2023](https://doi.org/10.1001/jamanetworkopen.2022.53820), [2013](https://doi.org/10.2214/AJR.12.8877)) | splitting a picture into what it is made of. For us riding, waiting, walking: already tried by the living-navigation and earth-weather sessions. Taking away what covers the rest (bones; for us the distance) is what 5zh does |
| Rationing one's strength in long illness; nurses' rounds; how long a medicine lasts | five searches, two abstracts | nothing new: "how often" as a weight exists (`ideas/fair-division.md`, 14) |
| Texture of tissue as figures (radiomics) | one search, one abstract from PubMed ([review of 41 studies, 2018](https://doi.org/10.1016/j.ijrobp.2018.05.053)) | such figures change with the settings of the scanner; simple ones hold best. A warning for any "how patchy is the map" figure: it would change with the size of the tiles |
| Counting single photons | one search, one abstract from PubMed ([review, 2018](https://doi.org/10.1148/radiol.2018172656)) | measure once, sorted by energy, and choose afterwards what to look at. The page does this with hours: the parts of the day are weighted afterwards |
| Colour scales in medical pictures | one search, one abstract ([review, 2026](https://doi.org/10.1186/s13244-026-02414-1)) | scales without a common standard mislead. Ours is fixed and was measured, colour blindness included, in `research/reading-maps.md` |
| Maps of the cornea: one fixed colour scale or one fitted to each eye | one search, one letter read ([2001](https://doi.org/10.1016/s0886-3350(00)00844-0)), one title ([2007](https://doi.org/10.1016/j.ophtha.2007.03.051)) | eye doctors have the same quarrel: a fixed scale can be compared, but shows little where all values lie close together. Our answer is 5p, the window, beside the fixed scale |
| Pictures while the scan still runs, newest papers; reporting, in German | one search each, only titles and abstracts seen | earlier pictures and coarse first, both there already; German: no usable hit |
| The page as a visitor sees it: phone, four places, first map, a tapped tile | done | 5zl |
| Accidents with irradiation machines caused by programs | one search, one abstract ([1993](https://doi.org/10.1109/mc.1993.274940)) | 5zm |
| Surgery with a picture laid over the view | one search, one abstract ([2014](https://doi.org/10.2500/ajra.2014.28.4067)) | with everything laid into one view, 32% of the surgeons noticed a foreign body, with the aid on a second screen 60%. For us: what lies on the map hides the map; the aids here are switchable, nothing new |
| Dental X-rays on the screen | one search, one abstract ([2009](https://doi.org/10.56373/2009-1-4), Norwegian with English summary) | finer pictures than needed did not improve the finding; fits "tiles no finer than the screen" |
| Japanese: size and shrinking of pictures on the monitor | one search, two abstracts ([2007](https://doi.org/10.32287/td00000444), [thesis 2013](https://nagoya.repo.nii.ac.jp/record/16656/files/k10319_abstract.pdf)) | blobs are found as well in a small picture, and sooner; but shrinking a grid makes small signals vanish in a regular pattern. The second is like the railway arms that vanish with coarser tiles (dropped before); whether it is the same cause was not checked |
| The page as a visitor sees it: laptop, first and second place by search, coming back | done | 5zm |
| Infusion pumps: keys and displays | four searches, half a paper in full ([2013](https://doi.org/10.1007/s11334-013-0200-4)), two abstracts ([2013](https://doi.org/10.1109/ichi.2013.14); from PubMed [2004](https://doi.org/10.1016/s1549-3741(04)30068-7)) | 5zn. The 2004 paper: a defibrillator that does not say why it does nothing; for us: grey tiles always need their reason in words, which the legend has |
| Test results explained to patients | four searches, one review in part, five abstracts (sources in 5zo) | 5zo. Open: the newest reviews, and rounding of numbers for laypeople |
| Learning to read pictures | one search, one abstract, from PubMed [2021](https://doi.org/10.1002/aet2.10592); French: nothing with four words | normal bones and vessels were often taken for a disease: beginners need the normal things named, not only the finding. Nothing to try yet |
| Handing over patients between shifts | five searches, seven abstracts (sources in 5zp) | 5zp |
| Rounding of numbers for laypeople | one search, one abstract, from PubMed [2011](https://doi.org/10.2196/jmir.1656), 3,422 people | whole numbers are believed and remembered better than decimals. For our minutes already answered in the note on perception: no rounding up to two hours |
| Hospital signs, finding the way in hospitals | three searches, five abstracts, from PubMed, among them a [review 2020](https://doi.org/10.1016/j.jopan.2019.11.003); in one Indian hospital 98% of those asked got there, but had to check with staff ([2024](https://doi.org/10.7759/cureus.65435)); older people in Guangzhou asked others first ([2024](https://doi.org/10.1016/j.heliyon.2024.e25003), the journal has published an expression of concern). French and Chinese in OpenAlex (two words in the title): nothing | nothing for a map on a screen; many ask a person first |
| Waiting, and being told how long | two searches, four abstracts, from PubMed: [survey 2021](https://doi.org/10.1155/2021/8883933), 240 patients, 91% want the waiting time shown in the waiting room; one [French study 2002](https://pubmed.ncbi.nlm.nih.gov/12467148/) with the same wish | the page already tells the time left; no new idea |
| Medicines with look-alike names; labels | three searches, seven abstracts, from PubMed: capitals in the differing part, errors 5.3% to 0.7% in a [trial with 30 nurses](https://doi.org/10.1136/bmjqs-2021-014438), but [no change in 42 hospitals over 9 years](https://doi.org/10.1136/bmjqs-2015-004562); [labels: large letters, lists, headings, white space](https://doi.org/10.1345/aph.1H582) | for stops of the same name: the search already adds a town nearby, which says more than capitals. No trial. Seen on the way: "Frankfurt" offers Frankfurter Allee in Berlin before Frankfurt (Oder); that follows from the order by number of trains, which helps while typing, and belongs to the search session |
| Counting in the operating theatre | one search, one abstract | 5zq |
| Orders for the wrong patient; photos beside names | three searches, three abstracts | 5zr |
| Test results for patients, second look | two searches, two abstracts, from PubMed: a [colour gradient](https://doi.org/10.1093/jamia/ocw169) makes people most sensitive to changes (1,620 people); [one's own goal instead of the standard range](https://doi.org/10.2196/11027), not in addition, is understood better (6,776 people) | supports the filter "within a time" and 5zo; no new trial |
| Labels in the picture or beside it (anatomy teaching) | two searches, one abstract, from PubMed: [2023](https://doi.org/10.1007/s10339-022-01123-z), names far from the picture cost memory; realistic detail helps less than people believe | the minutes beside the towns on the map (session on astronomy) already do this |
| Roadmaps for catheters | one search, one abstract, from PubMed: [2013](https://doi.org/10.1016/j.jvir.2013.07.013), an earlier picture under the live one: 17 of 20 vessels reached without new contrast agent | the same thought as keyhole pictures, already in the page as kept pictures |
| Unseen parts in endoscopy; telephone triage; light pictures for poor lines; prostheses; rehabilitation robots; genetic counselling | one to two searches each; mostly nothing, or not on the subject from the numbers and one abstract | open |
| Modes and buttons of medical devices | one search (70 found), one abstract | 5zs |
| Left and right mixed up; side marks on X-rays; drop-down lists; standard settings in order forms | one to two searches each, three abstracts, from PubMed: a [shorter list made from what is chosen most often](https://doi.org/10.1016/j.cmpb.2014.06.019) (calculated, not tried on people); the others off the subject | nothing yet; standard settings open (six studies found, not read) |
| Loading pictures ahead; how pictures are hung | 32 found, 5 abstracts, from PubMed: [older pictures fetched before the doctor asks](https://doi.org/10.1007/BF03167629), 98% of the right ones found by simple rules | the perception session already has it as a trial (its idea 6) |
| Standard settings in order forms and shops | 4 abstracts, from PubMed: [what stands first is taken more often](https://doi.org/10.1016/j.appet.2023.107072) | nothing for us |
| Colour tables of image displays; delays in operating from afar | two searches, 8 abstracts | 5zt |
| Newest reconstruction papers (autumn 2026) | 13 titles; [errors told from the steps on the way to the picture](https://arxiv.org/abs/2610.26558), title and first lines only | open |
| Viewers for scanned tissue and CT volumes | PubMed: five searches, eleven abstracts; OpenAlex: two searches, one fitting abstract | 5zu: the page already loads the surroundings; painting roughly while moving halves one painting, without a gain that could be shown here |
| When a hospital's computers fail | PubMed: three searches (one German, nothing), seven abstracts | 5zv: a drill, and with it a gap in our own page |
| Waiting, second look: forecasts and trials | PubMed: five searches (one German, nothing), three abstracts | 5zx: the page's forecast is fair |
| Unseen parts in endoscopy | PubMed: three searches, one abstract ([2021](https://doi.org/10.1016/j.media.2021.102100)) | from the camera's view nobody notices what was left out, so a map of the bowel shows the gaps. Our map shows its gaps already: tiles without a time have a colour of their own |
| Telephone advice: what to do if it gets worse | PubMed: two searches, two abstracts ([2022](https://doi.org/10.1186/s12875-022-01791-y), [2025](https://doi.org/10.3399/BJGP.2024.0057)) | only one in five consultations with such advice said after how long to call again; patients prefer that somebody goes on by themselves. Fits 5zv: the page asks again by itself |
| Telemedicine from the ambulance | PubMed: three searches, one abstract ([2017](https://doi.org/10.1177/1357633X16644115)) | 93 to 98% of transmissions arrive, the rest fails for lack of network and by wrong use: 5zv, the tunnel |
| Finding one thing and missing the next, third look | PubMed: two searches, four abstracts ([review 2021](https://doi.org/10.1186/s41235-021-00318-w), [teeth 2021](https://doi.org/10.1016/j.joen.2020.11.001)) | nothing beyond what is noted above |
| Colour vision of doctors | PubMed: one search, three abstracts | nothing new; other branches have checked our colours for this |
| Errors told from the course of the calculation, second look | [2026](https://arxiv.org/abs/2610.26558), abstract and introduction | how a picture changes while it is calculated tells how hard the case is, but with other data the sign can turn round. Agrees with 5w; no new test |
| Overlooking things on screens, Japanese; readable displays, French | OpenAlex: one search each, 7 and 4 hits | nothing on the subject; other words needed |
| Abbreviations in patient records | PubMed: three searches, one full text, two abstracts; one search each in Japanese and German | 5zy |
| Prostheses that are not used; robots that help only as much as needed | PubMed: one search each, one abstract each ([2024](https://doi.org/10.1097/PXR.0000000000000223), [2024](https://doi.org/10.1001/jamanetworkopen.2024.22625)) | cost was a reason for giving up; children walked a little better after training with a robot that only assists. Nothing to carry over yet |
| Checklists nobody reads any more | PubMed: two searches, one abstract of a review ([2018](https://doi.org/10.1213/ANE.0000000000002286)) | lists fail when they repeat other checks or do not fit the work; the review also plans for retiring a list. Idea, not tried: do the hints on the page have an end? |
| Patients with the same name, wristbands | PubMed: two searches, six abstracts ([scanning the wristband](https://doi.org/10.1111/trf.15102), 2018: about a fifth of the mix-ups) | 5zz |
| How a risk is said: numbers or words | PubMed: three searches, two abstracts; one search in Japanese (nothing fitting) | Of about 600 doctors, pharmacists and lawyers hardly any gave "common" and "rare" the official meaning ([2013](https://doi.org/10.3238/arztebl.2013.0669)). In the words of the page I found one such word: "often" on the card, trial "longwalk", stands for 50 to 90% of the trips; left as it is |
| Getting used to a hearing aid | PubMed: one search, one abstract ([2015](https://doi.org/10.3109/14992027.2015.1072773)) | nothing to carry over yet |
| Dose units | PubMed: five searches, five abstracts | 5zza |
| X-ray pictures and ultrasound over weak lines | PubMed: one search, four abstracts; one search in French, no hit. [2006](https://doi.org/10.1109/tmi.2006.879956): first coarse, then fine where the doctor looks, the surroundings fading | the page already loads what is in view first; nothing new |
| Handover between shifts, once more | PubMed: two searches; one in Chinese (seven hits, titles only: fixed order of points at the bedside) | already in the note ("Copy link" is the page's handover) |
| Growth charts read by parents | PubMed: one search, three abstracts. [Review 2007](https://doi.org/10.1111/j.1365-3156.2007.01890.x): a third to three quarters of carers did not understand them, training helped; [1990](https://doi.org/10.1111/j.1365-3016.1990.tb00656.x): matching curves with pictures of children worked better than chance even for mothers who could not read; [2021](https://doi.org/10.1093/pch/pxaa041) | nothing new for the page yet |
| Tests done and read at home | PubMed: three searches, four abstracts. [2022](https://doi.org/10.1186/s12879-022-07457-5): written instructions alone were not enough, a demonstration was needed; [2024](https://doi.org/10.1371/journal.pone.0305391): 75% of 312 read all three samples rightly, 42% did not keep the waiting time; [2021](https://doi.org/10.3390/diagnostics11101816); [2019](https://doi.org/10.1371/journal.pone.0215353) | speaks for the example shown before the first place; reading a result too early is what the page's "still calculating" guards against |
| Taking back a step on medical devices | PubMed: four searches with several words, no hit | 5zzb, without a source |
| Buttons for unsteady hands | PubMed: three searches, two abstracts; one in Chinese, no hit | 5zzc, nothing to repair |
| Changes on anaesthesia monitors | PubMed: one search, three abstracts. [2009](https://doi.org/10.1111/j.1365-2044.2009.06082.x): a change is seen sooner on a curve than in numbers; [2011](https://doi.org/10.1177/0310057X1103900513): 11% sooner with a sign for "is changing"; [review 2020](https://doi.org/10.2196/15052): new displays mostly helped, studies weak | our values do not change while one watches; nothing |
| Second reading of X-rays | PubMed: one search, one abstract, [review 2018](https://doi.org/10.1007/s13244-018-0599-0): 0.4 to 22% differences; worth it for selected risky cases rather than for all | fits how countries are checked here (suspicious ones first) |
| Medicine labels for poor sight | PubMed: one search, one abstract ([2013](https://doi.org/10.1331/JAPhA.2013.13514)) | nothing new |
| Pain scales | PubMed: one search, one fitting abstract. [2012](https://doi.org/10.1007/s11606-011-1926-z): with 249 patients the number on the scale did not tell who wanted a stronger treatment, but what the pain does to their life did | supports "what is this time good for?" (idea 21 of the living-navigation notes); not built twice |
| Uncertain results of gene tests | PubMed: one search, three abstracts. [2022](https://doi.org/10.1007/s12687-022-00594-z): most of 22 patients did not remember having been told an uncertain result; [2023](https://doi.org/10.1080/10410236.2022.2145770): "negative" is heard as bad news; [2018](https://doi.org/10.1016/j.hrthm.2017.11.024) | nothing to build |
| Pictures of moving organs while they move | PubMed: one search, three abstracts. [2023](https://doi.org/10.1002/mp.16224), [2023](https://doi.org/10.1002/mrm.29424): a tiny signal measures the movement and the picture is corrected beforehand; [2022](https://doi.org/10.1038/s41598-022-06927-9) | nothing new beside "keyhole" and "prediction" above |
| Reports in plain language, German and French | OpenAlex: one search each, one hit ([2026](https://doi.org/10.1016/j.jeph.2026.203324), title only) | nothing |
| Illusions of brightness in X-ray pictures and on maps | PubMed: two searches, four abstracts; OpenAlex: one search, two abstracts | 5zzd |
| Detours when a vessel closes | PubMed: three searches, one abstract. [2021](https://doi.org/10.7554/eLife.60208), simulated in the brain of mice: how bad one closed capillary is depends on how many ways lead in and out there | the same question as 5e (one station closed); nothing new built. Open: papers on detours after a stroke (51 hits) |
| Making pictures of different scanners and laboratories comparable | PubMed: two searches, two abstracts ([2018](https://doi.org/10.1016/j.neuroimage.2017.11.024), [2023](https://doi.org/10.1016/j.prp.2023.154694)): differences between devices are estimated and taken out | not for us: a real difference between countries would be smoothed away too. Comparing the same trains in two countries' files is done in the living-navigation notes |
| Travel to dialysis | PubMed: one search, two abstracts. [2025](https://doi.org/10.1016/j.ekir.2024.12.028): New Zealand, 6,690 people, 14 minutes by car in the middle, 45 in the country, with maps to look at; from 30 minutes on fewer were treated in a centre | maps by car, nothing to take over |
| Too many warnings, second look | PubMed: three searches, one abstract | 5zze |
| Sleep recordings | PubMed: two searches, two abstracts. "Hypnodensity" shows for every half minute how likely each stage of sleep is, instead of naming one ([2023](https://doi.org/10.1088/1361-6579/aca641), [2025](https://doi.org/10.1111/jsr.70046)); the first shows that it mostly tells how much the experts disagree | our hours have a value, no classes to doubt; nothing taken over |
| Seeing with an implant (very few points of light) | PubMed: two searches, two abstracts, both with sighted people and a simulated implant. With few points it may help to leave out patterns and shades, with more points leaving them out may harm ([2022](https://doi.org/10.1167/jov.22.2.1)). Showing what is near helped more against bumping into things than showing outlines ([2022](https://doi.org/10.1145/3562939.3565620)) | speaks for the rule we have: few coarse tiles only for the first moment, then every tile. A paler background map for that moment was thought of and left: the moment is short, and the background map cannot be loaded on the test machine, so no picture could be made |
| First lymph node behind a tumour | PubMed: one search, one abstract ([2025](https://doi.org/10.1245/s10434-025-17479-3)): a dye shows where the flow goes first | the same picture as 5e and 5g (through which station most trips go) |
| Why health apps are given up | PubMed: one search, three abstracts. Taking 18 studies together, a middle value of 70% stop within 100 days; faults, worries about privacy, handling, cost, or the need is over ([2024](https://doi.org/10.2196/56897)). In 17 studies on long illnesses 43% drop out ([2020](https://doi.org/10.2196/20283)); support kept young people longer ([2023](https://doi.org/10.2196/45414)) | our page answers a question that is over once answered: leaving is no failure |
| One-page blood sugar report, second look | PubMed: two searches, two abstracts ([2021](https://doi.org/10.1089/dia.2020.0524), [2019](https://doi.org/10.1089/dia.2019.0034)): the day need not be drawn from midnight to midnight | for 5zf: begin the grid at 4 or 5 in the morning, so that a late evening is not cut in two |
| Decision aids for patients | PubMed: one search, three abstracts ([2013](https://doi.org/10.1016/j.socscimed.2012.11.020), [2016](https://doi.org/10.1177/0272989X15626397), [2021](https://doi.org/10.1177/0272989X211014163)): somebody should look at every option before settling, and see how each fits what matters to them; few of 98 aids showed that | our weights do this; what they can and cannot do is measured in the notes on fair division |
| Which picture hangs where at the start (radiology) | PubMed: one search, one abstract that fits ([2021](https://doi.org/10.1007/s00256-021-03733-8)): a program sorts and straightens X-rays before the doctor looks | nothing taken over |
| Which measurement next, new preprints | one search, 15 hits, one full text and the main parts of another | 5zzf; the fixed order of 5b holds up |
| Which few directions for a CT; coarse first, then fine points | two preprints in full ([2611.03322](https://arxiv.org/abs/2611.03322), [2607.19779](https://arxiv.org/abs/2607.19779)) | the first rates a set of directions before measuring, from a rough model of the object: the golden order does this with control tiles. The second: tried and dropped (6) |
| Ultrasound that guides a beginner's hand | PubMed: one search, one full text, one abstract ([2021](https://doi.org/10.1001/jamacardio.2021.0185): 8 nurses without experience, 99% of the pictures of the left heart chamber good enough) | tried and dropped (6) |
| Reports in plain words, third look | PubMed: one search, one abstract ([2025](https://doi.org/10.1016/j.ejrad.2025.112111), 12 patients: understood better in plain words) | nothing new |
| All methods of MRI reconstruction, tutorial | a summary of [2507.16715](https://arxiv.org/abs/2507.16715), not the text | the families (neighbours, few patterns, an earlier picture, learnt pictures) were tried here before; the thought of 5zzg came while reading |
| **Open in the core of the field:** nothing on the old list | new branches wanted: neighbours, and the same questions in other languages | next |
| Setting the section of a scan | one search, two abstracts from PubMed | idea 5zi |
| Sending and packing large medical pictures; viewers in the browser | three searches, two abstracts ([2019](https://doi.org/10.1016/j.cmpb.2019.104983), [2024](https://doi.org/10.2196/63834)) | formats whose first part already is a coarse picture. The files of the ready-made lists are laid out that way (large tiles first), but the page waits for the whole file. Not pursued: those lists have no priority. Loading what lies next to the view: exists |
| Ultrasound from several angles laid together; one broad wave instead of line by line | three searches, four abstracts from PubMed (idea 5zj; [systems, 2011](https://doi.org/10.1098/rsfs.2011.0027), [2021](https://doi.org/10.1038/s41598-021-97717-2)) | idea 5zj |
| Pictures from few slices (tomosynthesis): how thick should a slice be? | two searches, two abstracts from PubMed ([2023](https://doi.org/10.1259/bjr.20220967), [2019](https://doi.org/10.1007/s00330-018-5978-x)) | slices of 6 mm instead of 1 mm: read in 24 to 41% less time and as exact in one study, some cancers missed in the other. Our counterpart is parts of the day instead of 24 hours, which the page has |
| How pictures are hung and the reading room | one search, one abstract ([2022](https://doi.org/10.1016/j.ejrad.2021.110131)) | the view one always wants opens by itself, keys instead of clicks. The page keeps the last view already |
| Why the same scan is set differently everywhere | four searches, two abstracts from PubMed (idea 5zk) | idea 5zk |
| Sharper pictures from several coarse ones (super-resolution) | two searches, three abstracts from PubMed ([three directions laid together, 2022](https://doi.org/10.1002/mrm.29377), [2017](https://doi.org/10.1109/TMI.2017.2656907), [bubbles in vessels, 2020](https://doi.org/10.1016/j.ultrasmedbio.2019.11.013)) | nothing to carry over: it undoes the blur of thick slices, and our coarse map takes single exact tiles, which have no blur |
| Travelling through the body; a bowel laid open flat | one search, two abstracts from PubMed ([2007](https://doi.org/10.1007/s00261-006-9169-x), [2010](https://doi.org/10.1007/s00330-010-1953-x)) | one flat picture instead of two flights: read in half the time, as much found. Our map is that flat picture already |
| Laying two scans over each other; the earlier picture taken away | two searches, three abstracts from PubMed ([2002](https://doi.org/10.1148/radiol.2241010719), [2011](https://doi.org/10.1016/j.acra.2011.04.008), [review 2011](https://doi.org/10.1053/j.semnuclmed.2011.06.004)) | showing only the change finds more, also for beginners. Here: the comparison map and "what has changed since last year?" exist |
| Window settings at the CT | one round, two abstracts, one search in Chinese (nothing) | idea 5p |
| Colour maps of blood flow | one search | hint only: [narrowing the colour range](https://doi.org/10.1179/016164107x158956) until the healthy half looks even (2007, abstract) |
| Preliminary reports that change later | one search | hint only: [a program that shows trainees what changed](https://doi.org/10.1007/s10278-015-9840-2) between first and final report (2015, title only) |
| French, German, Japanese, more Chinese | one or two searches each, titles and abstracts | the same families as in English |

**State:** the last two branches brought no new idea to test. That was too early a verdict: the next branches (nerve paths, ultrasound) brought 5g to 5i.

## Places cut off because the day is a Wednesday (23 December 2026)

`medical-imaging/no_way_out.py` looks for inhabited places whose stops have no link to the rest of the country on the Monday-to-Thursday day: stops belong together when a vehicle links them or they lie within 1 km; residents come from the census of 2021. It finds the two Halligen in Germany (54.618, 8.548 and 54.682, 8.755), which are linked on Friday, Saturday and Sunday only.

Islands linked by ship on another of our days, but not Monday to Thursday, with 20 residents or more: Germany 2, Sweden 2, Norway 3, Finland 6, Estonia 1. Places marked "never" are linked on none of our four days: closed networks, ferries missing from the file, or ships that sail on Monday, Tuesday or Thursday only. Our files cannot tell these apart; the country's source file can.

Limits: census squares of 1 km², so an islet beside a served shore is counted with the shore; the walk of 1 km between stops ignores water. Great Britain and Iceland are not in this census.
