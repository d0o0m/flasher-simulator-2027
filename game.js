{
// what scene.js reads each frame
const FL=window.FL={lesson:{on:0},get G(){return G},get man(){return man},get hold(){return hold},get cam(){return cam},get SPOT(){return SPOT},drawDial:(...a)=>drawDial(...a),glow:[0,0,0]};
const $=i=>document.getElementById(i),R=Math.random,rnd=(a,b)=>a+R()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const RX=['Off','x1','x2','x4','x10'],RFT=[0,20,40,80,200],RM=[0,10,20,40,100],BEAMS=[['Narrow\n455 kHz',9],['Wide\n240 kHz',19]];
// each palette: weak, medium, strong
const PALS=[['1',['#2fc63c','#ff9f3a','#f0241c']],['2',['#2f7dff','#22d24a','#ff2417']],['3',['#7fd8ff','#2a62ff','#22d24a','#ffe02e','#ff8a12','#ff2417']]];
/* echo: signal strength. call/near: lure speed (ft/s) liked far away and up close. off: feet above bottom. k: length cubed / k = pounds */
const SP={
 perch:{n:'Yellow perch',echo:8,len:[6,14],k:1500,call:1,near:.35,off:[.2,1.2],spd:1,pow:.25,c:['#d9a441','#f4e3b0','#4e5a2a','bars']},
 walleye:{n:'Walleye',echo:14,len:[13,29],k:2700,call:.9,near:.25,off:[.3,1.5],spd:.9,pow:.55,c:['#a98d3c','#f3ecd2','#5d5226','spots']},
 crappie:{n:'Black crappie',echo:9,len:[7,15],k:1300,call:.4,near:.1,off:[4,12],spd:.7,pow:.25,c:['#9fb0a4','#eef2ea','#2d3b35','spots']},
 gill:{n:'Bluegill',echo:6,len:[5,10],k:1000,call:.5,near:.2,off:[.4,2.5],spd:.8,pow:.2,c:['#4f7286','#e59a45','#2c4757','bars']},
 pike:{n:'Northern pike',echo:17,len:[20,42],k:3500,call:1.2,near:.3,off:[1,4],spd:2,pow:.8,c:['#5d7a3c','#eef0cf','#d9dfa0','spots']},
 laker:{n:'Lake trout',echo:16,len:[18,38],k:2700,call:1.6,near:5,off:[1,25],spd:3,pow:.85,c:['#5f7068','#f0e9d6','#d5dccb','spots']},
 whitefish:{n:'Lake whitefish',echo:12,len:[14,25],k:2700,call:1,near:.35,off:[.5,3],spd:1.1,pow:.5},
 burbot:{n:'Burbot',echo:11,len:[16,35],k:3600,call:.7,near:.3,off:[.15,.7],spd:.7,pow:.5}};
let SPOT={n:'',b:28,mix:{},sum:1,w:0,nb:.3,se:0}; // the hole being fished, from lakes.js
const LURES=[
 {n:'Jig and waxworm',s:'Jig, waxworm',echo:-3,fall:3,like:{perch:1.3,gill:1.3,crappie:1.2,walleye:.7,pike:.5,laker:.4,whitefish:1.3,burbot:.6}},
 {n:'Spoon, minnow head',s:'Spoon',echo:2,fall:2.6,like:{perch:1.05,walleye:1.4,crappie:.8,gill:.5,pike:1.4,laker:1.2,whitefish:1,burbot:1.3}},
 {n:'Lipless crank',s:'Crank',echo:5,fall:4.3,like:{perch:.6,walleye:.95,crappie:.5,gill:.2,pike:1.15,laker:.7,whitefish:.5,burbot:.8}},
 {n:'White tube jig',s:'Tube jig',echo:3,fall:4.5,like:{perch:.5,walleye:.8,crappie:.6,gill:.2,pike:1,laker:1.6,whitefish:.75,burbot:1.1}},
 {n:'Jig and minnow',s:'Jig, minnow',echo:1,fall:3.2,like:{perch:1,walleye:1.2,crappie:1.1,gill:.4,pike:.85,laker:.95,whitefish:.9,burbot:1.2}}];
const holes=[];let set={gain:9,range:0,ir:0,pal:0,cone:1,lite:0,met:0,night:0,snd:1,hint:1,buzz:1,v:4,tip:0,lake:0,seed:0,season:1,time:0,hx:-1,hy:-1,hk:-1,lure:1,hook:26,free:0,tilt:1,alert:1},log=[],trip=null,best=0;
// what the unit is doing right now: active key, zoom window top, target cursor, battery readout
const U={fn:'',fnT:0,zoom:0,zt:0,target:0,tz:0,volt:0,spin:0};FL.U=U;
FL.set=set;FL.LURES=LURES;
let G,cam=0,last=0,man=0,snap=0,hold=0,holdT=0,fl=0;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- sonar ---------- */
const M=3.2808,cv=ft=>set.met?ft/M:ft,un=()=>set.met?' m':' ft',ds=(ft,n=0)=>cv(ft).toFixed(n)+un();
const rangeFt=b=>{const a=set.met?RM.map(v=>v*M):RFT;return a[set.range||1]},off=()=>!set.range; // the first stop on the Range dial is the power switch
const zoomFt=Rg=>Math.min(Rg/4,20);
const common=(d,s)=>s.gain*1.76-20*Math.log10(Math.max(d,4)/10)-s.ir*.35+[2,-1][s.cone];
const beam=(x,z,s)=>12*(Math.atan2(Math.abs(x),z)*57.3/(BEAMS[s.cone][1]/2))**2;
// the bottom straight below answers first, so its mark hides anything closer to bottom than the outer edge of the cone can separate.
// A wide cone, deep water and a slope (feet per 100 ft) all make that dead zone taller
const dead=(b,sl,cone)=>{const h=BEAMS[cone][1]/2/57.3;return Math.min(3,.12+b*(1/Math.cos(h)-1)+b*Math.tan(h)*(sl||0)/100)};
const across=()=>2*G.b*Math.tan(BEAMS[set.cone][1]/2/57.3);
// E: {b,jig:{z,e},fish:[{x,z,e}],weeds:[{z,e}],inter:[pos]} -> signal per segment (over 0 weak, 8 medium, 16 strong)
function scan(E,s,n,depthAt,seg){
 const T=[],add=(d,lv,w)=>{if(lv>-2)T.push([d,lv,w])},out=new Float32Array(n).fill(-99);
 const W=Math.max(s.cone?.12:.08,seg*.8);
 if(E.jig)add(E.jig.z,E.jig.e+common(E.jig.z,s),W*.8);
 for(const f of E.fish)add(Math.hypot(f.x,f.z),f.e+common(f.z,s)-beam(f.x,f.z,s)+rnd(-1.5,1.5),W*(f.len?.6+f.len/17:1.3)*(s.cone?1:.6));
 for(const w of E.weeds||[])add(w.z,w.e+common(w.z,s)+rnd(-2,2),W);
 const c0=common(4,s),cb=common(E.b,s),tail=(E.b*.02+.3)*BEAMS[s.cone][1]/14,top=E.b-dead(E.b,E.sl,s.cone);
 for(let i=0;i<n;i++){const d=depthAt(i);if(d==null)continue;
  let v=11+c0-d*13;
  for(const t of T){const q=(d-t[0])/t[2];if(q>-3&&q<3)v=Math.max(v,t[1]-q*q*5)}
  if(d>=E.b-seg)v=Math.max(v,34+cb-(d-E.b)/tail*10);
  else if(d>=top)v=Math.max(v,30+cb);
  else if(d>top-.6)v=Math.max(v,30+cb-(top-d)*110);
  if(d>=E.b*2-seg)v=Math.max(v,-2+cb-(d-E.b*2)/tail*10);
  if(R()<.3)v=Math.max(v,s.gain*1.04-20+R()*6);
  out[i]=v}
 for(const p of E.inter||[])for(let k=0;k<5;k++){const i=(p+k)%n|0;if(depthAt(i)!=null)out[i]=Math.max(out[i],9+R()*9)}
 return out}
const colour=(v,s=set)=>{if(v<=0)return null;const p=PALS[s.pal][1];return p[Math.min(p.length-1,v/(p.length>3?3.6:8)|0)]};

function fit(c){const r=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);return[x,w,h]}
const N=525,NA=N;
const weedy=()=>G.weeds.filter(w=>w.e+common(w.z,set)>0).length>2;
function dialMap(){const Rg=rangeFt(G.b),h=N/2|0,zs=zoomFt(Rg);U.zt=clamp(U.zt,0,Rg-zs);
 return U.zoom?{Rg,h,zs,seg:Rg/(h-8),at:i=>i>h+3&&i<N-4?(i-h-4)/(h-8)*Rg:null}:{Rg,seg:Rg/NA,at:i=>i/NA*Rg}}
// LCD digits, drawn as segments. (x,y) is the center, h the height
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'};
function lcd(x,str,cx,cy,h){const w=h*.5,t=h*.13,g=h*.17,W=[...str].reduce((a,c)=>a+(c=='.'?t*1.5:w+g),-g);let q=cx-W/2;const y=cy-h/2;
 x.lineWidth=t;x.lineCap='butt';for(const c of str){if(c=='.'){x.fillRect(q-g*.35,y+h-t,t,t);q+=t*1.5;continue}
  const L={a:[t*.6,t/2,w-t*.6,t/2],d:[t*.6,h-t/2,w-t*.6,h-t/2],g:[t*.7,h/2,w-t*.7,h/2],f:[t/2,t*.6,t/2,h/2-t*.35],b:[w-t/2,t*.6,w-t/2,h/2-t*.35],e:[t/2,h/2+t*.35,t/2,h-t*.6],c:[w-t/2,h/2+t*.35,w-t/2,h-t*.6]};
  x.save();x.transform(1,0,-.08,1,q+h*.04,y);for(const k of SEG[c]||''){const l=L[k];x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke()}x.restore();q+=w+g}}
let buf=null,bufT=0;const lowC=document.createElement('canvas');lowC.width=lowC.height=96;
// the brushed LED ring behind the marks (base) and its fine grooves and glass shading on top (over)
const art={};
function ringArt(w,r0,lw){const c=w/2,mk=()=>{const e=document.createElement('canvas');e.width=e.height=w;return e},a=r0-lw/2,b=r0+lw/2;Object.assign(art,{w,key:'',base:mk(),over:mk(),face:mk()});art.face.height=w;
 let x=art.base.getContext('2d'),g;x.fillStyle='#0c0c0d';x.fillRect(0,0,w,w);const ring=(r,wd,s,p=0,q=7)=>{x.lineWidth=wd;x.strokeStyle=s;x.beginPath();x.arc(c,c,r,p,q);x.stroke()};
 if(x.createConicGradient){g=x.createConicGradient(0,c,c);for(const[p,k]of[[0,'#2b2c30'],[.1,'#3c3d41'],[.22,'#74767a'],[.31,'#66686c'],[.42,'#3d3e42'],[.55,'#36373b'],[.68,'#696b6f'],[.76,'#717377'],[.86,'#37383c'],[1,'#2b2c30']])g.addColorStop(p,k)}else g='#4a4b4f';ring(r0,lw,g);
 for(let i=0;i<260;i++){const p=R()*6.28,l=.5+R()*2.6;ring(a+R()*lw,w*(.0005+R()*.0011),R()<.5?`rgba(255,255,255,${R()*.13})`:`rgba(0,0,0,${R()*.24})`,p,p+l)}
 x=art.over.getContext('2d');for(let i=0;i<70;i++){const p=R()*6.28;ring(a+R()*lw,w*(.0006+R()*.0009),R()<.4?`rgba(255,255,255,${.04+R()*.1})`:`rgba(0,0,0,${.05+R()*.13})`,p,p+.4+R()*2)}
 for(let k=1;k<20;k++)ring(a+k*lw/20,w*.0011,'#00000026');
 // the bezel overhangs the ring: shade from the top, a thin catch light along the bottom
 g=x.createRadialGradient(c,c+w*.012,b-lw*.45,c,c,b+w*.004);g.addColorStop(0,'#0000');g.addColorStop(.7,'#0000003a');g.addColorStop(1,'#000000d0');ring(r0,lw,g);
 g=x.createRadialGradient(c,c,a,c,c,a+lw*.22);g.addColorStop(0,'#000000a0');g.addColorStop(1,'#0000');ring(a+lw*.11,lw*.22,g);ring(b-w*.002,w*.0016,'#ffffff30',.6,2.5)}
// paints the dial on a square context of size w; false when nothing new was scanned
function drawDial(x,w,t,still){
 const c=w/2,ro=w/2,m=dialMap();
 if(!still||!buf){
 if(buf&&t-bufT<=(calm?160:45))return false;
 bufT=t;const E={b:G.b,sl:SPOT.sl,jig:G.z>.4?{z:G.z,e:LURES[set.lure].echo}:null,fish:G.fish,weeds:G.weeds,inter:[]};
 if(G.nb&&set.ir<G.nb.k)for(let k=0;k<4;k++)E.inter.push(sweep(k));
 buf=scan(E,set,N,m.at,m.seg);if(off())buf.fill(-99);
 if(U.zoom&&!off())buf.set(scan(E,set,m.h-6,i=>U.zt+i/(m.h-6)*m.zs,m.zs/m.h),3)} // zoomed water on the right half
 x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;
 const r0=ro*.88,lw=ro*.212,sum=[0,0,0];if(art.w!=w)ringArt(w,r0,lw);x.drawImage(art.base,0,0);
 // lit marks: brighter through the middle of the LED strip, softer at its ends
 const ink={};x.lineCap='butt';x.globalAlpha=set.night?.8:1;
 for(let i=0;i<N;){const k=colour(buf[i]);let j=i+1;
  if(k){while(j<N&&colour(buf[j])===k)j++;const a=i/N*6.28319-1.5708,b=(j+.2)/N*6.28319-1.5708;
   if(!ink[k]){const q=ink[k]=x.createRadialGradient(c,c,r0-lw/2,c,c,r0+lw/2);q.addColorStop(0,k+'70');q.addColorStop(.06,k+'e6');q.addColorStop(.5,k);q.addColorStop(.94,k+'e6');q.addColorStop(1,k+'70')}
   x.strokeStyle=ink[k];x.lineWidth=lw;x.beginPath();x.arc(c,c,r0,a,b);x.stroke();
   for(let q=0;q<3;q++)sum[q]+=parseInt(k.slice(1+q*2,3+q*2),16)*(j-i)/N/255}
  i=j}
 x.globalAlpha=1;
 // bloom: a tiny copy scaled back up
 const lx=lowC.getContext('2d');lx.globalCompositeOperation='copy';lx.drawImage(x.canvas,0,0,w,w,0,0,96,96);
 x.globalCompositeOperation='lighter';x.imageSmoothingQuality='high';x.globalAlpha=.16;x.drawImage(lowC,0,0,w,w);x.globalAlpha=.12;x.drawImage(lowC,-w*.012,-w*.012,w*1.024,w*1.024);
 x.globalCompositeOperation='source-over';x.globalAlpha=1;x.drawImage(art.over,0,0);
 const val=off()?'':U.volt>0?(12.7-Math.min(1.4,performance.now()/6e6)).toFixed(1):U.fn=='gain'?''+set.gain:U.fn=='noise'?''+set.ir:U.target?cv(U.tz).toFixed(1):m.Rg<G.b?'--':cv(G.b).toFixed(1);
 // the collar and LCD only repaint when something on them changes
 const key=[w,val,set.lite,set.night,set.met,set.gain,U.zoom,U.zt,m.zs,m.Rg,U.target,U.tz,U.fn,U.volt>0,off(),document.fonts?.check?.('700 20px "Barlow Condensed"')].join();
 if(key!=art.key){art.key=key;art.face.width=w;faceArt(art.face.getContext('2d'),w,m,val)}
 x.drawImage(art.face,0,0);FL.glow=sum;return true}
function faceArt(x,w,m,val){if(off())m={...m,off:1};const c=w/2,ro=w/2;let g;
 x.imageSmoothingQuality='high';

 // blue lines that frame the zoomed half
 x.save();x.translate(c,c);const ray=(i,r1,r2,wd,col)=>{const a=i/N*6.28319;x.strokeStyle=col;x.lineWidth=wd;x.beginPath();x.moveTo(Math.sin(a)*r1,-Math.cos(a)*r1);x.lineTo(Math.sin(a)*r2,-Math.cos(a)*r2);x.stroke()};
 if(U.zoom)for(const i of[1,m.h])ray(i,ro*.775,ro*.985,w*.009,'#3d7bff');
 // collar with the printed ticks
 const disc=(r,f)=>{x.beginPath();x.arc(0,0,r,0,7);x.fillStyle=f;x.fill()};
 disc(ro*.776,'#08080a');g=x.createLinearGradient(-ro*.4,-ro*.77,ro*.4,ro*.77);g.addColorStop(0,'#63646b');g.addColorStop(.5,'#4b4b52');g.addColorStop(1,'#3d3d44');disc(ro*.768,g);
 x.lineWidth=w*.0016;x.strokeStyle='#ffffff30';x.beginPath();x.arc(0,0,ro*.766,Math.PI*1.05,Math.PI*1.75);x.stroke();
 x.shadowColor='#0009';x.shadowBlur=w*.002;x.shadowOffsetY=w*.0012;
 for(let j=0;j<40;j++){const i=j/40*N;if(j==1||j==39)continue;if(!j)ray(i,ro*.6,ro*.63,w*.009,'#d9dadd');else if(j%2)ray(i,ro*.605,ro*.675,w*.0022,'#a9aab0');else ray(i,ro*(j%8==4||j==20?.59:.6),ro*(j%8==4||j==20?.725:.68),w*.0072,'#d3d4d8')}
 x.textAlign='center';x.textBaseline='middle';x.fillStyle='#dcdde0';x.font=`700 ${w*.035}px "Barlow Condensed",sans-serif`;x.fillText('FLASHER 2027',0,-ro*.703);
 x.shadowColor='transparent';x.shadowBlur=x.shadowOffsetY=0;
 // LCD
 disc(ro*.558,'#0b0b0c');
 g=x.createLinearGradient(0,-ro*.54,0,ro*.54);if(set.lite){g.addColorStop(0,'#dfe6a4');g.addColorStop(1,'#c3cc7c')}else if(set.night){g.addColorStop(0,'#5d604a');g.addColorStop(1,'#4b4e3b')}else{g.addColorStop(0,'#b0b28c');g.addColorStop(1,'#989a74')}
 disc(ro*.545,g);
 // depth under the glass: shade from the rim, light pooling low
 g=x.createRadialGradient(0,ro*.03,ro*.44,0,0,ro*.545);g.addColorStop(0,'#0000');g.addColorStop(.75,'#1a1c0822');g.addColorStop(1,'#0c0d0488');disc(ro*.545,g);
 g=x.createLinearGradient(-ro*.4,-ro*.5,ro*.35,ro*.5);g.addColorStop(0,'#ffffff2e');g.addColorStop(.42,'#ffffff08');g.addColorStop(1,'#00000014');disc(ro*.545,g);
 x.lineWidth=w*.0022;x.strokeStyle='#f4f6d0aa';x.beginPath();x.arc(0,0,ro*.543,.5,2.64);x.stroke();
 x.shadowColor='#20240c66';x.shadowOffsetX=w*.0018;x.shadowOffsetY=w*.0028;x.shadowBlur=w*.0025;const ink2='#14160f',txt=(t,X,Y,z,wt=700)=>{x.font=`${wt} ${w*z}px "Barlow Condensed",sans-serif`;x.fillText(t,X,Y)};x.fillStyle=x.strokeStyle=ink2;x.textAlign='center';x.textBaseline='middle';
 const lab=(i,v,z=.047)=>{const a=i/N*6.28319;x.strokeStyle=x.fillStyle=ink2;lcd(x,''+num(v),Math.sin(a)*ro*.425,-Math.cos(a)*ro*.425,w*z)},num=v=>+cv(v).toFixed(1);
 if(m.off)return x.restore();
 let pos;
 if(U.zoom){pos=d=>d>=U.zt&&d<=U.zt+m.zs?3+(d-U.zt)/m.zs*(m.h-6):null;
  for(const j of[0,1,2])lab([24,m.h/2,m.h-24][j],U.zt+m.zs*j/2,.038);const L=d=>m.h+4+d/m.Rg*(m.h-8);for(const j of[1,2,3])lab(L(m.Rg*j/4),m.Rg*j/4,.038);
  // marks that show which water is magnified
  x.strokeStyle=ink2;x.lineWidth=w*.012;x.beginPath();x.arc(0,0,ro*.522,L(U.zt)/N*6.28319-1.5708,L(U.zt+m.zs)/N*6.28319-1.5708);x.stroke()}
 else{pos=d=>d<=m.Rg?d/m.Rg*NA:null;for(let j=0;j<10;j++)lab(j/10*NA,m.Rg*j/10)}
 if(U.target){const i=pos(U.tz);if(i!=null){ray(i,ro*.775,ro*.985,w*.004,'#ffffff');const a=i/N*6.28319;x.fillStyle=ink2;x.save();x.rotate(a);x.beginPath();x.moveTo(0,-ro*.53);x.lineTo(-w*.013,-ro*.485);x.lineTo(w*.013,-ro*.485);x.fill();x.restore()}}
 if(U.fn=='gain'){x.strokeStyle='#2456d6';x.lineWidth=w*(.002+set.gain*.0009);x.beginPath();x.moveTo(-w*.12,w*.093);x.lineTo(w*.12,w*.093);x.stroke()}
 const fn=U.volt>0?'BATTERY':U.fn=='gain'?'GAIN':U.fn=='noise'?'NOISE':U.fn=='target'||(U.target&&!U.fn)?'TARGET':U.fn=='zoom'?'ZOOM':'DEPTH';
 x.strokeStyle=x.fillStyle=ink2;x.font=`700 ${w*.034}px "Barlow Condensed",sans-serif`;const tw=x.measureText(fn).width/2+w*.008;txt(fn,0,-w*.062,.034);x.fillRect(-w*.13,-w*.064,w*.13-tw,w*.005);x.fillRect(tw,-w*.064,w*.13-tw,w*.005);x.fillRect(-w*.13,w*.066,w*.26,w*.005);
 x.globalAlpha=.045;lcd(x,val.replace(/[\d-]/g,'8'),-w*.018,w*.004,w*.094);x.globalAlpha=1;lcd(x,val,-w*.018,w*.004,w*.094);txt(U.volt>0?'V':U.fn=='gain'||U.fn=='noise'?'':set.met?'m':'ft',w*.118,w*.034,.046);
 x.restore()}

/* ---------- game ---------- */
// drop: the lure starts in your hand and you let the line out yourself
function newSpot(hook,drop){const s=SPOT;hold=0;flash('','',0);$('rig').classList.remove('fighting');G={bt:60,b:s.b,z:1,vz:0,line:1,fish:[],weeds:[],A:1,up:0,next:rnd(10,28)/clamp(s.sum,.35,1.2),nb:null,nbT:rnd(15,40),bend:0,pat:0,fight:null,note:'',noteT:0,mud:0,first:1,idle:0,drop:drop?1:0,spool:0,still:0};
 if(s.w)for(let i=0;i<9;i++)G.weeds.push({z:s.b-rnd(.3,2.8),e:rnd(-6,3),x:rnd(-3,3)});
 set.hook=clamp(hook??s.b-1.5,1,s.b);G.z=G.line=Math.max(1,set.hook-6);if(drop)G.z=G.line=set.hook=G.A=0;if(drop){G.look=0;scout(1)}buf=null;U.zoom=U.target=0;U.fn='';ui()}
// a longer fish returns a stronger, wider mark. An 8 in perch is a thin line, a 26 in walleye a fat red block
const echoOf=(id,len)=>6+22*Math.log10(len/8)+({pike:1,burbot:-1.5}[id]||0);
// how many feet off its holding depth each species will rise for a lure. Lake trout chase to the ice
const CLIMB={perch:[1.5,5],walleye:[2.5,9],pike:[4,14],whitefish:[2,6],burbot:[.5,2.5],laker:[90,99]};
// some fish never study the lure. They see it working, come up flat out and hit it: chance per fish, top speed in ft a second, how far off they will start a run
const HOT={laker:[.32,13,28],pike:[.28,14,18],walleye:[.05,8,9]};
// seconds with a line down and nothing hooked. After a minute and a half without a first fish they show up sooner and get less fussy, so a trip rarely ends empty
let dry=0;const luck=()=>trip&&!trip.b.length?clamp((dry-100)/140,0,1.6):clamp((dry-200)/300,0,.6);
function spawn(){const s=SPOT,ids=Object.keys(s.mix);if(!ids.length)return;let u=R()*s.sum,id=ids[0];for(const k of ids){id=k;if((u-=s.mix[k])<0)break}
 const p=SP[id],q=R(),len=p.len[0]+(p.len[1]-p.len[0])*q*q*.9+R(),side=R()<.5?-1:1;let off=rnd(...p.off);
 // lake trout cruise well up under the ice; in midwinter big perch sometimes suspend, and pike hang above bottom
 if(id=='laker')off=s.b-(s.se==0?rnd(15,25):s.se==1?rnd(10,34):rnd(14,40));if(id=='perch'&&s.se==1&&s.b>20&&len>11&&R()<.25)off=s.b-rnd(6,9);if(id=='pike')off=Math.min(off,s.b*.5);const hot=HOT[id]&&R()<HOT[id][0]*(id=='walleye'&&len<20?0:1);if(hot&&R()<.6)off=rnd(.3,2.5);off=clamp(off,.15,s.b-2);
 G.fish.push({hot,cool:0,id,len,e:echoOf(id,len),climb:rnd(...CLIMB[id]),big:clamp((len-p.len[0])/(p.len[1]-p.len[0]),0,1),x:side*(s.b*.14+3),z:clamp(s.b-off,1.6,s.b-.15),home:off,vx:-side*rnd(.25,.6),vz:0,st:'cruise',int:rnd(.25,.45),mood:R()<.4?rnd(.15,.4):rnd(.55,1.1),age:0,side,pass:rnd(-1.5,1.5),bite:0});
 G.first=0}
// Fish are felt as nibbles, bites and the fight. Dials and keys give one short click. Jigging stays still.
// Android takes vibration patterns. iPhones only tick while a finger rests on a native switch, so there a
// pattern becomes a run of ticks on whichever touch surface (grip, Reel, dials) is being held.
const IOS=(/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1)&&'switch'in document.createElement('input');
const HAP=!!navigator.vibrate||IOS,surf=[];let ticks=[];
const buzz=p=>{if(!set.buzz)return;if(!IOS){try{navigator.vibrate?.(p)}catch{}return}
 ticks.forEach(clearTimeout);ticks=[];let t=0;(Array.isArray(p)?p:[p]).forEach((d,i)=>{if(i%2==0)for(let k=0;k<Math.max(1,Math.round(d/45));k++)ticks.push(setTimeout(()=>surf.forEach(s=>s.trigger()),t+k*45));t+=d})};
if(IOS)import('./haptics.js').then(h=>{for(const i of['pad','up','down','k-range','k-select','d-range','d-select'])surf.push(h.hapticDrag($(i)));document.querySelectorAll('.keys button,.pm button').forEach(b=>h.hapticTrigger(b))}).catch(()=>{});

// one detent. Never cuts into a fish's own pattern
const click=d=>{SND.click(d==12?'range':d==7?'select':'key');if(!set.buzz||G?.fight||G?.fish.some(f=>f.bite||f.nib>0))return;if(IOS)surf.forEach(s=>s.trigger());else try{navigator.vibrate?.(d)}catch{}};
// big words that pop up over the ice for the moments that matter. They show with the coach folded too, as the rod tip can be out of view
let flT=0,flK='';const flash=(k,t,s=1.2)=>{const e=$('flash');clearTimeout(flT);if(flK!=k+t){flK=k+t;e.textContent=t;e.className='';void e.offsetWidth;e.className='on '+k}flT=setTimeout(()=>{e.className='';flK=''},s*1000)};
const say=(t,s=4)=>{G.note=t;G.noteT=s};
// fish holding under a fresh hole, so the dial can tell you if it is worth a line. Better spots hold more
function scout(now){const q=clamp(SPOT.sum,0,1.3),n=now?(R()<q*.8?1:0)+(R()<q*.45?1:0):1;
 for(let i=0;i<n;i++){spawn();const f=G.fish.at(-1);if(!f)return;f.x=now?rnd(-.09,.09)*G.b:f.side*G.b*.14;f.vx=-Math.sign(f.x||1)*rnd(.012,.03)*G.b/3}
 G.next=SCARCE*rnd(18,40)/clamp(q,.12,1.2)}
// letting out the first line: the lure sinks slowly enough to follow on the dial, and fish hold off until it is set
let told=0;
// how fast line moves while the reel is held, in ft a second. It starts gently for small changes, builds fast, and eases off just above bottom
const lineV=()=>hold<0?Math.min(Math.max(6.5,G.b/7),1.8+holdT*6):Math.min(Math.max(3.3,G.b/12)*Math.sqrt(LURES[set.lure].fall/3),1.5+holdT*2.5)*clamp((G.b-G.z)/5,.25,1);
function lower(dt){const old=G.z,v=G.z<1.4?1.5:lineV();if(hold)holdT+=dt; // slow and steady through the hole itself

 const go=hold;if(go>0)G.z=Math.min(G.z+v*dt,G.b);else if(go<0)G.z=Math.max(G.z-v*dt,0);
 G.vz=(G.z-old)/dt;G.A+=(Math.abs(G.vz)-G.A)*(1-Math.exp(-dt/1.4));
 if(G.z>=G.b&&old<G.b){hold=0;G.mud=6;say('On the bottom. Reel up a foot or two so fish can find it.',5)}
 // they drift through without caring about the lure until it is set
 G.look+=dt;G.next-=dt;if(G.next<0){if(G.fish.length<2)scout();else G.next=5}for(const f of G.fish){f.x+=f.vx*dt;f.z=clamp(f.z+Math.sin(G.look*.7+f.len)*.05*dt,1.5,G.b-.12);if(Math.abs(f.x)>G.b*.15+1)f.gone=1}G.fish=G.fish.filter(f=>!f.gone);
 G.line=set.hook=G.z;if(old!=G.z)hookUi();spoolUi();
 G.still=go||G.z<2?0:G.still+dt;if(G.still>3){G.drop=0;set.hook=G.line=clamp(G.z,1,G.b);ui();save();if(!told){told=1;say(tilt?'Your lure is set. Tip the top of your phone up and down to jig. Bigger, quicker strokes call fish in.':'Your lure is set. Slide the rod grip up and down to jig. Bigger, quicker strokes call fish in.',7)}}}
const spoolUi=()=>{$('down').classList.toggle('cue',!!G.drop&&!G.z&&!off()&&rangeFt(G.b)>=G.b&&!tooLong()&&set.gain>=wantGain())};
const tooLong=()=>rangeFt(G.b)>(set.met?RM.map(v=>v*M):RFT).find((v,i)=>i&&v>=G.b*1.05);
// the lowest gain that shows this lure all the way to the bottom
const wantGain=()=>clamp(Math.ceil((.5-LURES[set.lure].echo-common(G.b,{...set,gain:0}))/1.76),1,16);
// shallow water sends back strong marks at very little gain. Extra gain there only fattens the clutter and the marks
const overGain=()=>G.b<=15&&set.gain>=wantGain()+5;
/* ---------- the trip: ten minutes, five fish, no swapping ---------- */
const TRIP=600,SLOTS=5,BONUS=25,LIM={walleye:2,pike:2,laker:1,whitefish:1,burbot:1,perch:SLOTS};
// 10 points for the smallest of its kind up to 100 for the biggest, so every species is worth chasing
const points=(id,len)=>{const[a,b]=SP[id].len;return Math.round(10+90*clamp((len-a)/(b-a),0,1))};
const kinds=b=>new Set(b.map(c=>c.id)).size,score=b=>b.reduce((s,c)=>s+points(c.id,c.len),0)+BONUS*kinds(b);
const inBkt=id=>trip.b.filter(c=>c.id==id).length,room=id=>trip.b.length<SLOTS&&inBkt(id)<LIM[id];
const scoring=()=>!set.free&&trip&&!trip.done,mmss=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0')};
function tick(dt){if(!scoring())return;const a=trip.t;trip.t=a-dt;if(Math.ceil(a)!=Math.ceil(trip.t)){chip();if(Math.ceil(trip.t)%10==0)save()}
 for(const[s,m]of[[120,'Two minutes left on your trip.'],[30,'30 seconds left. A fish that is hooked when time runs out still counts.']])if(a>s&&trip.t<=s)say(m,5);
 if(trip.t<=0&&!G.fight)finish()}
// What good fishing is worth, 0 to 1: water that suits a fish you can still keep, the lure it likes, and a lively, steady rhythm to call it in.
// All three count together, and fish show up faster for it. A limit already in the bucket earns nothing, so it pays to move on
const open4=()=>Object.keys(SPOT.mix).filter(id=>!scoring()||room(id)),lureFit=(ids,i=set.lure)=>{let a=0,b=0;for(const id of ids){a+=SPOT.mix[id]*LURES[i].like[id]/topLike(id);b+=SPOT.mix[id]}return b?a/b:0};
// PAY: how much faster fish come at full skill. SCARCE: how long the wait is without it
const PAY=3,SCARCE=3.4,skill=()=>{const ids=open4();return ids.length?clamp((Math.max(...ids.map(id=>SPOT.mix[id]))-.35)/.4,0,1)*clamp((lureFit(ids)-.65)/.25,0,1)*(G.rhy||0):0};
const rhythm=dt=>{if(G.fish.some(f=>f.st=='look'||f.st=='charge'))return;const a=G.A,w=a>.65&&a<2?1:a>.45&&a<2.6?.4:0;G.rhy=(G.rhy||0)+(w-(G.rhy||0))*(1-Math.exp(-dt/10))};
function step(dt){if(FL.lesson.on)FL.lesson.tick(dt);tick(dt);if(trip?.done&&!set.free)return document.querySelector('dialog[open]')?0:bucket();G.bt+=dt;const p=SPOT,lu=LURES[set.lure];
 // rod movement
 snap=Math.max(0,snap-dt*3);G.pat=G.fight||G.drop?0:Math.sin(Math.min(1,snap)*3.14)*1.3;
 if(G.drop){if(G.noteT>0)G.noteT-=dt;return lower(dt)}
 if(hold&&!G.fight){holdT+=dt;if(holdT>.25){G.line=set.hook=clamp(G.line+hold*dt*lineV(),1,G.b);hookUi()}}
 if(G.noteT>0)G.noteT-=dt;
 if(G.fight)return fight(dt);
 G.line+=clamp(set.hook-G.line,-8*dt,Math.max(8,G.b/5)*dt);
 const want=clamp(G.line-G.pat-man,.5,G.b-.04),old=G.z,fall=Math.max(lu.fall,hold>0?30:G.line>set.hook-.5?0:Math.max(8,G.b/5));
 G.z+=clamp(want-G.z,-(hold<0?30:14)*dt,fall*dt);G.vz=(G.z-old)/dt;const rv=hold?clamp(G.vz,-4,4):G.vz; // fish judge the jigging, not how quickly you change depth
 G.A+=(Math.abs(rv)-G.A)*(1-Math.exp(-dt/1.4));G.up+=(-rv-G.up)*(1-Math.exp(-dt/1.8));
 if(G.z>G.b-.08&&G.vz>.3)G.mud=6;G.mud=Math.max(0,G.mud-dt);
 // other anglers' sonar
 G.nbT-=dt;if(G.nb)G.nb.a+=dt*G.nb.v;if(G.nbT<0){if(G.nb){G.nb=null;G.nbT=rnd(40,90)}else{if(R()<p.nb)G.nb={k:1+(R()*5|0),a:0,v:rnd(60,140)};G.nbT=rnd(35,60)}}
 dry+=dt;rhythm(dt);const lk=luck();G.next-=dt*(1+lk)*(1+PAY*skill())*(1+Math.min(1,G.A)*.5+(G.mud?.5:0));if(G.next<0){if(G.fish.length<2)spawn();G.next=SCARCE*rnd(50,125)*(trip?.b.length&&!set.free?1.05:1)/clamp(p.sum,.35,1.25)}
 G.idle=G.fish.length?0:(G.idle||0)+dt;
 let load=0;
 for(const f of G.fish){const s=SP[f.id];f.age+=dt;const like=lu.like[f.id]*(1+lk*.35),dz=f.z-G.z,dist=Math.hypot(f.x,dz);let tz=G.b-f.home,sp=s.spd*.35;
  if(f.st=='charge'){charge(f,dt);if(G.fight)return;continue}
  // a lure being worked hard, or pulled away, is what sets one off
  f.cool-=dt;if(f.hot&&f.st!='leave'&&f.cool<0&&(G.A>.55||G.up>.6)&&dist<HOT[f.id][2]&&dist>3&&dz>-6&&Math.abs(f.x)<G.b*.12+2.5&&!G.fish.some(o=>o.bite||o.nib>0||o.st=='charge')&&R()<dt*.5*like){if(R()>(lu.like[f.id]/topLike(f.id))**2){f.hot=0;continue}f.st='charge';f.v=1;f.top=clamp(dist*.9,3.5,HOT[f.id][1]);f.chT=0;f.bite=f.nib=0}
  if(f.st=='cruise'){f.x+=f.vx*dt;
   const see=(4+Math.min(4,G.A*3)+(G.mud?3:0)+(f.id=='laker'?14:0)+(f.id=='crappie'?3:0));
   if(dist<see&&Math.abs(f.x)<G.b*.1+2&&R()<dt*.7*like*f.mood){f.st='look';f.age=0}
   if(Math.abs(f.x)>G.b*.14+5)f.gone=1}
  else if(f.st=='look'){
   const lift=dead(G.b,SPOT.sl,set.cone)+.35,seen=f.z<G.b-lift+.25||G.z>G.b-lift,near=dist<2&&seen,ideal=near?s.near*(f.id=='laker'?1:.85):s.call,q0=Math.log((G.A+.05)/(ideal+.05)),q=q0/(q0<0?1.1:near?.75:.9),m=Math.max(Math.exp(-q*q),G.A<ideal*6?Math.min(1,lk)*.6:0);
   const top=G.b-f.home-(f.climb??6),lost=G.z<top-1,run=near&&f.id!='laker'&&f.id!='pike'&&G.up>1.5;
   let di=m*.24*like*f.mood*(1.1-.35*(f.big||0))-.11;
   if(!lost&&dist<4&&G.up>(f.id=='laker'?.8:.15)&&G.up<(f.id=='laker'?5:1))di+=.1;            // easing it up and away
   if(lost)di-=.22;if(run)di-=.4;                                       // lure left its comfort zone, or was yanked away
   if(dz<-.5)di-=.1;                                                    // hook hanging below the fish
   if(near&&G.up<-.7)di-=.45;                                          // dropped on its head
   if(near&&G.A>s.near*5+1)di-=.2;
   if(f.age>30)di-=.05+(f.age-30)*.008; // nothing studies a lure forever
   if(!(f.nib>0)&&!f.bite)f.int=clamp(f.int+(near||f.int<.7?di:Math.min(di,0))*dt,0,1); // the last bit of interest is earned up close
   const gap=dz<-.5&&f.int<.5?0:(1-f.int)*(f.int>.75?.6:3.2);tz=Math.min(Math.max(G.z+gap,f.id=='laker'?0:top),G.b-.15);
   // a fish that is interested lifts off the bottom, so it shows as a mark of its own and the player has something to read
   if(!lost)tz=Math.min(tz,Math.max(G.z,G.b-lift));sp=s.spd*(.35+f.int*.9);
   f.x+=clamp(f.pass*.3*(1-f.int)-f.x,-.7*dt,.7*dt);
   if(f.int<.04){f.st='leave';if(dist<5&&!G.noteT)say(lost?'It would not follow that high, and turned back down.':run?'You pulled away and it gave up the chase.':'It lost interest and left. Try a different cadence on the next one.')}
   if(f.int>.85&&dist<.75&&!f.bite&&!(f.nib>0)&&!G.fish.some(o=>o.bite||o.nib>0)&&R()<dt*(Math.abs(G.vz)<.25?1.1:.4)){f.bite=0;f.nib=f.nib||rnd(.7,1.7);f.tick=0}
   // light taps first, then the rod tip loads
   if(f.nib>0){f.nib-=dt;tz=G.z;f.x*=.9;f.tick-=dt;if(f.tick<=0){f.tick=rnd(.22,.42);f.tap=.09;if(set.alert)flash('nib','Nibble... wait',.7);buzz([22,50,22]);SND.nib(.42)}f.tap-=dt;if(f.tap>0)load=.2;
    if(f.nib<=0){f.nib=0;f.bite=rnd(1.3,2.2);if(set.alert)flash('bite','BITE! Set the hook!',9);buzz([110,40,160,40,200])}}
   if(f.bite){f.bite-=dt;tz=G.z;f.x*=.8;load=.35+.3*Math.sin(f.age*22);if(f.bite<=0){f.bite=0;if(set.alert)flash('miss','It let go',1.4);f.int=R()<.35?.55:0;say('It let go. Fine if you meant to pass on it. Set sooner if you didn\'t.')}}}
  else{f.x+=f.side*.8*dt;if(Math.abs(f.x)>G.b*.14+4)f.gone=1}
  const oz=f.z;f.z=clamp(f.z+clamp(tz-f.z,-sp*dt,sp*1.2*dt),1.5,G.b-.12);f.vz=(f.z-oz)/dt}
 if(flK.startsWith('bite')&&!G.fish.some(f=>f.bite))flash('','',0);
 G.fish=G.fish.filter(f=>!f.gone);G.bend+=(load-G.bend)*Math.min(1,dt*14)}
// a fish that is wound up still turns away from the wrong lure
const topLike=id=>Math.max(...LURES.map(l=>l.like[id]));
function charge(f,dt){const oz=f.z,dz=G.z-f.z,D=Math.hypot(f.x,dz)||.01;f.v=Math.min(f.top,f.v+f.top*1.1*dt);f.chT+=dt;const k=Math.min(1,f.v*dt/D);
 f.x-=f.x*k;f.z=clamp(f.z+dz*k,1,G.b-.12);f.vz=(f.z-oz)/dt;
 if(Math.hypot(f.x,f.z-G.z)<.4){
  if(R()<(G.A>.3?.8:.45))return hookUp(f,1);
  buzz(130);G.bend=.45;f.st='look';f.int=.7;f.cool=rnd(1.5,3.5);f.x=.5*f.side;f.z=Math.min(G.b-.15,f.z+1.5);f.hot=R()<.6;say(`It slashed at your lure and missed.${f.hot?' Keep it moving, it may come back.':''}`,4)}
 else if(f.chT>4){f.st='look';f.int=.5;f.cool=4}}
function hookUp(f,slam){flash('on',slam?'SLAMMED IT! Fish on!':'FISH ON!',1.6);buzz(slam?[280,50,280,50,160]:200);SND.nib(slam?.95:.7,1);f.nib=0;f.st='look';acted=1;dry=0;G.fight={f,slam,ten:slam?.45:.5,over:0,slack:0,run:slam?1:0,runT:slam?1.6:1.2,from:f.z};G.fish=[f];f.x=0;f.bite=0;man=0;sheet(0);$('rig').classList.add('fighting');grip();say('')}
function strike(){if(document.querySelector('dialog[open]')||G.fight||G.drop||$('card').open)return;const f=G.fish.find(f=>f.bite);snap=1;
 if(f)hookUp(f)
 else{const n=G.fish.filter(f=>f.st=='look'&&Math.abs(f.z-G.z)<2.5);n.forEach(f=>{f.int-=.6;f.nib=0});say(n.length?set.alert?'Too early. That spooked it. Wait for the BITE flash.':'Too early. That spooked it. Wait for the hard knocks.':'Nothing there. Wait for a mark to slide up into your jig.')}}
function fight(dt){const F=G.fight;
 // with the camera on, a beaten fish is seen going up through the hole before the card opens
 if(F.out!=null){F.out+=dt;const L=F.f.len/12,q=clamp(F.out/(1.2+.12*L),0,1);F.up=(1.9+L)*q*q*(3-2*q);G.vz=0;if(q>=1)land(F);return}
 F.t=(F.t||0)+dt;if(F.t>.6&&!F.run&&!hold&&!F.auto){F.auto=1;FL.padWind?.()}const f=F.f,s=SP[f.id],pow=s.pow*(.65+.5*f.len/s.len[1]),big=clamp((f.len-s.len[0])/(s.len[1]-s.len[0]),0,1),tire=Math.max(.35,1-F.t/(25+35*big)); // big: 0 for the smallest of its kind, 1 for a trophy. Every fish tires as the fight goes on
 F.runT-=dt;if(F.runT<0){F.slam=0;F.run=F.run?0:1;F.runT=F.run?rnd(.7,1.8)*(1+.6*big)*(.5+.5*tire):rnd(1.2,3)*(1-.25*big)}
 // a good fish finds one more run when it sees the hole
 if(big>.45&&!F.bolt&&f.z<Math.min(7,G.b*.4)){F.bolt=1;F.run=1;F.runT=rnd(1.4,2)*(.8+.5*big);say('It saw the hole! Let it go.',2)}
 F.bz=(F.bz||0)-dt;if(F.bz<0&&(F.run||F.ten>.78)){F.bz=.16;buzz(F.ten>.78?110:45)}
 const reel=hold<0,to=(reel?F.run?.56:.5:.16)+F.run*(reel?Math.min(.5,pow*.85):pow*.35);F.ten+=(to-F.ten)*Math.min(1,dt*2);
 const v=F.run?pow*(reel?.8:3-1.3*big)*tire+.15:reel?-Math.max(2.4,G.b/9):.15;F.v=v; // nobody gains line on a running fish
 f.z=clamp(f.z+v*dt,.5,G.b-.3);f.x=Math.sin(performance.now()/500)*.4*F.run;G.z=Math.max(.5,f.z-.1);
 F.over=Math.max(0,F.over+(F.ten>.78?dt*(F.slam?.5:1):(.24*big-.45-(reel?0:.5*(1-big)))*dt)); // strain adds up over the fight and only eases slowly. Letting go rests the line, least of all with a trophy on
 F.slack=F.ten<.18?F.slack+dt:0;G.bend=F.ten;$('ten').style.left=clamp(F.ten,0,1)*100+'%';
 if(F.over>(1.25-.52*big**2.2)*(F.lim??=rnd(.8,1.2))){end('');redrop();flash('miss','The line snapped!',1.8);say('Let go of the reel when a fish runs. A new lure is tied on, so hold Out to send it down.',7)}else if(F.slack>3.5)end('Slack line, and it shook free. Keep some reel on it.');
 else if(f.z<1.2){if(cam&&FL.draw){Object.assign(F,{out:0,run:0,ten:.45});buzz([60,60,60]);say('Up through the hole it comes!',2)}else land(F)}}
function land(F){{const f=F.f,s=SP[f.id],lb=f.len**3/s.k,top=Math.max(0,...log.filter(l=>l.id==f.id).map(l=>l.len)),c={id:f.id,len:+f.len.toFixed(1),lb:+lb.toFixed(lb<1?2:1),at:SPOT.n};
  buzz([60,60,60,60,220]);log.unshift(c);log=log.slice(0,200);LK.caught();save();drawLog();end('');$('cardh').textContent=c.len+' in '+s.n.toLowerCase();const sc=scoring(),ok=!sc||room(c.id);$('keep').disabled=!ok;$('keep').textContent=ok?'Keep it':'Limit reached';$('cards').hidden=!sc;
  if(sc)$('cards').textContent=ok?`Worth ${points(c.id,c.len)} points${inBkt(c.id)?'':`, plus ${BONUS} for a new species`}. Bucket: ${trip.b.length} of ${SLOTS}.`:`You already kept your limit of ${LIM[c.id]} ${s.n.toLowerCase()}, so this one goes back.`;
  $('cardp').textContent=`About ${c.lb} lb. ${top?c.len>top?'Your biggest yet.':`Your best is ${top} in.`:'Your first one.'}${ok&&SPOT.b>30&&F.from>30?' Fish pulled up from deeper than 30 ft rarely survive release, so the Anglers\' Guide says not to catch and release there.':''}`;
  pop('card');$('cardfish').hidden=!FL.portrait;FL.portrait?.(f.id,f.len,$('cardfish'))}}
// a fish on the ice, or a broken line, means starting again at the top of the hole
function redrop(){Object.assign(G,{drop:1,z:0,line:0,vz:0,A:0,up:0,look:0,still:0,fish:[]});set.hook=hold=0;ui();spoolUi()}
function end(t){G.fight=null;G.fish=[];hold=0;G.line=Math.min(set.hook,Math.max(1,G.z));G.next=SCARCE*rnd(12,24);G.bend=0;$('rig').classList.remove('fighting');grip();if(t)say(t,6)}

const NARROW=()=>`Narrow beam sees fish tight to bottom, but only covers ${ds(across())} across. Press Beam to go wide again and find fish passing by.`;
// the coach's two tips on where the time goes: a hole whose main fish you can no longer keep, and a lure they care little for
const full4=()=>{const ids=open4();return ids.reduce((s,id)=>s+SPOT.mix[id],0)<.35*SPOT.sum},better=()=>{const ids=open4();if(!ids.length)return null;const b=LURES.map((l,i)=>lureFit(ids,i)),k=b.indexOf(Math.max(...b));return b[k]-b[set.lure]>.18?LURES[k]:null};
/* coach only talks about what the dial is showing */
let tip={k:'',t:'',till:0,hot:0},acted=0;
function coach(){let t,hot=0;if(!set.cone)G.nar=1;const Rg=rangeFt(G.b),bite=G.fish.find(f=>f.bite),jl=LURES[set.lure].echo+common(G.z,set);
 const LEAN=11,lv=f=>f.e+common(f.z,set)-beam(f.x,f.z,set),dz=dead(G.b,SPOT.sl,set.cone),buried=f=>f.z>G.b-dz-.05,turn=s=>performance.now()/1000%14<s,seen=G.fish.filter(f=>lv(f)>0&&f.z<Rg&&!buried(f)).sort((a,b)=>(b.st=='look')-(a.st=='look')||lv(b)-lv(a)),f=seen[0],close4=!G.drop&&!G.fight&&G.A>.6&&seen.find(f=>f.st=='look'&&f.id!='laker'&&f.z>G.z-.5&&f.z-G.z<2.1);
 if(G.fight){t=G.fight.slam?`${SP[G.fight.f.id].n} slammed it and hooked itself! Let it run, then hold In.`:G.fight.run?'It is running. Let go of the reel.':'Hold In on the reel to bring it up.';hot=G.fight.run}
 else if(bite&&set.hint&&set.alert){t='That is a bite. Set the hook!';hot=1}
 else if(set.hint&&set.alert&&G.fish.some(f=>f.nib>0)){t='Light taps are a nibble. Wait for the bite.';hot=1}
 else if(set.hint&&seen.some(f=>f.st=='charge')){t='Something is coming in fast! Keep that lure moving.';hot=1}
 else if(set.hint&&close4){t=`A fish is ${close4.z-G.z<1?'right at your lure':'just below your lure'}. Slow down now. Barely move the jig.`;hot=1}
 else if(G.noteT>0&&G.note)t=G.note;
 else if(!set.hint)t='Coach is off. Read the dial and wait for the bite.';
 else if(off())t='Your flasher is off. Turn the Range dial up to switch it on.';
 else if(G.drop&&Rg>=G.b&&tooLong())t='The range is too long, so everything is squeezed at the top. Turn the Range dial down until the bottom sits near the end.';
 else if(G.drop&&Rg>=G.b&&set.gain<wantGain()&&(!G.z||jl<=.5))t=`Gain is too low to show your lure${G.z?' at this depth':' down there'}. Press Gain, then turn Select up to about ${wantGain()}.`;
 else if(Rg>=G.b&&overGain()&&(G.drop?!G.z:!f&&turn(7)))t=`Only ${ds(G.b)} of water here, so marks come back strong. Turn the gain down to about ${wantGain()+1} for a cleaner dial.`;
 else if(G.drop&&Rg>=G.b&&!G.z){if(f)G.saw=1;t=f?`${seen.length>1?'Marks':'A mark'} at ${ds(f.z)}${G.b-f.z<4?', near bottom':''}. Fish are here. Hold Out on the reel to drop your lure.`:G.look>8&&set.cone&&!G.nar?`Nothing showing yet. Fish within ${ds(dz,1)} of bottom are hidden inside the bottom mark on the wide beam. Press Beam to switch to the narrow one and check.`:G.look>8&&!set.cone&&turn(7)?NARROW():G.look<20?'Look for marks above the bottom. Fish show as a separate line. Hold Out on the reel when you want to drop.':G.saw?'That fish moved off. Drop your lure to call it back, or drill somewhere else.':'No fish under this hole. Tap the lake name up top and drill a new one, or drop your lure and wait.'}
 else if(G.drop&&Rg>=G.b&&hold>0)t=G.z<4?'Sinking. It will show once it drops out of the red surface clutter.':G.b-G.z<4?'Almost there. Let go a foot or two off the bottom.':`That moving line is your lure, at ${ds(G.z)}. Bottom is ${ds(G.b)}.`;
 else if(G.drop&&Rg>=G.b)t=G.z<2?'Your lure is still up by the ice. Hold Out on the reel to let more line out.':`Stopped at ${ds(G.z,1)}. Hold Out to keep going, or leave it there to start fishing.`;
 else if(G.drop&&Rg<G.b)t=`You drilled in ${ds(G.b)} of water, but the dial only reads to ${ds(Rg)}. Turn the Range dial up until the bottom shows.`;
 else if(Rg<G.b)t='No bottom on the dial. Turn the Range dial up until you see a thick red band.';
 else if(G.nb&&set.ir<G.nb.k)t='Marks sweeping around the dial are another angler\'s sonar. Press Noise, then turn Select up until they clear.';
 else if(jl<=0)t='Your jig isn\'t showing. Press Gain, then turn Select up until you see a thin line that moves when you jig.';
 else if(G.z>G.b-dz-.05)t=`Your lure is lost in the bottom mark. Reel up about ${ds(Math.max(.5,G.z-G.b+dz+.4),1)} until it shows as its own line.`;
 else if(set.gain*1.04-14>1.5)t='The dial is full of speckle. Turn the gain down until only the jig, fish and bottom remain.';
 else if(f){const d=ds(f.z),gap=f.z-G.z;
  if(f.st=='leave')t=`The mark at ${d} is fading and sliding away.`;
  else if(f.st=='cruise')t=lv(f)<8?`Thin, weak mark near ${d}. A small fish, or one at the edge of the cone.`:lv(f)>17?`Thick red mark at ${d}. That is a good fish. Work the jig to call it over.`:`Solid mark at ${d}, moving through. Work the jig to call it over.`;
  else if(gap<-.5)t='The fish is above your hook. Reel up past it.';
  else if(gap<3&&f.id=='laker')t=G.A<3?'Lake trout chase. Speed up with long strokes, or reel it away.':'It is chasing. Keep that lure moving.';
  else if(gap<3.5&&lv(f)<LEAN&&Math.floor(performance.now()/5000)%2)t='Thin mark, so likely a small fish. To pass on it, reel up fast or just don\'t set the hook.';
  else if(gap<1)t=G.A>SP[f.id].near*5+.5?'It is right under the jig. Calm the cadence down.':f.int>.6?'Nose to the jig. Ease it up a few inches, then hold.':'It is looking. Barely move the jig, or lift it slowly away.';
  else if(f.vz<-.06)t=`A mark is climbing off the bottom, now at ${d}. Keep doing that.`;
  else t=f.int<.2?`The mark at ${d} is losing interest. Change the cadence.`:`A fish at ${d} is watching from ${ds(gap)} below.`}
 else if(G.fish.some(f=>buried(f)&&lv(f)>0)&&!set.cone)t='The bottom mark can still hide a fish lying flat on it. Jig to lift it off the bottom.';
 else if(weedy()&&performance.now()/1000%70<9)t='Thin marks that flicker above the bottom and stay at the same depth are weeds, not fish. Tap the ? button to check.';
 else if(set.cone&&dz>.35&&G.bt>90&&G.bt%100<12)t=`Fish within ${ds(dz,1)} of bottom are hidden in its mark. Press Beam to split them out.`;
 else if(!set.cone&&G.bt>45&&G.bt%60>48)t=NARROW();
 else if(scoring()&&G.idle>12&&full4())t='You have your limit of the main fish here. Open the lake map and drill somewhere else, over water that suits another kind.';
 else if(G.idle>25&&G.idle%60<34&&better())t=`Fish here would rather have the ${better().s.toLowerCase()}. Tap the lake name up top to change lures.`;
 else t=G.idle>110?'No marks for a while. Open the lake map and drill somewhere else.':skill()>.55?'Good spot, right lure, good rhythm. Fish will come quicker. Keep it up.':G.A>.9?'Only your jig and the bottom so far. Good jigging, keep calling them in.':'Only your jig and the bottom. Jig harder to call fish in.';
 // a tip stays up long enough to read. A bite, a new note or something the player just did replaces it at once
 {const n=performance.now(),k=t.replace(/[\d.]+/g,'#');if(k!=tip.k){if(!hot&&!tip.hot&&!acted&&t!==G.note&&n<tip.till)t=tip.t;else tip={k,t,hot,till:n+1800+t.split(' ').length*330}}else tip.t=t;acted=0}
 // the meter under the tip shows how the game reads your jigging, where a thumb on the grip cannot hide it
 {const a=G.A,k=a<.12?0:a<.9?1:a<2.4?2:3,E=[0,.12,.9,2.4,5.5],q=(k+clamp((a-E[k])/(E[k+1]-E[k]),0,1))/4;rig.classList.toggle('jigs',!G.fight&&!G.drop&&!off());$('jigp').style.left=`calc(${(q*100).toFixed(1)}% - ${(q*4).toFixed(1)}px)`;if($('jig').dataset.k!=k){$('jig').dataset.k=k;$('jig').setAttribute('aria-label','Your jigging: '+['still','gentle','lively','hard'][k])}}
 grip()
 cue(t);if(!open)t=t.replace(/\. (Press|Turn) (Gain|Noise|Beam|the Range|the gain)/,(m,a,b)=>`. Tap the flasher, then ${a.toLowerCase()} ${b}`).replace(', then turn Select',' and turn Select');
 if($('msg').textContent!==t)$('msg').textContent=t;$('coach').className=hot?'hot':'';rig.classList.toggle('news',!set.hint&&G.noteT>0&&!!G.note)}

// light up the control the tip is talking about
function cue(t){const on=/Press Beam/.test(t)?'key-beam':/Press Noise/.test(t)?U.fn=='noise'?'select-up':'key-noise':/Press Gain/.test(t)?U.fn=='gain'?'select-up':'key-gain':/gain down/.test(t)?U.fn=='gain'?'select-dn':'key-gain':/Range dial up/.test(t)?'range-up':/Range dial down/.test(t)?'range-dn':/[Hh]old(ing)? Out/.test(t)?'down':/Hold In|Reel up/.test(t)?'up':'';
 for(const k of['key-beam','key-noise','key-gain','select-up','select-dn','range-up','range-dn','up','down'])$(k).classList.toggle('tip',k==on)}
/* ---------- controls ---------- */
// the two dials: Range has five stops, Select turns freely and works on whichever key is active
const wake=()=>{U.fnT=9;buf=null;ui()};
const dead0=()=>off()&&(say('The flasher is off. Turn the Range dial up to switch it on.',3),1);
const DIAL={range(d){acted=1;if(off()&&d>0)G.noteT=0;const was=set.range;set.range=clamp(was+d,0,4);if(set.range!=was)click(12);buf=null;ui();save()},
 select(d){acted=1;U.spin+=d;click(7);if(dead0())return;const f=U.fn||(U.fn=U.zoom?'zoom':U.target?'target':'gain'),Rg=rangeFt(G.b);
  if(f=='gain')set.gain=clamp(set.gain+d,1,25);if(f=='noise')set.ir=clamp(set.ir+d,0,10);
  if(f=='zoom')U.zt=clamp(U.zt+d*zoomFt(Rg)/10,0,Rg-zoomFt(Rg));if(f=='target')U.tz=clamp(U.tz+d*Rg/160,0,Rg);wake();save()}};
const done=()=>{U.fn='';buf=null;ui()};
const KEYS={zoom(){U.zoom=!U.zoom;U.fn=U.zoom?'zoom':'';const z=zoomFt(rangeFt(G.b));U.zt=Math.max(0,G.b-z*.85);wake()},gain(){U.fn=U.fn=='gain'?'':'gain';wake()},noise(){U.fn=U.fn=='noise'?'':'noise';wake()},
 beam(){set.cone=1-set.cone;G.bt=0;wake();save();say(set.cone?`Wide beam, 240 kHz. It covers ${ds(across())} across at the bottom, so it is best for finding fish.`:`Narrow beam, 455 kHz. It covers ${ds(across())} across at the bottom, so it is best for splitting fish from the bottom.`,5)},target(){U.target=!U.target;U.fn=U.target?'target':'';U.tz=G.z;wake()},color(){set.pal=(set.pal+1)%3;wake();save();strips()}};
const HOLD={gain(){set.lite=1-set.lite;wake();save()},noise(){set.met=1-set.met;U.zoom=U.target=0;U.fn='';wake();save()},beam(){U.volt=4;buf=null}};
$('hits').innerHTML=`<div class="hit" id="k-range" role="slider" tabindex="0" aria-label="Power and range dial"></div><div class="hit" id="k-select" role="slider" tabindex="0" aria-label="Selection dial"></div>`+Object.keys(KEYS).map(k=>`<div class="hit key" id="h-${k}"></div>`).join('');
for(const k of['range','select']){const e=$('k-'+k),go=DIAL[k];let y0=null,n=0,mv=0;
 $(k+'-dn').onclick=()=>go(-1);$(k+'-up').onclick=()=>go(1);
 e.onpointerdown=v=>{if(v.pointerType=='mouse')e.setPointerCapture(v.pointerId);y0=v.clientY-v.clientX;n=0;mv=0};
 e.onpointermove=v=>{if(y0==null)return;const t=Math.round((y0-(v.clientY-v.clientX))/(k=='range'?24:11));if(t!=n){go(t-n);n=t;mv=1}};
 e.onpointerup=e.onpointercancel=()=>{if(y0!=null&&!mv&&k=='select')done();y0=null};
 e.onkeydown=v=>{const d={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[v.key];if(d){v.preventDefault();go(d)}if(v.key=='Enter')done()};
 e.addEventListener('wheel',v=>{v.preventDefault();go(v.deltaY<0?1:-1)},{passive:false})}
$('select-ok').onclick=done;
// the big dials: drag around them like the real thing, or tap the left or right side for one click
for(const[k,st]of[['range',27.7],['select',14]]){const e=$('d-'+k);let a0=null,acc=0,mv=0;const ang=v=>{const r=e.getBoundingClientRect();return Math.atan2(v.clientY-r.top-r.height/2,v.clientX-r.left-r.width/2)*57.3};
 e.onpointerdown=v=>{if(v.pointerType=='mouse')e.setPointerCapture(v.pointerId);a0=ang(v);acc=mv=0};
 e.onpointermove=v=>{if(a0==null)return;const a=ang(v);let d=a-a0;if(d>180)d-=360;if(d<-180)d+=360;a0=a;acc+=d;while(Math.abs(acc)>=st*.8){const s=Math.sign(acc);DIAL[k](s);acc-=s*st;mv=1}};
 e.onpointerup=v=>{if(a0!=null&&!mv&&Math.abs(acc)<8){const r=e.getBoundingClientRect();DIAL[k](v.clientX<r.left+r.width/2?-1:1)}a0=null};e.onpointercancel=()=>a0=null;e.oncontextmenu=v=>v.preventDefault();
 e.addEventListener('wheel',v=>{v.preventDefault();DIAL[k](v.deltaY<0?1:-1)},{passive:false})}
for(const k in KEYS)for(const e of[$('key-'+k),$('h-'+k)]){let t=0,held=0;const off=()=>{clearTimeout(t);setTimeout(()=>{if(FL.press==k)FL.press=''},130)};
 e.onpointerdown=()=>{held=0;FL.press=k;clearTimeout(t);if(HOLD[k])t=setTimeout(()=>{held=1;if(!dead0())HOLD[k]()},650)};e.onpointerup=e.onpointerleave=e.onpointercancel=off;e.oncontextmenu=v=>v.preventDefault();
 e.onclick=()=>{acted=1;if(!held){click(15);if(!dead0())KEYS[k]()}held=0}}
const cyc=id=>$(id).onclick=()=>{set[id]=1-set[id];ui();save();if(id=='snd'){SND.set(set.snd);mute()}if(id=='buzz')buzz([40,60,120]);if(id!='snd'||!set.snd)deaf()},
 deaf=()=>{if(!set.alert&&!set.snd&&!(set.buzz&&HAP))say('With Bite alert, Sound and Buzz all off, only the dial shows a bite. Turn Sound on to hear it.',7)};['snd','buzz','alert'].forEach(cyc);
// tap a tip and the coach folds away to a megaphone, which leaves the jigging meter and more room for the flasher
const coachTo=v=>{set.hint=v;ui();save();mini();coach()},mini=()=>{rig.classList.toggle('mini',!set.hint);const c=$('coach');c.setAttribute('aria-expanded',!!set.hint);set.hint?c.removeAttribute('aria-label'):c.setAttribute('aria-label','Show coaching tips');lay()};
$('hint').onclick=()=>coachTo(1-set.hint);$('coach').onclick=()=>{click(7);coachTo(1-set.hint)};$('coach').onkeydown=e=>{if(e.key==' '||e.key=='Enter'){e.preventDefault();coachTo(1-set.hint)}};$('night').onclick=()=>{set.time=set.time==2?0:2;set.night=set.time==2?1:0;SPOT=LK.current();ui();save()};
if(!HAP)$('buzz').disabled=true;
/* tilt to jig: raising the top of the phone lifts the rod tip, a quick upward snap sets the hook */
{let on=0,held=0,zero=null,seen=0,lastA=null,lastT=0,perm=null,cool=0;const b=$('tilt'),lbl=t=>b.querySelector('small').textContent=t;
 const ask=()=>window.claude?.use?window.claude.use('permissions').then(p=>perm=p).catch(()=>null):Promise.resolve(null);ask();
 const angle=e=>{const s=screen.orientation?.angle??window.orientation??0;return s==90?-e.gamma:s==270||s==-90?e.gamma:e.beta};
 const hit=()=>{const n=performance.now();if(n<cool)return;if(G.fish.some(f=>f.bite||f.nib>0)){cool=n+900;strike()}};
 const ori=e=>{if(e.beta==null)return;seen=1;const a=angle(e),n=performance.now();if(zero==null)zero=a;let d=a-zero;if(d>180)d-=360;if(d<-180)d+=360;const dt=(n-lastT)/1000;
  if(lastA!=null&&dt>.004&&dt<.2){if((a-lastA)/dt>230)hit();zero+=d*Math.min(1,dt/10)}lastA=a;lastT=n;
  // about 20 degrees to the foot. A little slack swallows the shake of a hand, so holding still really is still
  held=clamp(held,d-.8,d+.8);if(on&&!G.fight){const m=clamp(held/20,-1,2.5);man+=(m-man)*(1-Math.exp(-Math.min(.1,Math.max(0,dt))/.08))}};
 const mot=e=>{const a=e.acceleration;if(!a||a.x==null)return;seen=1;if(Math.hypot(a.x,a.y,a.z)>17)hit()};
 const stop=t=>{on=tilt=0;man=0;removeEventListener('deviceorientation',ori);removeEventListener('devicemotion',mot);b.setAttribute('aria-pressed',false);lbl(t);grip()};
 FL.tilt={ori,mot};
 // quiet: the automatic start with the first tap of the game, which falls back to the rod grip without a fuss
 const begin=async quiet=>{if(on)return;lbl('Starting');
  try{ // iPhones need this called straight from the tap
   const q=[self.DeviceMotionEvent,self.DeviceOrientationEvent].filter(c=>c?.requestPermission).map(c=>c.requestPermission());
   let ok=IOS&&q.length?(await Promise.allSettled(q)).every(v=>v.value=='granted'):true;
   if(perm?.request){const st=await Promise.resolve(perm.state?.('motion')).catch(()=>'');if(st!='granted'&&st!='unavailable'){lbl('Tap again');await perm.request(['motion'])}}
   if(!ok&&q.length&&!perm){stop('Blocked');return say('Motion was not allowed, so slide the rod grip to jig. To try tilt again, reopen the page and tap Allow.',7)}
  }catch{}
  on=tilt=1;held=0;zero=lastA=null;seen=0;addEventListener('deviceorientation',ori);addEventListener('devicemotion',mot);b.setAttribute('aria-pressed',true);lbl('On');grip();
  setTimeout(()=>{if(on&&!seen){stop('Not here');if(!quiet)say('No motion signal here. It works when you open this page in your phone\'s web browser, not inside the Claude app.',8)}},quiet?6000:1500)};
 b.onclick=()=>{if(on){set.tilt=0;save();stop('Off')}else{set.tilt=1;save();begin()}};FL.tilt.begin=begin}
// jigging by tilt means no touches for minutes at a time, so keep the screen from going to sleep
let lock=null;const awake=async()=>{try{if(!document.hidden&&(!lock||lock.released))lock=await navigator.wakeLock?.request('screen')}catch{}};document.addEventListener('visibilitychange',()=>{if(splash)return;if(document.hidden)save();else awake()});addEventListener('pagehide',()=>{if(!splash)save()});
$('cam').onclick=()=>{cam=1-cam;$('cam').setAttribute('aria-pressed',!!cam);lay()};
// controls stay out of the way until the flasher (or the hook depth) is tapped
let open=0;const rig=$('rig');
const tab=i=>{$('panel').dataset.tab=i;for(const q of[0,1])$('tab'+q).setAttribute('aria-pressed',q==i);$('panel').scrollTop=0;lay()};
const sheet=(o,i)=>{open=o;if(i!=null)tab(i);rig.classList.toggle('open',!!o);$('tapu').setAttribute('aria-expanded',!!o);if(o&&!set.tip){set.tip=1;save()}rig.classList.toggle('tipped',!!set.tip);lay()};
// the part of the screen the interface leaves free: scene.js frames the flasher and the hole inside it
function lay(){const H=rig.clientHeight,dk=rig.querySelector('.act').offsetHeight,pn=$('panel'),side=pn.offsetWidth<rig.clientWidth*.7;rig.style.setProperty('--dock',dk+'px');
 FL.pad={t:FL.lesson.on?FL.lesson.top():$('coach').offsetTop+(!set.hint?(H>520?50:46):(H>520?60:34)+(open?0:36)),b:open&&!side?dk+pn.offsetHeight:dk+4,r:open&&side?pn.offsetWidth:0,near:open&&!side?1:0,dock:dk}}
new ResizeObserver(lay).observe(rig);new ResizeObserver(lay).observe($('panel'));
$('tapu').onclick=()=>sheet(open?0:1,0);$('pclose').onclick=()=>{sheet(0);$('tapu').focus({preventScroll:true})};for(const q of[0,1])$('tab'+q).onclick=()=>tab(q);tab(0);
$('guideb').onclick=()=>$('guide').showModal();$('gclose').onclick=()=>$('guide').close();
addEventListener('keydown',e=>{if(e.key=='Escape'&&open&&!document.querySelector('dialog[open]'))sheet(0)});
$('lure').innerHTML=[1,4,2,3,0].map(i=>`<option value="${i}">${LURES[i].n}</option>`).join('');
// a new hole, or new season or time at the same one
const powerOff=()=>{set.range=0;set.gain=1;set.ir=0;set.cone=1;U.fn='';U.fnT=U.zoom=U.target=U.volt=0;U.spin=-10;buf=null};
const drill=()=>{SND.drill();FL.clearIce?.();SPOT=LK.current();$('rig').classList.remove('fighting');set.night=set.time==2?1:0;powerOff();set.tip=0;newSpot(0,1);sheet(0);grip();ui();save();say('Hole drilled. Set up your flasher, then drop your lure.',4)};
LK.init(set,holes,{save:()=>save(),drill,home:()=>home(),// back to the same hole: no drilling and the flasher keeps its settings, but the lure has to go down again
 back(){SPOT=LK.current();set.night=set.time==2?1:0;redrop();save();say(off()?'Back at your hole. Turn the flasher on, then hold Out to lower your lure.':'Back at your hole. Hold Out to send your lure down.',5)}});$('spot').onclick=()=>G.fight?say('You have a fish on. Land it before you open the map.',4):LK.open();
$('lure').onchange=e=>{set.lure=+e.target.value;save()};
// the reel: hold the spool side and the bail opens, so line falls until you let go, hold the handle and it winds in
function press(d){if(hold===d)return;hold=d;holdT=0;acted=1;if(d>0||G.fight)G.noteT=0;if(G.drop)return;if(!G.fight){set.hook=clamp(set.hook+d*.25,1,G.b);ui()}}
const rel=()=>{if(!hold)return;if(G.drop&&hold>0&&holdT<.4&&G.z<3)say('Keep holding Out. The lure drops until you let go.',4);// the line stops where the lure is, the moment you let go
 if(!G.drop&&!G.fight&&holdT>.25){set.hook=G.line=clamp(G.z+G.pat+man,1,G.b);ui()}hold=0;save()};
for(const[i,d]of[['up',-1],['down',1]]){const b=$(i);b.onpointerdown=e=>{if(e.pointerType=='mouse')b.setPointerCapture(e.pointerId);press(d)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=rel;b.oncontextmenu=e=>e.preventDefault();
 b.onkeydown=e=>{if(e.key==' '||e.key=='Enter'){e.preventDefault();if(!e.repeat){b.kd=1;press(d)}}};b.onkeyup=()=>{b.kd=0;rel()};b.onblur=()=>{if(b.kd){b.kd=0;rel()}}} // losing focus only lets go of a key, never of a thumb that has moved to the grip
// the grip: slide to jig, flick up (or press again) on a bite to set the hook, hold to reel once a fish is on
let tilt=0;
function grip(){const now=!G?.fight&&set.alert&&set.hint&&G?.fish.some(f=>f.bite),pull=G?.fight?.run&&hold<0,t=G?.fight?G.fight.run?['Let go!','It is running']:['Hold to reel','Let go when it runs']:now?['Set the hook!',tilt?'Snap the phone up, or tap here':'Flick up, or tap here']:tilt?['Keep your thumb here','Tip the phone to jig, snap it up to set the hook']:['Rod grip','Slide to jig, flick up to set the hook'];$('pad').classList.toggle('now',!!(now||pull));if($('gript').textContent!=t[0])$('gript').textContent=t[0];if($('gripd').textContent!=t[1])$('gripd').textContent=t[1]}
{const p=$('pad');let y=null,h=[],own=0;const wind=()=>{own=1;press(-1)};FL.padWind=()=>{if(y!=null&&!own)wind()}; // a thumb already resting on the grip when the fish hits starts reeling

 p.onpointerdown=e=>{own=0;y=e.clientY;h=[[e.timeStamp,y]];if(e.pointerType=='mouse')p.setPointerCapture(e.pointerId);p.classList.add('on');if(!G.fight&&G.fish.some(f=>f.bite))strike();if(G.fight)wind()};
 p.onpointermove=e=>{if(y==null||G.fight)return;h.push([e.timeStamp,e.clientY]);while(h.length>2&&e.timeStamp-h[0][0]>110)h.shift();
  const up=h[0][1]-e.clientY,dt=(e.timeStamp-h[0][0])/1000;if(!tilt)man=clamp((y-e.clientY)/45,-1,2.5);
  if(up>32&&up/Math.max(dt,.016)>340&&G.fish.some(f=>f.bite||f.nib>0)){strike();if(G.fight)wind()}};
 p.onpointerup=p.onpointercancel=()=>{if(y==null)return;y=null;if(!tilt)man=0;if(own){own=0;rel()}p.classList.remove('on')};p.oncontextmenu=e=>e.preventDefault()}
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||splash||e.target.tagName=='SELECT'||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();if(e.repeat)return;if(k=='w')press(-1);if(k=='s')press(1);if(k=='j')snap=1;if(k=='f')strike()});
addEventListener('keyup',e=>{if('ws'.includes(e.key.toLowerCase()))rel()});addEventListener('blur',rel);
// only a fish you keep ends up on the snow. A back swipe or a tap left over from reeling must not choose for you
let kept=0,chose=0,upT=0;const early=()=>performance.now()-upT<500,pop=d=>{upT=performance.now();$(d).showModal()};$('letgo').onclick=()=>{if(early())return;chose=1;$('card').close()};$('keep').onclick=()=>{if(early())return;kept=chose=1;$('card').close()};
$('card').addEventListener('cancel',e=>e.preventDefault());$('card').addEventListener('close',()=>{if(!chose)return $('card').showModal();chose=0;const c=log[0];if(kept)FL.keepFish?.();const add=kept&&c&&scoring()&&room(c.id);if(add)trip.b.push({id:c.id,len:c.len,lb:c.lb});if(c){c.kept=kept;save();drawLog()}say(add?`In the bucket: ${trip.b.length} of ${SLOTS}, ${score(trip.b)} points. Hold Out to send your lure back down.`:(kept?'Kept.':'Released.')+' Hold Out to send your lure back down.',5);kept=0;redrop();chip();if(scoring()&&(trip.b.length>=SLOTS||trip.t<=0))finish()});
// the bucket: a look inside during the trip, the score at the end of it
const row=(a,b,cl)=>{const l=document.createElement('li'),x=document.createElement('span'),y=document.createElement('b');x.textContent=a;y.textContent=b;if(cl)l.className=cl;l.append(x,y);return l};
// how each kept fish stands in the bucket, tail up: turn, shift across, shift down
const LIE=[[82,-8,0],[104,26,8],[72,-36,10],[96,9,22],[88,-22,26]],FROW=['walleye','perch','pike','laker','whitefish','burbot'];let inb='';
function chip(){const on=scoring(),b=$('bktb');b.hidden=!on;const n=on?trip.b.length:0;
 if(on){$('bktn').textContent=`${n} of ${SLOTS}`;$('bktt').textContent=mmss(trip.t);b.classList.toggle('low',trip.t<=60);b.setAttribute('aria-label',`Your bucket: ${n} of ${SLOTS} fish. Open it`)}
 const k=on?trip.b.map(c=>c.id).join():'';if(k!=inb){inb=k;$('bktf').innerHTML=on?trip.b.map((c,i)=>{const[a,x,y]=LIE[i%LIE.length];return`<i style="background-position:0 ${FROW.indexOf(c.id)*20}%;transform:translate(${x}%,${y}%) rotate(${a}deg);z-index:${i}"></i>`}).join(''):''}}
// a small picture of each kept fish, taken once with the catch camera
const pics={},pic=c=>{if(!FL.portrait)return null;return pics[c.id+c.len]??=(()=>{const a=document.createElement('canvas'),b=document.createElement('canvas');FL.portrait(c.id,c.len,a);b.width=216;b.height=120;b.getContext('2d').drawImage(a,a.width*.1,a.height*.1,a.width*.8,a.height*.8,0,0,216,120);return b})()};
/* ---------- what am I seeing? the dial held still, with every mark named and explained ---------- */
function marks(){const L=[],Rg=rangeFt(G.b),c0=common(4,set),dz=dead(G.b,SPOT.sl,set.cone),add=(k,z,name,head,text)=>L.push({k,z,name,head,text}),lv=f=>f.e+common(f.z,set)-beam(f.x,f.z,set);
 if(off())return L;
 const cl=(11+c0)/13;if(cl>.3)add('sky',cl/2,'Clutter',`Surface clutter, down to ${ds(cl,1)}`,'Always there. It is sound bouncing around the hole and the ice, not fish. Turning Gain down shrinks it.');
 const jl=G.z>.4?LURES[set.lure].echo+common(G.z,set):-9,sunk=G.z>G.b-dz-.05;
 if(G.z<=.4)add('note',null,'','Your lure is out of the water','Hold Out on the reel to drop it, and you will see it slide around the dial.');
 else if(G.z>Rg||jl<=0)add('note',null,'','Your lure is not showing',G.z>Rg?'It is deeper than the dial reads. Turn Range up.':'The signal is too weak. Turn Gain up until a thin line appears that moves when you jig.');
 else if(sunk)add('note',null,'','Your lure is hidden in the bottom mark',`It is at ${ds(G.z,1)}, too close to bottom to stand apart. Reel up a little.`);
 else add('lure',G.z,'Lure',`Your lure, ${ds(G.z,1)}`,'The one mark that moves exactly when you jig. Lift the rod and it slides toward the surface.');
 let n=0;for(const f of[...G.fish].sort((a,b)=>a.z-b.z)){const q=lv(f),D=Math.hypot(f.x,f.z);if(q<=0||D>Rg||f.z>G.b-dz-.05)continue;n++;const gap=f.z-G.z,A=G.A,laker=f.id=='laker',wet=G.z>.4&&!G.drop;
  const size=q>17?'Thick, strong mark: likely a good fish, close to the middle of your beam.':q>9?'Solid mark: a medium fish, or a bigger one a little off to the side.':'Thin, weak mark: a small fish, or one at the edge of your beam.';
  const act=f.bite?'It has your lure. Set the hook!':f.nib>0?'It is nibbling. Wait for the bite, then set the hook.':!wet?'It is just passing. Get your lure down to it.':f.st=='charge'?'It is racing at your lure. Keep the lure moving!':f.st=='leave'?'It lost interest and is swimming off. Next time, slow down sooner.':f.st=='cruise'?'It has not noticed your lure. Jig with bigger strokes to call it over.':
   gap<-.5?'It is above your lure. Reel up past it, because fish look up to feed.':laker?'It is chasing. Keep the lure moving fast, or reel up away from it.':gap<2?(A>SP[f.id].near*5+.5?'It is right there looking, but your lure is moving too much. Slow right down.':f.int>.6?'It is right there and interested. Hold almost still, or lift a few inches very slowly.':'It is studying your lure. Use tiny movements, or lift slowly to make it follow.'):f.vz<-.06?'It is rising toward your lure. Keep doing what you are doing.':'It has seen your lure but is holding back. Tease it with short, gentle lifts.';
  add('fish',D,'Fish',`${n>1?'Another fish':'A fish'}, ${ds(f.z,1)}${wet?Math.abs(gap)<.4?', right at your lure':`, ${ds(Math.abs(gap),1)} ${gap>0?'below':'above'} your lure`:''}`,size+' '+act)}
 const w=G.weeds.filter(w=>w.e+common(w.z,set)>0&&w.z<Math.min(Rg,G.b-dz));if(w.length){const z=w.map(v=>v.z),a=Math.min(...z),b=Math.max(...z);add('weed',(a+b)/2,'Weeds',`Weeds, ${ds(a,1)} to ${ds(b,1)}`,`Thin marks that flicker but never change depth, bunched up just above bottom. A fish mark is steadier, and it moves up or down.${set.cone?' The narrow beam picks up fewer of them.':''}`)}
 if(G.b<=Rg)add('bed',G.b+Rg*.02,'Bottom',`Bottom, ${ds(G.b,1)}`,`The thick band that never moves. A fish within ${ds(dz,1)} of it is hidden inside the band${set.cone?', so try the narrow Beam to split it out':''}.`);
 else add('note',null,'','The bottom is not on the dial',`It is ${ds(G.b)} deep here, but the dial only reads to ${ds(Rg)}. Turn Range up.`);
 if(G.b*2<Rg&&common(G.b,set)>2)add('sky',G.b*2+Rg*.01,'Echo',`Second echo, ${ds(G.b*2)}`,'The same bottom again. The sound bounced to the ice and back twice. Ignore it.');
 if(G.nb&&set.ir<G.nb.k){add('noise',0,'Not fish','Spinning marks: another sonar','Someone nearby is running a flasher too, and yours is picking up its pings. That is interference, not fish. A fish holds at one depth, but these keep circling the dial. To clear them, press Noise, then turn Select up one click at a time until they stop.');L.at(-1).at=[0,1,2,3].map(sweep)}
 if(overGain()&&set.gain*1.04-14<=1.5)add('note',null,'','More gain than you need',`In ${ds(G.b)} of water the marks are strong already. Gain ${wantGain()+1} is plenty, and it shrinks the clutter and the fat marks.`);
 if(set.gain*1.04-14>1.5)add('note',null,'','Speckle all over','Gain is too high. Turn it down until only solid marks are left.');
 if(!n)add('note',null,'','No fish showing right now',G.drop?'Give it a few seconds. If nothing shows, you can still drop your lure and call them in.':'Jig with bigger strokes to call one in. If nothing comes for a few minutes, try another spot.');
 return L}
// where another flasher's pings land on the ring right now
const sweep=k=>(G.nb.a+k*131+k*k*17)%N;
const MK={noise:'#c9a2ff',sky:'#a9bac2',lure:'#ffffff',fish:'#ffb060',weed:'#7fdc7a',bed:'#ff6a55'};
function see(){const c=$('seec'),r=Math.min(3,devicePixelRatio||1),dlg=$('see'),L=marks();dlg.showModal();const w=c.clientWidth,h=c.clientHeight;c.width=w*r;c.height=h*r;const x=c.getContext('2d');x.scale(r,r);
 const q=document.createElement('canvas');q.width=q.height=art.w||720;drawDial(q.getContext('2d'),q.width,0,1);const cx=w/2,cy=h/2,R0=Math.min(h/2-10,w/2-74);x.save();x.beginPath();x.arc(cx,cy,R0,0,7);x.clip();x.drawImage(q,cx-R0,cy-R0,R0*2,R0*2);x.restore();
 // names sit beside the dial, each with a line to its mark, nudged apart where they would touch
 const m=dialMap(),ang=z=>(m.h?(z/m.Rg*(m.h-8)+m.h+4)/N:z/m.Rg)*6.28319,NZ=L.find(p=>p.k=='noise')?.at.map(i=>(i+2.5)/N*6.28319)||[],P=L.filter(p=>p.z!=null&&p.z<=m.Rg*1.02).map(p=>{const a=p.at?NZ.reduce((a,b)=>Math.sin(b)-Math.abs(Math.cos(b))*.3>Math.sin(a)-Math.abs(Math.cos(a))*.3?b:a):ang(p.z);return{...p,a,s:Math.sin(a)>=0?1:-1,y:cy-Math.cos(a)*(R0+8)}});
 for(const s of[1,-1]){const g=P.filter(p=>p.s==s).sort((a,b)=>a.y-b.y);g.forEach((p,i)=>{if(i)p.y=Math.max(p.y,g[i-1].y+19)});let lim=h-10;for(let i=g.length;i--;){g[i].y=Math.max(12,Math.min(g[i].y,lim));lim=g[i].y-19}}
 x.textBaseline='middle';x.font='700 15px Barlow,sans-serif';for(const p of P){const ex=cx+p.s*(R0+13),mx=cx+Math.sin(p.a)*R0*.88,my=cy-Math.cos(p.a)*R0*.88;x.strokeStyle='#000a';x.lineWidth=4;const ln=()=>{x.beginPath();x.moveTo(mx,my);x.lineTo(cx+p.s*Math.max(Math.abs(Math.sin(p.a))*(R0+5),4),cy-Math.cos(p.a)*(R0+5));x.lineTo(ex,p.y);x.stroke()};ln();x.strokeStyle=x.fillStyle=MK[p.k];x.lineWidth=1.8;ln();x.beginPath();x.arc(mx,my,3.4,0,7);x.fill();x.textAlign=p.s>0?'left':'right';x.fillText(p.name,ex+p.s*4,p.y)}
 for(const a of NZ){x.strokeStyle='#000a';x.lineWidth=5;const c=()=>{x.beginPath();x.arc(cx+Math.sin(a)*R0*.88,cy-Math.cos(a)*R0*.88,8,0,7);x.stroke()};c();x.strokeStyle=MK.noise;x.lineWidth=2.2;c()}
 const u=$('seel');u.textContent='';if(off())L.push({k:'note',head:'Your flasher is off',text:'Turn the Range dial up one click to switch it on.'});const o={noise:-1,fish:0,lure:1,weed:2,bed:3,note:4,sky:5};
 for(const p of L.sort((a,b)=>o[a.k]-o[b.k])){const l=document.createElement('li'),b=document.createElement('b'),t=document.createElement('p');b.textContent=p.head;t.textContent=p.text;l.style.borderColor=MK[p.k]||'#55646c';l.append(b,t);u.append(l)}dlg.scrollTop=0}
$('seeb').onclick=see;$('seex').onclick=()=>$('see').close();
function bucket(){const d=trip.done,b=trip.b,u=$('bktl'),n=score(b);u.textContent='';for(const c of b){const l=row(`${SP[c.id].n}, ${c.len} in`,points(c.id,c.len),'f'),p=pic(c);if(p)l.prepend(p);u.append(l)}for(let i=b.length;i<SLOTS;i++)u.append(row('Empty','','none'));if(b.length)u.append(row(`${kinds(b)} ${kinds(b)>1?'different species':'species'}`,'+'+BONUS*kinds(b),'sum'));
 $('bkth').textContent=!d?'Your bucket':b.length>=SLOTS?'Bucket full':trip.t<=0?'Time is up':'Trip over';$('bkts').textContent=n+(n==1?' point':' points');
 const was=d?trip.was:best;$('bktm').textContent=d?!n?'No fish kept this time.':n>was?was?`New high score! You beat ${was}.`:'That is your first high score. Try to beat it.':n==was?'You matched your high score.':`High score: ${was}. You were ${was-n} short.`:`${mmss(trip.t)} left. ${best?`High score to beat: ${best}.`:'No high score yet.'} Fish in the bucket stay in the bucket.`;
 $('bktm').classList.toggle('win',!!d&&n>was);$('bkta').textContent=d?'New trip':'Keep fishing';$('bktz').hidden=!!d;$('bktz').textContent='End trip now';$('bktz').dataset.sure='';if(!$('bkt').open)pop('bkt')}
function finish(){if(trip.done)return;const n=score(trip.b);trip.done=1;trip.was=best;best=Math.max(best,n);hold=0;save();chip();title();bucket()}
const newTrip=()=>{trip={t:TRIP,b:[],done:0,was:0};dry=0;LK.renew();SPOT=LK.current()},fresh=()=>{FL.clearIce?.();ui();newSpot(0,1);sheet(0);chip();save();LK.open(1)};
$('bktb').onclick=()=>{if(!set.free)bucket()};$('bkt').addEventListener('cancel',e=>{if(trip.done)e.preventDefault()});
$('bkt').addEventListener('close',()=>{if(!set.free&&trip?.done)bucket()}); // a trip that is over needs a choice
$('bkta').onclick=()=>{if(trip.done&&early())return;$('bkt').close();if(trip.done){newTrip();fresh()}};
$('bktz').onclick=e=>{if(e.target.dataset.sure){finish()}else{e.target.dataset.sure=1;e.target.textContent='Tap again to end'}};
// what the title screen offers: a new trip, or the one left unfinished
function title(){const on=trip&&!trip.done&&(trip.t<TRIP||trip.b.length);$('play').textContent=on?`Resume trip, ${mmss(trip.t)} left`:'Start fishing';$('hs').textContent=best?`High score ${best}`:'';$('hs').hidden=!best}
{const T=$('hlim'),cell=(r,t,h)=>{const c=document.createElement(h?'th':'td');c.textContent=t;r.append(c)},WHERE={perch:'Prairie, valley',walleye:'All lakes',pike:'All lakes',laker:'Northern',whitefish:'Deeper lakes',burbot:'Deeper lakes, best at night'};
 for(const id of['walleye','pike','perch','laker','whitefish','burbot']){const r=T.insertRow(),[a,b]=SP[id].len;cell(r,SP[id].n,1);cell(r,id=='perch'?'Any':LIM[id]);cell(r,a+' in');cell(r,b+' in');cell(r,WHERE[id])}
 const ex=[['walleye',24],['walleye',18],['perch',12],['perch',9],['pike',30]].map(([id,len])=>({id,len})),u=$('hex');for(const c of ex)u.append(row(`${SP[c.id].n}, ${c.len} in`,points(c.id,c.len)));u.append(row(`${kinds(ex)} different species`,'+'+BONUS*kinds(ex)),row('Bucket score',score(ex),'sum'))}
function hookUi(){const off=G.b-set.hook;$('hookv').textContent=G.drop&&!G.z?'Out of the water':`${ds(set.hook,1)}, ${off<.05?'on bottom':cv(off).toFixed(1)+' up'}`}
function ui(){const sm=(i,t,on)=>{$('key-'+i).querySelector('small').textContent=t;$('key-'+i).setAttribute('aria-pressed',!!on)};
 $('v-range').textContent=off()?'Off':RX[set.range]+', '+(+cv(rangeFt(G.b)).toFixed(0))+un();$('v-select').textContent={gain:'Gain '+set.gain,noise:'Noise '+set.ir,zoom:'Move zoom',target:'Move target'}[U.fn||(U.zoom?'zoom':U.target?'target':'gain')];rig.classList.toggle('nobuzz',!set.buzz);
 $('k-range').setAttribute('aria-valuetext',$('v-range').textContent);$('k-select').setAttribute('aria-valuetext',$('v-select').textContent);for(const q of['range','select'])$('k-'+q).setAttribute('aria-valuenow',q=='range'?set.range:0);
 sm('zoom',U.zoom?'On':'Off',U.zoom);sm('gain',set.gain,U.fn=='gain');sm('noise',set.ir||'Off',U.fn=='noise');sm('beam',BEAMS[set.cone][0]);sm('target',U.target?'Target on':'Target off',U.target);sm('color','Palette '+PALS[set.pal][0]);
 for(const q of['night','snd','buzz','alert']){$(q).setAttribute('aria-pressed',!!set[q]);$(q).querySelector('small').textContent=$(q).disabled?'None here':set[q]?'On':'Off'}$('hint').querySelector('small').textContent=set.hint?'On':'Off';
 rig.classList.toggle('nite',!!set.night);$('hint').setAttribute('aria-pressed',!!set.hint);$('spot').textContent=SPOT.n;$('lure').value=set.lure;
 hookUi();spoolUi();}
function drawLog(){const u=$('log');u.textContent='';if(!log.length){const l=document.createElement('li');l.textContent='No fish yet. Landed fish are listed here.';u.append(l)}
 for(const c of log.slice(0,10)){const l=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span');b.textContent=SP[c.id]?.n||'Fish';s.textContent=`${c.len} in, ${c.lb} lb${c.at?', '+c.at:''}${c.kept==null?'':c.kept?', kept':', released'}`;l.append(b,s);u.append(l)}}
FL.save=()=>save();
function save(){if(FL.lesson.on)return;try{localStorage.setItem('flasher-v2',JSON.stringify({set,log,holes,trip,best}))}catch{}}
// what the reel and rod sound like: knocks while a fish has the lure, line stripping off while it runs
const biting=()=>!G.fight&&G.fish.some(f=>f.bite)?1:0,stripping=()=>{const F=G.fight;return F?.run&&F.out==null?clamp(.25+(F.v||2)/9,.3,1):0};

/* example strips use the same sonar model as the dial, laid out flat: surface left, bottom right */
const EX=[
 ['Your jig over a clean bottom','Surface clutter on the left, one thin line for the jig, thick red bottom on the right. Set gain so the jig just shows.',{jig:19,fish:[]},{}],
 ['A fish at the edge of the cone','A thin weak mark. It looks a little deeper than it is, because the sound travels at an angle.',{jig:19,fish:[{x:2.5,z:24.6,e:15}]},{}],
 ['A fish coming up under your jig','The mark thickens and turns red as it centers, then closes the gap. Slow down, or lift the jig away from it.',{jig:19,fish:[{x:.2,z:21,e:14}]},{}],
 ['Small fish and big fish','The thin mark is a 7 in perch, the fat red one a 26 in walleye. Width tells you size only when the fish is centered under you. A big fish off to the side looks thin too.',{jig:14,fish:[{x:.1,z:19,len:7,e:echoOf('perch',7)},{x:.1,z:24.5,len:26,e:echoOf('walleye',26)}]},{}],
 ['Too much gain','Speckle everywhere, a fat jig and a swollen bottom that can hide fish sitting tight to it.',{jig:19,fish:[{x:.2,z:27.2,e:14}]},{gain:21}],
 ['Wide beam, fish tight to bottom','There is a walleye here, but the wide cone buries it in the bottom mark. Deep water and slopes make this worse.',{jig:19,sl:9,fish:[{x:.1,z:26.85,e:12}]},{}],
 ['Narrow beam, same fish','Press Beam and the walleye splits away from the bottom. The narrow cone covers less water, so switch back to wide to find roaming fish.',{jig:19,sl:9,fish:[{x:.1,z:26.85,e:12}]},{cone:0}]];
$('reads').innerHTML=EX.map((e,i)=>`<div><h3>${e[0]}</h3><canvas id="ex${i}" role="img" aria-label="${e[0]}"></canvas><p>${e[1]}</p></div>`).join('');
function strips(){if(!$('reads').clientWidth)return;EX.forEach((e,i)=>{const[x,w,h]=fit($('ex'+i)),n=300,s={gain:9,cone:1,ir:0,pal:set.pal,...e[3]},v=scan({b:28,sl:e[2].sl,jig:{z:e[2].jig,e:2},fish:e[2].fish},s,n,i=>i/n*34,34/n);x.clearRect(0,0,w,h);for(let j=0;j<n;j++){const c=colour(v[j],s);if(c){x.fillStyle=c;x.fillRect(j/n*w,0,w/n+.6,h)}}const q=x.createLinearGradient(0,0,0,h);q.addColorStop(0,'#050607');q.addColorStop(.22,'#05060700');q.addColorStop(.78,'#05060700');q.addColorStop(1,'#050607');x.fillStyle=q;x.fillRect(0,0,w,h)})}
const ro=new ResizeObserver(strips);ro.observe($('reads'));

function frame(t){const dt=Math.min(.05,(t-last)/1000||.016);last=t;{const m=splash||$('mapd').open;SND.music(m&&tune?1:0,!m||tune)}if(!splash&&!document.querySelector('dialog[open]')){step(dt);{const q=document.querySelector('dialog[open]');SND.tick(dt,man+G.pat,q?0:biting(),q?0:stripping())}}else SND.tick(dt,man+G.pat,0,0);if(U.fnT>0&&(U.fnT-=dt)<=0)done();if(U.volt>0&&(U.volt-=dt)<=0)buf=null;if(FL.draw)FL.draw(t,dt);else{const[x,w]=fit($('dial'));drawDial(x,x.canvas.width,t)}if(t-fl>300){fl=t;coach()}requestAnimationFrame(frame)}
// title screen: the game waits underneath until it is tapped away
let splash=1,onplay,tune=0;rig.inert=true;
// free means no clock and no bucket. Only the guided lesson plays that way
const go=(free,then=onplay)=>{if(!splash)return;splash=0;SND.set(set.snd);if(set.tilt&&navigator.maxTouchPoints)FL.tilt.begin(1);awake();set.free=free?1:0;if(!free&&!trip)newTrip();chip();rig.inert=false;$('splash').classList.add('gone');then?.()};
// phones hold sound back until a touch, so the title screen opens muted and the speaker starts the music. The speaker is for the music and
// the breeze behind it on the title and the map. The ticks, reel and auger follow Sound under Options
const mute=()=>document.querySelectorAll('.spk').forEach(b=>{const v=tune&&set.snd;b.setAttribute('aria-pressed',!v);b.setAttribute('aria-label',v?'Stop the music':'Play the music')});
document.querySelectorAll('.spk').forEach(b=>b.onclick=()=>{tune=tune&&set.snd?0:1;if(tune){set.snd=1;SND.set(1);ui();save()}mute()});
$('play').onclick=()=>go();const how=()=>{$('hplay').parentNode.hidden=!splash;$('how').showModal();$('how').querySelector('.hbody').scrollTop=0};
$('howb').onclick=$('ghow').onclick=how;document.querySelectorAll('.scr').forEach(s=>{const b=[...s.querySelectorAll('.shot button')],l=s.querySelectorAll('li'),c=s.querySelector('.cap');b.forEach((q,i)=>q.onclick=()=>{b.forEach(o=>o.setAttribute('aria-pressed',o==q));c.innerHTML='<span>'+l[i].innerHTML+'</span>'})});$('hclose').onclick=()=>$('how').close();$('hplay').onclick=()=>{$('how').close();go()};
function start(d){let s={};try{s=JSON.parse(localStorage.getItem('flasher-v2'))||{log:JSON.parse(localStorage.getItem('flasher-v1'))?.log}}catch{}if(s.set&&!('lite'in s.set))s.set.pal=0; // open on the palette most people know the unit by
 const o=d?.set?.gain&&'lite'in d.set?d:{...s,log:s.log||d?.log};
 for(const k in set)if(typeof o.set?.[k]=='number'&&isFinite(o.set[k]))set[k]=o.set[k];
 if(Array.isArray(o.log))log=o.log;if(o.best>0)best=Math.round(o.best);{const q=o.trip;if(q&&!q.done&&q.t>0&&q.t<=TRIP&&Array.isArray(q.b)&&q.b.length<SLOTS&&q.b.every(c=>LIM[c?.id]&&isFinite(c.len)))trip={t:+q.t,b:q.b,done:0,was:0};else if(q&&!q.done&&q.t<=0&&Array.isArray(q.b))best=Math.max(best,score(q.b.filter(c=>LIM[c?.id]&&isFinite(c.len))))}title();
 if(Array.isArray(o.holes))holes.push(...o.holes.filter(q=>q&&isFinite(q.x)&&isFinite(q.y)));if(set.lake!=3||!(set.seed>0)){set.lake=3;set.seed=LK.roll();set.hx=-1}set.season=clamp(set.season|0,0,2);set.time=clamp(set.time|0,0,2);set.night=set.time==2?1:0;const fresh=!(set.hx>=0);SPOT=LK.current();if(fresh)set.hook=Math.max(1,SPOT.b-1.5);if(!(o.set?.v>=4))set.snd=1;set.snd=set.snd?1:0;for(const[k,m]of[['pal',2],['cone',1],['range',4],['gain',25],['ir',10],['lure',4]])set[k]=clamp(set[k]|0,k=='gain'?1:0,m);if(!HAP)set.buzz=0;else if(HAP&&!(o.set?.v>=3))set.buzz=1;set.v=4;set.free=0;powerOff();newSpot(0,1);sheet(0);drawLog();mute();mini();SND.set(set.snd);requestAnimationFrame(frame);onplay=()=>LK.open(1)} // every session starts by picking a spot
// Home on the map: back to the title, where How to play has the tutorial. The trip and its clock wait there
const home=()=>{hold=0;sheet(0);title();save();splash=1;rig.inert=true;$('splash').classList.remove('gone')};
/* the guided lesson in tutorial.js plays in the real game. It borrows everything, saves nothing, and puts it all back at the end */
{const L=FL.lesson;let kept;
 L.begin=then=>{save();kept=JSON.stringify({set,log,holes,trip,best});L.on=1;LK.shut();for(const d of document.querySelectorAll('dialog[open]'))d.close();trip=null;set.free=1;set.alert=1;set.lure=1;set.met=set.pal=0;hold=0;cam=0;$('cam').setAttribute('aria-pressed',false);
  const run=()=>{set.free=1;trip=null;powerOff();newSpot(0,1);sheet(0);chip();ui();then()};splash?go(1,run):run()};
 L.end=play=>{const k=JSON.parse(kept),snd=set.snd,tl=set.tilt;L.on=0;LK.shut();if($('card').open){chose=1;$('card').close()}Object.assign(set,k.set,{snd,tilt:tl});log=k.log;holes.splice(0,holes.length,...k.holes);trip=k.trip;best=k.best;
  if(G.fight)end('');SPOT=LK.current();set.night=set.time==2?1:0;powerOff();newSpot(0,1);sheet(0);drawLog();mini();chip();ui();title();save();splash=1;rig.inert=true;$('splash').classList.remove('gone');if(play)go()};
 // a clean hole: nothing swims by until the lesson brings its own fish
 L.clean=()=>{Object.assign(SPOT,{mix:{},sum:.01,w:0,sl:1,nb:0});Object.assign(G,{fish:[],weeds:[],nb:null,nbT:1e9,next:1e9});buf=null};
 L.fish=()=>{const f={hot:0,cool:1e9,id:'walleye',len:23,e:echoOf('walleye',23),climb:20,big:.6,x:.3,z:G.b-1.6,home:1.6,vx:0,vz:0,st:'look',int:.35,mood:1,age:0,side:1,pass:.3,bite:0,nib:0};G.fish=[f];return f};
 L.ready=()=>{G.drop=0;hold=0;set.hook=G.line=G.z;ui();lay()};L.key=()=>{if(U.fn=='gain')U.fnT=9};
 L.info=()=>({open,range:rangeFt(G.b),off:off(),long:tooLong(),gain:set.gain,want:Math.min(16,wantGain()+2),fn:U.fn,hold,tilt,wish:set.tilt,lay});L.close=()=>sheet(0)}
// a last guard: drop any selection the browser starts anyway
for(const e of['selectstart','dragstart'])document.addEventListener(e,v=>v.preventDefault());document.addEventListener('selectionchange',()=>{const s=getSelection();if(s&&!s.isCollapsed)s.removeAllRanges()});
const H=window.claude?.hot;H?.snapshot?.(()=>({set,log,holes,trip,best}));H?.ready?H.ready(start):start(H?.data);
}
