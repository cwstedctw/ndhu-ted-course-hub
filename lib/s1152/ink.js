// 演講海報「一筆洄瀾」的筆觸，課程頁的海報小圖用。抄自腦 repo course-hub-1152-proto/r8-poster 的 base.js（亂數）與 ink.js（筆觸），
// 大張海報也是同一支畫的；那邊改了筆勢或顏色，這裡要跟著換，小圖才會跟大張同一筆。
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function noise2(seed){
  const p=new Uint8Array(512),r=rng(seed),a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  for(let i=0;i<512;i++)p[i]=a[i&255];const v=new Float32Array(256).map(()=>r());
  const f=t=>t*t*t*(t*(t*6-15)+10);
  const n=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),u=f(x-xi),w=f(y-yi),X=xi&255,Y=yi&255;
    const A=v[p[X+p[Y]]],B=v[p[((X+1)&255)+p[Y]]],C=v[p[X+p[(Y+1)&255]]],D=v[p[((X+1)&255)+p[(Y+1)&255]]];
    return A+(B-A)*u+(C-A)*w+(A-B-C+D)*u*w};
  n.fbm=(x,y,o=4)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*n(x,y);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.2}return s/t};
  return n;
}
// 「一筆洄瀾」：洄瀾＝迴旋的水。每一場一筆，一口氣寫完不接筆；十二場十二個筆勢、十二種顏料。講題直排。
// 筆觸是四百多根筆毛各自走一遍：墨多的地方飽滿，越寫越乾、露出飛白。
// c 顏料、c2 顏料裡較深的一層、seal 印章色、g 紙色；turn 圈數、dir 方向、a0 起筆角度、e 扁圓、w 筆寬、tail 起筆拖尾長度、tilt 傾斜
export const INK=[
 {c:'#1d3fb0',c2:'#122a80',seal:'#d23c1c',g:'#eceff3',turn:1.45,dir:1,a0:2.75,e:.80,w:150,tail:.9,tilt:-.15},
 {c:'#d8421f',c2:'#a92c12',seal:'#1c3b9c',g:'#f5ece6',turn:1.25,dir:-1,a0:.5,e:.72,w:170,tail:.7,tilt:.18},
 {c:'#0f6d58',c2:'#07493b',seal:'#d23c1c',g:'#e9f0ea',turn:1.9,dir:1,a0:3.6,e:.86,w:120,tail:.6,tilt:.1},
 {c:'#22262b',c2:'#0b0d10',seal:'#d23c1c',g:'#eeeeea',turn:1.1,dir:1,a0:2.3,e:.92,w:190,tail:.35,tilt:0},
 {c:'#1667a8',c2:'#0b4576',seal:'#e0531f',g:'#e8eff3',turn:1.65,dir:-1,a0:.15,e:.70,w:145,tail:1.1,tilt:-.22},
 {c:'#e09a12',c2:'#b87404',t:'#8a5400',seal:'#1c3b9c',g:'#f6f1e1',turn:1.35,dir:1,a0:2.9,e:.95,w:175,tail:.5,tilt:.25},
 {c:'#6a2f7d',c2:'#47195a',seal:'#e0531f',g:'#f0ebf2',turn:1.75,dir:-1,a0:.9,e:.78,w:135,tail:.8,tilt:.05},
 {c:'#0d7f86',c2:'#07565c',seal:'#d23c1c',g:'#e6f0ef',turn:1.2,dir:1,a0:3.2,e:.66,w:180,tail:1.2,tilt:-.3},
 {c:'#b3262b',c2:'#7f1519',seal:'#22262b',g:'#f5eae8',turn:2.1,dir:1,a0:2.5,e:.90,w:112,tail:.5,tilt:.12},
 {c:'#3d6b22',c2:'#274a12',seal:'#d23c1c',g:'#eef1e4',turn:1.4,dir:-1,a0:.3,e:.84,w:160,tail:.9,tilt:.2},
 {c:'#a8541a',c2:'#7b390c',seal:'#1c3b9c',g:'#f4ede4',turn:1.6,dir:1,a0:3.0,e:.74,w:150,tail:1.0,tilt:-.1},
 {c:'#16233f',c2:'#0a1226',seal:'#d23c1c',g:'#e9ecf0',turn:2.3,dir:-1,a0:.7,e:.94,w:118,tail:.7,tilt:0}];
// 手寫的筆勢（-1～1 的方框）：2 捲浪、4 圓、6 疊浪、8 長湧、11 雙迴
const PATHS={
 2:[[-1,.62],[-.72,.60],[-.46,.36],[-.30,-.08],[-.05,-.48],[.36,-.62],[.74,-.44],[.88,-.06],[.70,.26],[.38,.30],[.20,.08],[.30,-.14],[.50,-.14]],
 4:[[-.20,.86],[-.66,.60],[-.88,.06],[-.70,-.52],[-.20,-.82],[.40,-.74],[.80,-.32],[.84,.24],[.52,.68],[.04,.84],[-.26,.74]],
 6:[[-1,.30],[-.84,-.20],[-.52,-.50],[-.18,-.34],[-.14,.10],[-.38,.34],[-.58,.14],[-.44,-.10],[-.10,.06],[.10,-.20],[.40,-.62],[.80,-.52],[.92,-.08],[.68,.28],[.42,.12],[.54,-.12]],
 8:[[-1,-.10],[-.76,-.44],[-.44,-.42],[-.20,-.02],[.06,.36],[.42,.40],[.78,.12],[.88,-.32],[.62,-.62],[.32,-.46],[.36,-.18],[.56,-.16]],
 11:[[-.06,.02],[-.40,-.40],[-.78,-.34],[-.94,.06],[-.70,.42],[-.34,.34],[.0,-.04],[.34,-.44],[.74,-.46],[.96,-.04],[.74,.40],[.34,.34],[.12,.06]]};

// 框給海報座標；筆觸用兩倍大的座標畫再縮一半，縮小後筆寬、飛白、墨點的比例不變
// S 是縮放（單場海報 .5；總海報的小筆畫更小），B 是筆毛數（小的用少一點，飛白才看得見），on 是要畫在哪張畫布上
export function drawBrush(no,rx,ry,rw,rh,{S=.5,B=430,on}){
  const x0=rx/S,y0=ry/S,bw=rw/S,bh=rh/S;
  const K=INK[no-1],R=rng(900+no*13),N=noise2(40+no),[cv,g]=on;g.save();g.scale(S,S);
  // 筆勢：手寫的路徑（PATHS）或往裡捲的迴旋；最後整個縮放、平移到框裡，不會壓到字
  const raw=[],n=620;
  if(PATHS[no]){const P=PATHS[no],m=P.length-1;for(let i=0;i<=n;i++){const f=i/n*m,k=Math.min(m-1,Math.floor(f)),t=f-k,q=j=>P[Math.max(0,Math.min(m,j))],h=(a,b,c,d)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
    raw.push([0,1].map(z=>h(q(k-1)[z],q(k)[z],q(k+1)[z],q(k+2)[z])))}}
  else{const A=K.turn*Math.PI*2,at=t=>{const a=K.a0+K.dir*A*Math.max(0,t),r=Math.pow(1-.74*Math.max(0,t),1.05);let x=Math.cos(a)*r,y=Math.sin(a)*r*K.e;
      if(t<0){const tx=-Math.sin(a)*K.dir,ty=Math.cos(a)*K.dir*K.e,s=t*1.7;x+=tx*s;y+=ty*s+s*s*.3*(y>0?.5:-.5)}
      const c=Math.cos(K.tilt),v=Math.sin(K.tilt);return[x*c-y*v,x*v+y*c]},T0=-K.tail*.5;for(let i=0;i<=n;i++)raw.push(at(T0+(1-T0)*i/n))}
  const mm=z=>[Math.min(...raw.map(p=>p[z])),Math.max(...raw.map(p=>p[z]))],[ax,bx]=mm(0),[ay,by]=mm(1),half=K.w*.56+8;
  const sc=Math.min((bw-2*half)/(bx-ax),(bh-2*half)/(by-ay)),pts=raw.map(p=>[x0+bw/2+(p[0]-(ax+bx)/2)*sc,y0+bh/2+(p[1]-(ay+by)/2)*sc]);
  let len=[0];for(let i=1;i<=n;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const LL=len[n];
  const nor=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(n,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]});
  const wid=t=>{const q=Math.min(1,t/.10),press=(.80+.20*q*q*(3-2*q))*(1-.16*Math.sin(t*7+no)),lift=t>.8?1-Math.pow((t-.8)/.2,1.5)*.78:1;return K.w*.5*press*lift*(.86+.3*N(t*5,no))};
  g.lineCap='round';g.lineJoin='round';
  for(let pass=0;pass<2;pass++)for(let b=0;b<B;b++){
    const u=(b/(B-1))*2-1+(R()-.5)*.006,load=N.fbm(u*5+20,3,3),fine=N(u*70+9,.5),edge=Math.pow(Math.abs(u),6);
    const deep=N(u*24+3,7)>.56; if(pass===0&&deep||pass===1&&!deep)continue;
    g.strokeStyle=deep?K.c2:K.c;const st=Math.floor((1-Math.sqrt(Math.max(0,1-u*u*.98)))*K.w*.42/LL*n+R()*R()*9),en=n-Math.floor(R()*60*(.3+edge)+fine*46);
    let on=false;g.lineWidth=1;g.beginPath();
    for(let i=st;i<=en;i+=2){
      const t=len[i]/LL,ww=wid(t),dry=.10+Math.pow(t,1.35)*.62+edge*.26-(load-.5)*.55;
      const streak=N(u*62+11,t*16+b%3*.02)*.62+N(u*170,t*44)*.38,vis=streak>dry*.92;
      const wob=(N(u*30,t*9)-.5)*2.2,x=pts[i][0]+nor[i][0]*(u*ww+wob),y=pts[i][1]+nor[i][1]*(u*ww+wob);
      if(vis){if(!on){g.moveTo(x,y);on=true}else g.lineTo(x,y)}else on=false;
    }
    g.lineWidth=K.w/B*(2.1+fine*1.7);g.stroke();
  }
  // 起筆與收筆甩出去的墨點
  const spat=(p,dirx,diry,m,s)=>{for(let i=0;i<m;i++){const d=Math.pow(R(),2)*s+12,a=Math.atan2(diry,dirx)+(R()-.5)*1.5,r=1.2+Math.pow(R(),4)*13,x=p[0]+Math.cos(a)*d,y=p[1]+Math.sin(a)*d;
    if(x-r*1.4<x0-30||x+r*1.4>x0+bw+16||y-r*1.4<y0-10||y+r*1.4>y0+bh-6)continue;g.fillStyle=K.c;g.beginPath();const v=[...Array(8)].map((_,k)=>{const q=k/8*6.283,rr=r*(.84+R()*.32);return[x+Math.cos(q)*rr*1.14,y+Math.sin(q)*rr]}),md=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];g.moveTo(...md(v[7],v[0]));v.forEach((p,k)=>g.quadraticCurveTo(...p,...md(p,v[(k+1)%8])));g.fill()}};
  const e=pts[n],f=pts[n-12],s0=pts[0],s1=pts[14];spat(e,e[0]-f[0],e[1]-f[1],16,150);spat(s0,s0[0]-s1[0],s0[1]-s1[1],20,170);
  g.restore();return cv;
}

