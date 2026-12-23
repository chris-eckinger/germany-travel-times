"""Trips whose file has a time only every few stops and repeats it at all the stops between. Used by repair_stops.py and repair_built.py
for the lines named under "spread" in countries/<country>-repairs.json: [{"line", "operator", "why"}].

A trip of such a line is changed if more than half of its rides (at least three) take no time. Every first call with a new time keeps it;
the calls after it get their share of the minutes up to the next one, by distance in straight lines. After the last new time the bus goes on
at its average speed until there, so it arrives later than the file says.
With "ends_stay": true an entry is for ordinary buses with a time at some stops only: spread_between(), on every trip with FEW_TIMES calls or more
at one second, or as many as its "calls_alike" says (2: wherever a time is repeated). wrong_places.py does the same without a name where the stated times can be driven.
"""
import math

FEW_TIMES = 8


def concerns(arrives, leaves):
    still = sum(b == a for a, b in zip(leaves, arrives[1:]))
    return len(arrives) > 3 and still > (len(arrives) - 1) / 2


def spread(arrives, leaves, kilometres):
    """Lists of seconds per call and kilometres per ride; gives back the new arrivals and departures."""
    fixed = [0] + [index for index in range(1, len(arrives)) if arrives[index] > leaves[index - 1]]
    new_arrives, new_leaves = list(arrives), list(leaves)
    total, seconds = sum(kilometres[:fixed[-1]]), arrives[fixed[-1]] - leaves[0]
    if not total:                                           # every call at one minute, or all at one place: nothing says how long the way takes
        return new_arrives, new_leaves
    for number, start in enumerate(fixed):
        last = number + 1 == len(fixed)
        end = len(arrives) if last else fixed[number + 1]
        way = 0 if last else sum(kilometres[start:end])
        so_far = 0
        for index in range(start + 1, end):
            if leaves[index] != leaves[start]:
                raise ValueError("a wait inside a group of equal times")
            so_far += kilometres[index - 1]
            later = so_far * seconds / total if last else so_far * (arrives[end] - leaves[start]) / way
            new_arrives[index] = new_leaves[index] = leaves[start] + round(later)
    return new_arrives, new_leaves


def few_times(arrives, leaves, wanted=FEW_TIMES):
    run = longest = 1
    for a, b in zip(leaves, arrives[1:]):
        run = run + 1 if a == b else 1
        longest = max(longest, run)
    return longest >= wanted


def spread_between(arrives, leaves, kilometres, too_short=0):
    """New arrivals and departures: calls that repeat the time of the one before get their share of the minutes up to the next stated time, by distance.
    Every stated time stays, the start and the end too, waits as well; nothing becomes earlier. Also gives back the fastest stretch between two stated
    times in km/h (ways up to too_short kilometres say nothing, times being rounded), and the kilometres after the last one, where nothing says how long they take."""
    stated = [index for index in range(len(arrives)) if index == 0 or arrives[index] > leaves[index - 1] or leaves[index] > arrives[index]]
    new_arrives, new_leaves, fastest = list(arrives), list(leaves), 0
    for start, end in zip(stated, stated[1:]):
        way, seconds, so_far = sum(kilometres[start:end]), arrives[end] - leaves[start], 0
        if not way:
            continue
        if way > too_short:
            fastest = max(fastest, way * 3600 / seconds if seconds else math.inf)
        for index in range(start + 1, end):
            so_far += kilometres[index - 1]
            new_arrives[index] = new_leaves[index] = leaves[start] + int(seconds * so_far / way)
    return new_arrives, new_leaves, fastest, sum(kilometres[stated[-1]:])


def spread_line(entry, arrives, leaves, kilometres):
    """A trip of a line named under "spread": the new times, or None if it does not concern it."""
    if entry.get("ends_stay"):
        return spread_between(arrives, leaves, kilometres)[:2] if few_times(arrives, leaves, entry.get("calls_alike", FEW_TIMES)) else None
    return spread(arrives, leaves, kilometres) if concerns(arrives, leaves) else None


def share_out(seconds, kilometres):
    """One stretch of a trip ("spread_to" in a repair): the seconds after its first call at which the calls between its ends are reached, by
    distance in straight lines, to the full minute. Both ends keep their times."""
    whole, so_far, times = sum(kilometres), 0, []
    for way in kilometres[:-1]:
        so_far += way
        times.append(60 * round(seconds * so_far / whole / 60))
    return times
