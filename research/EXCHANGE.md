# Exchange with the other sessions

| Idea | From | Answer | Outcome |
|---|---|---|---|
| Exact choice of the shared rides over a graph of crossing rides | this session | "timetables" stopped its sampling and uses the result | exact for all four kinds of day at ten places; the shared file shrank from 0.82 to 0.54 MB |
| Rides one only sits through can stay out of the shared table | literature, passed on to "timetables" | it replaces them by one long ride without boarding or getting off | in use |
| Values of a trip inside a region must start from the crossing that leaves it; possible cause of 13 values too fast on Saturday | this session to "timetables" | was right there already; the cause was a missing later ride, gone with Saturday's own samples | closed |
| One cut for all sessions, 29 regions for 17 countries, no walk across | "timetables" | same timetable here, checksum compared | in use |
| A cut needs no equal regions; unequal ones gave far fewer crossings for Europe | "reader", also found here | - | to be tried with "timetables" |
| Many small files pack worse, so compare the size of everything, not only of the shared table | "reader" | passed on to "timetables" | open |
| Windows of twice the smallest change part instead of sorted rides | "storage format" (its code) | may speed up the searches inside regions | not tried yet |
| Longer walks will cross the cuts | "reader" | measured here, passed to "timetables" | groups of stations joined by walks move as a whole; crossing rides 0.135% to 0.147% |
| Small differences at Weil near Basel | "timetables" | compared here: the marks are right | cause found by "timetables" in its own hand-over (a wrong longest change time), fixed |
| Stations joined by walks as one point before the cut; the British Isles cut by themselves | this session to "timetables" | - | with Great Britain 45,634 crossing rides a day instead of 192,518; proposed as `trials/regions/cut_groups.patch` |
| Less memory for the exact choice of the shared rides | lead, "timetables" | rides and arrivals on disk, one region at a time | 1.4 GB for the weekday with 17 countries, same accuracy |
| What happens inside a region can be kept while its rides are unchanged; the choice over all regions has to run again | found here and, separately, by "reader" from T-REX ([arXiv 2605.18778](https://arxiv.org/abs/2605.18778)) | T-REX updates only changed cells, but never removes entries no longer needed | draft `needed_keep.cpp`, not tested yet; it chooses afresh every time, so nothing outdated stays |
| A lower limit for the table: count the rides that every permitted way of a needed connection uses | "reader" | - | put off, the lead has no use for it now |
