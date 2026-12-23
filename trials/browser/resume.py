# Does a browser go on by itself with a download that broke off? And does the page code with data.js.patch (trial "go-on-loading")?
#     python3 trials/browser/resume.py webkit|chromium FOLDER
# FOLDER holds the modules of the page without version marks in their names: old/ as published, new/ with the first version of that patch
# (23521009), weak/ with the present one (eb18897c). The server cuts a 15 MB file twice and answers like GitHub Pages: compressed with a weak ETag when the
# browser accepts gzip, and then no ranges; else as it is, with a strong ETag and ranges. With STRONG=1 it never compresses. Chromium runs as a normal window, with its cache on disk.
import gzip,http.server,threading,os,sys,hashlib,socket,struct,subprocess,tempfile,time,re
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"memory"));import webkit_memory as m
R=os.path.join(os.path.abspath(sys.argv[2]),"");N=15_000_000;DATA=os.urandom(N);PACKED=gzip.compress(DATA,1);SUM=hashlib.sha256(DATA).hexdigest();ETAG='"%s"'%SUM[:16]
end=threading.Event();seen={};lock=threading.Lock();sent={}
PAGE=b'''<!doctype html><title>t</title><script type="module">
const say=t=>fetch("/say?"+encodeURIComponent(t)),hash=async b=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",b))].map(x=>x.toString(16).padStart(2,"0")).join("");
const plain=async(file,cut)=>{for(let i=0;i<4;i++){const c=new AbortController();let n=0;try{const r=await fetch(file,{signal:c.signal}),p=[],d=r.body.getReader();let t;for(;;){clearTimeout(t);t=setTimeout(()=>c.abort(),2500);const{done,value}=await d.read();if(done)break;p.push(value);n+=value.length}clearTimeout(t);await say(file+" try "+i+" status "+r.status+" complete "+n+" right "+(await hash(await new Blob(p).arrayBuffer())==="SUMSUM"));return}catch(e){await say(file+" try "+i+" broke off for the page after "+n+": "+e.name)}await new Promise(r=>setTimeout(r,300))}};
const again=location.hash==="#again";
if(!again){for(const how of["fin","rst","stall"])await plain("/file/"+how+"-plain.bin");
for(const v of["old","new","weak"])for(const how of["fin","rst"]){try{const{download}=await import("/"+v+"/data.js"),r=await download("/file/"+how+"-"+v+".bin",{pauses:[300,300,300,300]});await say(v+" page code, "+how+": bytes "+r.buffer.byteLength+" right "+(await hash(r.buffer)==="SUMSUM"))}catch(e){await say(v+" page code, "+how+": FAILED "+e.message)}}
fetch("/file/reload.bin").then(async r=>{const d=r.body.getReader();try{for(;;)if((await d.read()).done)break}catch(e){}await say("reload.bin broke off, loading the page again");location.hash="again";location.reload()});}
else{await plain("/file/reload.bin");await say("END")}
</script>'''.replace(b"SUMSUM",SUM.encode())
class H(http.server.BaseHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def log_message(s,*a):pass
    def do_GET(s):
        q=s.path.split("?")[0]
        if q=="/say":
            import urllib.parse;x=urllib.parse.unquote(s.path[5:]);print("   page:",x,flush=True);s.out(b"ok","text/plain")
            if x=="END":end.set()
            return
        if q=="/":return s.out(PAGE,"text/html")
        if q.startswith("/file/"):return s.file(q[6:])
        p=R+q.strip("/")
        if not os.path.isfile(p):return s.out(b"",None,404)
        s.out(open(p,"rb").read(),"text/javascript")
    def out(s,b,t,c=200):
        s.send_response(c);s.send_header("Content-Length",str(len(b)));t and s.send_header("Content-Type",t);s.send_header("Cache-Control","no-store");s.end_headers();s.wfile.write(b)
    def file(s,name):
        with lock:n=seen[name]=seen.get(name,0)+1
        g=s.headers.get("Range");z='gzip' in s.headers.get('Accept-Encoding','') and not os.environ.get('STRONG');print(f"server: {name} request {n} Accept-Encoding={s.headers.get('Accept-Encoding')} Range={g} If-Range={'yes' if s.headers.get('If-Range') else None} If-None-Match={'yes' if s.headers.get('If-None-Match') else None}",flush=True)
        r=re.match(r"bytes=(\d+)-$",g or "");a=int(r[1]) if r and not z and s.headers.get("If-Range",ETAG)==ETAG else 0;D=PACKED if z else DATA;L=len(D)
        s.send_response(206 if a else 200);s.send_header("Content-Length",str(L-a));a and s.send_header("Content-Range",f"bytes {a}-{N-1}/{N}")
        for k,v in(("Content-Type","application/octet-stream"),("ETag","W/"+ETAG if z else ETAG),("Last-Modified","Wed, 23 Dec 2026 10:00:00 GMT"),("Accept-Ranges","bytes"),("Cache-Control","max-age=600")):s.send_header(k,v)
        if z:s.send_header("Content-Encoding","gzip")
        s.end_headers();stop=L if n>2 or n>1 and name in("reload.bin",) else a+(L-a)//2
        for i in range(a,stop,65536):s.wfile.write(D[i:min(stop,i+65536)]);time.sleep(.001)
        s.wfile.flush();sent[name]=sent.get(name,0)+stop-a
        if stop<L:
            time.sleep(.5)
            if name.startswith("stall"):time.sleep(5)
            if name.startswith("rst"):s.connection.setsockopt(socket.SOL_SOCKET,socket.SO_LINGER,struct.pack("ii",1,0));s.connection.close()
            else:
                try:s.connection.shutdown(2)
                except OSError:pass
            s.close_connection=True
class S(http.server.ThreadingHTTPServer):
    daemon_threads=True
    def handle_error(s,*a):pass
sv=S(("127.0.0.1",0),H);threading.Thread(target=sv.serve_forever,daemon=True).start();url=f"http://127.0.0.1:{sv.server_address[1]}/"
x=None
if sys.argv[1]=="chromium":b=subprocess.Popen(["node","-e","const{chromium}=require('playwright');chromium.launchPersistentContext(process.argv[2]).then(async c=>{await(await c.newPage()).goto(process.argv[1])})",url,tempfile.mkdtemp()])
else:
    home=tempfile.mkdtemp();r,w=os.pipe();x=subprocess.Popen(["Xvfb","-displayfd",str(w),"-screen","0","1000x1000x24"],pass_fds=[w],stderr=subprocess.DEVNULL);os.close(w);d=os.fdopen(r).readline().strip()
    env=dict(os.environ,DISPLAY=":"+d,GDK_BACKEND="x11",HOME=home,XDG_RUNTIME_DIR=home,LIBGL_ALWAYS_SOFTWARE="1",NO_AT_BRIDGE="1",WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS="1",no_proxy="127.0.0.1,localhost")
    for k in("XDG_DATA_HOME","XDG_CACHE_HOME","XDG_CONFIG_HOME"):env.pop(k,None)
    b=subprocess.Popen([next(q for q in m.MINIBROWSERS if os.path.exists(q)),url],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
print("ended" if end.wait(120) else "NOT ENDED");print("MB sent per file (one file is 15):",{k:round(v/1e6,1) for k,v in sent.items()})
for q in m.family(b.pid)[::-1]:
    try:os.kill(q,15)
    except OSError:pass
b.wait()
if x:x.terminate();x.wait()
