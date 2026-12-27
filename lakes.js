// Lakes: made-up basins with real contour lines, and where each species sits under the ice.
// Depths, structure and timing follow the ice sections of the SK Bite Advisor rulebook.
window.LK=(()=>{
const W=220,H=165,CELL=12*3.28; // grid cells, feet per cell
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const SEASONS=['First ice','Midwinter','Late ice'],TIMES=['Day','Dawn, dusk','Night'];
const NAMES={walleye:'Walleye',perch:'Yellow perch',pike:'Northern pike',laker:'Lake trout',whitefish:'Lake whitefish',burbot:'Burbot'};
const HAS={prairie:['walleye','perch','pike'],shield:['laker','whitefish','walleye','pike','burbot'],valley:['walleye','perch','pike','whitefish','burbot']};
// where a fish's best water is and why it uses it, for the season and time picked. d: depth range, kept in step with score() below
const WHY={
 walleye:(se,ti,deep)=>se==0?ti==1?{d:[8,20],t:'Weed edges and breaks in about 10 to 16 ft. Walleye move up to feed as the light drops.'}:{d:[10,28],t:'Breaks and humps in 12 to 25 ft. Food is on the flat above, with deep water right beside it.'}
  :se==1?ti==1?{d:[13,28],t:'Humps and breaks in about 16 to 24 ft. Walleye slide up to hunt when the light is low.'}:deep?{d:[20,40],t:'Humps and breaks in 25 to 35 ft. Baitfish gather along these edges and walleye hold beside them.'}:{d:[11,31],t:'Humps and breaks in 13 to 27 ft. Baitfish gather along these edges and walleye hold beside them.'}
  :ti==1?{d:[4,23],t:'Flats and breaks in 5 to 15 ft or a bit deeper. Walleye move in shallow to feed before they spawn.'}:{d:[6,26],t:'Flats and breaks in 8 to 22 ft. Walleye drift back toward the shallows before they spawn.'},
 perch:se=>[{d:[2,13],t:'Green weeds in 4 to 10 ft. They still give off oxygen, hold bugs and offer places to hide.'},{d:[16,39],t:'Mud flats and drop-offs in 20 to 35 ft. Perch dig insect larvae out of the soft bottom.'},{d:[10,25],t:'Mud flats in 12 to 20 ft. Insects start to stir there, and the perch follow.'}][se],
 pike:se=>[{d:[3,17],t:'Weedy flats and the first break in 5 to 12 ft. Pike hide on the edge and ambush perch.'},{d:[4,28],t:'Shallow flats and humps in 6 to 12 ft, or sharp breaks in 20 to 25 ft. Pike wait there to ambush perch.'},{d:[2,16],t:'Soft, shallow bays in 3 to 12 ft. Pike gather near the places they will spawn.'}][se],
 laker:se=>({d:[[22,95],[40,170],[33,165]][se],t:`Reefs and steep edges in ${['28 to 65 ft','50 ft or more','40 to 110 ft'][se]}. They steer baitfish past cruising trout, often well up off bottom.`}),
 whitefish:()=>({d:[35,70],t:'Soft, flat bottom in 40 to 60 ft. Whitefish root for snails and bugs within 3 ft of it.'}),
 burbot:()=>({d:[22,200],t:'The deepest holes in the lake. Burbot like cold, dark water and come out to hunt after dark.'})};
const why=()=>WHY[target](set.season,set.time,L.max>42);
const noise=seed=>{const h=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(seed,974711);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
 const v=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
 return{v,f:(x,y,o=5)=>{let s=0,a=.5,t=0;for(let k=0;k<o;k++){s+=a*v(x,y);t+=a;x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s/t}}};

function make(L){
 const N=noise(L.seed),{v,f}=N,D=new Float32Array(W*H),q=k=>v(k*7.3+.5,91.5),ph=q(1)*6.28;let mx=0;
 const bumps=[];for(let i=0;i<7;i++)bumps.push({x:(q(10+i)-.5)*1.9,y:(q(20+i)-.5)*1.15,r:.06+.09*q(30+i),a:(i<5?1:-1)*(.35+.4*q(40+i))});
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=(i/W-.5)*2.667,w=(j/H-.5)*2,n=f(u*1.5+5,w*1.5+3);let s,p;
  if(L.type=='prairie'){const r=Math.hypot(u/1.22,w/.84);s=1-r+(n-.5)*1.15;p=Math.min(1,s*2.1);p=1-(1-clamp(p,0,1))**1.7;p*=.86+.28*f(u*2.4+30,w*2.4,3)}
  else if(L.type=='valley'){const c=.4*Math.sin(u*2.2+ph)+.13*Math.sin(u*5.1+ph*2),wd=.2+.16*v(u*2+8,3)+.09*(u+1.3);s=1-Math.abs(w-c)/wd*.95+(f(u*2.7+2,w*2.7)-.5)*1.7;if(u>1.12)s=-1;s-=ss(-1.0,-1.3,u)*2;p=clamp(s,0,1.3)/1.3;p=(p<.5?p*.9:.45+(p-.5)*1.1+.0)*(.38+.62*clamp((u+1.2)/2.2,0,1))}
  else{const x=u+.5*(f(u*1.3,w*1.3+40)-.5),y=w+.5*(f(u*1.3+60,w*1.3)-.5),r=Math.hypot(x/1.2,y/.86);s=1-r+(f(u*2.3+1,w*2.3)-.5)*1.7;p=clamp(s,0,1.2)/1.2;p=p**1.05*(.45+1.1*f(u*2.1+11,w*2.1,4))}
  s-=ss(.72,1.1,(Math.abs(u/1.333)**2.6+Math.abs(w)**2.6)**(1/2.6)+(f(u*1.7+70,w*1.7+70,4)-.5)*.75)*2;if(i<3||j<3||i>W-4||j>H-4)s=-1;
  if(s<=0){D[j*W+i]=0;continue}
  for(const b of bumps){const g=Math.exp(-((u-b.x+(v(u*7+9,w*7)-.5)*.13)**2+((w-b.y+(v(u*7,w*7+33)-.5)*.13)*1.35)**2)/b.r**2);p*=b.a>0?1-b.a*g:1-b.a*.45*g}
  D[j*W+i]=Math.max(.001,p);mx=Math.max(mx,p)}
 // keep the largest body of water
 const id=new Int32Array(W*H),st=[];let best=0,bn=0,k=0;for(let a=0;a<W*H;a++)if(D[a]>0&&!id[a]){k++;let n=0;st.push(a);id[a]=k;while(st.length){const c=st.pop();n++;for(const e of[c-1,c+1,c-W,c+W])if(e>=0&&e<W*H&&D[e]>0&&!id[e]){id[e]=k;st.push(e)}}if(n>bn){bn=n;best=k}}
 for(let a=0;a<W*H;a++)D[a]=id[a]==best?D[a]:0;mx=0;for(const d of D)mx=Math.max(mx,d);
 for(let a=0;a<W*H;a++)if(D[a])D[a]=Math.max(.6,D[a]/mx*L.max);
 // slope in feet per 100 ft, and height above the surrounding bottom
 const S=new Float32Array(W*H),U=new Float32Array(W*H),I=new Float64Array((W+1)*(H+1));
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)I[(j+1)*(W+1)+i+1]=D[j*W+i]+I[j*(W+1)+i+1]+I[(j+1)*(W+1)+i]-I[j*(W+1)+i];
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const a=j*W+i;S[a]=Math.hypot(D[a+1]-D[a-1],D[a+W]-D[a-W])/2/CELL*100;const x0=Math.max(0,i-9),x1=Math.min(W,i+10),y0=Math.max(0,j-9),y1=Math.min(H,j+10);
  U[a]=(I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0])/((x1-x0)*(y1-y0))-D[a]}
 return{...L,D,S,U,N,has:holds(L)}}

const at=(A,x,y)=>{x=clamp(x,0,W-1.01);y=clamp(y,0,H-1.01);const i=x|0,j=y|0,a=x-i,b=y-j,k=j*W+i;return(A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+W]*(1-a)+A[k+W+1]*a)*b};
const info=(L,x,y)=>{const d=at(L.D,x,y),s=at(L.S,x,y),u=at(L.U,x,y),w=d<13&&s<9?clamp((L.N.f(x*.07+200,y*.07)-.4)*4,0,1)*(1-ss(9,13,d)):0;return{d,s,u,weed:w,hump:clamp((u-L.max*.05)/(L.max*.12),0,1),hole:clamp((-u-L.max*.04)/(L.max*.1),0,1),brk:ss(3,9,s),soft:1-ss(2,6,s)}};
const tz=(d,a,b,c,e)=>d<=a||d>=e?0:d<b?(d-a)/(b-a):d>c?(e-d)/(e-c):1;
// 0 to about 1: how well this water matches the rules for a species
function score(L,sp,q,se,ti){const d=q.d,deep=L.max>42;let v=0;
 if(sp=='walleye'){v=se==0?(ti==1?tz(d,6,10,16,25):tz(d,8,12,25,33)):se==1?(ti==1?tz(d,10,16,24,32):deep?tz(d,16,25,35,46):tz(d,9,13,27,36)):tz(d,4,ti==1?5:8,ti==1?15:22,31);
  v*=.45+.55*Math.max(q.brk,q.hump,se==2?q.soft*.8:0,se==0?q.weed:0);v*=[.8,1.15,.5][ti]}
 if(sp=='perch'){v=se==0?tz(d,2,4,10,15)*(.4+.6*q.weed):se==1?tz(d,13,20,35,43)*(.5+.5*Math.max(q.soft,q.brk*.7)):tz(d,8,12,20,28)*(.4+.6*q.soft);v*=[1.15,.7,.12][ti]}
 if(sp=='pike'){v=se==0?tz(d,3,5,12,20)*(.6+.4*Math.max(q.weed,q.brk)):se==1?Math.max(tz(d,3,6,12,17)*(.55+.45*Math.max(q.hump,q.weed,q.soft*.6)),tz(d,14,20,25,32)*(.15+.85*q.brk)):tz(d,2,3,12,17)*(.4+.6*q.soft);v*=[.75,.75,.15][ti]}
 if(sp=='laker')v=(se==0?tz(d,18,28,65,115):se==1?tz(d,32,50,120,200):tz(d,28,40,110,200))*(.55+.45*Math.max(q.brk,q.hump))*[.85,1.15,.15][ti];
 if(sp=='whitefish')v=tz(d,30,40,60,78)*(.45+.55*q.soft)*[1,.9,.4][ti];
 if(sp=='burbot')v=d>22?ss(.66,.92,d/L.max)*(.7+.3*q.hole)*[.12,.45,1.2][ti]:0;
 return clamp(v,0,1.3)}
const place=q=>q.d<3?'Too shallow to fish':q.weed>.35?'Weeds':q.hump>.45?'Top of a hump':q.hole>.5?(q.d>24?'Deep hole':'Small basin'):q.brk>.6?'Sharp break':q.brk>.25?'Sloping bottom':q.d<15?'Shallow flat':'Mud flat';

/* what the game needs to know about a drilled hole */
function spot(L,x,y,se,ti){const q=info(L,x,y),mix={};let sum=0;for(const sp of L.has){const n=L.N.v(x*.09+L.has.indexOf(sp)*50,y*.09+500);const v=score(L,sp,q,se,ti)*(.45+1.1*n);if(v>.02){mix[sp]=v;sum+=v}}
 const b=Math.round(q.d*10)/10;return{n:`${L.n}, ${Math.round(b)} ft`,b,mix,sum,w:q.weed>.35?1:0,sl:clamp(q.s,0,12),nb:.35,se,lake:L.n,place:place(q)}}

/* ---------- map ---------- */
const $=i=>document.getElementById(i),A=['Heron','Moosejaw','Antler','Cutbank','Birch','Whitecap','Loon','Buffalo','Chokecherry','Magpie','Willow','Stony','Coyote','Snowbird','Kettle','Sandhill','Tamarack','Coulee','Badger','Muskeg','Poplar','Lonepine','Driftwood','Greywolf','Sagebrush','Pelican','Saskatoon','Wapiti'];
let set,holes=[],L,cache={},pt=null,target='',view={k:1,x:W/2,y:H/2},cbs,raster,lines,tint,bs=1,done=0;let box=[0,W,0,H],dam=null;const PAD=90,PX=70,RIM=56; // land drawn around the grid, and the strip on the right kept clear for the map buttons
const cur=()=>{const s=bs,N=noise(s),q=k=>N.v(k*3.7+.5,7.5),t=['prairie','shield','valley'][s%3],m=Math.round(t=='prairie'?18+q(2)*22:t=='valley'?36+q(3)*44:55+q(4)*65);return{n:A[(Math.imul(s,2654435761)>>>8)%A.length]+(t=='valley'?' Reservoir':' Lake'),type:t,max:m,seed:s,d:`${{prairie:'Prairie lake',shield:'Northern lake',valley:'Flooded valley'}[t]}, ${m} ft max`}};
const lake=()=>{const c=cur(),k=c.seed+c.type;return cache[k]??=make(c)};
const holds=c=>HAS[c.type].filter(q=>c.max>40||!['laker','whitefish','burbot'].includes(q));
const key=()=>'R'+bs,// lakes are dealt like cards, so every kind turns up: 0 prairie, 1 northern (lake trout), 2 valley
 roll=()=>{if(!deck.length)deck=[0,1,1,2].map(k=>[Math.random(),k]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]);const k=deck.pop();return 3+Math.floor(Math.random()*3e5)*3+k};
let deck=[];
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),RAMP=[[226,241,243],[168,212,226],[94,164,199],[41,107,156],[17,58,104],[9,32,66]];
function build(){L=lake();const bx=[W,0,H,0];for(let a=0;a<W*H;a++)if(L.D[a]){const i=a%W,j=a/W|0;bx[0]=Math.min(bx[0],i);bx[1]=Math.max(bx[1],i);bx[2]=Math.min(bx[2],j);bx[3]=Math.max(bx[3],j)}
 box=bx;
 // a flooded valley ends at its dam: the straight wall on the right
 dam=null;if(L.type=='valley'){const i=202;let a=-1;for(let j=0;j<=H;j++){const wet=j<H&&L.D[j*W+i]>0;if(wet&&a<0)a=j;if(!wet&&a>=0){if(j-a>5&&(!dam||j-a>dam[1]-dam[0]))dam=[a,j];a=-1}}}
 view={k:1,x:(bx[0]+bx[1])/2,y:(bx[2]+bx[3])/2};
 const K=4,c=document.createElement('canvas');c.width=(W+2*PX)*K;c.height=(H+2*PAD)*K;const x=c.getContext('2d'),im=x.createImageData(c.width,c.height),o=im.data,step=L.max>70?10:L.max>36?5:3;L.step=step;
 for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const X=i/K-PX,Y=j/K-PAD;if((X<0||X>W||Y<-9||Y>H+9)&&(i&1||j&1)){const a=(j*c.width+i)*4,b=((j&~1)*c.width+(i&~1))*4;o[a]=o[b];o[a+1]=o[b+1];o[a+2]=o[b+2];o[a+3]=255;continue}const d=Y<0||Y>H-2?0:at(L.D,X,Y),dx=at(L.D,X+1,Y)-at(L.D,X-1,Y),dy=at(L.D,X,Y+1)-at(L.D,X,Y-1);let r;
  if(d>.3){const t=clamp(Math.floor(d/step)*step/L.max,0,1)*5,k=Math.min(4,t|0),sh=1+clamp((dx+dy)*1.6/L.max,-.13,.13);r=lerp(RAMP[k],RAMP[k+1],t-k).map(v=>v*sh)}
  else{const n=L.N.f(X*.06+90,Y*.06,5),e=L.N.f(X*.06+90.12,Y*.06+.12,5),g=L.N.f(X*.35,Y*.35+70,3);r=lerp([222,214,190],[186,178,146],n).map(v=>v*(1+(n-e)*2.2));if(g>.6&&n>.42)r=lerp(r,[92,112,84],.75)}
  const a=(j*c.width+i)*4;o[a]=r[0];o[a+1]=r[1];o[a+2]=r[2];o[a+3]=255}
 x.putImageData(im,0,0);raster=c;
 // contour lines by marching squares
 lines=[];for(let lv=0;lv<L.max;lv+=step){const z=lv||.3,p=new Path2D(),mids=[],T=(a,b)=>(z-a)/(b-a);
  for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const k=j*W+i,a=L.D[k],b=L.D[k+1],cc=L.D[k+W+1],e=L.D[k+W],m=(a>z)|(b>z)<<1|(cc>z)<<2|(e>z)<<3;if(!m||m==15)continue;
   const P=[[i+T(a,b),j],[i+1,j+T(b,cc)],[i+T(e,cc),j+1],[i,j+T(a,e)]],s={1:[3,0],2:[0,1],3:[3,1],4:[1,2],5:[3,0,1,2],6:[0,2],7:[3,2],8:[2,3],9:[2,0],10:[0,1,2,3],11:[2,1],12:[1,3],13:[1,0],14:[0,3]}[m];
   for(let q=0;q<s.length;q+=2){const u=P[s[q]],v=P[s[q+1]];p.moveTo(...u);p.lineTo(...v);mids.push([(u[0]+v[0])/2,(u[1]+v[1])/2,Math.atan2(v[1]-u[1],v[0]-u[0])])}}
  lines.push({lv,p,mids})}
 shade()}
// shading is against the best water in this lake right now, so a slow time of day still shows where a fish holds, only fainter
let slow='';
function shade(){tint=null;slow='';if(!target||!L.has.includes(target))return;const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),V=new Float32Array(W*H);let top=0,bq=null;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const q=info(L,i,j),v=q.d>=3?score(L,target,q,set.season,set.time):0;V[j*W+i]=v;if(v>top){top=v;bq=q}}
 const k=Math.min(1,top/.8)||1,al=top<.4?125:190;for(let a=0;a<W*H;a++){const p=a*4;im.data[p]=255;im.data[p+1]=106;im.data[p+2]=30;im.data[p+3]=ss(.38,.75,V[a]/k)*al}
 if(bq&&top<.45){const t=[0,1,2].map(t=>score(L,target,bq,set.season,t)),b=t.indexOf(Math.max(...t));if(t[b]>top*1.5)slow=`Slow ${['by day','at dawn and dusk','at night'][set.time]}, best ${['by day','at dawn and dusk','at night'][b]}. `}x.putImageData(im,0,0);tint=c}
const cv=()=>$('mapc'),fitK=()=>{const c=cv();return Math.max(.2,Math.min((c.clientWidth-RIM-12)/(box[1]-box[0]+4),(c.clientHeight-16)/(box[3]-box[2]+4)))},midX=()=>(cv().clientWidth-RIM)/2+3,scale=()=>fitK()*view.k;
const toMap=(X,Y)=>{const c=cv(),s=scale();return[(X-midX())/s+view.x,(Y-c.clientHeight/2)/s+view.y]};
function draw(){const c=cv(),r=Math.min(3,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w||!L)return;if(c.width!=Math.round(w*r)||c.height!=Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
 const s=scale(),mx=midX(),hy=h/2/s,keep=(v,a,b)=>a>b?(a+b)/2:clamp(v,a,b);view.x=keep(view.x,mx/s-PX,W+PX-(w-mx)/s);view.y=keep(view.y,hy-PAD,H+PAD-hy);const x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);x.fillStyle='#cdc5ab';x.fillRect(0,0,w,h);x.save();x.translate(mx,h/2);x.scale(s,s);x.translate(-view.x,-view.y);x.imageSmoothingQuality='high';x.drawImage(raster,-PX,-PAD,W+2*PX,H+2*PAD);if(tint)x.drawImage(tint,0,0,W,H);
 const maj=L.step*(L.step==3?2:2);for(const l of lines){x.lineWidth=(l.lv==0?2.2:l.lv%maj==0?1.3:.65)/s;x.strokeStyle=l.lv==0?'#38483f':l.lv/L.max>.62?'rgba(205,232,245,.75)':'rgba(16,52,84,.8)';x.stroke(l.p)}x.restore();
 const S=(a,b)=>[(a-view.x)*s+mx,(b-view.y)*s+h/2],put=[];x.font='700 14px "Barlow Condensed",sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 for(const l of[...lines].reverse())if(l.lv&&(l.lv%maj==0||view.k>1.6))for(let i=0;i<l.mids.length;i+=5){const m=l.mids[i],[a,b]=S(m[0],m[1]);if(a<16||b<14||a>w-16||b>h-14)continue;if(put.some(q=>Math.hypot(q[0]-a,q[1]-b)<(q[2]==l.lv?150:34)))continue;put.push([a,b,l.lv]);let g=m[2];if(g>1.571)g-=3.1416;if(g<-1.571)g+=3.1416;const dk=l.lv/L.max>.5;
  x.save();x.translate(a,b);x.rotate(g);x.lineWidth=3.5;x.strokeStyle=dk?'#14406b':'#cfe6ee';x.strokeText(l.lv,0,0);x.fillStyle=dk?'#eef8fc':'#0f3350';x.fillText(l.lv,0,0);x.restore()}
 if(dam){const[a,b]=S(203,dam[0]-2.5),[,e]=S(203,dam[1]+2.5);x.lineCap='butt';for(const[c,l]of[['#26323a',9],['#c3cbd0',6]]){const o=l==9?1.5:0;x.strokeStyle=c;x.lineWidth=l;x.beginPath();x.moveTo(a+2,b-o);x.lineTo(a+2,e+o);x.stroke()}const y=e+13<h-6?e+13:b-13;x.lineWidth=3.5;x.strokeStyle='#f4efe0';x.strokeText('Dam',a,y);x.fillStyle='#12242e';x.fillText('Dam',a,y)}
 // holes already drilled
 for(const q of holes.filter(q=>q.k==key())){const[a,b]=S(q.x,q.y);x.beginPath();x.arc(a,b,6,0,7);x.fillStyle='#0b1a22';x.fill();x.lineWidth=2.5;x.strokeStyle='#fff';x.stroke();if(q.c){x.fillStyle='#fff';x.strokeStyle='#0b1a22';x.lineWidth=3;x.strokeText(q.c,a+14,b);x.fillText(q.c,a+14,b)}}
 if(pt){const[a,b]=S(pt.x,pt.y);x.strokeStyle='#fff';x.lineWidth=6;const cr=()=>{x.beginPath();x.arc(a,b,13,0,7);for(const[e,f]of[[1,0],[-1,0],[0,1],[0,-1]]){x.moveTo(a+e*7,b+f*7);x.lineTo(a+e*21,b+f*21)}x.stroke()};cr();x.strokeStyle='#e4400f';x.lineWidth=2.8;cr()}
 // scale bar, in feet
 const ft=[200,500,1000,2000].find(f=>f/CELL*s>60)||2000,bw=ft/CELL*s;x.fillStyle='#fffd';x.fillRect(10,h-34,bw+14,26);x.fillStyle='#12242e';x.fillRect(17,h-15,bw,3);x.font='600 13px Barlow,sans-serif';x.fillText(ft.toLocaleString()+' ft',17+bw/2,h-25)}
// is the picked spot the hole already being fished?
const atHole=()=>!must&&!!pt&&bs==set.seed&&Math.hypot(set.hx-pt.x,set.hy-pt.y)<2.5;
function text(){const q=pt&&info(L,pt.x,pt.y),ok=q&&q.d>=3;const home=atHole();$('drill').disabled=!ok;$('drill').hidden=home;$('mclose').classList.toggle('main',home);$('mapd').querySelector('h2').hidden=!!q;$('mdepth').parentNode.hidden=!q;$('mdepth').textContent=q&&q.d>.3?q.d.toFixed(0)+' ft':'--';$('mplace').textContent=!q?'Tap the lake to check a spot.':q.d<=.3?'That is shore. Tap on the lake.':place(q);
 const u=$('mfit');u.textContent='';if(ok)for(const[sp,v]of L.has.map(s=>[s,score(L,s,q,set.season,set.time)]).sort((a,b)=>(b[0]==target)-(a[0]==target)||b[1]-a[1]).slice(0,3)){const l=document.createElement('li'),a=document.createElement('span'),b=document.createElement('i'),e=document.createElement('b');a.textContent=NAMES[sp];e.textContent=v>.7?'Strong':v>.4?'Fair':v>.12?'Slim':'Poor';b.style.setProperty('--w',Math.min(100,v*90)+'%');l.append(a,b,e);u.append(l)}
 $('mdeep').hidden=!(ok&&q.d>30);$('mrule').classList.toggle('on',!!target);$('mrule').textContent=target?slow+why().t:'Tap a fish to shade its best water and see why it is there.';
 {const c=cur();$('mlaken').textContent=c.n;$('mlaked').textContent=c.d}}
function ui(){if(!L.has.includes(target))target='';$('mfish').innerHTML='<option value="">Any fish</option>'+Object.keys(NAMES).sort((a,b)=>L.has.includes(b)-L.has.includes(a)).map(s=>`<option value="${s}">${NAMES[s]}${L.has.includes(s)?'':' (other lake)'}</option>`).join('');$('mfish').value=target;
 // the fish living in this lake, pictured from the game's own 3D models. Tap one to shade its water, tap again to clear
 const F=$('mrow'),ids=Object.keys(NAMES);F.textContent='';for(const s of L.has){const b=document.createElement('button'),p=document.createElement('i');b.dataset.f=s;b.setAttribute('aria-pressed',s==target);p.style.backgroundPosition=`0 ${ids.indexOf(s)*20}%`;b.append(p,NAMES[s].replace(/^(Yellow|Northern|Lake) (?!trout)/,'').replace(/^./,c=>c.toUpperCase()));b.onclick=()=>{target=target==s?'':s;ui();F.querySelector(`[data-f=${s}]`).focus({preventScroll:true})};F.append(b)}
 lures();$('mseason').value=set.season;$('mtime').value=set.time;shade();text();draw()}
// the three best lures for the fish picked, read from the same numbers the fish use. The one tied on is orange
const best=sp=>FL.LURES.map((l,i)=>[l.like[sp],i]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(e=>e[1]);
function lures(){const c=$('mlc');c.hidden=!target;c.innerHTML=target?'Best lures: '+best(target).map((i,n)=>`<b${i==set.lure?' class="my"':''}>${n+1}. ${FL.LURES[i].s}</b>`).join(' '):''}
// a new random lake. With a fish picked, keep rolling until the lake holds it
function next(){let n=0;do bs=roll();while(target&&!holds(cur()).includes(target)&&++n<200);cache={};pt=null;build();ui()}
// start: asked right after the title. Someone with a hole already drilled can go back to it; a new player has to pick
let must=0;function open(start){done=0;bs=set.seed;const had=holes.some(q=>q.k==key()&&q.x==set.hx&&q.y==set.hy);must=start&&!had;$('mclose').hidden=must;
 $('mapd').showModal();pt=must?null:{x:set.hx,y:set.hy};build();ui()}
const hash=()=>bs+10;
// a new trip: another lake, and no hole in it yet
function renew(){let n=0;do bs=roll();while(target&&!holds(cur()).includes(target)&&++n<200);cache={};set.seed=bs;set.hx=set.hy=-1}
function init(s,h,cb){set=s;holes=h;cbs=cb;
 $('mlake').onclick=next;$('lure').addEventListener('change',()=>{set.lure=+$('lure').value;lures()});
 $('mseason').innerHTML=SEASONS.map((n,i)=>`<option value="${i}">${n}</option>`).join('');$('mtime').innerHTML=TIMES.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
 $('mseason').onchange=e=>{set.season=+e.target.value;ui()};$('mtime').onchange=e=>{set.time=+e.target.value;ui()};$('mfish').onchange=e=>{target=e.target.value;if(target&&!L.has.includes(target))next();else ui()};
 const zoom=(f,X,Y)=>{const c=cv();X??=c.clientWidth/2;Y??=c.clientHeight/2;const a=toMap(X,Y);view.k=clamp(view.k*f,1,6);const b=toMap(X,Y);view.x+=a[0]-b[0];view.y+=a[1]-b[1];draw()};
 $('mzin').onclick=()=>zoom(1.6);$('mzout').onclick=()=>zoom(1/1.6);
 const P=new Map();let mv=0;const c=cv(),loc=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,loc(e));if(P.size==1)mv=0;else mv=99};
 c.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const n=loc(e),s=scale();if(P.size==1){mv+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(mv>7){view.x-=(n[0]-o[0])/s;view.y-=(n[1]-o[1])/s;draw()}}
  else{const[z]=[...P].filter(q=>q[0]!=e.pointerId).map(q=>q[1]);zoom(Math.hypot(n[0]-z[0],n[1]-z[1])/Math.max(20,Math.hypot(o[0]-z[0],o[1]-z[1])),z[0],z[1])}P.set(e.pointerId,n)};
 c.onpointerup=e=>{if(P.size==1&&mv<=7){const[x,y]=toMap(...loc(e));pt={x:clamp(x,0,W-2),y:clamp(y,0,H-2)};text();draw()}P.delete(e.pointerId)};c.onpointercancel=e=>P.delete(e.pointerId);
 c.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,...loc(e))},{passive:false});
 c.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();pt??={x:view.x,y:view.y};pt.x=clamp(pt.x+d[0]*2,1,W-2);pt.y=clamp(pt.y+d[1]*2,1,H-2);text();draw()}};
 $('drill').onclick=()=>{if(!pt)return;const k=key();let q=holes.find(q=>q.k==k&&Math.hypot(q.x-pt.x,q.y-pt.y)<2.5);if(q){pt={x:q.x,y:q.y}}else{q={k,x:+pt.x.toFixed(2),y:+pt.y.toFixed(2),c:0};holes.push(q);if(holes.length>60)holes.shift()}
  done=1;set.seed=bs;set.hx=q.x;set.hy=q.y;set.hk=hash();$('mapd').close();cbs.drill()};
 $('mclose').onclick=()=>$('mapd').close();$('mhome').onclick=()=>{must=0;done=1;bs=set.seed;$('mapd').close();cbs.home()};$('mapd').addEventListener('cancel',e=>{if(must)e.preventDefault()});$('mapd').addEventListener('close',()=>{if(!done&&must)$('mapd').showModal();else if(!done)cbs.back()});const rz=new ResizeObserver(()=>draw());rz.observe(c);document.fonts?.ready.then(()=>draw())}
// the hole being fished, or a sensible first one
function current(){bs=set.seed||bs;const l=L=lake();if(!(set.hx>=0&&set.hk==hash())){let b=-1;for(let j=8;j<H-8;j+=3)for(let i=8;i<W-8;i+=3){const v=score(l,l.has[0],info(l,i,j),set.season,set.time);if(v>b){b=v;set.hx=i;set.hy=j}}set.hk=hash()}return spot(l,set.hx,set.hy,set.season,set.time)}
return{init,open,renew,current,make,roll,gen:s=>{bs=s;return lake()},info,score,spot,WHY,W,H,NAMES,// for the guided lesson: start it on a chosen lake with nothing picked, then report what has been tapped
 lesson(seed){set.seed=seed;set.lake=3;set.season=1;set.time=0;set.hx=-1;target='';holes.length=0;open(1)},
 shut(){must=0;done=1;if($('mapd').open)$('mapd').close()},
 state:()=>({target,pt,d:pt?info(L,pt.x,pt.y).d:0,v:pt?score(L,'walleye',info(L,pt.x,pt.y),set.season,set.time):0}),
 at(x,y){const c=cv(),r=c.getBoundingClientRect(),s=scale();return[(x-view.x)*s+midX()+r.left,(y-view.y)*s+r.height/2+r.top]},
 caught:()=>{const q=holes.find(q=>q.k==key()&&q.x==set.hx&&q.y==set.hy);if(q)q.c++}}})();
