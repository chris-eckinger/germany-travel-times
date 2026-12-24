# Opening a link that somebody shared

Research note, 24 December 2026. Looked at the live page and the packed trial page. Links carry only ready-made lists; a visitor's own places never leave the browser, and that stays so.

## 1. A fault: the legend never finishes

Open the link of the list ESN East (`#list=esn-east`) and wait. After about 30 seconds the page is done and says "From 8 places, Mon–Thu". The legend goes on saying **"From at least 7 of your 8 places so far"**, for good (watched for 40 more seconds). It is the same on the live page and on the trial page.

- **The map is right,** only the words are wrong: all eight places are counted.
- **Cause:** two sections in Dresden stand on the same tile and share one calculation. `placesSoFar` in `web/main.js` compares finished calculations (7) with places (8).
- **Where it shows:** ESN East for certain, and in the same way every list with two places on one tile. By tapping, a visitor cannot add the same tile twice, so own lists made that way are not affected.
- **Repair, tried on the packed trial page:** compare with the number of calculations.

```js
return fewest && fewest < targetOfPlaces().size ? …   // was: fewest < wanted
```

With it the finished list reads "From your places, Mon–Thu, except nights". The site checks were not run with it. A check that opens this list and reads the legend at the end would catch it in future.

## 2. A proposal: say the name of the list

Whoever opens such a link on a phone reads "To 8 places, Friday" and "your places". The name of the list stands only in the browser tab and behind the bar at the bottom, below the switches. The person did not choose these places and cannot tell whose they are.

**Proposed:** while a ready-made list is loaded unchanged, the bar says "To ESN East (8 places), Friday". Against it: long names, such as "ESN Germany: all sections", need shortening on narrow phones. This is my own judgement from looking at the page. It was not tested with readers and no studies were searched for it.
