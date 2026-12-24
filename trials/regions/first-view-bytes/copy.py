import zlib,json,subprocess,os,sys
S=sys.argv[1]+'/';W=S+'e4/trial/';j=json.load(open(W+'regions.json'));a=b=0
for x in j['regions']:
    p=W+x['file'];raw=open(p,'rb').read();d=zlib.decompress(raw);open(S+'by/i','wb').write(d)
    subprocess.check_output([S+'by/split',S+'by/i',S+'by/o','0']);assert open(S+'by/o','rb').read()==d
    subprocess.check_output([S+'by/split',S+'by/i',S+'by/o','1']);z=zlib.compress(open(S+'by/o','rb').read(),9);a+=len(raw);b+=len(z);os.remove(p);open(p,'wb').write(z)
print('all 48 rebuilt byte for byte; weekday only:',a,'->',b)
