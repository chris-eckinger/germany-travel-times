"""Trial "follow": python3 -I names_follow.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
With a long list the card first shows the average alone and names the nearest and farthest places some seconds later. Until then it looks finished.
Like a detector that reads the fine detail only where its coarse picture has seen something, the page now says that the detail is on its way."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "follow", label: "Names on their way", options: [{ key: "off", label: "Off" }, { key: "on", label: "Say that they follow" }], default: "off", look: "Long list, tap a tile: do you wait for the names, or do you think the card is finished?" },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [('if (counted.length > 1) lines.push("weighted mean over " + counted.length + " places"); return lines; }',
  '''if (counted.length > 1) lines.push("weighted mean over " + counted.length + " places");
    if (detailed && many && trialChoice("follow") === "on" && counted.length === wantedJobs().length) lines.push("<span class=\\"quietText\\">Nearest and farthest places: calculating\\u2026</span>");
    return lines; }''')]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
