"""Which hops of a trip abroad the Deutschlandticket covers (or that are free for everyone), per hop.

A trip that crosses a border is covered hop by hop, so that it counts up to the last covered station.
  - A trip that is long-distance by the German rule (ticket_coverage.py) or by its country's rule: no hop.
  - Both stations in Germany: covered.
  - Everything else: the rule of the country, one function below, named in countries.json.
Sources and doubts of each rule: TECHNICAL-NOTES.md, "Neighbouring countries".
"""
import re

from ticket_coverage import LONG_DISTANCE_CATEGORIES, LONG_DISTANCE_OPERATORS

RAIL = 2
# What the neighbours' files call long-distance trains, beyond the names of the German file. Checked with the list of covered lines of
# every country (checks/countries_ticket_lines.py): read it for each new one.
LONG_DISTANCE_ABROAD = ("NS International", "GoVolta", "Snälltåget AB", "RegioJet", "RegioJet a.s.", "Leo Express", "Leo Express s.r.o.", "Leo Express Bohemia s.r.o.", "Eurostar", "Trenitalia", "RENFE OPERADORA")
SNCF_LONG_DISTANCE = re.compile("^[0-9]{3}[A-Z]$")      # the French file names TGV, ICE and Intercités by the code of their route ("651A"), regional trains "C52" or "K80"
CATEGORIES_ABROAD = ("NIGHTJET", "EST", "EIC", "EIP", "TLK", "LE", "LEO", "SC", "EX")
REGIONAL_ABROAD = ("Koleje Dolnośląskie",)      # its lines are D10, D60 ...; "D" alone is an old long-distance category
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


def trains_from_germany_as_far_as(*names):
    """Regional trains that come from Germany or go there, on hops between stations in Germany or with one of these names (small letters)."""
    def rule(trip, departure, arrival):
        named = [station["country"] == "germany" or station["name"].lower().startswith(names) for station in (departure, arrival)]
        return trip["route_type"] == RAIL and trip["touches_germany"] and all(named)
    return rule


def nowhere(trip, departure, arrival):
    """Countries the tariff conditions name no section in (Belgium), and all that do not border on Germany."""
    return False


# Basel, and the line Erzingen - Schaffhausen - Thayngen with the branch to Jestetten and Lottstetten (both ends of every hop must be one of these or in Germany)
SWITZERLAND_COVERED = ("basel sbb", "basel bad", "riehen", "trasadingen", "wilchingen", "neunkirch", "beringen", "neuhausen", "schaffhausen", "herblingen", "thayngen")


def switzerland(trip, departure, arrival):
    """Regional trains that touch Germany, on the named sections only."""
    named = [station["country"] == "germany" or station["name"].lower().startswith(SWITZERLAND_COVERED) for station in (departure, arrival)]
    return trip["route_type"] == RAIL and trip["touches_germany"] and all(named)


RULES = {"luxembourg": luxembourg, "netherlands": netherlands, "denmark": denmark, "belgium": nowhere,
         "czechia": trains_from_germany_as_far_as("hrádek nad nisou", "varnsdorf", "vejprty"), "switzerland": switzerland, "nowhere": nowhere,
         "france": trains_from_germany_as_far_as("wissembourg", "lauterbourg"),
         "poland": trains_from_germany_as_far_as("świnoujście", "zgorzelec", "krzewina zgorzelecka")}


def is_long_distance(trip):
    category = "".join(letter for letter in trip["line"].split(" ")[0] if letter.isalpha()).upper()
    if trip["operator"] in LONG_DISTANCE_OPERATORS or trip["operator"] in LONG_DISTANCE_ABROAD:
        return True
    if trip["route_type"] == RAIL and trip["operator"].startswith("SNCF") and SNCF_LONG_DISTANCE.match(trip["line"]):
        return True
    if trip["operator"] in REGIONAL_ABROAD:
        return False
    return trip["route_type"] == RAIL and (category in LONG_DISTANCE_CATEGORIES or category in CATEGORIES_ABROAD)


def covered_hop(rule, trip, departure, arrival):
    """trip: dict with line, operator, route_type, touches_germany; departure, arrival: dicts with name and country ('germany', a neighbour or '')."""
    inside_luxembourg = departure["country"] == arrival["country"] == "luxembourg"
    if is_long_distance(trip) and not (rule == "luxembourg" and trip["line"] == "IC" and inside_luxembourg):
        return False
    if departure["country"] == arrival["country"] == "germany":
        return True
    return RULES[rule](trip, departure, arrival)


def covered_where_it_runs(own_rule, rule_of, trip, departure, arrival):
    """A feed also holds trips in other countries (a Belgian train in Luxembourg): the rule of the country where a hop lies counts,
    beside the feed's own. rule_of: country -> rule for the countries whose outline is known."""
    rules = [own_rule] + [rule_of[country] for country in sorted({departure["country"], arrival["country"]}) if country in rule_of and rule_of[country] != own_rule]
    return any(covered_hop(rule, trip, departure, arrival) for rule in rules)
