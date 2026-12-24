"""put.py E1 TARGET [early folder]: the packed trial page of the branch with this branch's modules in it."""
import re,sys,shutil,pathlib,os,subprocess
e1,t=map(pathlib.Path,sys.argv[1:3]);shutil.rmtree(t,ignore_errors=True);t.mkdir(parents=True);subprocess.run(['cp','-al',str(e1/'docs/trial'),str(t/'trial')],check=True);subprocess.run(['cp','-al',str(e1/'docs/vendor'),str(t/'vendor')],check=True)
sys.path.insert(0,str(e1/'prototype'));old=(e1/'docs/trial/regionmap.js').read_text();folder=re.search(r'folder = "(regions-[^"]*)"',old)[0];first=re.search(r'const FIRST_FILES = \{[^}]*\};',old)[0]
sub={'settings.js':[(r'"germany-travel-times-(results-|data-)?v1"',lambda m:'"travel-times-trial-'+(m[1] or '')+'v1"')],'keptsearches.js':[('"travel-times-kept-searches"','"travel-times-trial-kept-searches"')],'main.js':[('"germany-travel-times-v1-trials"','"travel-times-trial-v1-trials"')],'regionmap.js':[(r'folder = "regions/"',folder),(r'const FIRST_FILES = \{[^}]*\};',first)],'tileworker.js':[('"vendor/','"../vendor/'),(r'"tiles\.wasm"',re.search(r'"tiles-[0-9a-f]+\.wasm"',(e1/'docs/trial/tileworker.js').read_text() if re.search(r'"tiles-[0-9a-f]+\.wasm"',(e1/'docs/trial/tileworker.js').read_text()) else (e1/'docs/trial/settings.js').read_text()+old)[0])]}
for f in sorted((e1/'web').glob('*.js')):
    if not (e1/'docs/trial'/f.name).exists() and f.name!='early.js':continue
    x=f.read_text()
    for a,b in sub.get(f.name,[]):
        x,n=re.subn(a,b if callable(b) else (lambda m,b=b:b),x);assert n or 'tiles' in a,(f.name,a)
    x=x.replace('"tiles.wasm"','"'+next((e1/'docs/trial').glob('tiles-*.wasm')).name+'"')
    q=t/'trial'/f.name;q.unlink(missing_ok=True);q.write_text(x)
    if (e1/'docs/trial'/f.name).exists():
        d=sum(a!=b for a,b in zip(x.splitlines(),(e1/'docs/trial'/f.name).read_text().splitlines()));
        if d:print(f.name,'lines other than the published trial',d)
if len(sys.argv)>3:
    subprocess.run(['cp',sys.argv[3]+'/early.json',str(t/'trial')],check=True);subprocess.run(f'cp {sys.argv[3]}/data/* {t}/trial/data/',shell=True,check=True)
