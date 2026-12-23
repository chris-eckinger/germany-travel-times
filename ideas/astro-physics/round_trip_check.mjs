import fs from 'fs';
const s=fs.readFileSync(process.argv[2],'utf8'),a=s.indexOf('const lengthOf = (order, from, goesBack)'),b=s.indexOf('function drawRoundTrip');
const make=(x)=>new Function('ROUND_EXACT',s.slice(a,b)+';return {bestOrder,lengthOf};')(x);
const E=make(12),H=make(2);const rnd=(n)=>{const p=[...Array(n)].map(()=>[Math.random()*600,Math.random()*800]);return p.map(x=>Float64Array.from(p,y=>x===y?0:30+Math.hypot(x[0]-y[0],x[1]-y[1])*(.6+.8*Math.random())));};
const perms=function*(a,n=a.length){if(n<=1)yield a.slice();else for(let i=0;i<n;i++){yield*perms(a,n-1);const j=n%2?0:i;[a[n-1],a[j]]=[a[j],a[n-1]];}};
let bad=0;for(let t=0;t<200;t++)for(const g of[true,false]){const n=3+t%5,f=rnd(n);let m=Infinity;for(const p of perms([...Array(n-1).keys()].map(i=>i+1)))m=Math.min(m,E.lengthOf([0,...p],f,g));const o=E.bestOrder(f,g);if(new Set(o).size!==n||o[0]||Math.abs(E.lengthOf(o,f,g)-m)>1e-6)bad++;}
console.log('against trying every order, 400 cases: wrong',bad);
for(const n of[8,12,14,16]){const f=rnd(n);const t=performance.now();E.bestOrder(f,true);console.log(n,'places',Math.round(performance.now()-t),'ms');}
