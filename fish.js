// Fish built as real meshes: a lofted body, ray fins and a skin painted by a shader.
import * as T from 'three';
export const NOISE=`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+37.7));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 c(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}
`;
// run a fragment shader once into a texture
export function bake(R,w,h,frag,{half=true,rep=T.ClampToEdgeWrapping,u={},cs=T.NoColorSpace,wt}={}){
 const rt=new T.WebGLRenderTarget(w,h,{type:half?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:rep,wrapT:wt??rep,depthBuffer:false,anisotropy:8,colorSpace:cs});
 const m=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 v;'+NOISE+frag,depthTest:false});
 const s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;R.setRenderTarget(rt);R.render(s,new T.Camera());R.setRenderTarget(null);R.toneMapping=tm;m.dispose();return rt.texture}
export const heightToNormal=(k,e)=>`void main(){float e=${e};float a=H(v);vec3 n=normalize(vec3(-(H(v+vec2(e,0.))-a)*${k},-(H(v+vec2(0.,e))-a)*${k},1.));gl_FragColor=vec4(n*.5+.5,1.);}`;

// Each species is measured out: profile above (t) and below (b) the midline at stations ST, body width, head landmarks and fins.
const ST=[0,.015,.04,.08,.13,.19,.27,.38,.5,.62,.74,.85,.93,1];
// fin: [from, to, rays, ray lengths front to back, lean of first ray, lean of last ray]
const F={
 perch:{i:0,t:[.013,.025,.042,.063,.087,.111,.134,.143,.136,.113,.081,.054,.043,.042],b:[.015,.029,.045,.063,.081,.097,.11,.114,.108,.092,.066,.047,.04,.04],w:[.8,.62,.5],eye:[.092,.35,.0185],op:.262,m:[.085,.52,.63],N:62,
  d:[[.265,.55,13,[.045,.085,.108,.112,.106,.092,.074,.054,.032],.3,.8,1],[.575,.765,14,[.055,.08,.078,.07,.06,.052,.044],.45,.85]],a:[.655,.755,10,[.05,.075,.072,.06,.046],.45,.8],pel:.31,tail:[.155,.3,.52],fin:'#cc6f24',dors:'#6a6a3a',iris:['#1b1407','#c98f22','#6d4a10']},
 walleye:{i:1,t:[.012,.022,.034,.048,.062,.076,.089,.096,.093,.08,.06,.043,.036,.036],b:[.013,.025,.038,.051,.063,.074,.083,.087,.084,.073,.055,.041,.036,.036],w:[.86,.68,.55],eye:[.092,.33,.0195],op:.258,m:[.108,.52,.6],N:88,
  d:[[.28,.52,13,[.036,.066,.082,.085,.08,.068,.052,.035,.02],.3,.8,1],[.565,.775,20,[.048,.07,.07,.063,.053,.043,.034],.45,.85]],a:[.64,.755,13,[.045,.066,.063,.052,.04],.45,.8],pel:.3,tail:[.155,.36,.5],fin:'#b89a55',dors:'#7d7243',iris:['#2a332b','#aeb794','#6f7550']},
 pike:{i:4,t:[.007,.012,.0165,.024,.036,.05,.0615,.07,.074,.074,.064,.042,.034,.034],b:[.012,.017,.023,.032,.043,.054,.065,.072,.075,.07,.056,.04,.033,.033],w:[1.15,.8,.6],eye:[.142,.31,.0125],op:.285,m:[.135,.5,.53],N:122,
  d:[[.735,.87,18,[.04,.072,.082,.081,.073,.06,.044],.5,.95]],a:[.76,.875,15,[.036,.066,.076,.073,.062,.045],.5,.95],pel:.52,tail:[.15,.42,.56],fin:'#a96a35',dors:'#8a7540',iris:['#120f06','#d3a52c','#7d5a14']},
 laker:{i:5,t:[.013,.025,.038,.053,.067,.081,.094,.102,.1,.087,.066,.046,.036,.037],b:[.013,.026,.04,.055,.069,.082,.095,.104,.102,.088,.064,.045,.036,.037],w:[.85,.66,.55],eye:[.088,.33,.0145],op:.235,m:[.118,.53,.61],N:170,
  d:[[.435,.555,12,[.04,.084,.083,.07,.056,.045],.4,.9],[.795,.825,0,[.018,.034,.036,.024],.9,1.25]],a:[.68,.775,11,[.045,.076,.07,.054,.04],.4,.85],pel:.54,tail:[.15,.5,.54],fin:'#b0764c',dors:'#77796a',iris:['#0c0b08','#b98d3a','#4b3a1c']},
 whitefish:{i:6,t:[.012,.021,.032,.047,.069,.094,.118,.128,.122,.102,.073,.048,.036,.036],b:[.009,.018,.031,.048,.067,.085,.102,.11,.106,.09,.064,.045,.036,.036],w:[.85,.58,.5],eye:[.068,.37,.0155],op:.2,m:[.043,.66,.69],N:78,
  d:[[.415,.525,12,[.05,.108,.102,.082,.062,.046],.35,.95],[.795,.825,0,[.018,.034,.036,.024],.9,1.25]],a:[.7,.795,12,[.045,.07,.064,.05,.036],.4,.85],pel:.47,tail:[.155,.62,.54],fin:'#a9a99b',dors:'#7f8781',iris:['#090a0a','#cfcbb4','#8d8a72']},
 burbot:{i:7,t:[.011,.023,.035,.047,.056,.064,.07,.072,.068,.06,.05,.04,.031,.024],b:[.013,.026,.039,.052,.064,.074,.081,.08,.071,.06,.049,.039,.031,.024],w:[1.45,1.1,.5],eye:[.078,.27,.0095],op:.235,m:[.092,.58,.64],N:0,
  d:[[.345,.415,10,[.02,.034,.036,.032,.02],.5,.8],[.435,.965,60,[.02,.036,.039,.04,.041,.041,.038,.024],.6,.95]],a:[.55,.965,52,[.018,.032,.035,.036,.036,.034,.022],.6,.95],pel:.235,tail:[.115,-.3,.6],fin:'#8a7247',dors:'#6d5a35',iris:['#0a0906','#a98a48','#4d3d1e']}};
const lin=(a,k)=>{const x=Math.max(0,Math.min(1,k))*(a.length-1),i=Math.min(a.length-2,x|0),u=x-i,p=a[Math.max(0,i-1)],q=a[i],r=a[i+1],z=a[Math.min(a.length-1,i+2)];return q+.5*u*(r-p+u*(2*p-5*q+4*r-z+u*(3*(q-r)+z-p)))};
// smooth curve through unevenly spaced stations
const at=(a,s)=>{let i=0;while(i<ST.length-2&&s>ST[i+1])i++;const h=ST[i+1]-ST[i],u=(s-ST[i])/h,m=k=>k<=0?(a[1]-a[0])/(ST[1]-ST[0]):k>=ST.length-1?0:(a[k+1]-a[k-1])/(ST[k+1]-ST[k-1]),u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*a[i]+(u3-2*u2+u)*h*m(i)+(3*u2-2*u3)*a[i+1]+(u3-u2)*h*m(i+1)};
const X=s=>.5-s*.83,ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},ga=x=>Math.exp(-x*x);
// gill cover edge: a rounded flap, furthest back just below the middle
const gill=(f,v)=>f.op-.42*Math.abs(v-.53)**2.1;
// point on the skin at s (snout 0, tail 1), v (back 0, belly 1), with the mouth, gill cover and eye socket modelled in
function skinAt(f,s,v){const a=v*Math.PI,k=Math.cos(a),q=Math.sin(a),cap=Math.sqrt(Math.min(1,s/.012+.02)),end=Math.sqrt(Math.max(0,Math.min(1,(1.004-s)/.03))),t=at(f.t,s)*cap,b=at(f.b,s)*cap,
  wf=s<.27?f.w[0]+(f.w[1]-f.w[0])*ss(0,.27,s):f.w[1]+(f.w[2]-f.w[1])*ss(.27,.95,s),w=(at(f.t,s)+at(f.b,s))/2*wf*cap*(.35+.65*end)*(s>.8?1-.35*ss(.8,1,s):1);
 let y=(k>0?t:b)*Math.sign(k)*Math.abs(k)**.94,z=w*Math.max(0,q)**.82;
 let d=0;const e=gill(f,v),band=ss(.14,.4,v)*(1-ss(.82,.97,v));
 d+=band*.0052*(s<e?ss(e-.1,e-.012,s)*(1-.75*ss(e-.006,e,s)):-.42*(1-ss(e,e+.03,s)));                 // gill cover, then the slot behind it
 d-=band*.0022*ga((s-(e-.075+.05*Math.abs(v-.6)))/.006);                                              // cheek bone
 const[L,v0,v1]=f.m,vm=v0+(v1-v0)*(s/L)**1.5,mk=1-ss(L*.86,L*1.04,s);
 d+=mk*(-.0085*ga((v-vm)/.022)+.0032*ga((v-vm+.055)/.03)+.0026*ga((v-vm-.05)/.03));                   // jaws and lips
 d+=.0016*ga((s-L)/.012)*ga((v-v1)/.06);
 const[es,ev,er]=f.eye,r=Math.hypot((s-es)*.83,(v-ev)*(t+b)*1.35)/er;d+=.0025*ga((r-1.25)/.3)-.004*ga(r/.8);
 const ny=y/Math.max(1e-4,(k>0?t:b)**2),nz=z/Math.max(1e-4,w*w),l=Math.hypot(ny,nz)||1;d*=ss(0,.02,s);
 return[X(s)-.022*ss(.93,1,s)*Math.max(0,1-(y/(k>0?t:b))**2),y+ny/l*d,z+nz/l*d]}

const SKIN=`uniform float id,op,nS;uniform vec3 mo,ey;
float g2(float x){return exp(-x*x);}
float edge(float y){return op-.42*pow(abs(y-.53),2.1);}
float onBody(vec2 u){return smoothstep(-.001,.004,u.x-edge(u.y));}
// overlapping scales. x: height, y: closeness to the free edge, z: random per scale
vec3 scal(vec2 u){if(nS<1.)return vec3(.5,0.,.5);vec2 p=vec2(u.x*nS,u.y*nS*.42);float bx=1e3;vec3 r=vec3(.5,0.,.5);vec2 i=floor(p);
 for(int y=-1;y<=1;y++)for(int x=-2;x<=1;x++){vec2 g=i+vec2(x,y);float od=mod(g.y,2.);vec2 c=g+vec2(.5+.5*od,.5)+(h2(g)-.5)*.1;vec2 d=(p-c)/vec2(1.02,.98);float l=length(d);if(l<1.&&c.x<bx){bx=c.x;r=vec3(.35+.45*d.x+.2*(1.-l*l),l,h1(g+3.));}}return r;}
float sStr(vec2 u){return onBody(u)*smoothstep(0.,.03,u.x-edge(u.y))*(1.-.6*smoothstep(.93,1.,u.x))*(id==5.?.35:id==4.?.7:1.);}
float mV(float x){return mix(mo.y,mo.z,pow(clamp(x/mo.x,0.,1.),1.5));}
float mouth(vec2 u){return g2((u.y-mV(u.x))/.011)*(1.-smoothstep(mo.x*.9,mo.x*1.02,u.x));}
float gap(vec2 u){float x=u.x-edge(u.y);return smoothstep(-.002,.001,x)*(1.-smoothstep(.002,.02,x))*smoothstep(.16,.42,u.y)*(1.-smoothstep(.8,.95,u.y));}
float cheek(vec2 u){float e=edge(u.y)-.075+.05*abs(u.y-.6);return g2((u.x-e)/.0028)*smoothstep(.36,.46,u.y)*(1.-smoothstep(.84,.92,u.y));}
float lat(vec2 u){float y=.4+.07*smoothstep(.25,.75,u.x)-.03*sin(u.x*3.2);return g2((u.y-y)/.0055)*onBody(u)*(.55+.45*step(.35,fract(u.x*max(nS,70.))));}
float H(vec2 u){float s=sStr(u);vec3 q=scal(u);vec2 i=u*vec2(2.5,1.);return q.x*s*.42+(1.-s)*(fbm(i*42.)*.16+fbm(i*13.)*.16)-lat(u)*.16-cheek(u)*.4-mouth(u)*.7;}
`;
const COL=SKIN+`uniform vec3 tl;float spots(vec2 p,float r,float j){vec2 i=floor(p),f=fract(p);float o=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),h=h2(i+g);float R=r*(.55+.8*h1(i+g+9.));vec2 d=g+.5+(h-.5)*j-f;float a=(h.x-.5)*1.2;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;o=max(o,1.-smoothstep(R*.72,R,length(d*vec2(.72,1.25))));}return o;}
void main(){vec2 u=v,i=u*vec2(2.5,1.);float n=fbm(i*7.),n2=fbm(i*22.+5.),f=fbm(i*85.),y=u.y+(n-.5)*.13,b=onBody(u),ds=u.x-edge(u.y);vec3 sc=scal(u);float st=sStr(u),R0=sc.z;
 vec3 back,side,bel,mc=vec3(0.);float m=0.,silver=.35,flk=0.;
 if(id==0.){back=c(.24,.25,.11);side=c(.63,.54,.24);bel=c(.86,.82,.72);
  float k=0.;for(int q=0;q<7;q++){float x0=.285+float(q)*.105+.012*sin(float(q)*2.7),odd=mod(float(q),2.),len=mix(.74,.6,odd),wd=(.044-.012*odd)*(1.-.62*smoothstep(.15,len,u.y));float x=u.x-x0-.02*(u.y-.3)+(n2-.5)*.012;k=max(k,(1.-smoothstep(wd*.55,wd*1.15,abs(x)))*(1.-smoothstep(len-.12,len+.03,y)));}
  m=k*(.72+.28*R0)*b;mc=c(.13,.155,.075);flk=.3;}
 else if(id==1.){back=c(.21,.19,.09);side=c(.5,.43,.21);bel=c(.87,.86,.81);
  float sad=0.;for(int q=0;q<6;q++){float x=u.x-(.3+float(q)*.125)+(n-.5)*.07;sad=max(sad,g2(x/.03)*(1.-smoothstep(.22,.5,y)));}
  float mo2=smoothstep(.47,.62,fbm(i*17.+7.)+.16*(R0-.5));m=max(sad*.6,mo2*.62)*(1.-smoothstep(.42,.64,y));mc=c(.13,.115,.05);flk=.85;}
 else if(id==4.){back=c(.155,.19,.075);side=c(.32,.35,.15);bel=c(.86,.83,.7);
  vec2 p=vec2(u.x*33.,u.y*13.);p.y+=(n-.5)*.7;float s1=spots(p,.36,.55),keep=smoothstep(.13,.24,y)*(1.-smoothstep(.62,.72,y));m=s1*keep*.92;mc=c(.78,.75,.45);flk=.25;}
 else if(id==5.){back=c(.17,.19,.155);side=c(.34,.355,.3);bel=c(.85,.82,.75);
  float s1=max(spots(i*30.,.4,.8),spots(i*47.+4.,.36,.9)*.75);m=s1*(1.-smoothstep(.6,.76,y))*(.6+.4*n2);mc=c(.78,.76,.62);flk=.05;}
 else if(id==6.){back=c(.29,.31,.25);side=c(.66,.68,.65);bel=c(.88,.88,.86);silver=.85;flk=.12;}
 else{back=c(.2,.155,.07);side=c(.47,.37,.19);bel=c(.77,.71,.56);float w=fbm(i*9.+3.*n2),w2=fbm(i*24.+11.);m=max(smoothstep(.47,.56,w),smoothstep(.55,.62,w2)*.7)*(1.-smoothstep(.72,.95,y))*.82;mc=c(.1,.075,.035);silver=0.;}
 float hi=id==6.?.4:.52;vec3 col=mix(back*.8,side,smoothstep(.16,hi,y));col=mix(col,bel,smoothstep(.56,.76,y+.05*(R0-.5)*st));
 // pigment sits scale by scale: gold flecks, dark edges
 float mid=smoothstep(.14,.3,y)*(1.-smoothstep(.6,.72,y));
 col=mix(col,mix(c(.83,.68,.3),c(.2,.17,.07),step(.52,R0)),flk*st*mid*abs(R0-.52)*1.25);
 col=mix(col,mc,m);
 col*=mix(1.,(1.08-.42*smoothstep(.62,1.,sc.y))*(.86+.28*R0),st*(id==6.?.6:.8)*(1.-.55*smoothstep(.6,.8,y)));
 // head: thicker skin, bone plates, no scales
 vec3 hd=mix(back*.92,mix(side,back,.42),smoothstep(.12,.42,y));hd=mix(hd,bel,smoothstep(.58,.8,y+.02));
 if(id==0.)hd=mix(hd,c(.55,.47,.2),smoothstep(.4,.55,y)*(1.-smoothstep(.65,.8,y))*.6);
 if(id==1.)hd=mix(hd,c(.5,.41,.17),smoothstep(.38,.5,y)*(1.-smoothstep(.62,.74,y))*(.35+.5*n2));
 if(id==4.)hd=mix(hd,c(.66,.62,.33),smoothstep(.56,.62,fbm(i*30.+2.))*smoothstep(.18,.32,y)*(1.-smoothstep(.62,.75,y))*.75);
 if(id==5.)hd=mix(hd,mc,spots(i*38.,.36,.9)*(1.-smoothstep(.5,.66,y))*.6);
 if(id==7.)hd=mix(hd,mc,m*.9);
 if(id==6.)hd=mix(hd,c(.8,.8,.74),smoothstep(.36,.5,y)*.75);
 hd*=.74+.52*f;hd=mix(hd,hd*1.25+c(.2,.18,.1)*.2,smoothstep(op-.09,op-.03,u.x)*smoothstep(.34,.48,u.y)*(1.-smoothstep(.72,.85,u.y)));
 col=mix(hd,col,smoothstep(0.,.03,ds)*b);
 col*=.84+.32*f;
 if(id==4.)col=mix(col,back*.45,g2((u.x-ey.x-.004-(u.y-ey.y)*.03)/.006)*smoothstep(ey.y,ey.y+.05,u.y)*(1.-smoothstep(.5,.62,u.y))*.85);
 // shadow in the creases, around the eye and jaw
 col*=1.-.74*gap(u);col*=1.-.3*cheek(u);col=mix(col,c(.09,.05,.04),mouth(u)*.92);
 float lp=(1.-smoothstep(mo.x*.8,mo.x,u.x));col=mix(col,col*1.18+.012,lp*g2((u.y-mV(u.x)+.05)/.025)*.6);
 float er=length(vec2((u.x-ey.x)*.83,(u.y-ey.y)*ey.z*1.0));col*=1.-.55*g2(max(0.,er-.0)/(ey.z*.0+.021));
 for(int q=0;q<2;q++){vec2 d=(u-vec2(ey.x-.034-.011*float(q),ey.y+.0))*vec2(2.5,1.);col*=1.-.8*(1.-smoothstep(.006,.012,length(d)));}
 col*=1.-.32*lat(u);
 col*=1.-.3*smoothstep(.8,1.,u.y);col=mix(col,tl*(.75+.5*f)*(1.25-.5*smoothstep(.25,.7,1.-u.y)),.85*smoothstep(.925,.985,u.x+(n2-.5)*.05));
 silver*=smoothstep(.14,.36,y)*(1.-.4*m);if(b<.5)silver*=.8;silver=max(silver,flk*.5*mid*step(R0,.52)*st);
 gl_FragColor=vec4(clamp(col,0.,1.),clamp(silver,0.,1.));}`;
const cache={};
function skin(R,id){if(cache[id])return cache[id];const f=F[id],d=at(f.t,f.eye[0])+at(f.b,f.eye[0]),u={tl:{value:new T.Color(f.dors)},id:{value:f.i},op:{value:f.op},nS:{value:f.N},mo:{value:new T.Vector3(...f.m)},ey:{value:new T.Vector3(f.eye[0],f.eye[1],d*1.35)}};
 return cache[id]={map:bake(R,2048,1024,COL,{u,half:false,cs:T.SRGBColorSpace}),normalMap:bake(R,1536,768,SKIN+heightToNormal('2.6','.0007'),{half:false,u})}}
// eight fin rays to a tile. Soft rays split towards the tip and are jointed; spines are plain and stiff
const RAY=sp=>`float ray(vec2 u){float x=fract(u.x*8.)-.5,sp=${sp?'0.':'smoothstep(.3,.95,u.y)*.2'},w=mix(${sp?'.17,.05':'.13,.055'},u.y);float d=min(abs(x-sp),abs(x+sp));float r=1.-smoothstep(w*.5,w*1.25,d);return r*${sp?'1.':'(.82+.18*smoothstep(.1,.3,abs(fract(u.y*26.)-.5)))'};}
float H(vec2 u){return ray(u)*.5+.08*fbm(u*vec2(40.,20.));}`;
const finT=(R,sp)=>cache['fin'+sp]??={map:bake(R,512,512,RAY(sp)+`void main(){float r=ray(v),n=fbm(v*vec2(24.,12.)),x=abs(fract(v.x*8.)-.5)*2.;float fr=.985-.05*ns(vec2(v.x*48.,2.))-${sp?'0.':'.05*x'};float a=mix(mix(.92,.6,v.y),mix(1.,.9,v.y),r)*(1.-smoothstep(fr-.012,fr,v.y));gl_FragColor=vec4(vec3(mix(.62,1.05,r)*(.8+.4*n)),a);}`,{half:false,rep:T.RepeatWrapping,wt:T.ClampToEdgeWrapping,cs:T.SRGBColorSpace}),normalMap:bake(R,512,512,RAY(sp)+heightToNormal('.55','.003'),{half:false,rep:T.RepeatWrapping,wt:T.ClampToEdgeWrapping})};
function eyeTex(id){const k='eye'+id;if(cache[k])return cache[k];const[a,m,o]=F[id].iris,e=document.createElement('canvas');e.width=e.height=256;const x=e.getContext('2d');x.fillStyle='#0d0b08';x.fillRect(0,0,256,256);const g=x.createRadialGradient(128,128,44,128,128,112);g.addColorStop(0,'#f0dca0');g.addColorStop(.09,m);g.addColorStop(.55,m);g.addColorStop(.86,o);g.addColorStop(1,'#0d0b08');x.fillStyle=g;x.beginPath();x.arc(128,128,112,0,7);x.fill();
 x.globalAlpha=.4;for(let i=0;i<260;i++){const q=i*2.399,r0=50+i*7%30,r1=r0+14+i*13%34;x.strokeStyle=i%3?o:'#fff2c4';x.lineWidth=1+i%3*.6;x.beginPath();x.moveTo(128+Math.cos(q)*r0,128+Math.sin(q)*r0);x.lineTo(128+Math.cos(q+.06)*r1,128+Math.sin(q+.06)*r1);x.stroke()}
 // darker above, like a real fish eye
 x.globalAlpha=.5;const h=x.createLinearGradient(0,20,0,130);h.addColorStop(0,'#0d0b08');h.addColorStop(1,'#0d0b0800');x.fillStyle=h;x.beginPath();x.arc(128,128,113,0,7);x.fill();x.globalAlpha=1;
 x.fillStyle=a;x.beginPath();x.ellipse(131,128,id=='walleye'?64:54,id=='walleye'?62:51,0,0,7);x.fill();if(id=='walleye'){const w=x.createRadialGradient(118,112,6,130,128,62);w.addColorStop(0,'#d5e0cbcc');w.addColorStop(1,'#7f907b55');x.fillStyle=w;x.fill()}
 const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return cache[k]=t}

const geo={};
function bodyGeo(id){if(geo[id])return geo[id];const f=F[id],NS=190,NH=52,NR=NH*2,P=[],U=[],I=[];
 for(let i=0;i<=NS;i++){const q=i/NS,s=q<.55?.32*(q/.55)**1.25:.32+.68*(q-.55)/.45;
  for(let j=0;j<=NR;j++){const v=j<=NH?j/NH:2-j/NH,p=skinAt(f,s,v);P.push(p[0],p[1],j<=NH?p[2]:-p[2]);U.push(s,v);if(i<NS&&j<NR){const o=i*(NR+1)+j,p=o+NR+1;I.push(o,p,o+1,o+1,p,p+1)}}}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();
 const n=G.attributes.normal;for(let i=0;i<=NS;i++){const a=i*(NR+1),b=a+NR,x=(n.getX(a)+n.getX(b))/2,y=(n.getY(a)+n.getY(b))/2,l=Math.hypot(x,y)||1;for(const k of[a,b])n.setXYZ(k,x/l,y/l,0)}
 return geo[id]=G}

export function makeFish(R,id){F[id]||(id='perch');
 const f=F[id],g=new T.Group(),sw={t:{value:0},a:{value:.03}};
 const swim=(m,wet)=>{m.onBeforeCompile=s=>{s.uniforms.swT=sw.t;s.uniforms.swA=sw.a;s.vertexShader='uniform float swT,swA;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float wg=pow(clamp((.42-position.x)/.92,0.,1.),1.6)+.06;transformed.z+=sin(position.x*5.2+swT)*swA*wg*2.4;`);
  // the skin map carries its silver in alpha
  if(wet)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.24,sampledDiffuseColor.a);').replace('#include <metalnessmap_fragment>','float metalnessFactor=sampledDiffuseColor.a*.62;').replace('#include <map_fragment>','vec4 sampledDiffuseColor=texture2D(map,vMapUv);diffuseColor.rgb*=sampledDiffuseColor.rgb;')};m.customProgramCacheKey=()=>(m.isMeshDepthMaterial?'fishshadow':wet?'fishskin':'fishfin');return m};
 g.add(new T.Mesh(bodyGeo(id),swim(new T.MeshPhysicalMaterial({...skin(R,id),roughness:id=='burbot'?.34:.46,clearcoat:.55,clearcoatRoughness:.24,clearcoatNormalMap:skin(R,id).normalMap,clearcoatNormalScale:new T.Vector2(.55,.55),iridescence:id=='whitefish'?.3:.12,iridescenceIOR:1.35,normalScale:new T.Vector2(.8,.8)}),1)));
 const mats=[0,1].map(sp=>swim(new T.MeshPhysicalMaterial({...finT(R,sp),vertexColors:true,transparent:true,alphaTest:.1,roughness:.42,clearcoat:.35,clearcoatRoughness:.3,side:T.DoubleSide})));
 const flesh=swim(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.45,clearcoat:.5,side:T.DoubleSide}));
 const C=h=>new T.Color(h),fc=C(f.fin),dc=C(f.dors),sb=C(['#8a7a35','#83723a','','','#4b5526','#5b5f4e','#94978c','#6b5530'][f.i]),wh=C('#f2ead8'),dk=C('#17150e'),bk=C(['#3a3a1c','#33301a','','','#2f3818','#3b3f34','#565a4c','#3a2d16'][f.i]);
 const h0=(x,y)=>{const q=Math.sin(x*127.1+y*311.7)*43758.5453;return q-Math.floor(q)},hs=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=ss(0,1,x-i),b=ss(0,1,y-j);return(h0(i,j)*(1-a)+h0(i+1,j)*a)*(1-b)+(h0(i,j+1)*(1-a)+h0(i+1,j+1)*a)*b};
 // fin: root(k) to a ray leaving along dir(k), length len(k); paint(k,j,colour) tints it
 const fin=(n,root,dir,len,{sp=0,bend=.12,paint,wave=.004}={})=>{const sub=n>30?2:5,A=Math.max(14,n*sub),B=16,p=[],u=[],col=[],ix=[],c=new T.Color();
  for(let i=0;i<=A;i++){const k=i/A,r=root(k),d=dir(k),fr=(k*n)%1,L=len(k)*(sp?1-.16*Math.sin(Math.PI*fr)**.8:1);
   for(let j=0;j<=B;j++){const q=j/B,l=L*q,z=wave*Math.sin(k*9+q*2)*q;p.push(r[0]+d[0]*l-bend*L*q*q,r[1]+d[1]*l*(1-.06*q),r[2]+(d[2]||0)*l+z);u.push((k*n+.5)/8,q);c.copy(fc);paint?.(k,q,c);col.push(c.r,c.g,c.b);if(i<A&&j<B){const o=i*(B+1)+j;ix.push(o,o+1,o+B+1,o+1,o+B+2,o+B+1)}}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('uv',new T.Float32BufferAttribute(u,2));G.setAttribute('color',new T.Float32BufferAttribute(col,3));G.setIndex(ix);G.computeVertexNormals();g.add(new T.Mesh(G,n?mats[sp]:flesh))};
 // blotches that follow each species onto its fins
 const mark=(k,q,c,a)=>{const h=ss(.5,.68,hs(k*a+q*2.2,q*5.5));
  if(id=='pike')c.lerp(dk,.78*h);if(id=='walleye')c.lerp(dk,.5*h);if(id=='laker')c.lerp(wh,.55*h);if(id=='burbot')c.lerp(dk,.6*h)};
 for(const[a,b,n,ls,l0,l1,sp]of f.d)fin(n,k=>{const s=a+(b-a)*k;return[X(s),at(f.t,s)*.955,0]},k=>{const q=l0+(l1-l0)*k;return[-Math.sin(q),Math.cos(q)]},k=>lin(ls,k),{sp:sp?1:0,bend:n?.1:.3,wave:n?.004:0,paint:(k,q,c)=>{c.copy(dc).lerp(bk,n?.75*(1-q)**2:.35);if(!n)return;mark(k,q,c,n>30?40:n*.8);
   if(id=='walleye'&&sp&&k>.72&&q<.62)c.lerp(dk,.88);if(id=='perch'&&sp&&k>.76&&q<.7)c.lerp(dk,.7);if(id=='burbot'&&q>.86)c.lerp(dk,.6)}});
 {const[a,b,n,ls,l0,l1]=f.a;fin(n,k=>{const s=a+(b-a)*k;return[X(s),-at(f.b,s)*.955,0]},k=>{const q=l0+(l1-l0)*k;return[-Math.sin(q),-Math.cos(q)]},k=>lin(ls,k),{bend:.08,paint:(k,q,c)=>{c.lerp(wh,.35*(1-q));if(f.i!=6)mark(k,q,c,n>30?40:n*.8);if((id=='laker'||id=='walleye')&&(id=='laker'?k<.09:q>.8))c.lerp(wh,.8)}})}
 // tail: rays fan out from the end of the backbone
 {const[L,fk,sp]=f.tail,h=at(f.t,.97),n=19;fin(n,k=>{const y=1-2*k;return[X(.955)+.018*y*y,h*.96*y,0]},k=>{const a=(1-2*k)*sp;return[-Math.cos(a),Math.sin(a)]},k=>{const y=Math.abs(1-2*k);return(L+.02)*(1+fk*y**1.7-fk*.35)*(y>.86?1-.5*((y-.86)/.14)**2:1)},{bend:0,wave:.006,paint:(k,q,c)=>{const y=1-2*k;c.copy(dc).multiplyScalar(.8+.2*ss(0,.4,q));mark(k,q,c,15);if(id=='walleye'&&y<-.62&&q>.62)c.lerp(wh,.95);if(id=='whitefish'&&q>.75)c.lerp(dk,.35);if(id=='perch')c.lerp(C('#b98a3c'),.35*q)}})}
 for(const z of[1,-1]){
  // pectoral fan, folded back along the side; pelvics below
  const v=id=='burbot'?.56:id=='pike'||id=='laker'||id=='whitefish'?.76:.66,s0=gill(f,v)+.012,p0=skinAt(f,s0,v),p1=skinAt(f,s0+.008,v+.075),pl=id=='burbot'?.105:id=='whitefish'||id=='laker'?.13:.12;
  fin(13,k=>[0,1,2].map(q=>(p0[q]+(p1[q]-p0[q])*k)*(q==2?z*.97:1)),k=>{const a=-.12-.75*k;return[-Math.cos(a)*.95,Math.sin(a),z*.3]},k=>pl*lin([.8,1,.98,.88,.72,.52,.36],k),{bend:.02,wave:.003,paint:(k,q,c)=>{if(id=='perch')c.lerp(C('#d8a04a'),.6);c.lerp(wh,.18);if(id=='burbot'||id=='laker')mark(k,q,c,9);if(id=='laker'&&k<.09)c.lerp(wh,.8)}});
  const s2=f.pel,q0=skinAt(f,s2,.93),pv=id=='burbot'?.07:id=='pike'?.08:.092;
  fin(id=='burbot'?6:8,k=>[q0[0]-.026*k,q0[1]*.985,z*q0[2]*(.95-.35*k)],k=>{const a=.7+.35*k;return[-Math.sin(a),-Math.cos(a)*.85,z*.42]},k=>pv*lin([.85,1,.95,.8,.6],k),{bend:.06,wave:.002,paint:(k,q,c)=>{if(id=='walleye'||id=='laker')k<.12&&c.lerp(wh,.8);if(id=='pike')mark(k,q,c,6)}});
  const[es,ev,er]=f.eye,o=skinAt(f,es,ev),nz=[skinAt(f,es,ev-.03),skinAt(f,es,ev+.03)],ty=nz[0][1]-nz[1][1],tz=nz[0][2]-nz[1][2],tl=Math.hypot(ty,tz),N=new T.Vector3(.12,-tz/tl*.45,ty/tl);N.normalize();
  const G=new T.SphereGeometry(er,32,24),pa=G.attributes.position;for(let i=0;i<pa.count;i++)G.attributes.uv.setXY(i,.5+pa.getX(i)/er*.5,.5+pa.getY(i)/er*.5);
  G.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),N));if(z<0){G.scale(1,1,-1);const ix=G.index;for(let i=0;i<ix.count;i+=3){const t=ix.getX(i);ix.setX(i,ix.getX(i+2));ix.setX(i+2,t)}G.computeVertexNormals()}
  G.translate(o[0]-N.x*er*.5,o[1]-N.y*er*.5,z*(o[2]-N.z*er*.5));
  g.add(new T.Mesh(G,swim(new T.MeshPhysicalMaterial({map:eyeTex(id),roughness:.12,clearcoat:1,clearcoatRoughness:.02}))))}
 if(id=='burbot'){const k=skinAt(f,.03,1),t=new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(k[0],k[1]+.004,0),new T.Vector3(k[0]-.008,k[1]-.02,0),new T.Vector3(k[0]-.024,k[1]-.038,0)]),10,.0024,8);g.add(new T.Mesh(t,new T.MeshStandardMaterial({color:0x8d7449,roughness:.5})))}
 // shadows have to bend with the fish, or it shades its own head and tail
 const dep=swim(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})),depF=[0,1].map(sp=>swim(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:finT(R,sp).map,alphaTest:.3})));
 g.userData.sw=sw;g.traverse(o=>{if(o.isMesh){const q=mats.indexOf(o.material);o.customDepthMaterial=q<0?dep:depF[q];o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});return g}
