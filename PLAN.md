# Build plan

Claude's plan for building what `SPEC.md` describes. Its strength is "your call": change it when something better shows up, and note the change in `DECISIONS.md`. If this file and `SPEC.md` disagree, `SPEC.md` is right.

## 1. Who does what

The positions are described in `company/core/structure.md`. In this project:

- **Owner:** the owner.
- **Lead:** the Claude Code conversation that the owner starts. It is his only contact.
- **Builders and reviewers:** whatever the lead starts for a piece of work. They bring their questions to the lead, not to the owner.
- **Advisor:** the claude.ai chat of 19 December 2026 in which `SPEC.md` was written.

The other positions have nothing to do during the build. If the Claude Code setup in use cannot hand work to others, the lead does the work itself and says so in the report.

## 2. Before starting

1. Read `SPEC.md`, the three files in `company/core/`, this plan and `TECHNICAL-NOTES.md`. Run the regression check from `starter/README.md`.
2. Check that the laptop has what the build needs, including whatever only the owner can provide, such as the GitHub login. If something is missing, ask for all of it in one go. If nothing is missing, do not ask.
3. Connect this folder to the repository named in `SPEC.md`, section 5, and push. Commit and push as the work goes on, so that it is backed up.
4. Tell the owner in a few lines what you understood and what you assume. Then carry on without waiting for an answer.

## 3. How it is built

- **Prepared on the owner's laptop:** timetables packed per kind of day, walking tables, and later the ranking.
- **Published as files:** page, engine and data. There is no server code.
- **Calculated on the visitor's device:** one whole-day calculation per place, direction and kind of day. On 19 December that took about 9–12 s on the laptop and 19–22 s on the phone, with 373 MB of memory.
- **Working values:** "the nearest few" stops beyond 800 m means 3 for now. The other parameters are in `TECHNICAL-NOTES.md`, section 3.8.

## 4. Steps

The build runs from step 1 to step 4, and no step waits for the owner. A step is finished when its checks in `TECHNICAL-NOTES.md`, section 8, pass and a reviewer who did not do the work has gone through them. How much review a step gets depends on what is at stake in it.

1. **The engine reproduces the Frankfurt map.** Both directions, door to door, real paths, for the Frankfurt area.
   - **Targets against the existing map,** in short: on average within 1.5 minutes, at least 80% of trips within 5 minutes, and nearly the same order of places (an agreement of 0.9). The exact targets are in `TECHNICAL-NOTES.md`, section 8.
   - **A missed target has to be explained:** trace it to one of the deliberate differences from the old map, or fix it. An engine with an unexplained difference is not built on.
2. **The Germany places view is online.** All tiles, four kinds of day, street map, search. When the checks pass locally, make the repository public, publish on GitHub Pages, and send the owner the address in a short message that expects no answer.
3. **Ranking timing.** Time 500 tiles on the laptop. Write down the expected hours for the full run, the size of what it keeps, and the faster ways there would be, with their price.
4. **Ranking.** Start the full run on the laptop straight after step 3. When it has finished, publish the ranking view.

The ranking comes last because it is the expensive part and the lowest of the three priorities. The owner trying the site on his phone and laptop is welcome at any time, and no step waits for it.

## 5. When something does not work

- **A stand-in from `SPEC.md`, section 5, applies:** use it and say so in the report.
- **A fixed or decided line of `SPEC.md` cannot be met:** do not work around it quietly and do not drop it. That part waits. Carry on with everything it does not block, and report it with a proposal.
- **Everything else:** decide within what the owner wants, note it in `DECISIONS.md`, and carry on.
- **Interrupting the owner** follows the rule in `company/core/how-we-work-together.md`. Money is the clearest case in this build: it is spent only with his OK.

Not proven yet, so trouble is most likely here:

- **Real paths for all of Germany:** size and run time of the walking tables on the laptop.
- **Door to door in the browser:** the test of 19 December went from stop to stop.
- **The "from the places" direction:** not built yet.
- **Friday on the phone:** it is the heaviest kind of day for memory. Weaker phones are untested altogether.
- **Free services:** the map background and the address search can change or fail. The site must keep working without them, apart from those two features.

## 6. Notes and reports

- **`DECISIONS.md`:** one line per decision: what, why, and how to undo it. Claude's own decisions are "your call".
- **`PROGRESS.md`:** where the build stands: which step, what is running, what comes next. Keep it short and current, so that a new conversation can take over.
- **`IDEAS.md`:** ideas that go beyond `SPEC.md`. They are the owner's to pick from.
- **Figures:** every speed, size or accuracy figure comes from a run, with the command that reproduces it.
- **The final report** fits on one screen: the address, the results against the targets, the decisions the owner would notice, what is still open, and what only the owner can do.
- **A reply from the owner that seems to change `SPEC.md`:** say what you understood and ask how binding it is before relying on it.
- **A run that outlives the conversation:** the ranking must not depend on this conversation staying open. One command picks it up again, one command checks and publishes it, and the report names both.
- **Code:** names are full words, not single letters.
- **The repository becomes public in step 2.** Before that, look through everything in it, including its history.
