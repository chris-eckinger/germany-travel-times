# A list of places that are not all neighbours

**Tried and put aside: the page is to show the map, no shortlist and no single best place.** Kept in case that ever changes, or for a list outside the page.

From web search ("result diversification": ten hits should not say the same thing) and from mountaineering (a summit counts only if nothing higher is near). Question: with two addresses, which places are good for both?

Tried with 39 pairs of German cities 40 to 230 km apart, 245,000 stops, weekday, score = longer journey plus a quarter of the shorter one. Five places each, middle of the 39 pairs:

| Rule | Two nearest on the list are apart by | Good places (within 15% of the best) near a listed one | Score behind the best |
|---|---|---|---|
| plain best five | 1.5 min | 92% | 4% |
| none within 2 km of a better one | 10 min | 100% | 9% |
| **none within 5 km** | 17 min | 100% | 12% |
| none within 10 km | 23 min | 100% | 12% |
| none within 15 minutes of travel | 16 min | 100% | 10% |

The plain list is five names for one place. The simple rule "5 km" does as well as measuring the travel time between the places, and needs no calculation.

![Hannover and Hamburg](../trials/spread-out-list/between.png)

What could still be of use on a map without a list: the same rule picks which place names to write on the good area, so that the names are spread out.

**Limits.** Stops, not tiles; the score is one of many. No rents, no people asked.

**Read (abstracts):** "DisC diversity: result diversification based on dissimilarity and coverage", https://doi.org/10.14778/2428536.2428538; "Topographic prominence as a method for cluster identification in single-molecule localisation data", https://doi.org/10.1002/jbio.201400127; "Diversified Spatial Keyword Search On Road Networks", https://doi.org/10.5441/002/edbt.2014.34. Programs: `trials/spread-out-list/`, input from `trials/one-line-missing/prepare.py`.
