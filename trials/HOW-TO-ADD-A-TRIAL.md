# A trial: how to add one, and how to take it out again

A trial is an idea that visitors of the trial page can switch on before it is decided. The page for everyone never shows, loads or obeys one: it lacks the note "Trial." (`#trialNote`), and publishing takes that note out.

What visitors see is drawn by `web/trials.js`: one quiet line at the end of the panel, and the part "Trials" behind "⋯". You write no buttons, no storage and no links.

## Add one

1. **One entry in `ON_TRIAL` (`web/settings.js`).** Close the list with `];` and use this sequence nowhere inside it.

   ```js
   export const ON_TRIAL = [
     { key: "names", label: "Larger names on the card", say: "Tap a spot: the name on its card is larger.",
       options: [{ key: "large", label: "Large" }, { key: "huge", label: "Huge" }],
       example: { places: [["Praha", 50.0833, 14.4357]], tap: [50.0256, 15.2137], point: "#selectionName" } },
   ];
   ```

   | Field | What it is |
   |---|---|
   | `key` | small letters only; stands in links. Never use the key of an earlier trial again: old links would switch on something else |
   | `say` | one sentence, at most 130 characters: what is different, and where to look |
   | `options` | the choices. "Off" is added by itself and is always the page as it is |
   | `example` | `places`, and if needed `set` (such as `{ kindOfDay: "saturday" }`), `view` (`{ center, zoom }`), `tap` (a spot), `point` (what is outlined at the end) |
   | `notWith` | keys of trials that change the same thing. Naming it on one side is enough |
   | `least`, `on` | only if needed: the fewest places it needs; `"phone"` or `"laptop"` if it exists only there |

2. **The code asks `onTrial("names")`** (`web/main.js`). The answer is `"off"`, `"large"` or `"huge"`. Ask at the moment of drawing and keep no copy: the answer changes while the page is open, also when somebody compares "With it" and "Without it".
   - Only looks? Write CSS and no code: `[data-trial-names=large] #selectionName { font-size: 20px; }`.
   - More than a few lines? Put them into a file of their own, loaded by `import("./names.js")` only where `onTrial` is not `"off"`. When it has arrived, draw again.
   - After every change the page draws markers, colours, legend, switches and card anew. If the idea needs new calculations, start them yourself.

3. **Run the check** on a packed page, for a phone and a laptop:

   ```
   node checks/site/trials_check.js <site folder> trial/ 390x844
   node checks/site/trials_check.js <site folder> trial/ 1280x800
   ```

   It fails if the entry is incomplete, or if the example looks the same with and without the idea. It cannot tell whether the idea is good or its numbers are right: that needs a check of its own.

## The rules for several at once

- A link switches on exactly what it names, and everything else off: `#trials=names.large,route.on`.
- With `&show=1` the example of the first one named starts by itself. "Copy link" makes such a link for one trial.
- `#trials=1` opens the list and changes nothing.
- An example shows one trial alone. The visitor's places, settings and other trials come back at its end.
- Of two that exclude each other, the one chosen last counts, and the page says which one went off. In a link the first one counts.
- A trial that is over or misspelt in a link is named as such.

## Take it out after the decision

1. Delete the entry in `ON_TRIAL`. With the last one gone, nothing of trials is loaded or seen.
2. Search for the key: `grep -rn 'onTrial("names")\|data-trial-names' web`.
   - **It stays:** keep the code, without the question around it.
   - **It goes:** delete the code, its CSS and its file.
3. The search must find nothing afterwards. Run the check above and those of the parts you touched.
4. Write the decision into `DECISIONS.md`.

Choices kept in browsers and old links need no care: unknown keys are ignored, and a link says that the trial is over.
