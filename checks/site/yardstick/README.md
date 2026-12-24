# The live page beside the frozen yardstick

Yardstick: `docs/speed-test/reference`, Germany alone, as the page was on 23 December 2026 at 08:06 UTC. It never moves.
`SITE_FOLDER=<docs of the published version> bash checks/site/yardstick/all.sh` visits both in turn on one machine over one simulated line and writes `results.jsonl` beside the scripts. Nothing else may run meanwhile.
Times in milliseconds: `half` and `most` are when 50% and 90% of the points that change have their last colour, `done` when the page says it is finished.
