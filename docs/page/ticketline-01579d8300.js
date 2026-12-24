// ON TRIAL (ticket): "Where is the D-Ticket enough?", one line for the chosen spot. Idea: ideas/earth-weather.md, 14.
// Abroad the switch "D-Ticket only" counts all public transport, so the line only speaks of Germany, and says so when one end lies elsewhere.
import { minutesText } from "./combine-01579d8300.js?v=01579d8300";
import { settings } from "./settings-01579d8300.js?v=01579d8300";

// withAll, withTicket: the mean minutes over the hours that count. isTicketShown: the map shows "D-Ticket only". isAllInGermany: both ends lie there.
export function ticketText(withAll, withTicket, isTicketShown, isAllInGermany) {
  if (withAll !== withAll) return ""; if (withTicket !== withTicket) return "Some hours without a trip with the D-Ticket";
  const longer = Math.round(withTicket) - Math.round(withAll), isEqual = longer <= (withAll < settings.shortAverage ? settings.equalMinutesWhenShort : settings.equalMinutes);
  if (isTicketShown) return "With all trains" + (isAllInGermany ? "" : " in Germany") + (longer < 1 ? " no quicker" : " " + minutesText(longer) + " quicker");
  return isEqual ? (isAllInGermany ? "The D-Ticket is enough" : "Within Germany the D-Ticket is enough") + (longer < 1 ? "" : ": " + minutesText(longer) + " longer") : "With the D-Ticket only" + (isAllInGermany ? "" : " in Germany") + ": " + minutesText(longer) + " longer";
}
