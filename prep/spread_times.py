"""Trips whose file has a time only every few stops and repeats it at all the stops between. Used by repair_stops.py and repair_built.py
for the lines named under "spread" in countries/<country>-repairs.json: [{"line", "operator", "why"}].

A trip of such a line is changed if more than half of its rides (at least three) take no time. Every first call with a new time keeps it;
the calls after it get their share of the minutes up to the next one, by distance in straight lines. After the last new time the bus goes on
at its average speed until there, so it arrives later than the file says.
"""


def concerns(arrives, leaves):
    still = sum(b == a for a, b in zip(leaves, arrives[1:]))
    return len(arrives) > 3 and still > (len(arrives) - 1) / 2


def spread(arrives, leaves, kilometres):
    """Lists of seconds per call and kilometres per ride; gives back the new arrivals and departures."""
    fixed = [0] + [index for index in range(1, len(arrives)) if arrives[index] > leaves[index - 1]]
    new_arrives, new_leaves = list(arrives), list(leaves)
    total, seconds = sum(kilometres[:fixed[-1]]), arrives[fixed[-1]] - leaves[0]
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
