// 頁首那條流線帶與小太陽（深藍底、太陽的位置＝學期走到哪一週）。只回傳一段 SVG 字串。
//
// o = {W, H,            整條帶子的寬高（px）
//      top,             流線從這個高度往下才開始（上面留給頁首文字）
//      left, right,     太陽可以走的左右範圍（通常對齊內容欄）
//      t,               進度 0～1
//      R,               太陽半徑
//      sink,            true＝太陽貼在下緣（開學前）
//      num, label,      太陽裡的數字、太陽旁邊的一行小字
//      seed, dsep,      亂數種子（同一週每次都一樣）、線距
//      id}              SVG 裡遮罩的 id 字首（同一頁畫好幾張時要不一樣，第六輪小海報牆用；預設 art）
export function drawArt(o){
  const ID=o.id||'art', W=o.W, H=o.H, TOP=o.top, bottom=H, R=o.R, dsep=o.dsep||14;
  let seed=((o.seed||1)*9973+12345)>>>0; const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
  const t=Math.min(1,Math.max(0,o.t||0));
  const padT=Math.max(6,R*0.15), padB=o.padB??(R*0.3+4);   // padB：太陽最低能到離下緣多遠（小海報要留給下面的字）
  const sx=o.left+R+t*(o.right-o.left-2*R);
  const sy=o.sink ? bottom-R+2 : (bottom-R-padB)-Math.sin(t*Math.PI/2)*Math.max(0,bottom-TOP-2*R-padT-padB);
  // 太陽是主渦；另外放兩個小的反向渦，水才有來有往（尺寸跟著太陽縮放，窄螢幕才不會整片打轉）
  const eddies=[{x:sx,y:sy,r:R,s:1,L:R*2.4,core:R}];
  const far=sx<W/2?1:-1, mid=(TOP+bottom)/2, hgt=bottom-TOP;
  eddies.push({x:W/2+far*(W*0.2+rnd()*W*0.1),y:TOP+hgt*(sy>mid?0.32:0.68)+rnd()*hgt*0.1,r:R*0.32,s:-1,L:R*1.7,core:R*0.1});
  eddies.push({x:W/2-far*(W*0.06+rnd()*W*0.14),y:TOP+hgt*(sy>mid?0.25:0.75)+rnd()*hgt*0.08,r:R*0.24,s:1,L:R*1.3,core:R*0.08});
  const p1=rnd()*6.28,p2=rnd()*6.28;
  function dir(x,y){
    let vx=1, vy=0.26*Math.sin(x/240+p1)+0.16*Math.sin(y/150+p2);
    for(const e of eddies){
      const dx=x-e.x, dy=y-e.y, d=Math.hypot(dx,dy)||1, w=Math.exp(-Math.max(0,d-e.r)/e.L);
      vx=vx*(1-w)+(-dy/d*e.s)*w; vy=vy*(1-w)+(dx/d*e.s)*w;
    }
    const m=Math.hypot(vx,vy)||1; return [vx/m,vy/m];
  }
  const ok=(x,y)=>x>-12&&x<W+12&&y>TOP&&y<bottom&&!eddies.some(e=>Math.hypot(x-e.x,y-e.y)<e.core+(e===eddies[0]?8:0));
  const cols=Math.ceil((W+40)/dsep), grid=new Map();
  const key=(x,y)=>Math.floor(y/dsep)*cols+Math.floor((x+20)/dsep);
  function near(x,y,dist){
    const cx=Math.floor((x+20)/dsep), cy=Math.floor(y/dsep);
    for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){
      const a=grid.get(j*cols+i); if(!a) continue;
      for(const p of a) if(Math.hypot(p[0]-x,p[1]-y)<dist) return true;
    }
    return false;
  }
  const step=4;
  const put=p=>{const kk=key(p[0],p[1]); if(!grid.has(kk)) grid.set(kk,[]); grid.get(kk).push(p)};
  // 一條線自己走過的地方也要避開，不然螺旋會一圈一圈疊成一團
  function trace(x0,y0,sg){
    const pts=[]; let x=x0,y=y0,closed=false,done=0;
    for(let i=0;i<900;i++){
      const a=dir(x,y), b=dir(x+a[0]*sg*step/2,y+a[1]*sg*step/2);
      x+=b[0]*sg*step; y+=b[1]*sg*step;
      if(!ok(x,y)||(i>=8&&near(x,y,dsep*0.55))) break;
      pts.push([x,y]);
      while(done<pts.length-12) put(pts[done++]);
      if(i>24&&Math.hypot(x-x0,y-y0)<step*1.3){closed=true;break}
    }
    while(done<pts.length) put(pts[done++]);
    return {pts,closed};
  }
  const lines=[], tries=Math.round(W*(bottom-TOP)/(dsep*dsep)*3);
  for(let k=0;k<tries;k++){
    const x=rnd()*W, y=TOP+rnd()*(bottom-TOP);
    if(!ok(x,y)||near(x,y,dsep)) continue;
    const f=trace(x,y,1), b=f.closed?{pts:[]}:trace(x,y,-1);
    const line=[...b.pts.reverse(),[x,y],...f.pts]; if(f.closed) line.push([x,y]);
    put([x,y]);
    if(line.length>=9) lines.push(line);
  }
  // 靠近太陽的幾圈用太陽色，其餘用水色；粗細與濃淡有一點變化，才不會像等高線圖
  const paths=lines.map(l=>{
    let dmin=1e9; for(const p of l) dmin=Math.min(dmin,Math.hypot(p[0]-sx,p[1]-sy));
    const warm=dmin<R*1.55, op=(warm?0.95:0.34+rnd()*0.36).toFixed(2), sw=(warm?1.8:1+rnd()*0.6).toFixed(2);
    let d='M'+l[0][0].toFixed(1)+' '+l[0][1].toFixed(1);
    for(let i=2;i<l.length;i+=2) d+='L'+l[i][0].toFixed(1)+' '+l[i][1].toFixed(1);
    const e=l[l.length-1]; d+='L'+e[0].toFixed(1)+' '+e[1].toFixed(1);
    return `<path d="${d}" stroke="${warm?'#f7b23b':'#8fb8d6'}" stroke-width="${sw}" opacity="${op}"/>`;
  }).join('');
  // 上下緣用遮罩把線淡出（跟海報同一招；只作用在線上，不是背景色漸層）
  const f=v=>(v/H).toFixed(4);
  const num=String(o.num), fs=R*(num.length>2?0.78:1.04);
  // 旁邊那行小字：先放右邊，放不下放左邊，兩邊都放不下就不放（標題列已經寫了第幾週）
  const lw=[...(o.label||'')].reduce((a,ch)=>a+(/[\x20-\x7e]/.test(ch)?8.5:15.5),0);
  const right=sx+R+12+lw<W-8, left=sx-R-12-lw>8, lx=right?sx+R+12:sx-R-12;
  if(!right&&!left) o.label='';
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">
    <defs><linearGradient id="${ID}fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${f(TOP)}" stop-color="#000"/><stop offset="${f(TOP+28)}" stop-color="#fff"/>
      <stop offset="${f(bottom-56)}" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
      <mask id="${ID}mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${ID}fade)"/></mask></defs>
    <g mask="url(#${ID}mask)" fill="none" stroke-linecap="round">${paths}</g>
    <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${R.toFixed(1)}" fill="#f7b23b"/>
    <text x="${sx.toFixed(1)}" y="${(sy+fs*0.355).toFixed(1)}" text-anchor="middle" font-family="Bahnschrift,'DIN Alternate','Noto Sans TC',sans-serif" font-weight="600" font-size="${fs.toFixed(0)}" fill="#0b1e33">${num}</text>
    ${o.label?`<text x="${lx.toFixed(1)}" y="${(sy+5).toFixed(1)}" text-anchor="${right?'start':'end'}" font-family="'Noto Sans TC','Microsoft JhengHei',sans-serif" font-size="15" font-weight="500" fill="#f3efe6" stroke="#0b1e33" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${o.label}</text>`:''}
  </svg>`;
}
