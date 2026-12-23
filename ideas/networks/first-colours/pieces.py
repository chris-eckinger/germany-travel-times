import json,sys
a,b=[json.load(open(x)) for x in sys.argv[1:3]];c=set(a)&set(b);print('  pieces in both',len(c),'values',sum(a[k][1] for k in c),'different',sum(a[k]!=b[k] for k in c),'| only one',len(set(a)^set(b)))
