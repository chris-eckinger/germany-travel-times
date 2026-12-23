# Companies compared on the same stretch

Both programs need `WORK` (folder with `docs/data/`, see `trials/planned-changes/gaps.py`) and `FACTS` (folder with `<country>.tsv.gz`, a copy of `country-data/<country>/built/trip-facts-weekday.tsv.gz`). Files and facts must be from the same state; if the numbers of trips differ, `shared.py` says so and `running_sums.py` goes on without company and line.

- `shared.py <country ...>`: is a company steadily quicker or slower than the others between the same two stops?
- `running_sums.py <country ...>`: bus trips whose ride times look like running sums. It gives candidates, not proof.

Results: `ideas/genetics-search.md`, "Needless trips and companies compared".
