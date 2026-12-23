import sys;sys.argv=['eofeu.py']
exec(open('eofeu.py').read())
# 16 landmarks that reach most of the network, each as far as possible from the others
idx=np.where(good)[0];xy=X[lc];pick=[int(np.argmin(np.linalg.norm(xy-xy.mean(0),axis=1)))]
while len(pick)<16:
    d=np.min(np.linalg.norm(xy[:,None]-xy[pick][None],axis=2),1);pick.append(int(d.argmax()))
np.savetxt('offs/land',land[good][pick],fmt='%d');np.save('offs/pick.npy',np.array(pick));print(land[good][pick])
u=np.fromfile('off_tile.bin','<i4');u=np.unique(u[u>=0]);np.savetxt('offs/tiles',u,fmt='%d');np.save('offs/order.npy',u);print(len(u))
