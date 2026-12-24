"""The through trains and through coaches the printed Czech timetable names, as pairs of train numbers with the kinds of day.

python3 -I czech_list.py <folder with the line timetables as text (pdftotext -raw)> > czechia-one-train.txt

Source: line timetables of Správa železnic for 2027, https://www.cd.cz/jizdni-rad/tratove-jizdni-rady/ (one PDF per line). Below its table each line names them behind a train
sign, for example "8007 / 2149 Strakonice - Borovany v (working days)". Only numbers and days are kept: w Monday to Thursday, f Friday, s Saturday, u Sunday. The days are signs of
the timetable's own font. Limits by date are not kept; the trains of our days in January were looked through by hand.
"""
import collections, glob, re, sys
TRAIN, WORKING, SUNDAY = "\uf066", "\uf057", "\uf058"; SINGLE = {chr(0xf040 + day): kind for day, kind in enumerate("wwwwfsu")}
found = collections.defaultdict(set)
for path in glob.glob(sys.argv[1] + "/*.txt"):
    for entry in re.finditer(r"(\d{3,5}(?: */ *\d{3,5})+) *" + TRAIN + r"(.*?)(?=\uf02b|" + TRAIN + r"|\n[^\n]*\d{3,5} */ *\d{3,5}|\n\s*\n|\Z)", open(path, encoding="utf-8").read(), re.S):
        text, days = re.split("kromě|nejede", entry[2])[0], set()
        for first, last in re.findall("([\uf040-\uf046]) *– *([\uf040-\uf046])", text): days |= {SINGLE[chr(sign)] for sign in range(ord(first), ord(last) + 1)}
        for sign in text: days |= set("wf") if sign == WORKING else {"u"} if sign == SUNDAY else {SINGLE[sign]} if sign in SINGLE else set()
        numbers = [int(number) for number in re.findall(r"\d+", entry[1])]
        for pair in zip(numbers, numbers[1:]): found[pair] |= days or set("wfsu")
for (first, second), days in sorted(found.items()): print(first, second, "".join(kind for kind in "wfsu" if kind in days))
