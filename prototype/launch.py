"""Makes the new page the page of the root address and moves the present one, complete, to classic/:
    python3 -I prototype/launch.py <published folder> <folder of pack_trial.py> <target folder> [--without-cities]
The published folder is only read. The target gets all its files as hard links, so nothing in the target may be changed in place.

What moves is only index.html. The scripts and data of the present page stay where they are, and classic/index.html uses them from there: nothing
lies there twice, a page that is open or in a browser's cache during the switch finds every file, and the way back is the old index.html alone
(launch.py --back <published folder> <target folder>). The new page lies in page/ with names of its own in the browser's storage: with the same
names each of the two would throw away what the other has kept. It takes over the places, lists and settings once.
trial/ leads to the root; its other files stay until the next publish, for those who have it open.

Every later update of the new page (prototype/update_page.sh does all of it):
    launch.py --update <published folder> <folder of pack_trial.py> <target folder>
    launch.py --return <published folder> <earlier published folder> <target folder>      the way back to an earlier state of the new page
With --without-old-trial the files of the trial before the launch go, all but trial/index.html.
Only page/ and index.html change, once classic/index.html (NOTE), and Germany's line in legal-notice.html when the German timetable is a new one (see MVV below). Scripts get names with the stamp, and the files of the version before stay for one more update, so that a page
that is open during the switch goes on with its own. Whether the page has "D-Ticket only" is read from its settings (TICKET_PAGE)."""
import hashlib, json, os, pathlib, re, shutil, sys

PAGE, CLASSIC, HOME = "page", "classic", "https://chris-eckinger.github.io/germany-travel-times/"
back, update, giveBack = "--back" in sys.argv, "--update" in sys.argv, "--return" in sys.argv
LIMIT = 930_000_000
# --without-cities: the new page has no additional set for Paris and Lyon yet.
CITIES = " City transport in Paris and Lyon is still on the previous version." if "--without-cities" in sys.argv else ""
paths = [pathlib.Path(one).resolve() for one in sys.argv[1:] if not one.startswith("--")]
published, target = paths[0], paths[-1]
if target.exists(): sys.exit("The target folder is there already")


def replaced(text, old, new, times=None):
    text, count = re.subn(old, new, text)
    if not count or (times and count != times): sys.exit(f"The page has changed: {old} found {count} times")
    return text


def write(name, text):
    path = target / name
    path.parent.mkdir(exist_ok=True); path.unlink(missing_ok=True); path.write_text(text)


shutil.copytree(published, target, copy_function=os.link)
if back:                                          # the page of classic/ at the root again; classic/ and page/ stay for the links to them
    text = (published / CLASSIC / "index.html").read_text()
    text = replaced(text, r'(href|src)="\.\./', r'\1="'); text = replaced(text, r'<meta name="robots" content="noindex">\n', "", 1)
    text = replaced(text, r' *<section><div class="note" id="classicNote">.*?</div></section>\n', "", 1); text = replaced(text, "<title>[^<]*</title>", "<title>Travel Times</title>", 1)
    write("index.html", text)
    sys.exit()

def finish(allowed, gone=()):
    """Nothing outside page/ but the files allowed may differ from the published folder: a page that is open finds every file as before."""
    names = {path.relative_to(folder) for folder in (published, target) for path in folder.rglob("*") if path.is_file()}
    changed = sorted(str(name) for name in names if name.parts[0] not in new and not ((published / name).exists() and (target / name).exists() and os.path.samefile(published / name, target / name)))
    changed = [name for name in changed if name not in gone]
    if not set(changed) <= allowed: sys.exit(f"Files of the published page would change or go: {[name for name in changed if name not in allowed][:10]}")
    sizes = {}
    for path in target.rglob("*"):
        if path.is_file(): sizes[path.relative_to(target).parts[0]] = sizes.get(path.relative_to(target).parts[0], 0) + path.stat().st_size
    total = sum(sizes.values())
    print(f"{total / 1e6:.1f} MB, of these " + ", ".join(f"{name}/ {sizes.get(name, 0) / 1e6:.1f}" for name in (PAGE, "trial", "data")))
    if total > LIMIT: sys.exit(f"More than {LIMIT / 1e6:.0f} MB")


# Safari, and every browser on iPhone and iPad, gets the previous version for now (put in with --front; every update keeps it until --with-webkit is given). Its maker's name alone does not decide: Chromium has userAgentData, Firefox its own styles.
# "#new=1" opens the new page all the same, for tests; it holds for the tab, because the page rewrites its address.
WEBKIT = """  var staysNew = /(^|[#&])new=1(&|$)/.test(location.hash);
  try { if (staysNew) sessionStorage.setItem("new-page", "1"); else staysNew = sessionStorage.getItem("new-page") === "1"; } catch (error) { /* no storage */ }
  var isWebKit = /^Apple/.test(navigator.vendor || "") && !("userAgentData" in navigator) && !(window.CSS && CSS.supports("-moz-appearance", "none"));
  if (isWebKit && !staysNew) { location.replace("classic/" + location.search + location.hash); return; }
"""
# Without that forwarding, a net for the same browsers (no one could try the page on a real iPhone, which has less memory): a mark in the tab while the page calculates. A page that is left,
# hidden or reloaded takes it away; if it is there at the start, the browser had ended the page, and this visitor goes on in the previous version, with the same view. "#new=1" is the way back.
NET = """  // Safari and iPhones: if the browser ended this page while it was calculating, the visitor goes on in the previous version (classic/), which leads back here with "#new=1".
  var MARK = "travel-times-v1-calculating", STOPPED = "travel-times-v1-stopped", tab = null;
  try { if (/^Apple/.test(navigator.vendor || "") && !("userAgentData" in navigator) && !(window.CSS && CSS.supports("-moz-appearance", "none"))) tab = sessionStorage; } catch (error) { /* no storage */ }
  if (tab) try {
    if (/(^#|&)new=1(?=&|$)/.test(location.hash)) {
      tab.removeItem(MARK); var rest = location.hash.replace(/(^#|&)new=1(?=&|$)/, "").replace(/^[#&]+/, "");
      history.replaceState(null, "", location.pathname + location.search + (rest ? "#" + rest : ""));
    }
    if (tab.getItem(MARK)) {
      tab.removeItem(MARK); tab.setItem(STOPPED, "1");
      try {
        var view = localStorage.getItem("travel-times-v1"), old = localStorage.getItem("germany-travel-times-v1");
        if (view && view !== old) { if (old && !localStorage.getItem("germany-travel-times-v1-before")) localStorage.setItem("germany-travel-times-v1-before", old); localStorage.setItem("germany-travel-times-v1", view); }
        if (tab.getItem("travel-times-v1-long-run")) tab.setItem("germany-travel-times-v1-long-run", "yes");
      } catch (error) { /* full: the previous version opens with what it has */ }
      location.replace("classic/" + location.search + location.hash); return;
    }
    tab.removeItem(STOPPED);
    var look = function () { try { if (!document.hidden && document.body && document.body.dataset.busy === "yes") tab.setItem(MARK, "1"); else tab.removeItem(MARK); } catch (error) { /* full */ } };
    document.addEventListener("readystatechange", function watch() { if (!document.body) return; document.removeEventListener("readystatechange", watch); new MutationObserver(look).observe(document.body, { attributes: true, attributeFilter: ["data-busy"] }); look(); });
    document.addEventListener("visibilitychange", look); addEventListener("pageshow", look); addEventListener("pagehide", function () { tab.removeItem(MARK); });
  } catch (error) { /* no storage */ }
"""
# What the previous version then says on top of its map.
NOTE = """    <div id="stoppedNote" class="note" style="background: rgba(252, 252, 251, 0.95); border-radius: 8px; padding: 6px 10px" hidden>The new version stopped on this device, so this is the previous one. <a href="../#new=1">Try the new one again</a>.</div>
    <script>
    (function () {
      try { if (!sessionStorage.getItem("travel-times-v1-stopped")) return; } catch (error) { return; }
      var note = document.getElementById("stoppedNote"); note.hidden = false;
      note.querySelector("a").addEventListener("click", function () { this.href = "../" + location.search + (location.hash ? location.hash + "&" : "#") + "new=1"; });
    })();
    </script>
"""
if "--front" in sys.argv:                         # launch.py --front <published folder> <target folder>: only this forwarding, put into the page that is live
    text = replaced((published / "index.html").read_text(), r"<script>\n(// [^\n]*\n)?\(function \(\) \{\n", lambda found: found[0] + WEBKIT, 1)
    new = set(); write("index.html", text); finish({"index.html"}); sys.exit()

new = {PAGE} if update or giveBack else {PAGE, CLASSIC}
if giveBack:                                      # the files of the later version stay, for those who have it open
    earlier = paths[1]
    for path in (earlier / PAGE).rglob("*"):
        if path.is_file():
            place = target / path.relative_to(earlier); place.parent.mkdir(parents=True, exist_ok=True); place.unlink(missing_ok=True); os.link(path, place)
    if not (earlier / PAGE / "files.json").exists(): (target / PAGE / "files.json").unlink(missing_ok=True)
    write("index.html", (earlier / "index.html").read_text()); finish({"index.html"}); sys.exit()

packed = paths[1]
if not update and ((published / CLASSIC).exists() or (published / PAGE).exists()): sys.exit("The published folder has the new page already")
if update and not ((published / CLASSIC).exists() and (published / PAGE).exists()): sys.exit("The published folder has no new page yet")
present = (published / "index.html").read_text()

# The present page under its second address.
if not update:
    text = replaced(present, r'(href|src)="(?=vendor/|icon-|style\.css|main\.js|legal-notice|privacy)', r'\1="../')
    text = replaced(text, "<title>[^<]*</title>", '<title>Travel Times: previous version</title>\n<meta name="robots" content="noindex">', 1)
    text = replaced(text, r'(<div id="panelBody">\n)', r'\1      <section><div class="note" id="classicNote">This is the previous version. <a href="../">Go to the new one</a>.</div></section>\n', 1)
    write(CLASSIC + "/index.html", text)
    # Results kept in the browser belong to the page, not to its address: the same store from both.
    write("storage.js", replaced((published / "storage.js").read_text(), r'new URL\("results/" \+ version \+ "/", location\.href\)', 'new URL("results/" + version + "/", import.meta.url)', 1))

# The new page: its files in page/, every reference with a stamp of the contents, as package_site.py does it.
kept = published / PAGE / "files.json"             # the files of the version before; what is older goes
if update and kept.exists():
    before = set(json.loads(kept.read_text()))
    for one in sys.argv:                           # --keep-also=<files.json of an earlier version>: two updates soon after each other
        if one.startswith("--keep-also="): before |= set(json.loads(pathlib.Path(one.split("=", 1)[1]).read_text())) - {"files.json"}
    for path in list((target / PAGE).rglob("*")):
        if path.is_file() and str(path.relative_to(target / PAGE)) not in before: path.unlink()
files = []
for path in packed.rglob("*"):
    name = path.relative_to(packed)
    if not path.is_file() or str(name) == "index.html" or (len(name.parts) == 1 and path.suffix == ".js"): continue
    place = target / PAGE / name; place.parent.mkdir(parents=True, exist_ok=True); place.unlink(missing_ok=True); os.link(path, place); files.append(str(name))
scripts = {path.name: path.read_text().replace("travel-times-trial-", "travel-times-") for path in sorted(packed.glob("*.js"))}
# --guard=<web/startguard.js>: the net for browsers that end the page, with a careful second start. It must be the first script and stand in the page itself; the packed copy has the storage names of a trial page.
guard = next((pathlib.Path(one.split("=", 1)[1]).read_text() for one in sys.argv if one.startswith("--guard=")), "")
if "startguard.js" in scripts and not guard: sys.exit("The page starts with web/startguard.js: --guard is missing")
if guard and ("</script" in guard or "travel-times-trial-" in guard or "germany-travel-times-v1" not in guard): sys.exit("web/startguard.js has changed")
scripts.pop("startguard.js", None)
design = packed / "newdesign.css"                    # the second style sheet, that of the page in four lines
style, front = (packed / "style.css").read_text() + (design.read_text() if design.exists() else ""), (packed / "index.html").read_text()
if "germany-travel-times-v1" in "".join(scripts.values()): sys.exit("The new page uses the storage of the present one")
# Every German timetable after this one holds lines from other files, first the MVV's own, whose licence (CC BY) asks for the credit: no update without it.
WITHOUT_MVV, MVV = "1780ae8d1e00411e57e6db39812dbaf23004f5d4981b5ac147f1b5b93a0e0933", "Münchner Verkehrs- und Tarifverbund GmbH (MVV)"
isNewGermany = update and json.loads((packed / "manifest.json").read_text())["stations"]["identifier"] != WITHOUT_MVV
if isNewGermany:                                   # Germany's credits come from web/ here, where they are changed together with the timetable
    line = r"export const GERMAN_CREDITS = [^\n]*"
    ours = re.search(line, (pathlib.Path(__file__).resolve().parent.parent / "web/mapview.js").read_text())
    if not ours or MVV not in ours[0]: sys.exit("web/mapview.js does not credit the MVV")
    scripts["mapview.js"] = replaced(scripts["mapview.js"], line, lambda found: ours[0], 1)
stamp = hashlib.sha256("".join([*scripts.values(), guard, style, front, pathlib.Path(__file__).read_text()]).encode()).hexdigest()[:10]
own = f"-{stamp}" if update else ""                # main.js keeps its name: an open page looks for it in index.html to see whether the site has changed
for name, text in scripts.items():
    text = re.sub(r'((?:from\s+|import\(\s*|import\s+)"\./[A-Za-z0-9_-]+)\.js"', rf'\1{own}.js?v={stamp}"', text)
    text = re.sub(r'(new URL\("(?:\./)?[A-Za-z0-9_-]+)\.js"', rf'\1{own}.js?v={stamp}"', text)
    name = name if name == "main.js" else name.replace(".js", own + ".js"); write(f"{PAGE}/{name}", text); files.append(name)
if update: write(f"{PAGE}/files.json", json.dumps(sorted([*files, "files.json"])))

allowed = {"index.html"}
if update and 'id="stoppedNote"' not in (published / CLASSIC / "index.html").read_text():
    write(CLASSIC + "/index.html", replaced((published / CLASSIC / "index.html").read_text(), r'( *<div id="finderNote"[^\n]*\n)', lambda found: found[1] + NOTE, 1)); allowed.add(CLASSIC + "/index.html")
notice = next((one.split("=", 1)[1] for one in sys.argv if one.startswith("--legal-notice=")), "")
if update and notice:                              # this text instead of the published one; the mark of its style sheet stays
    mark = re.search(r'"notice\.css\?v=[0-9a-f]+"', (published / "legal-notice.html").read_text())
    if not mark: sys.exit("The legal notice has changed: notice.css")
    write("legal-notice.html", replaced(pathlib.Path(notice).read_text(), r'"notice\.css"', mark[0], 1)); allowed.add("legal-notice.html")
if isNewGermany:
    line = r"<li><b>Germany</b>[^\n]*"
    ours = re.search(line, (pathlib.Path(__file__).resolve().parent.parent / "web/legal-notice.html").read_text())
    if not ours or MVV not in ours[0]: sys.exit("web/legal-notice.html does not credit the MVV")
    write("legal-notice.html", replaced((target / "legal-notice.html").read_text(), line, lambda found: ours[0], 1)); allowed.add("legal-notice.html")
    print("new German timetable, the MVV is credited on the map and in the legal notice")

# The notice names the sources of the new page, from page/countries.json: classic/ has fewer countries, and their sources are all among these. Licence texts lie beside that file.
if update:
    text = (target / "legal-notice.html").read_text()
    if f'fetch("{PAGE}/countries.json")' not in text:
        text = replaced(text, r'fetch\("countries\.json"\)', f'fetch("{PAGE}/countries.json")', 1); text = replaced(text, r'href="countries\.json"', f'href="{PAGE}/countries.json"', 2)
        text = replaced(text, r"linkTo\(licenceAddress, licence\)", "linkTo(new URL(licenceAddress, answer.url), licence)", 1); write("legal-notice.html", text); allowed.add("legal-notice.html")
    known = json.loads((target / PAGE / "countries.json").read_text())["countries"]
    lost = [name for name in json.loads((published / "countries.json").read_text())["countries"] if name not in known]
    if lost: sys.exit(f"classic/ has countries whose sources the notice would not name: {lost}")
    for country in known.values():
        for source in (country["timetable"], country["residents_source"]):
            if ":" not in source["licence_url"] and not (target / PAGE / source["licence_url"]).exists(): sys.exit(f"A licence is missing: {source['licence_url']}")

ticketPage = re.search(r'TICKET_PAGE = "([^"]*)"', scripts["settings.js"])
if not ticketPage: sys.exit("The page has changed: TICKET_PAGE")
isMissing = bool(ticketPage[1])                    # "D-Ticket only" is still on the previous version alone
GO_ON = """  // A view with "D-Ticket only" opens on the previous version of the page, which has it.
  function goOn() { if (/(^|[#&])ticket=deutschlandticket(&|$)/.test(location.hash)) location.replace("classic/" + location.search + location.hash); }
  goOn(); addEventListener("hashchange", goOn);
"""
waitsForWebKit = "isWebKit = " in present and "--with-webkit" not in sys.argv
START = (f"<script>\n{guard.rstrip()}\n</script>\n" if guard and not waitsForWebKit else "") + """<script>
(function () {
""" + (WEBKIT if waitsForWebKit else "" if guard else NET) + (GO_ON if isMissing else "") + """  // The places, lists and settings kept by the previous version are taken over once; its own copy stays.
  try { if (!localStorage.getItem("travel-times-v1") && localStorage.getItem("germany-travel-times-v1")) localStorage.setItem("travel-times-v1", localStorage.getItem("germany-travel-times-v1")); } catch (error) { /* no storage */ }
})();
</script>
"""
front = replaced(front, r'(href|src)="\.\./', r'\1="'); front = replaced(front, r'"(style\.css|newdesign\.css|main\.js)"', rf'"{PAGE}/\1?v={stamp}"', 2 + design.exists())
# --head=<folder>: title, description and link picture from its index.html, with the picture beside it; else those of the published page stay.
head = next((pathlib.Path(one.split("=", 1)[1]) for one in sys.argv if one.startswith("--head=")), None); told = (head / "index.html").read_text() if head else present
about, title = "".join(re.findall(r'<meta (?:name="description"|property="og:|name="twitter:)[^\n]*\n', told)), re.search(r"<title>[^<]*</title>", told)[0]
if head:
    picture = re.search(r'property="og:image" content="[^"]*/(preview-\d+\.(?:png|jpg))"', about)
    if not picture: sys.exit("The page has changed: og:image")
    if not (target / picture[1]).exists(): shutil.copyfile(head / picture[1], target / picture[1]); allowed.add(picture[1])
    elif (target / picture[1]).read_bytes() != (head / picture[1]).read_bytes(): sys.exit(f"{picture[1]} is there already with another picture: give it a new name")
front = replaced(front, r'<title>[^<]*</title>\n<meta name="robots" content="noindex">\n', lambda found: title + "\n" + about + START, 1)
if isMissing: front = replaced(front, r'<div class="note" id="trialNote">.*?</div>', '<div class="note" id="classicNote">“D-Ticket only” isn’t here yet. Use it on the <a href="classic/">previous version</a>.' + CITIES + "</div>", 1)
else: front = replaced(front, r' *<section><div class="note" id="trialNote">.*?</div></section>\n', "", 1)
# Whoever had chosen "D-Ticket only" is told on top of the map, also while a phone's panel is closed; the general sentence in the panel then goes.
if isMissing:
    note = re.search(r' *<div id="ticketNote".*?</div>\n', front)
    if not note: sys.exit("The page has changed: ticketNote")
    front = replaced(front.replace(note[0], ""), r'( *<div id="finderNote"[^\n]*\n)', lambda found: found[1] + "    " + note[0].strip() + "\n", 1)
    front = replaced(front, "</head>", """<style>
#ticketNote:not([hidden]) { background: rgba(252, 252, 251, 0.95); border-radius: 8px; }
@media (max-width: 700px) { #ticketNote { padding: 6px 10px; box-shadow: 0 1px 6px rgba(0, 0, 0, 0.18); } }
body:has(#ticketNote:not([hidden])) #classicNote { display: none; }
</style>
</head>""", 1)
write("index.html", front); print("stamp", stamp, "without" if isMissing else "with", "D-Ticket only")
gone = set()
if update and "--without-old-trial" in sys.argv:   # the files of the trial before the launch; trial/index.html goes on leading to the root
    if "location.replace(\"../\"" not in (target / "trial/index.html").read_text(): sys.exit("trial/index.html does not lead to the root")
    gone = {str(path.relative_to(target)) for path in (target / "trial").rglob("*") if path.is_file() and path != target / "trial/index.html"}
    for path in [target / name for name in gone]: path.unlink()
    for path in sorted((target / "trial").rglob("*"), reverse=True):
        if path.is_dir(): path.rmdir()
    print(f"{len(gone)} files of the old trial left out")
if update: finish(allowed, gone); sys.exit()

write("trial/index.html", f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>Travel Times</title>
<script>location.replace("../" + location.search + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=../"></noscript>
</head>
<body><p><a href="../">The trial is over: to the page</a></p></body>
</html>
""")
finish({"index.html", "storage.js", "trial/index.html"})
