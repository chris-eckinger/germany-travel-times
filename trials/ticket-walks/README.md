# D-Ticket: the further walks of tiles abroad, for the map by regions

`map-by-regions.patch` belongs to branch `claude/always-on-tiles` and applies there on 2b5a44c and on 0eefa60: `git apply --3way trials/ticket-walks/map-by-regions.patch`. This folder can go once it is in.

With the ticket, today's page adds walks to the nearest stations of the ticket, however far, to tiles abroad. The files of the map by regions lacked them. Without them, from Aachen on a Friday, about 109,000 of 4.14 million large tiles abroad show another time or no connection; Germany's tiles do not change.

The patch writes these walks into files of their own (4.5 MB for 19 countries, 33 of 557 map regions). They are loaded only with the ticket. The files of the timetables cut into regions do not change.

Checked with `checks/site/region_map_ticket_check.js` against the search over the whole timetable, tiles of the finest size, 24 hours, both directions, single place and long list: Aachen and Maastricht (Friday, 253,820 tiles), Kehl, Zittau and Padborg (Saturday, 192,824 tiles): no difference. So too on a weekday from tile 891e3299a4bffff to the 79,045 tiles around tile 881e36bb65fffff in Czechia, whose hours 6 to 11 are 308, 350, 364, 343, 343 and 349 minutes, as on today's page. Without the new files the same check finds 4.7 million different values from Aachen. All connections: the same before and after switching.

Not tested: phones, other browsers than Chromium, the memory it takes, the page's own ticket switch.
