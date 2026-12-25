"""Packs only the page of a trial anew, from web/ and by the rules of pack_trial.py; its data and folder names stay as they are:
    python3 prototype/repack_page.py <repository> <packed trial folder, such as docs/trial>
A file of data that is new (index.json names it) has to be put there separately."""
import sys,re,json,hashlib,pathlib,shutil
repo,target=map(pathlib.Path,sys.argv[1:3]); web=repo/'web'; src=(repo/'prototype/pack_trial.py').read_text()
folder=next(p.name for p in target.iterdir() if p.name.startswith('regions-') and p.is_dir()); index=json.loads((target/folder/'index.json').read_text())
index={k:(v.replace('../tiles/','') if isinstance(v,str) else v) for k,v in index.items()}
old=(target/'settings.js').read_text(); oldpage=(target/'index.html').read_text()
ticketPage=(re.search(r'TICKET_PAGE = "([^"]*)"',old) or ['',''])[1]; hasTicket='key: "deutschlandticket"' in old; otherDays='key: "sunday"' in old
MISSING=re.search(r'<b>Trial\.</b> (.*?)</div></section>',oldpage)[1]
a=src.index('changes = {'); b=src.index('used, open_ ='); exec(src[a:b])
a=b; b=src.index('page = (web / "index.html")'); exec(src[a:b])
a=b; b=src.index('for name in ("manifest.json"'); here=repo/'prototype'; exec(src[a:b])
keep=used|{'index.html'}; gone=[p.name for p in target.glob('*.js') if p.name not in keep]
for n in gone: (target/n).unlink()
asked={n for s in target.glob("*.js") for n in re.findall(r'downloadJson\("([\w-]+\.json)"\)',s.read_text())}; print('lacking',[n for n in asked if not (target/n).exists()],'gone',gone,'modules',len(used))
