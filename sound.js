// All sound is made here, with no audio files: a breeze over the ice, the swish of the rod tip, the rattle bell clipped to it,
// and a slow karimba tune for the title screen and the lake map.
window.SND=(()=>{
 let ac,out,air,gust,whis,swish,sband,bells=[],clicks={},on=0,tip=null,sp=0,next=0,gt=0;
 const rnd=(a,b)=>a+Math.random()*(b-a);
 // soft noise that loops without a click: the tail is faded into the head
 const noise=sec=>{const r=ac.sampleRate,n=sec*r|0,x=r*.5|0,b=ac.createBuffer(1,n,r),d=b.getChannelData(0),t=new Float32Array(n+x);let a=0,c=0,e=0;
  for(let i=0;i<n+x;i++){const w=Math.random()*2-1;a=.99*a+w*.055;c=.96*c+w*.11;e=.6*e+w*.2;t[i]=(a+c+e)*.6}
  for(let i=0;i<n;i++){const k=i<x?i/x:1;d[i]=t[i]*Math.sqrt(k)+(i<x?t[n+i]*Math.sqrt(1-k):0)}return b};
 // a small brass bell: a few partials that do not line up, a hard tick at the front, then a quick fade
 const bell=f=>{const r=ac.sampleRate,n=r*.7|0,b=ac.createBuffer(1,n,r),d=b.getChannelData(0),P=[[1,.5,7],[1.48,.36,9],[2.07,.4,11],[2.74,.2,17],[3.61,.1,26]];
  for(let i=0;i<n;i++){const t=i/r;let v=0;for(const[m,a,k]of P)if(f*m<r*.45)v+=a*Math.sin(6.2832*f*m*t)*Math.exp(-k*t);d[i]=(v+(Math.random()*2-1)*.35*Math.exp(-t*420))*Math.min(1,t*3000)*Math.min(1,(n-i)/500)*.6}return b};
 // a switch: a sharp tick over a short knock from the case. f sets how big the part sounds
 const tock=(f,len)=>{const r=ac.sampleRate,n=r*.09|0,b=ac.createBuffer(1,n,r),d=b.getChannelData(0);let h=0;for(let i=0;i<n;i++){const t=i/r,w=Math.random()*2-1;h=.55*h+.45*w;d[i]=(h*1.1*Math.exp(-t*900)+Math.sin(6.2832*f*t)*.55*Math.exp(-t*len)+Math.sin(6.2832*f*2.7*t)*.25*Math.exp(-t*len*1.6))*Math.min(1,t*6000)}return b};
 // a gas ice auger: the motor pulls up under load, the blades chew ice, it revs free as they break through, then water sloshes up the hole
 const auger=()=>{const r=ac.sampleRate,L=3.3,n=L*r|0,b=ac.createBuffer(1,n,r),d=b.getChannelData(0),s=(a,c,x)=>{x=Math.max(0,Math.min(1,(x-a)/(c-a)));return x*x*(3-2*x)};let ph=0,m1=0,m2=0,c1=0,c2=0,w1=0,w2=0,chip=0,rot=0,dc=0,wob=0;
  for(let i=0;i<n;i++){const t=i/r,w=Math.random()*2-1,rev=s(0,.35,t)*(1-.18*s(.35,.6,t))+.42*s(2,2.15,t)-1.1*s(2.35,2.95,t);wob+=(w-wob)*.0009;const f=Math.max(18,34+78*rev)*(1+wob*1.6);ph+=f/r;const p=ph%1,q=(ph*.5)%1;
   // each firing is a sharp pop with a ragged tail, every second one a little weaker
   const pop=Math.exp(-p*7)*(q<.5?1:.8)+.45*Math.sin(6.2832*ph*2)*Math.exp(-p*2.5)+w*.35*Math.exp(-p*9);m1+=(pop-m1)*.5;m2+=(m1-m2)*.5;dc+=(m2-dc)*.03;const ex=(m2-dc)+.55*Math.sin(6.2832*430*p/f)*Math.exp(-p*4.5)*(q<.5?1:.75);const mv=s(0,.12,t)*(1-s(2.55,3.05,t));
   // two blades scrape round about five times a second, throwing chips
   rot+=5.2/r;const bite=s(.4,.62,t)*(1-s(1.95,2.08,t));if(Math.random()<90/r)chip=1;chip*=.9965;c1+=(w-c1)*.55;c2+=(c1-c2)*.09;const sc=(c1-c2)*(.42+.38*Math.abs(Math.sin(3.1416*rot*2))+.7*chip);
   const wet=s(2.02,2.2,t)*(1-s(2.5,3.25,t));w1+=(w-w1)*(.07+.05*Math.sin(t*31));w2+=(w1-w2)*.012;const sl=(w1-w2)*(1+.6*Math.sin(t*23+3*Math.sin(t*9)));
   d[i]=Math.tanh(ex*1.15*mv+sc*1.0*bite+sl*3.2*wet)*.8*Math.min(1,(n-i)/900)}return b};
 const band=(type,f,q)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b},vol=v=>{const g=ac.createGain();g.gain.value=v;return g};
 function build(){ac=new(self.AudioContext||self.webkitAudioContext)();try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{} // mix with music, and respect the silent switch
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=6;out=vol(0);out.connect(lim).connect(ac.destination);air=vol(0);air.connect(out);
  const loop=s=>{const n=ac.createBufferSource();n.buffer=noise(s);n.loop=true;n.start();return n};
  const w=loop(9);gust=vol(.12);w.connect(band('highpass',140,.4)).connect(band('lowpass',620,.3)).connect(gust).connect(air);
  whis=band('bandpass',760,5);const wg=vol(.0);whis.g=wg;w.connect(whis).connect(wg).connect(air);
  const s=loop(3);sband=band('bandpass',1200,1.1);swish=vol(0);s.connect(band('highpass',500,.5)).connect(sband).connect(swish).connect(out);
  bells=[bell(2650),bell(3120)];clicks={range:tock(780,75),select:tock(1500,150),key:tock(520,60)}}
 function ding(v){if(!on||!ac||ac.state!='running')return;const s=ac.createBufferSource(),g=vol(v*rnd(.75,1));s.buffer=bells[Math.random()*2|0];s.playbackRate.value=rnd(.97,1.04);s.connect(g).connect(out);s.start()}
 function click(k){if(!on||!ac||ac.state!='running')return;const s=ac.createBufferSource(),g=vol({range:.5,select:.26,key:.45}[k]);s.buffer=clicks[k];s.playbackRate.value=rnd(.96,1.04);s.connect(g).connect(out);s.start()}
 let cut=null;function drill(){if(!on||!ac||ac.state!='running')return;cut??=auger();const s=ac.createBufferSource(),g=vol(.5);s.buffer=cut;s.playbackRate.value=rnd(.97,1.04);s.connect(g).connect(out);s.start()}
 // ---- karimba ----
 // one plucked tine: a round, long note, a glassy overtone that dies early, a little buzz and the thumb leaving the metal
 const tines={},tine=m=>tines[m]??=(()=>{const r=ac.sampleRate,f=440*2**((m-69)/12),len=Math.min(3.2,2.9*(330/f)**.35+.5),n=len*r|0,b=ac.createBuffer(1,n,r),d=b.getChannelData(0),k=1.5*(f/330)**.55;
  for(let i=0;i<n;i++){const t=i/r,w=6.2832*f*t;d[i]=(Math.sin(w)*Math.exp(-k*t)+.22*Math.sin(2*w)*Math.exp(-k*2.6*t)+.1*Math.sin(3.01*w)*Math.exp(-k*5*t)+.15*Math.sin(5.42*w)*Math.exp(-14*t)+(Math.random()*2-1)*.12*Math.exp(-t*260))*Math.min(1,t*700)*Math.min(1,(n-i)/2000)*.5}return b})();
 // eight bars of eighth notes. The left thumb rolls the chord, the right thumb sings over it; 0 is a rest
 const ROLL=[[60,67,72,67,76,67,72,67],[59,67,71,67,74,67,71,67],[57,64,69,64,72,64,69,64],[60,65,69,65,72,65,69,65],[65,69,72,69,77,69,72,69],[64,67,72,67,76,67,72,67],[62,65,69,65,74,65,69,65],[62,67,71,67,74,71,67,0]],
  TUNE=[[76,0,0,79,0,0,76,0],[74,0,0,0,71,0,74,0],[72,0,0,76,0,0,81,0],[79,0,0,76,0,0,0,0],[81,0,0,84,0,0,81,0],[79,0,0,0,76,0,74,0],[77,0,0,74,0,0,76,0],[74,0,0,0,0,0,0,0]],
  END=[[76,0,0,79,0,0,84,0],[83,0,0,79,0,0,74,0],[76,0,0,72,0,0,69,0],[72,0,0,0,69,0,72,0],[77,0,76,0,72,0,69,0],[76,0,0,72,0,0,67,0],[69,0,0,74,0,0,71,0],[72,0,0,0,0,0,0,0]],STEP=.36;
 let mus,want=0,pos=0,at=0,quiet=0;
 function musBuild(){mus=vol(0);const dry=vol(.8),wet=vol(.34),rv=ac.createConvolver(),r=ac.sampleRate,n=2.4*r|0,b=ac.createBuffer(2,n,r);for(const c of[0,1]){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){l+=((Math.random()*2-1)-l)*.32;d[i]=l*Math.exp(-i/r*2.6)*Math.min(1,i/r*60)}}rv.buffer=b;mus.connect(dry).connect(out);mus.connect(rv).connect(wet).connect(out)}
 const pluck=(m,v,t)=>{const s=ac.createBufferSource(),g=vol(v*rnd(.88,1.08));s.buffer=tine(m);s.detune&&(s.detune.value=rnd(-4,4));s.connect(g).connect(mus);s.start(Math.max(ac.currentTime,t+rnd(-.008,.012)))};
 // called every frame. Notes are laid down well ahead, so a busy moment never makes the tune stumble
 let blow=0;
 function music(v,b){if(!on||!ac||ac.state!='running')return;const t=ac.currentTime;b=b?1:0;if(b!=blow){blow=b;air.gain.setTargetAtTime(b,t,.4)}if(!mus)musBuild();
  if(v!=want){want=v;mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(v?.85:0,t,v?.5:.9);if(v&&t-quiet>6){pos=0;at=t+.25}if(!v)quiet=t}
  if(!v)return;if(at<t)at=t+.05;
  while(at<t+1.6){const i=pos%8,bar=(pos>>3)%8,pass=(pos>>6)%4,a=ROLL[bar][i],m=pass==0?0:(pass==3?END:TUNE)[bar][i],slow=bar==7&&i>4?.05*(i-4):0;
   if(a&&!(pass==0&&i%2&&bar<4))pluck(a,i?.3:.46,at);if(m){pluck(m,.62,at);if(pass==2&&i==0)pluck(m-12<57?m:m-12,.26,at+.03)}
   at+=STEP+slow;pos++}}
 // must run from a tap: phones keep sound locked until then
 function wake(){if(!on)return;try{if(!ac)build();if(ac.state!='running')ac.resume();out.gain.setTargetAtTime(.9,ac.currentTime,.8)}catch{}}
 function set(v){on=v?1:0;if(on)wake();else if(ac){out.gain.cancelScheduledValues(ac.currentTime);out.gain.setTargetAtTime(0,ac.currentTime,.05);setTimeout(()=>{if(!on)ac.suspend()},300)}}
 // y: rod tip height in feet. ring: how hard the bell is shaking, 0 to 1
 function tick(dt,y,ring){if(!on||!ac||ac.state!='running')return;const t=ac.currentTime;
  const v=tip==null?0:Math.min(14,Math.abs(y-tip)/dt);tip=y;sp+=(v-sp)*Math.min(1,dt*22);const k=Math.max(0,Math.min(1,(sp-1.2)/8));
  swish.gain.setTargetAtTime(.34*k**1.2,t,.025);sband.frequency.setTargetAtTime(750+1900*k,t,.03);
  if((gt-=dt)<0){gt=rnd(1.8,4.5);const g=Math.random()**1.4;gust.gain.setTargetAtTime(.1+.17*g,t,rnd(.8,1.8));whis.g.gain.setTargetAtTime(.02+.1*g*g,t,1.4);whis.frequency.setTargetAtTime(620+rnd(0,120)+300*g,t,1.6)}
  if(ring>0&&(next-=dt)<0){next=rnd(.5,1.5)/(3+13*ring);ding(.12+.5*ring)}else if(!(ring>0))next=0}
 document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else if(on)ac.resume()});
 for(const e of['pointerdown','touchend','pointerup','click','keydown'])addEventListener(e,()=>{if(on&&ac&&ac.state!='running'&&!document.hidden)ac.resume()},true);
 return{set,wake,tick,music,get live(){return!!ac&&ac.state=='running'},ding,click,drill,auger,get ac(){return ac},get out(){return out}}})();
