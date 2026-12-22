"""Which hops of a trip abroad the Deutschlandticket covers (or that are free for everyone), per hop.

A trip that crosses a border is covered hop by hop, so that it counts up to the last covered station.
  - A trip that is long-distance by the German rule (ticket_coverage.py) or by its country's rule: no hop.
  - Both stations in Germany: covered.
  - Everything else: the rule of the country, one function below, named in countries.json.
Sources and doubts of each rule: TECHNICAL-NOTES.md, "Neighbouring countries".
"""
from ticket_coverage import LONG_DISTANCE_CATEGORIES, LONG_DISTANCE_OPERATORS

RAIL = 2
# Stations beyond the Luxembourg border that count as part of the country's free network
LUXEMBOURG_FREE_ABROAD = ("audun-le-tiche", "athus", "volmerange")


def luxembourg(trip, departure, arrival):
    """Second class is free inside the country; trains between the border point and Luxembourg too, buses only from stop to stop inside."""
    inside = [station["country"] == "luxembourg" or station["name"].lower().startswith(LUXEMBOURG_FREE_ABROAD) for station in (departure, arrival)]
    if all(inside):
        return True
    return trip["route_type"] == RAIL and {departure["country"], arrival["country"]} == {"germany", "luxembourg"}


# The Dutch stations up to which the tariff conditions count regional trains from Germany, and those on the way there
NETHERLANDS_COVERED = ("venlo", "arnhem centraal", "zevenaar", "hengelo", "enschede", "glanerbrug", "oldenzaal")


def netherlands(trip, departure, arrival):
    """Regional trains that come from Germany or go there, as far as the named stations. Trips that stay in the Netherlands do not count."""
    named = [station["country"] == "germany" or station["name"].lower().startswith(NETHERLANDS_COVERED) for station in (departure, arrival)]
    return trip["route_type"] == RAIL and trip["touches_germany"] and all(named)


def denmark(trip, departure, arrival):
    """Regional trains that come from Germany or go there, as far as Tønder."""
    named = [station["country"] == "germany" or station["name"].lower().startswith("tønder") for station in (departure, arrival)]
    return trip["route_type"] == RAIL and trip["touches_germany"] and all(named)


# The two French border stations up to which the ticket counts on the regional trains of the Palatinate
FRANCE_COVERED = ("wissembourg", "lauterbourg")


def france(trip, departure, arrival):
    """Regional trains that come from Germany or go there, as far as Wissembourg and Lauterbourg."""
    named = [station["country"] == "germany" or station["name"].lower().startswith(FRANCE_COVERED) for station in (departure, arrival)]
    return trip["route_type"] == RAIL and trip["touches_germany"] and all(named)


RULES = {"luxembourg": luxembourg, "netherlands": netherlands, "denmark": denmark, "france": france}


def is_long_distance(trip):
    category = "".join(letter for letter in trip["line"].split(" ")[0] if letter.isalpha())
    if trip["operator"] in LONG_DISTANCE_OPERATORS:
        return True
    return trip["route_type"] == RAIL and category in LONG_DISTANCE_CATEGORIES


def covered_hop(rule, trip, departure, arrival):
    """trip: dict with line, operator, route_type, touches_germany; departure, arrival: dicts with name and country ('germany', a neighbour or '')."""
    if is_long_distance(trip) and not (rule == "luxembourg" and trip["line"] == "IC" and departure["country"] == arrival["country"] == "luxembourg"):
        return False
    if departure["country"] == arrival["country"] == "germany":
        return True
    return RULES[rule](trip, departure, arrival)
