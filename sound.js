// All sound is made here, with no audio files: a breeze over the ice, the swish of the rod tip and the rattle bell clipped to it.
window.SND=(()=>{
 let ac,out,gust,whis,swish,sband,bells=[],clicks={},on=0,tip=null,sp=0,next=0,gt=0;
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
 const band=(type,f,q)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b},vol=v=>{const g=ac.createGain();g.gain.value=v;return g};
 function build(){ac=new(self.AudioContext||self.webkitAudioContext)();try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{} // mix with music, and respect the silent switch
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=6;out=vol(0);out.connect(lim).connect(ac.destination);
  const loop=s=>{const n=ac.createBufferSource();n.buffer=noise(s);n.loop=true;n.start();return n};
  const w=loop(9);gust=vol(.12);w.connect(band('highpass',140,.4)).connect(band('lowpass',620,.3)).connect(gust).connect(out);
  whis=band('bandpass',760,5);const wg=vol(.0);whis.g=wg;w.connect(whis).connect(wg).connect(out);
  const s=loop(3);sband=band('bandpass',1200,1.1);swish=vol(0);s.connect(band('highpass',500,.5)).connect(sband).connect(swish).connect(out);
  bells=[bell(2650),bell(3120)];clicks={range:tock(780,75),select:tock(1500,150),key:tock(520,60)}}
 function ding(v){if(!on||!ac||ac.state!='running')return;const s=ac.createBufferSource(),g=vol(v*rnd(.75,1));s.buffer=bells[Math.random()*2|0];s.playbackRate.value=rnd(.97,1.04);s.connect(g).connect(out);s.start()}
 function click(k){if(!on||!ac||ac.state!='running')return;const s=ac.createBufferSource(),g=vol({range:.5,select:.26,key:.45}[k]);s.buffer=clicks[k];s.playbackRate.value=rnd(.96,1.04);s.connect(g).connect(out);s.start()}
 // must run from a tap: phones keep sound locked until then
 function wake(){if(!on)return;try{if(!ac)build();if(ac.state!='running')ac.resume();out.gain.setTargetAtTime(.9,ac.currentTime,.8)}catch{}}
 function set(v){on=v?1:0;if(on)wake();else if(ac){out.gain.cancelScheduledValues(ac.currentTime);out.gain.setTargetAtTime(0,ac.currentTime,.05);setTimeout(()=>{if(!on)ac.suspend()},300)}}
 // y: rod tip height in feet. ring: how hard the bell is shaking, 0 to 1
 function tick(dt,y,ring){if(!on||!ac||ac.state!='running')return;const t=ac.currentTime;
  const v=tip==null?0:Math.min(14,Math.abs(y-tip)/dt);tip=y;sp+=(v-sp)*Math.min(1,dt*22);const k=Math.max(0,Math.min(1,(sp-.8)/7));
  swish.gain.setTargetAtTime(1.15*k**1.15,t,.025);sband.frequency.setTargetAtTime(750+1900*k,t,.03);
  if((gt-=dt)<0){gt=rnd(1.8,4.5);const g=Math.random()**1.4;gust.gain.setTargetAtTime(.1+.17*g,t,rnd(.8,1.8));whis.g.gain.setTargetAtTime(.02+.1*g*g,t,1.4);whis.frequency.setTargetAtTime(620+rnd(0,120)+300*g,t,1.6)}
  if(ring>0&&(next-=dt)<0){next=rnd(.5,1.5)/(3+13*ring);ding(.12+.5*ring)}else if(!(ring>0))next=0}
 document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else if(on)ac.resume()});
 for(const e of['pointerup','click'])addEventListener(e,()=>{if(on&&ac&&ac.state!='running'&&!document.hidden)ac.resume()},true);
 return{set,wake,tick,ding,click,get ac(){return ac},get out(){return out}}})();
