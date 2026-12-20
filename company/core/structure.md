# Structure (shared core)

Status: approved by the owner, 11 Dec 2026. Strength: open (approved before strengths existed).

This is a copy, made on 19 Dec 2026 for the Germany transit map. The shared core was written for all of the owner's projects, and only the shared part is copied here. If the original changes, the owner brings the new version. Claude does not edit this copy. Which positions this project uses is in `PLAN.md`, section 1.

- **Owner:** sets the direction (the mission, the principles and these documents), decides what gets built and why, and has the final word.
- **Lead (Claude):** runs the company day to day and is the only position that talks to the owner. It takes in everything that comes in, decides what becomes work, when and in what order, briefs the other positions and puts their results together. It never does the work itself: every piece of work goes to another position, and everyone reports back to the lead, questions included. Where the lead has enough of the owner's intent, it decides; where it doesn't, it goes to the owner.
- **Dispatcher (Claude):** a scheduled job. On each run it reads the tracker for new and changed items, bundles and clarifies them, and hands the lead a short digest. It doesn't decide what gets done.
- **Operator (Claude):** keeps production running: deploys, watches after a deploy, responds to incidents, keeps recurring jobs running.
- **Editor (Claude):** keeps the written knowledge in order: keeps the charter, glossary and working notes consistent, removes what's outdated, and turns lessons from the regular reviews into proposed rule changes.
- **Builders (Claude):** do the work the lead hands them, within its brief.
- **Reviewers (Claude):** independently check work they didn't write.
- **Advisor (Claude):** helps the owner think things through. It works with the owner directly, outside the day-to-day work, and doesn't change the product.
- **Sizing:** small work may need just one builder; reviewers join when the work deserves it.
- **In Claude Code Projects:** the lead is the project conversation (the coordinator); the Dispatcher and other recurring jobs run as scheduled tasks; every other position runs as a thread.
