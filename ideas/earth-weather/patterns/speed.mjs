// time to turn the patterns into minutes and colour steps for 1,619,098 tiles, one place or a list, in one thread
import fs from "node:fs";
const n=77891,r=32,N=1619098,cell=new Int32Array(fs.readFileSync("eof/cell7.bin").buffer.slice(0)).slice(0,N);
const V=new Int8Array(n*r).map(()=>Math.random()*200-100),U=new Float32Array(n*r).map(()=>Math.random()-.5),mean=new Float32Array(n).fill(60),off=new Int8Array(N),X=new Float32Array(n*2).map(()=>Math.random()*800);
const curve=new Float32Array(1201).map((_,i)=>i*.9+20),limits=[15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440],step=new Uint8Array(1500).map((_,m)=>limits.filter(l=>l<m).length);
function picture(places,multiplied){
  const a=performance.now(),out=new Float32Array(n),k=places.length,u=new Float32Array(r);
  if(!multiplied)for(const p of places)for(let j=0;j<r;j++)u[j]+=U[p*r+j]/k;
  if(!multiplied){for(let c=0;c<n;c++){let s=mean[c];for(let j=0;j<r;j++)s+=u[j]*V[c*r+j];out[c]=s;}}
  for(const p of places){const x=X[2*p],y=X[2*p+1];
    if(multiplied){for(let c=0;c<n;c++){let s=mean[c];const b=curve[Math.sqrt((X[2*c]-x)**2+(X[2*c+1]-y)**2)|0];for(let j=0;j<r;j++)s+=U[p*r+j]*V[c*r+j];out[c]+=(b+s*(b+30)/300)/k;}}
    else for(let c=0;c<n;c++)out[c]+=curve[Math.sqrt((X[2*c]-x)**2+(X[2*c+1]-y)**2)|0]/k;}
  const b=performance.now(),colour=new Uint8Array(N);for(let t=0;t<N;t++){const m=out[cell[t]]+off[t];colour[t]=step[m<0?0:m>1499?1499:m|0];}
  return [b-a,performance.now()-b];
}
for(const mul of [false,true])for(const k of [1,8,49]){const all=[];for(let i=0;i<25;i++)all.push(picture(Array.from({length:k},()=>Math.random()*n|0),mul));const mid=j=>all.map(x=>x[j]).sort((a,b)=>a-b)[12].toFixed(1);console.log(mul?"multiplied":"added",k,"places: cells",mid(0),"ms, all tiles",mid(1),"ms");}
