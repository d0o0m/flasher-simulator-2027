// The 3D view: flasher on the ice (S), underwater camera (U) and the catch portrait (C).
import * as T from 'three';
import{RoundedBoxGeometry}from'three/addons/geometries/RoundedBoxGeometry.js';
import{bake,heightToNormal,NOISE,makeFish}from'./fish.js';
const FL=window.FL,st=document.getElementById('stage'),cv=document.getElementById('gl'),small=Math.min(innerWidth,innerHeight)<600;
const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
// a phone may drop the graphics of a page left in the background. The baked skins cannot come back by themselves, so save and start fresh: the trip can be resumed
R.domElement.addEventListener('webglcontextrestored',()=>{FL.save?.();location.reload()});
R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.setScissorTest(true);
let pr=Math.min(devicePixelRatio||1,3);const V=(x,y,z)=>new T.Vector3(x,y,z),std=o=>new T.MeshStandardMaterial(o),phy=o=>new T.MeshPhysicalMaterial(o);
const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const canv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t};
// sample printed textures a little sharper than the default, so small lettering keeps its edges
const crisp=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor*=texture2D(map,vMapUv,-.8);').replace('#include <emissivemap_fragment>','#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance*=texture2D(emissiveMap,vEmissiveMapUv,-.8).rgb;\n#endif')};m.customProgramCacheKey=()=>'crisp';return m};
let seed=7;const rn=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+rn()*(b-a);
const lump=(x,z)=>Math.sin(x*1.3+z*.7)*.4+Math.sin(x*.6-z*1.1+2)*.6+Math.sin(x*2.9+1)*Math.sin(z*2.3)*.3;

/* ---- sky, trees and light ---- */
const S=new T.Scene();S.fog=new T.Fog(0xb9a7a0,20,100);
const skyU={night:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(90,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'uniform float night;varying vec3 d;'+NOISE+`
float trees(float a,float s,float lo,float hi){float x=a*s,i=floor(x),t=0.;for(float k=-1.;k<2.;k++){float r=h1(vec2(i+k,s));float w=.35+.4*r;t=max(t,(lo+(hi-lo)*r)*(1.-smoothstep(0.,1.,abs(x-i-k-.5)/w)));}return max(t,lo*(.6+.5*ns(vec2(a*s*.4,s))));}
void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z),y=n.y;vec3 sun=normalize(vec3(-.62,.09,-.78));float sd=max(dot(n,sun),0.);
vec3 day=mix(c(.93,.67,.5),c(.62,.63,.7),smoothstep(0.,.13,y));day=mix(day,c(.27,.4,.56),smoothstep(.08,.55,y));day+=c(1.,.62,.32)*pow(sd,7.)*.7+c(1.,.8,.55)*pow(sd,90.)*1.6;
float cl=smoothstep(.45,.75,fbm(vec2(a*2.2,y*16.)+3.));day=mix(day,mix(c(.95,.6,.47),c(.6,.6,.68),smoothstep(0.,.25,y)),cl*.55*smoothstep(.0,.05,y));
vec3 ng=mix(c(.13,.19,.27),c(.03,.05,.1),smoothstep(0.,.4,y));ng+=step(.9985,h1(floor(n.xz/(1.+y)*420.)))*smoothstep(.08,.3,y)*.5;
vec3 col=mix(day,ng,night);
float e=.0035;float t1=trees(a+.3,150.,.026,.034)+.008*fbm(vec2(a*7.,1.)),t2=trees(a,230.,.011,.021)+.009*fbm(vec2(a*9.,5.));
vec3 far=mix(mix(c(.46,.42,.47),c(.6,.45,.4),pow(sd,5.)),c(.05,.08,.11),night),nr=mix(c(.2,.22,.25),c(.02,.035,.05),night);
col=mix(col,far,1.-smoothstep(t1-e,t1+e,y));col=mix(col,nr,1.-smoothstep(t2-e*.7,t2+e*.7,y));
vec3 gr=mix(c(.72,.68,.7),c(.09,.13,.18),night);col=mix(col,gr,1.-smoothstep(-.004,.003,y));gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sky.frustumCulled=false;S.add(sky);
const pm=new T.PMREMGenerator(R);
{const e=new T.Scene();e.add(sky.clone());const w=new T.Mesh(new T.PlaneGeometry(9,5),new T.MeshBasicMaterial({color:new T.Color(3.2,3.1,3),side:T.DoubleSide}));w.position.set(7,9,7);w.lookAt(0,0,0);e.add(w);
 const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;S.environment=pm.fromScene(e,.02,.1,200).texture;R.toneMapping=tm}
const sun=new T.DirectionalLight(0xffb27a,4.2);sun.position.set(-7.5,4.2,-6);sun.target.position.set(0,.8,.8);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:26});sun.shadow.radius=5;sun.shadow.normalBias=.03;S.add(sun,sun.target);
const fill=new T.DirectionalLight(0xdfe9f5,1.5);fill.position.set(3,4,9);S.add(fill);

/* ---- ice and snow ---- */
const HX=.95,HZ=1.72,HR=.56,TS=small?1024:2048,SPAN=16;
const GR=`vec2 W;float ice(vec2 p){float r=length(p);return 1.-smoothstep(-.25,.3,r-(1.25+1.3*fbm(p*.8+4.)));}
float crack(vec2 p){float o=0.;p+=.35*vec2(fbm(p*1.7),fbm(p*1.7+9.));for(float s=.55;s<3.;s*=2.1){vec2 i=floor(p*s),f=fract(p*s);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(float(x),float(y));float q=length(g+h2(i+g)-f);if(q<a){b=a;a=q;}else b=min(b,q);}o=max(o,(1.-smoothstep(.0,.03*s,b-a))*(.8/s+.25)*ns(p*2.));}return o;}
float slush(vec2 p){float r=length(p);return smoothstep(.5,.66,r)*(1.-smoothstep(.72,1.25,r+.45*fbm(p*3.)-.2));}
float H(vec2 u){vec2 p=(u-.5)*${SPAN}.;float i=ice(p),sl=slush(p);float s=fbm(p*1.1)*.5+fbm(p*6.)*.13+fbm(p*26.)*.05;return mix(s,fbm(p*3.)*.025+crack(p)*.012,i*(1.-sl))+sl*(fbm(p*9.)*.2+fbm(p*34.)*.12);}
`;
const g1=bake(R,TS,TS,GR+`void main(){vec2 p=(v-.5)*${SPAN}.;float i=ice(p)*(1.-slush(p)),n=fbm(p*2.),q=fbm(p*30.);vec3 sn=mix(c(.8,.84,.9),c(.95,.96,.98),n)*(.9+.2*q);
vec3 ic=mix(c(.17,.3,.35),c(.36,.5,.55),fbm(p*1.3+8.));ic=mix(ic,c(.82,.9,.93),crack(p));ic=mix(ic,c(.75,.85,.9),step(.93,h1(floor(p*26.)))*(1.-smoothstep(.1,.32,length(fract(p*26.)-.5)))*.6);ic=mix(ic,sn,smoothstep(.5,.68,fbm(p*4.+2.))*.8);
gl_FragColor=vec4(mix(sn,ic,i),1.);}`);
const g2=bake(R,TS,TS,GR+heightToNormal((SPAN>0?`${(TS/SPAN*1.1).toFixed(1)}`:''),`${(1/TS).toFixed(6)}`),{half:false});
const g3=bake(R,TS/2,TS/2,GR+`void main(){vec2 p=(v-.5)*${SPAN}.;float i=ice(p)*(1.-slush(p));gl_FragColor=vec4(1.,mix(.92,.13+.3*fbm(p*5.)+.6*smoothstep(.5,.68,fbm(p*4.+2.)),i),0.,1.);}`,{half:false});
const snowN=bake(R,1024,1024,`float P(vec2 p,float s){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,s)),h1(mod(i+vec2(1,0),s)),f.x),mix(h1(mod(i+vec2(0,1),s)),h1(mod(i+vec2(1,1),s)),f.x),f.y);}
float H(vec2 u){return P(u*6.,6.)*.6+P(u*14.,14.)*.3+P(u*40.,40.)*.1+P(u*110.,110.)*.04;}`+heightToNormal('9.','.001'),{half:false,rep:T.RepeatWrapping});
{const A=140,B=70,p=[],u=[],ix=[],al=[];const rad=k=>HR+(7.9-HR)*k**1.9;
 for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const r=rad(j/B),a=i/A*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r,m=T.MathUtils.smoothstep(r,2.6,7);
  const ring=Math.exp(-(((r-.86)/.17)**2))*(.07+.05*Math.sin(a*5+1)+.03*Math.sin(a*13));
  p.push(HX+x,ring+m*lump(x,z)*.16-.05*Math.exp(-(r-HR)*22),HZ+z);u.push(.5+x/SPAN,.5-z/SPAN);al.push(1,1,1,1-T.MathUtils.smoothstep(r,3.6,7.4));
  if(j<B&&i<A){const o=j*(A+1)+i;ix.push(o,o+1,o+A+1,o+1,o+A+2,o+A+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.setAttribute('color',new T.Float32BufferAttribute(al,4));g.computeVertexNormals();if(g.attributes.normal.getY(3000)<0){g.setIndex(ix.reduce((a,_,i)=>(i%3==0&&a.push(ix[i],ix[i+2],ix[i+1]),a),[]));g.computeVertexNormals()}
 const near=add(S,g,std({vertexColors:true,transparent:true,map:g1,normalMap:g2,roughnessMap:g3,roughness:1,normalScale:new T.Vector2(.36,.36)}));near.castShadow=false;near.renderOrder=-1;
 const f=new T.RingGeometry(3.3,88,96,60).rotateX(-Math.PI/2),q=f.attributes.position,uv=f.attributes.uv;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),r=Math.hypot(x,z);q.setY(i,r<8?-.05+T.MathUtils.smoothstep(r,2.6,7)*lump(x,z)*.16:lump(x*.5,z*.5)*.2-.05);uv.setXY(i,x/4,z/4)}f.computeVertexNormals();
 add(S,f,std({color:0xdfe5ee,normalMap:snowN,roughness:.95,normalScale:new T.Vector2(.9,.9)}),HX,0,HZ).castShadow=false}
// bored hole: pale ice walls going dark, then water with slush in it
{const g=new T.CylinderGeometry(HR+.005,HR*.97,1.6,64,12,true),p=g.attributes.position,k=[];for(let i=0;i<p.count;i++){const t=(p.getY(i)+.8)/1.6,c=new T.Color().setRGB(.03,.12,.15).lerp(new T.Color(.5,.72,.78),t**2);k.push(c.r,c.g,c.b)}g.setAttribute('color',new T.Float32BufferAttribute(k,3));
 add(S,g,phy({vertexColors:true,side:T.BackSide,roughness:.2,normalMap:snowN,normalScale:new T.Vector2(.5,.5),clearcoat:.6}),HX,-.82,HZ).castShadow=false}
const wn=snowN.clone();wn.repeat.set(.5,.5);wn.needsUpdate=false;
const water=add(S,new T.CircleGeometry(HR,48).rotateX(-Math.PI/2),phy({color:0x031116,roughness:.05,normalMap:snowN,normalScale:new T.Vector2(.12,.12),envMapIntensity:1.3}),HX,-.17,HZ);water.castShadow=false;
{const m=std({color:0xe8f1f5,roughness:.5,normalMap:snowN}),bits=(n,f)=>{const g=new T.IcosahedronGeometry(1,1),I=new T.InstancedMesh(g,m,n),o=new T.Object3D();for(let i=0;i<n;i++){f(o);o.rotation.set(rn()*6,rn()*6,rn()*6);o.updateMatrix();I.setMatrixAt(i,o.matrix)}I.castShadow=I.receiveShadow=true;S.add(I)};
 bits(26,o=>{const a=rn()*6.28,r=HR*rr(.55,.95),s=rr(.02,.06);o.position.set(HX+Math.cos(a)*r,-.165,HZ+Math.sin(a)*r);o.scale.set(s,s*.5,s)});
 bits(240,o=>{const a=rn()*6.28,r=HR+.05+rn()**2*1.3,s=rr(.008,.045)*(r>1.2?.6:1);o.position.set(HX+Math.cos(a)*r,.02+.09*Math.exp(-(((r-.86)/.17)**2)),HZ+Math.sin(a)*r);o.scale.set(s,s*.7,s*rr(.6,1.3))})}
// distant shelters
const lampM=new T.MeshStandardMaterial({color:0x2a1206,emissive:0xff9a45,emissiveIntensity:1.2});
for(const[x,z,s,col]of[[-9.5,-40,1.4,0x8c2a1c],[8.5,-48,1.5,0x27506b],[11.5,-44,1.3,0x3a3f42]]){const g=new T.BoxGeometry(2,1.7,2,8,8,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),b=(1-X*X)*(1-Z*Z);p.setX(i,X*(1+.2*(1-(Y/.85)**2)*(1-Z*Z)-.12*(Y+.85)));p.setZ(i,Z*(1+.2*(1-(Y/.85)**2)*(1-X*X)-.12*(Y+.85)));p.setY(i,Y+(Y>.8?b*.35:0))}g.computeVertexNormals();
 const o=add(S,g,std({color:col,roughness:.8}),x,.85*s,z);o.scale.setScalar(s);o.rotation.y=x*.12;add(o,new T.PlaneGeometry(.55,.4),lampM,0,.1,1.24).castShadow=false}

/* ---- the flasher ---- */
const unit=new T.Group();unit.position.set(-.42,.02,0);S.add(unit);
const grain=bake(R,512,512,`float H(vec2 u){return ns(u*180.)*.5+ns(u*90.+4.)*.5;}`+heightToNormal('1.1','.002'),{half:false,rep:T.RepeatWrapping});
const plastic=o=>phy({color:0x15181b,roughness:.5,normalMap:grain,normalScale:new T.Vector2(.4,.4),...o});
const shell=plastic({color:0x22272b}),dark=plastic({color:0x0a0c0e,roughness:.62}),tray=plastic({color:0x30363a,roughness:.5,clearcoat:.2,clearcoatRoughness:.4}),bezelM=phy({color:0x8d979c,metalness:.75,roughness:.34,clearcoat:.5,normalMap:grain,normalScale:new T.Vector2(.15,.15),side:T.DoubleSide}),steel=std({color:0xb9c0c6,metalness:1,roughness:.28}),rubber=std({color:0x0b0c0d,roughness:.75});
// soft case: a padded shell around an open front, pale base band, rolled-up flap and zippers
const weaveN=bake(R,1024,1024,`float H(vec2 u){float w=.5+.5*sin(u.x*790.)*sin(u.y*790.);return w*.05+fbm(u*vec2(5.,3.5))*.95+fbm(u*vec2(16.,9.)+5.)*.22;}`+heightToNormal('5.5','.001'),{half:false,rep:T.RepeatWrapping});weaveN.repeat.set(1/4.6,1/4.6);weaveN.offset.set(.5,0);
const cloth=(color,k=1)=>std({color,roughness:.93,normalMap:weaveN,normalScale:new T.Vector2(k,k)}),blk=cloth(0x45484d,1.25),blk2=cloth(0x33363a,1.5),band=cloth(0x8f9294,.8);
const poly=(pts,r)=>{const S=new T.Shape(),n=pts.length;for(let i=0;i<n;i++){const p=new T.Vector2(...pts[i]),a=new T.Vector2(...pts[(i+n-1)%n]).sub(p),b=new T.Vector2(...pts[(i+1)%n]).sub(p),R=Array.isArray(r)?r[i]:r,s=p.clone().addScaledVector(a.normalize(),R),e=p.clone().addScaledVector(b.normalize(),R);S[i?'lineTo':'moveTo'](s.x,s.y);S.quadraticCurveTo(p.x,p.y,e.x,e.y)}S.closePath();return S};
const ext=(sh,d,m,z,bv=.1)=>add(unit,new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:7,curveSegments:14}),m,0,0,z);
const OP=[[-1.76,.6],[1.76,.6],[1.74,3.86],[-1.74,3.86]];
{const sh=poly([[-2.06,.12],[2.06,.12],[2.1,2.5],[1.86,4.0],[-1.86,4.0],[-2.1,2.5]],[.1,.1,.7,.34,.34,.7]);sh.holes.push(new T.Path(poly(OP,.12).getPoints(14)));ext(sh,1.45,blk,-1.3,.12)}
add(unit,new T.PlaneGeometry(4,3.9),std({color:0x050506,roughness:1}),0,2.1,-1.0);
ext(poly([[-2.12,.1],[2.12,.1],[2.12,.5],[-2.12,.5]],.09),1.58,band,-1.34,.1);
add(unit,new RoundedBoxGeometry(1.9,.24,.03,3,.01),std({color:0x17181a,roughness:1,normalMap:snowN}),.25,.3,.35);
// flap rolled up over the opening
{const roll=(w,ry,rz,y,z,m)=>{const g=new T.CapsuleGeometry(.5,w,14,40).rotateZ(Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),k=1+.05*Math.sin(X*5+y*9)+.03*Math.sin(X*13);p.setXYZ(i,X,p.getY(i)*2*ry*k,p.getZ(i)*2*rz*k)}g.computeVertexNormals();add(unit,g,m,0,y,z)};
 roll(2.5,.15,.26,3.93,.2,blk2);roll(2.35,.14,.3,4.16,.1,blk);
 add(unit,new RoundedBoxGeometry(2.7,.05,.5,3,.02),blk2,0,4.32,.02)}
// zipper teeth down both sides of the opening, with pulls
{const z=.275,I=new T.InstancedMesh(new T.BoxGeometry(.034,.015,.02),std({color:0x3c3f42,metalness:.6,roughness:.4}),220),o=new T.Object3D();for(let i=0;i<220;i++){const q=i%2?1:-1,k=(i>>1)/110;o.position.set(q*(1.80-.02*k),.72+k*3.0,z);o.updateMatrix();I.setMatrixAt(i,o.matrix)}unit.add(I);
 for(const q of[-1,1]){add(unit,new T.BoxGeometry(.1,3.1,.012),blk2,q*1.8,2.2,z-.012);const p=add(unit,new T.TorusGeometry(.06,.014,8,20),steel,q*1.8,3.72,.32);p.scale.y=1.5;p.rotation.z=q*.5}}
// side pockets
for(const q of[-1,1]){const p=add(unit,new T.SphereGeometry(1,32,24),cloth(0x26282b,2.2),q*2.12,1.25,-.5);p.scale.set(.16,.72,.62)}
// cable storage under the head
add(unit,new T.CylinderGeometry(.1,.1,3.4,24).rotateZ(Math.PI/2),plastic({color:0x3a3d40}),0,.8,-.1);
for(const q of[-1,1])add(unit,new RoundedBoxGeometry(.5,.06,.2,3,.025),shell,q*.75,.93,.04);
for(let i=0;i<5;i++){const w=1.0+i*.05,y=.78+.028*i,z=.06+.035*(i%3);add(unit,new T.TubeGeometry(new T.CatmullRomCurve3([V(-w,y,z),V(-.4,y+.05,z+.02),V(.4,y+.045,z),V(w,y,z),V(w+.07,y-.05,z-.05),V(w-.05,y-.1,z),V(0,y-.075,z+.03),V(-w+.05,y-.1,z),V(-w-.07,y-.05,z-.05)],true),90,.022,8),rubber)}

/* the head: dial on the left, keys and dials down the right */
const head=new T.Group(),DX=-.19,DR=1.1,FZ=.02,FW=3.3,FH=2.69;head.position.set(0,2.34,.1);head.rotation.x=-.07;unit.add(head);
add(head,new RoundedBoxGeometry(FW,FH,.6,10,.13),plastic({color:0x6a6c70,roughness:.46,metalness:.1}),0,0,FZ-.31);
const lathe=(pts,m)=>add(head,new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),160).rotateX(Math.PI/2),m,DX,0,FZ);
// a broad stepped bezel: dark groove, rounded shoulder, then a lip that drops to the glass
const ringM=phy({color:0x626468,metalness:.12,roughness:.4,clearcoat:.3,clearcoatRoughness:.35,side:T.DoubleSide,normalMap:grain,normalScale:new T.Vector2(.12,.12)}),grooveM=std({color:0x0c0d0e,roughness:.8,side:T.DoubleSide});
lathe([[1.098,-.02],[1.1,.03],[1.104,.05]],grooveM);
lathe([[1.104,.05],[1.112,.064],[1.125,.07],[1.15,.069],[1.18,.062],[1.205,.05],[1.222,.034],[1.23,.016]],ringM);
lathe([[1.23,.016],[1.234,.002],[1.248,.001],[1.254,.008]],grooveM);lathe([[1.254,.008],[1.262,.011],[1.274,.007],[1.282,-.004]],ringM);
const dc=document.createElement('canvas');dc.width=dc.height=small?1024:1280;const dx=dc.getContext('2d'),dt=new T.CanvasTexture(dc);dt.colorSpace=T.SRGBColorSpace;dt.anisotropy=16;
add(head,new T.CircleGeometry(DR+.004,128),crisp(new T.MeshBasicMaterial({map:dt,toneMapped:false})),DX,0,FZ+.008).castShadow=false;
{const g=new T.CircleGeometry(DR,96),o=add(head,g,phy({color:0,transparent:true,opacity:.07,roughness:.06,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:.8,blending:T.AdditiveBlending,depthWrite:false}),DX,0,FZ+.014);o.castShadow=o.receiveShadow=false}
// face printing, in head units: K pixels per unit
const K=small?640:800,PW=3.14,PQ=2.53,SX=1.35,SY=1.02,QX=1.36,QY=-.95,KP={color:[.9,1.04],target:[1.07,.725],zoom:[1.37,.53],gain:[1.37,.2],noise:[1.37,-.13],beam:[1.37,-.465]},KB=Object.keys(KP);
const paint=x=>{const X=a=>(a+PW/2)*K,Y=b=>(PQ/2-b)*K,W=PW*K,H=PQ*K,u=K/480;let g=x.createLinearGradient(0,0,W*.35,H);g.addColorStop(0,'#94969a');g.addColorStop(.4,'#7b7d81');g.addColorStop(1,'#5e6064');x.fillStyle=g;x.fillRect(0,0,W,H);
 g=x.createLinearGradient(X(1.1),0,W,0);g.addColorStop(0,'#0000');g.addColorStop(1,'#00000038');x.fillStyle=g;x.fillRect(0,0,W,H);
 for(let i=0;i<16000;i++){x.fillStyle=Math.random()<.5?`rgba(255,255,255,${Math.random()*.05})`:`rgba(0,0,0,${Math.random()*.07})`;x.fillRect(Math.random()*W,Math.random()*H,1.6*u,1.6*u)}
 // molded seams: one down the left edge, one through the key column
 for(const a of[-1.47,1.37]){x.fillStyle='#000000b0';x.fillRect(X(a),0,2.2*u,H);x.fillStyle='#ffffff30';x.fillRect(X(a)+2.2*u,0,1.6*u,H)}
 // shade where the bezel, keys and dials sit in the face
 const well=(a,b,r,o,k)=>{g=x.createRadialGradient(X(a),Y(b)+r*K*.05,r*K*.8,X(a),Y(b)+r*K*.05,o*K);g.addColorStop(0,`rgba(0,0,0,${k})`);g.addColorStop(.45,`rgba(0,0,0,${k*.45})`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(X(a)-o*K,Y(b)-o*K,o*2*K,o*2.1*K)};
 well(DX,0,1.27,1.44,.6);for(const k of KB){well(...KP[k],.16,.235,.75);x.strokeStyle='#ffffff38';x.lineWidth=2*u;x.beginPath();x.ellipse(X(KP[k][0]),Y(KP[k][1]),.172*K,.154*K,0,.35,2.8);x.stroke()}well(SX,SY,.21,.31,.7);well(QX,QY,.21,.31,.7);
 // tapering arc beside the Selection dial
 x.strokeStyle='#f3f4f4';for(let a=-125;a<2;a+=1){const q=(a-90)*Math.PI/180,k=(a+125)/127;x.lineWidth=(3+k*26)*u;x.beginPath();x.arc(X(SX),Y(SY),(.268+k*.012)*K,q,q+.022);x.stroke()}
 x.shadowColor='#000a';x.shadowBlur=2*u;x.shadowOffsetY=1.5*u;x.fillStyle=x.strokeStyle='#f6f7f7';x.textAlign='center';x.textBaseline='middle';const f=(t,a,b,z,al='center')=>{x.textAlign=al;x.font=`700 ${z*K}px "Barlow Condensed",sans-serif`;x.fillText(t,X(a),Y(b))};
 ['OFF','x1','x2','x4','x10'].forEach((t,j)=>{const a=(230+j*27.7)*Math.PI/180;f(t,QX+Math.sin(a)*.285,QY+Math.cos(a)*.285,j?.1:.08)});
 f('RANGE',1.2,-1.228,.074);f('ICE FLASHER',.68,-1.205,.13);
 // what holding a key does: backlight, feet or meters, battery
 x.save();x.translate(X(1.155),Y(.365));x.scale(u*1.15,u*1.15);x.lineWidth=4;x.beginPath();x.arc(0,0,9,0,7);x.fill();for(let i=0;i<8;i++){const a=i*.785;x.beginPath();x.moveTo(Math.cos(a)*14,Math.sin(a)*14);x.lineTo(Math.cos(a)*23,Math.sin(a)*23);x.stroke()}x.restore();
 f('ft',1.155,.078,.08);f('m',1.155,-.02,.08);x.fillRect(X(1.155)-20*u,Y(.032),40*u,3*u);
 x.save();x.translate(X(1.155),Y(-.3));x.scale(u*1.1,u*1.1);x.fillRect(-22,-11,44,28);x.fillRect(-15,-18,8,7);x.fillRect(7,-18,8,7);x.shadowColor='transparent';x.fillStyle='#3a3b3e';x.fillRect(-15,1,10,3);x.fillRect(5,1,10,3);x.fillRect(8.5,-2.5,3,10);x.restore();x.shadowColor='transparent';x.shadowBlur=x.shadowOffsetY=0};
const plate=canv(Math.round(PW*K),Math.round(PQ*K),paint);
{const o=add(head,new T.PlaneGeometry(PW,PQ),crisp(phy({map:plate,roughness:.45,metalness:.05,normalMap:grain,normalScale:new T.Vector2(.16,.16),clearcoat:.15})),0,0,FZ-.006);o.castShadow=false}
const keyTex=n=>canv(384,384,x=>{x.fillStyle='#0b0c0d';x.fillRect(0,0,384,384);x.fillStyle=x.strokeStyle='#fff';x.textAlign='center';x.textBaseline='middle';
 if(n=='target'){x.lineWidth=17;x.beginPath();x.arc(192,192,64,0,7);x.stroke();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){x.beginPath();x.moveTo(192+a*32,192+b*32);x.lineTo(192+a*108,192+b*108);x.stroke()}}else{x.font='700 138px "Barlow Condensed",sans-serif';x.fillText(n.toUpperCase(),192,200)}});
// each dial: a round skirt, a fluted grip and a slightly dished cap
const knobM=phy({color:0x222427,roughness:.42,clearcoat:.4,clearcoatRoughness:.3,normalMap:grain,normalScale:new T.Vector2(.1,.1)}),capM=phy({color:0x2c2e31,roughness:.5,clearcoat:.25});
const knobs=[[QX,QY],[SX,SY]].map(([a,b],q)=>{const g=new T.Group();g.position.set(a,b,FZ);head.add(g);const sh=new T.Shape();for(let i=0;i<=240;i++){const t=i/240*6.2832,r=.158+.009*Math.cos(t*10);sh[i?'lineTo':'moveTo'](Math.cos(t)*r,Math.sin(t)*r)}
 add(g,new T.LatheGeometry([[0,.055],[.185,.055],[.2,.05],[.21,.036],[.213,0]].map(q=>new T.Vector2(...q)).reverse(),72).rotateX(Math.PI/2),knobM);add(g,new T.ExtrudeGeometry(sh,{depth:.15,bevelEnabled:true,bevelSize:.02,bevelThickness:.03,bevelSegments:7,curveSegments:1}),knobM,0,0,.06);
 add(g,new T.LatheGeometry([[.143,0],[.138,.007],[.128,.007],[.118,.001],[0,-.004]].map(q=>new T.Vector2(...q)),72).rotateX(Math.PI/2),capM,0,0,.2415);
 if(!q){const s=new T.Shape();s.moveTo(0,.125);s.quadraticCurveTo(.05,.035,0,.01);s.quadraticCurveTo(-.05,.035,0,.125);add(g,new T.ShapeGeometry(s,24),std({color:0xffffff,emissive:0xffffff,emissiveIntensity:.5}),0,0,.247).castShadow=false}
 else add(g,new T.SphereGeometry(.018,20,14),std({color:0x55585c,roughness:.4}),0,.085,.24);return g});
let selA=0;
const keys=KB.map(n=>{const g=new T.Group();g.position.set(...KP[n],FZ);head.add(g);const d=add(g,new T.SphereGeometry(1,36,18,0,6.2832,0,1.5708).rotateX(Math.PI/2),phy({color:0x0b0c0d,roughness:.35,clearcoat:.6}));d.scale.set(.15,.133,.055);add(g,new T.TorusGeometry(.151,.011,12,56),phy({color:0x26282a,roughness:.5})).scale.y=.89;
 const m=crisp(phy({map:keyTex(n),roughness:.32,clearcoat:.5,clearcoatRoughness:.12,emissive:0xffffff,emissiveIntensity:.35})),q=new T.SphereGeometry(1,24,12,0,6.2832,0,1.1).rotateX(Math.PI/2),p=q.attributes.position,uv=q.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)*.56,.5+p.getY(i)*.5);const f=add(g,q,m);f.scale.set(.151,.134,.057);f.castShadow=false;m.emissiveMap=m.map;g.userData={m,n};return g});
document.fonts.load('700 48px "Barlow Condensed"').then(()=>{paint(plate.image.getContext('2d'));plate.needsUpdate=true;for(const k of keys){k.userData.m.map=k.userData.m.emissiveMap=keyTex(k.userData.n);k.userData.m.needsUpdate=true}}).catch(()=>{});
const glow=new T.PointLight(0xffffff,0,4.5,1.6);glow.position.set(DX,0,1.15);head.add(glow);
// transducer cable, through a foam float and down the hole
{const c=new T.CatmullRomCurve3([V(.75,.72,.2),V(1.35,.62,.34),V(1.95,.3,.42),V(2.5,.16,.62),V(2.62,.2,1.0),V(2.34,.235,1.16),V(1.78,.235,1.36),V(1.52,.2,1.48),V(HX+.36,.04,HZ-.05),V(HX+.32,-.25,HZ),V(HX+.32,-1.2,HZ)]);add(S,new T.TubeGeometry(c,170,.026,10),rubber);
 const foam=bake(R,512,512,`float H(vec2 u){return ns(u*vec2(70.,60.))*.6+ns(u*vec2(150.,120.))*.4;}`+heightToNormal('2.4','.002'),{half:false,rep:T.RepeatWrapping});
 const f=add(S,new T.LatheGeometry([[.03,-.42],[.17,-.42],[.2,-.39],[.2,.39],[.17,.42],[.03,.42]].map(q=>new T.Vector2(...q)),40),std({color:0x34363a,roughness:1,normalMap:foam,normalScale:new T.Vector2(1.6,1.6)}),2.06,.235,1.26);f.quaternion.setFromUnitVectors(V(0,1,0),V(.56,0,-.2).normalize())}

/* ---- rod and line ---- */
const RN=48,RK=10,rodG=new T.BufferGeometry(),rodP=new Float32Array((RN+1)*(RK+1)*3);{const ix=[];for(let i=0;i<RN;i++)for(let j=0;j<RK;j++){const o=i*(RK+1)+j;ix.push(o,o+RK+1,o+1,o+1,o+RK+1,o+RK+2)}rodG.setAttribute('position',new T.BufferAttribute(rodP,3));rodG.setIndex(ix)}
const rod=add(S,rodG,phy({color:0x16191c,roughness:.25,clearcoat:1,clearcoatRoughness:.1}));rod.frustumCulled=false;
const guides=[.3,.55,.75,.9,1].map((k,i)=>{const g=add(S,new T.TorusGeometry(.055-.008*i,.009,8,24),steel);g.userData.k=k;return g}),tipBead=add(S,new T.SphereGeometry(.035,16,12),phy({color:0xff5a14,emissive:0xff3a00,emissiveIntensity:.5,roughness:.4}));
const lineM=new T.MeshBasicMaterial({color:0xe9f3f5,transparent:true,opacity:.75}),fline=add(S,new T.CylinderGeometry(.0045,.0045,1,6),lineM),fl2=add(S,new T.CylinderGeometry(.0045,.0045,1,6),lineM);
const span=(m,a,b)=>{const d=b.clone().sub(a),l=d.length();m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(V(0,1,0),d.divideScalar(l))};
function setRod(lift,bend){const butt=V(4.6,.95+lift*.35,4.1),c1=V(3,1.5+lift*.8,3.2),tip=V(HX,1.12+lift-bend*.62,HZ),c2=V(1.75,1.62+lift-bend*.12,2.5),C=new T.CubicBezierCurve3(butt,c1,c2,tip),q=V(),t=V(),n=V(),b=V(),up=V(0,1,0);
 for(let i=0;i<=RN;i++){const k=i/RN,r=.045*(1-k)+.011;C.getPoint(k,q);C.getTangent(k,t);b.crossVectors(t,up).normalize();n.crossVectors(b,t);for(let j=0;j<=RK;j++){const a=j/RK*6.2832,o=(i*(RK+1)+j)*3,s=Math.sin(a)*r,c=Math.cos(a)*r;rodP[o]=q.x+n.x*c+b.x*s;rodP[o+1]=q.y+n.y*c+b.y*s;rodP[o+2]=q.z+n.z*c+b.z*s}}
 rodG.attributes.position.needsUpdate=true;rodG.computeVertexNormals();let prev;for(const g of guides){C.getPoint(g.userData.k,q);C.getTangent(g.userData.k,t);g.position.copy(q).y-=.05;g.quaternion.setFromUnitVectors(V(0,0,1),t);if(g.userData.k==.9)prev=g.position.clone()}
 tipBead.position.copy(tip);const G=FL.G,y=G.drop?.52-G.z*.75:-1,sw=G.z?0:Math.sin(performance.now()*.0016)*.025;hung.forEach((l,i)=>{l.visible=i==FL.set.lure&&y>-.45;l.position.set(HX+sw,y,HZ);l.rotation.y=performance.now()*.0006});span(fline,tip,V(HX+sw,Math.max(-.2,y+(FL.set.lure==3?-.005:.06)),HZ));span(fl2,prev,tip)}

/* ---- falling snow ---- */
const dot=canv(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.3,'#ffffffb0');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64)});
const pts=(n,box,size,op)=>{const p=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=(rn()-.5)*box[k];const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const o=new T.Points(g,new T.PointsMaterial({map:dot,size,transparent:true,opacity:op,depthWrite:false}));o.frustumCulled=false;return o};
const flakes=pts(170,[12,6,12],.045,.8);flakes.position.set(0,3,0);S.add(flakes);

/* ---- underwater ---- */
const U=new T.Scene(),uc=new T.PerspectiveCamera(46,1,.1,60),uBack={hi:{value:new T.Color()},lo:{value:new T.Color()}};U.fog=new T.FogExp2(0,.085);U.environment=S.environment;U.environmentIntensity=.22;
const dome=new T.Mesh(new T.SphereGeometry(50,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:uBack,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 hi,lo;varying vec3 d;void main(){float y=normalize(d).y;gl_FragColor=vec4(mix(lo,hi,smoothstep(-.25,.7,y)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));dome.renderOrder=-1;U.add(dome);
const uSun=new T.DirectionalLight(0xd8fff0,3);uSun.position.set(1.5,8,4.5);U.add(uSun,uSun.target);const uHemi=new T.HemisphereLight(0x9fd8cc,0x2a2c1c,1.5);U.add(uHemi);
const silt=(k,h)=>bake(R,1024,1024,`float H(vec2 u){vec2 p=u*22.;return fbm(p*.6)*.8+fbm(p*2.5)*.35+smoothstep(.62,.8,ns(p*5.))*.25;}`+k,{half:h});
const bed=new T.Group();U.add(bed);{const g=new T.PlaneGeometry(44,44,90,90).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,lump(p.getX(i)*.7,p.getZ(i)*.7)*.14-.1);g.computeVertexNormals();
 add(bed,g,std({map:silt('void main(){vec2 p=v*22.;float n=fbm(p);vec3 k=mix(c(.33,.29,.2),c(.6,.54,.4),n);k=mix(k,c(.2,.18,.13),smoothstep(.62,.8,ns(p*5.))*.7);k*=.75+.5*fbm(p*9.);gl_FragColor=vec4(k,1.);}',true),normalMap:silt(heightToNormal('5.','.001'),false),roughness:.95}));
 const rk=new T.IcosahedronGeometry(1,3),q=rk.attributes.position;for(let i=0;i<q.count;i++){const s=1+.22*Math.sin(q.getX(i)*3+1)*Math.sin(q.getY(i)*4)+.1*Math.sin(q.getZ(i)*9);q.setXYZ(i,q.getX(i)*s,q.getY(i)*s,q.getZ(i)*s)}rk.setAttribute('normal',q.clone());rk.normalizeNormals();const I=new T.InstancedMesh(rk,std({color:0x5d584a,roughness:.9,normalMap:snowN}),34),o=new T.Object3D();for(let i=0;i<34;i++){const s=rn()**3*.7+.06;o.position.set(rr(-9,9),0,rr(-9,1.2));if(Math.abs(o.position.x)<1.2)o.position.z-=2.5;o.scale.set(s*rr(.9,1.5),s*.7,s);o.rotation.y=rn()*6;o.updateMatrix();I.setMatrixAt(i,o.matrix)}bed.add(I)}
const wT={value:0},weed=new T.Group();bed.add(weed);{const p=[],u=[],ix=[];let k=0;for(let i=0;i<150;i++){const x=rr(-5,5),z=rr(-5,.4),h=rr(.7,3.1),a=rn()*6,w=rr(.03,.07);if(Math.abs(x)<.7&&z>-1.4)continue;for(let j=0;j<=12;j++){const t=j/12,W=w*(1-t*.8)*(j%2?1.35:.8),b=Math.sin(t*3+a)*.16*t;p.push(x-Math.cos(a)*W+b,h*t,z-Math.sin(a)*W,x+Math.cos(a)*W+b,h*t,z+Math.sin(a)*W);u.push(0,t,1,t);if(j<12){ix.push(k,k+1,k+2,k+1,k+3,k+2)}k+=2}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const m=std({color:0x587a2e,roughness:.6,side:T.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.wT=wT;s.vertexShader='uniform float wT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(wT+position.x*2.+position.y*1.3)*.09*position.y;')};add(weed,g,m).frustumCulled=false}
const motes=pts(420,[9,7,8],.028,.5);U.add(motes);
const rayT=canv(128,512,x=>{const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,512);const h=x.createLinearGradient(0,0,128,0);h.addColorStop(0,'#000');h.addColorStop(.5,'#0000');h.addColorStop(1,'#000');x.fillStyle=h;x.fillRect(0,0,128,512)});
const rays=[-1.1,-.3,.5,1.3].map((x,i)=>{const o=new T.Mesh(new T.PlaneGeometry(1.1+i*.2,9),new T.MeshBasicMaterial({map:rayT,color:0x7fd6c0,transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false,fog:false}));o.position.set(x,1.5,-1.6-i*.5);o.rotation.z=x*-.1;U.add(o);return o});
// lures, in feet, slightly oversize so they read
const wire=std({color:0xaab2b6,metalness:1,roughness:.3}),hook=(p,x,y,s,r=0)=>{const o=add(p,new T.TubeGeometry(new T.CatmullRomCurve3([V(0,.07,0),V(0,-.03,0),V(.016,-.06,0),V(.045,-.055,0),V(.052,-.02,0)]),24,.0042,6),wire,x,y,0);o.scale.setScalar(s);o.rotation.y=r};
const lures=[g=>{add(g,new T.SphereGeometry(.036,24,18),phy({color:0xe08a1c,metalness:.7,roughness:.25,clearcoat:1}));hook(g,.01,-.03,.9);const w=add(g,new T.CapsuleGeometry(.02,.07,8,14),phy({color:0xf0dcae,roughness:.35,clearcoat:.6}),.045,-.09,0);w.rotation.z=.5},
 g=>{const s=add(g,new T.SphereGeometry(1,32,24),std({color:0xe2b552,metalness:1,roughness:.18}),0,-.04,0);s.scale.set(.043,.15,.018);const r=add(g,new T.SphereGeometry(1,32,24),phy({color:0xd23a16,roughness:.3,clearcoat:1}),0,.03,0);r.scale.set(.036,.075,.02);for(let i=0;i<3;i++)hook(g,0,-.22,.85,i*2.09);
  // a minnow head pinched on one point of the treble: nose up, cut end down
  const m=new T.Group(),e=new T.SphereGeometry(1,48,36).rotateZ(-Math.PI/2),P=e.attributes.position,K=[],c=new T.Color(),back=new T.Color(0x41523f),side=new T.Color(0x9fb0aa),low=new T.Color(0xf0f3ea),cut=new T.Color(0xb8322a);
  for(let i=0;i<P.count;i++){const X=P.getX(i),Y=P.getY(i),k=X<-.42,h=X>0?1-.22*X*X:1;P.setXYZ(i,Math.max(X,-.42)*.082,Y*.04*h,P.getZ(i)*.027*h);c.copy(k?cut:Y>.42?back:Y>.05?side:low);K.push(c.r,c.g,c.b)}
  e.setAttribute('color',new T.Float32BufferAttribute(K,3));e.computeVertexNormals();add(m,e,phy({vertexColors:true,metalness:.3,roughness:.28,clearcoat:1}));
  for(const z of[1,-1]){add(m,new T.SphereGeometry(.0115,18,14),phy({color:0xf2e7b0,roughness:.2,clearcoat:1}),.036,.008,z*.0165);add(m,new T.SphereGeometry(.0068,14,10),phy({color:0x050505,clearcoat:1}),.037,.008,z*.0232);
   const q=new T.CatmullRomCurve3([V(-.004,.027,z*.0195),V(-.018,.01,z*.0265),V(-.018,-.01,z*.0265),V(-.002,-.026,z*.02)]);add(m,new T.TubeGeometry(q,16,.0022,6),std({color:0x5c4a40,roughness:.6}))}
  m.position.set(.03,-.315,0);m.rotation.z=1.36;m.scale.setScalar(1.45);g.add(m)},
 // lipless crank: a deep, flat-sided bait full of rattles. The line ties to its back, so it hangs level
 g=>{const e=new T.SphereGeometry(1,64,40).rotateZ(-Math.PI/2),P=e.attributes.position,K=[],c=new T.Color(),top=new T.Color(0x1d4a24),mid=new T.Color(0xe8d23a),low=new T.Color(0xf4742a);
  for(let i=0;i<P.count;i++){const X=P.getX(i),Y=P.getY(i),h=X>0?1-.3*X*X:1-.42*X*X,y=Y*.066*h+(Y>0?.012*(1-X*X)*(X>-.2?1:.6):0);P.setXYZ(i,X*.155,y,P.getZ(i)*.027*(1-.25*X*X));const bar=Y>-.35&&Math.sin(X*13)>.45;c.copy(Y>.5||bar?top:Y<-.45?low:mid);K.push(c.r,c.g,c.b)}
  e.setAttribute('color',new T.Float32BufferAttribute(K,3));e.computeVertexNormals();add(g,e,phy({vertexColors:true,metalness:.35,roughness:.2,clearcoat:1}),0,-.02,0);
  for(const z of[1,-1]){add(g,new T.SphereGeometry(.0135,18,14),phy({color:0xf3c03a,roughness:.2,clearcoat:1}),.105,-.008,z*.0165);add(g,new T.SphereGeometry(.0075,14,10),phy({color:0x050505,clearcoat:1}),.108,-.008,z*.0265)}
  add(g,new T.TorusGeometry(.01,.0032,10,24),wire,.03,.062,0);for(let i=0;i<3;i++){hook(g,.045,-.135,.62,i*2.09);hook(g,-.165,-.075,.62,i*2.09)}},
 // tube jig: the head sits inside the nose with its line tie out the top, so it hangs level, tentacles trailing and hook point up
 g=>{const m=phy({color:0xf4f1e8,roughness:.38,clearcoat:.6}),st=std({color:0xb9bec2,metalness:1,roughness:.25}),y=-.062;const pr=[[0,.115],[.02,.112],[.034,.098],[.041,.07],[.042,.02],[.04,-.06],[.037,-.125],[.034,-.13]].map(q=>new T.Vector2(...q));m.side=T.DoubleSide;add(g,new T.LatheGeometry(pr,36).rotateZ(-Math.PI/2),m,-.045,y,0);
  for(const z of[1,-1]){add(g,new T.SphereGeometry(.0125,16,12),phy({color:0xe9b52c,roughness:.3,clearcoat:1}),.038,y+.008,z*.031);add(g,new T.SphereGeometry(.0065,12,10),phy({color:0x050505,clearcoat:1}),.04,y+.008,z*.0405)}
  add(g,new T.TorusGeometry(.012,.0035,10,24),st,0,-.008,0);add(g,new T.CylinderGeometry(.004,.004,.02,10),st,0,-.024,0);
  add(g,new T.TubeGeometry(new T.CatmullRomCurve3([V(-.12,y-.012,0),V(-.19,y-.014,0),V(-.228,y+.012,0),V(-.222,y+.055,0),V(-.185,y+.082,0),V(-.15,y+.078,0)]),36,.005,8),st);add(g,new T.ConeGeometry(.0055,.024,10).rotateZ(-1.75),st,-.14,y+.0775,0);
  for(let i=0;i<16;i++){const a=i/16*6.283,c=Math.cos(a),n=Math.sin(a),k=.9+(i*7%5)*.07,q=new T.CatmullRomCurve3([V(-.165,y+c*.034,n*.034),V(-.165-.06*k,y+c*.043-.004,n*.045),V(-.165-.12*k,y+c*.05-.018,n*.056),V(-.165-.165*k,y+c*.046-.04,n*.06)]);add(g,new T.TubeGeometry(q,12,.0055,6),m)}},
 // jig and minnow: a round painted head, with a minnow threaded on the hook behind it
 g=>{add(g,new T.SphereGeometry(.036,28,20),phy({color:0xd8ec3c,roughness:.25,clearcoat:1,emissive:0x5a6a10,emissiveIntensity:.35}));add(g,new T.TorusGeometry(.0105,.0034,10,24),wire,0,.044,0);
  for(const z of[1,-1]){add(g,new T.SphereGeometry(.0105,14,10),phy({color:0xffffff,clearcoat:1}),.014,.006,z*.0285);add(g,new T.SphereGeometry(.0058,12,8),phy({color:0x050505,clearcoat:1}),.016,.006,z*.0365)}
  const m=new T.Group(),e=new T.SphereGeometry(1,48,32).rotateZ(-Math.PI/2),P=e.attributes.position,K=[],c=new T.Color(),d=new T.Color(0x4c5a4a),w=new T.Color(0xe9efe9),l=new T.Color(0x8fa3a0);
  for(let i=0;i<P.count;i++){const X=P.getX(i),Y=P.getY(i),h=X>0?1:1-.55*X*X;P.setXYZ(i,X*.135,Y*.031*h,P.getZ(i)*.02*h);c.copy(Y>.45?d:Y>.2?l:w);K.push(c.r,c.g,c.b)}
  e.setAttribute('color',new T.Float32BufferAttribute(K,3));e.computeVertexNormals();add(m,e,phy({vertexColors:true,metalness:.45,roughness:.25,clearcoat:.8}));
  const fin=(q,x,y)=>{const s=new T.Shape();q.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));add(m,new T.ShapeGeometry(s),phy({color:0xb9c4b8,roughness:.5,side:T.DoubleSide,transparent:true,opacity:.85}),x,y,0)};
  fin([[0,0],[-.062,.036],[-.044,0],[-.062,-.036]],-.125,0);fin([[0,0],[-.03,.026],[-.045,0]],0,.027);fin([[0,0],[-.028,-.02],[-.036,0]],-.03,-.026);
  for(const z of[1,-1])add(m,new T.SphereGeometry(.0065,12,8),phy({color:0x0a0a0a,clearcoat:1}),.1,.007,z*.0135);
  m.position.set(-.135,-.026,0);m.rotation.z=.16;g.add(m);hook(g,-.05,-.03,1.05,Math.PI)}].map(f=>{const g=new T.Group();f(g);g.scale.setScalar(1.35);g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.envMap=S.environment;o.material.envMapIntensity=1.1}});U.add(g);return g});
let lift=0,lean=0,mk=0,my=0,sx=0,side=1,wasRun=0;
// the same lures hanging from the rod tip, before they go down the hole
const hung=lures.map(l=>{const g=l.clone();g.scale.setScalar(1.25);g.visible=false;g.traverse(o=>{o.castShadow=true});S.add(g);return g});
// the ice at the very top, cut open through the middle of the hole so the lure and the fish are seen going through it. Water level is 0
const ICE=-1.2,BORE=.46,iceG=new T.Group();U.add(iceG);R.localClippingEnabled=true;for(const o of[motes,...rays])o.material.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),ICE)]; // specks and light stay under the ice

const iceS=(()=>{const slab=(a,b,r)=>{const s=new T.Shape();s.moveTo(-16,0);s.lineTo(-r,0);s.absarc(0,0,r,Math.PI,0,true);s.lineTo(16,0);s.lineTo(16,16);s.lineTo(-16,16);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:b-a,bevelEnabled:false,curveSegments:24}).rotateX(-Math.PI/2);g.translate(0,a,0);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)-p.getZ(i))*.2,(p.getY(i)-a)/(b-a));return g};
 const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#d3ecf5');g.addColorStop(.3,'#8fc3d6');g.addColorStop(1,'#3c86a0');x.fillStyle=g;x.fillRect(0,0,1024,256);
 const r=(n=>()=>(n=(n*16807)%2147483647)/2147483647)(77);for(let i=0;i<260;i++){x.fillStyle=`rgba(255,255,255,${.1+r()*.3})`;x.beginPath();x.ellipse(r()*1024,20+r()*230,1+r()*2.2,2+r()*7,0,0,7);x.fill()}
 x.lineWidth=1.3;for(let i=0;i<16;i++){let a=r()*1024,b=r()*120;x.strokeStyle=`rgba(255,255,255,${.18+r()*.3})`;x.beginPath();x.moveTo(a,b);for(let k=0;k<5;k++)x.lineTo(a+=(r()-.5)*46,b+=10+r()*22);x.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;
 const ice=new T.MeshBasicMaterial({map:t}),snow=new T.MeshBasicMaterial({color:0xf2f6fa,fog:false}),sky=new T.MeshBasicMaterial({fog:false,map:canv(1024,256,x=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#8f9aa6');g.addColorStop(.75,'#fff');x.fillStyle=g;x.fillRect(0,0,1024,256);x.fillStyle='#39464a';x.beginPath();x.moveTo(0,256);for(let i=0;i<=1024;i+=3)x.lineTo(i,i%6?250-r()*4-5*Math.sin(i*.02):238-r()*9-5*Math.sin(i*.02));x.lineTo(1024,256);x.fill()})}),
  wat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,map:canv(128,256,x=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#2f8f98');g.addColorStop(1,'#1c6a6a');x.fillStyle=g;x.fillRect(0,0,128,256);const h=x.createLinearGradient(0,0,128,0);h.addColorStop(0,'#06303ccc');h.addColorStop(.2,'#06303c00');h.addColorStop(.8,'#06303c00');h.addColorStop(1,'#06303ccc');x.fillStyle=h;x.fillRect(0,0,128,256)})});
 iceG.add(new T.Mesh(slab(ICE,.1,BORE),ice),new T.Mesh(slab(.1,.27,BORE+.05),snow));
 const s=new T.Mesh(new T.PlaneGeometry(60,14),sky);s.position.set(0,7.1,-15.5);iceG.add(s);
 // the water standing in the hole, seen through the cut
 const w=new T.Mesh(new T.PlaneGeometry(BORE*2,-ICE),wat);w.position.set(0,ICE/2,-.01);iceG.add(w);const e=new T.Mesh(new T.PlaneGeometry(BORE*2,.018),new T.MeshBasicMaterial({color:0xe6fbff,transparent:true,opacity:.8,fog:false}));e.position.set(0,0,-.005);iceG.add(e);
 return{ice,snow,sky,wat}})();
const uline2=add(U,new T.CylinderGeometry(.0035,.0035,6,6),new T.MeshBasicMaterial({color:0xdff5ee,transparent:true,opacity:.55}));uline2.position.y=ICE+3;
const uline=add(U,new T.CylinderGeometry(.0035,.0035,8,6),new T.MeshBasicMaterial({color:0xdff5ee,transparent:true,opacity:.55}));
// where each lure's hook sits below its line tie, in feet
const HOOK=[[.03,-.11],[.03,-.36],[.03,-.2],[-.03,-.08],[-.03,-.09]],MO=V(),HP=V();
const live=new Map(),pool={};
// build this lake's fish while the title screen is up, so the first one doesn't stutter in
setTimeout(()=>Object.keys(FL.SPOT.mix).forEach((id,i)=>setTimeout(()=>{if(pool[id]?.length)return;const o=makeFish(R,id);o.userData.id=id;o.visible=false;U.add(o);(pool[id]??=[]).push(o);R.compile(U,uc)},i*200)),700);
function under(t,d){const G=FL.G,k=Math.min(1,G.b/90),dep=Math.min(1,G.z/60),br=1-dep*.72;
 uBack.hi.value.setRGB(.2*br,.52*br,.45*br);uBack.lo.value.setRGB(.012+.03*br,.05+.09*br,.055+.075*br);U.fog.color.setRGB(.025+.035*br,.09+.12*br,.09+.1*br);uSun.intensity=.9+2.3*br;uHemi.intensity=.5+1.1*br;
 // out of the water the lure hangs over the hole; a landed fish is lifted out by F.up
 const up=G.fight?.up||0,air=G.drop&&!G.z?.62:0;lift+=(air-lift)*Math.min(1,d*6);
 {const e=FL.set.time,lit=[1,.72,.3][e];iceG.visible=uc.position.y>-6;iceS.ice.color.setScalar(.95*lit);iceS.snow.color.setRGB(.93*lit,.95*lit,Math.min(1,lit*1.02+.04));iceS.sky.color.set(['#b4d2e6','#d9986c','#14233c'][e]);iceS.wat.color.setScalar([1,.85,.55][e])}
 const jy=-G.z+lift+up,cy=air?.3:up?Math.min(.35,-.75+up*.45):Math.min(-.7,Math.max(jy-.15,-G.b+.75));uc.position.y+=(cy-uc.position.y)*(Math.abs(uc.position.y-jy)>4?1:Math.min(1,d*(2.5+Math.abs(G.vz))));uc.position.x=Math.sin(t*.0003)*.12;uc.position.z=4.7;uc.lookAt(0,uc.position.y-.05,0);
 dome.position.copy(uc.position);uSun.position.set(1.5,jy+8,4.5);uSun.target.position.set(0,jy,0);bed.position.y=-G.b;weed.visible=!!FL.SPOT.w;wT.value=t*.0012;
 lean+=(Math.max(-.45,Math.min(.45,-G.vz*.12))-lean)*.15; // nose lifts on the pull, dips on the drop
 const F=G.fight;if(F){if(F.run&&!wasRun)side=-side;wasRun=F.run}else wasRun=0;
 // a running fish swims off to one side and drags the line with it, first one way and then the other
 {const to=F?.run?(side*1.55+.18*Math.sin(t*.006))*Math.max(0,Math.min(1,(G.z-1.4)/2)):0;sx+=(to-sx)*Math.min(1,d*(F?.run?3.2:2))}
 lures.forEach((l,i)=>{l.visible=i==FL.set.lure;l.position.set(sx,jy,0);l.rotation.y=Math.sin(t*.0011)*.9;l.rotation.z=i==2?Math.max(-.5,Math.min(.5,G.vz*.12)):i==3?lean:0});{const y0=jy+(FL.set.lure==3?-.005:.1),bent=Math.abs(sx)>.01&&ICE-y0>.2,h=bent?Math.min(4.5,ICE-y0):8;uline2.visible=bent;if(!bent)sx*=.8;uline.scale.y=Math.hypot(sx,h)/8;uline.position.set(sx/2,y0+h/2,0);uline.rotation.z=Math.atan2(sx,h)}
 motes.position.set(0,uc.position.y,0);{const p=motes.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-d*(.03+i%7*.008);if(y<-3.5)y+=7;p.setY(i,y);p.setX(i,p.getX(i)+Math.sin(t*.0004+i)*d*.03)}p.needsUpdate=true}
 const hk=HOOK[FL.set.lure],at=G.fight||G.fish.find(f=>f.bite||f.nib>0);mk+=((at?1:0)-mk)*Math.min(1,d*(at?14:4));if(mk>.01){const l=lures[FL.set.lure],o=at&&live.get(at.f||at),dir=o?o.userData.dir??1:1;if(at){const y=dir<0?Math.PI:0;my+=(y-my)*Math.min(1,d*9)}l.rotation.y+=(my-l.rotation.y)*mk;if(FL.set.lure>1)l.rotation.z+=((F?.run?.1:F?1.05:.35)-l.rotation.z)*mk} // in a fish's mouth the lure stops spinning and its tail lies back down the throat
 rays.forEach((r,i)=>{r.position.y=uc.position.y+1.8;r.material.opacity=(.05+.05*Math.sin(t*.0006+i*2))*br*1.6});
 const seen=new Set(G.fish);for(const[f,o]of live)if(!seen.has(f)){o.visible=false;(pool[o.userData.id]??=[]).push(o);live.delete(f)}
 for(const f of G.fish){let o=live.get(f);if(!o){o=pool[f.id]?.pop();if(!o){o=makeFish(R,f.id);o.userData.id=f.id;U.add(o)}o.visible=true;o.userData.dir=null;live.set(f,o)}
  const L=f.len/12,D=o.userData,cruise=f.st!='look'&&f.st!='charge',want=G.fight?.run?side:G.fight?1:cruise?Math.sign(f.st=='leave'?f.side:f.vx)||1:f.x>=0?-1:1;D.dir??=want;D.dir+=(want-D.dir)*Math.min(1,d*(G.fight?6:2.2));
  const back=cruise?0:1,yaw=(1-D.dir)/2*Math.PI;const bit=G.fight||f.bite||f.nib>0;D.b=(D.b??back)+(back-(D.b??back))*Math.min(1,d*(bit?14:1.5));D.k=(D.k||0)+((bit?1:0)-(D.k||0))*Math.min(1,d*(bit?14:3));
  o.scale.setScalar(L);const nose=L*.5*D.b;o.position.set(f.x-Math.cos(yaw)*nose,-f.z-.05,-.9*(1-D.b)*(.5+(f.len*7%5)/3)+Math.sin(yaw)*nose);
  const p=G.fight?.run?-.22:up?1.5:G.fight?1.1:Math.max(-.6,Math.min(f.st=='charge'?1.05:.6,-(f.vz||0)*.5));D.p=(D.p||0)+(p-(D.p||0))*Math.min(1,d*(f.st=='charge'?9:G.fight?5:3));const pull=G.fight?.run?.3*Math.sin(t*.0045):0;o.rotation.set(0,yaw+.16*Math.sin(t*.0007+f.len)*(1-D.k*.6)+pull,D.p+pull*.3,'YXZ');
  // hang the fish by its mouth, not its middle: the snout meets the hook however long the fish is and whichever way it tips
  if(D.k>.01){MO.set(.485*L,-.012*L,0).applyEuler(o.rotation);o.position.lerp(HP.set(sx+hk[0]-MO.x,jy+hk[1]-MO.y,-MO.z),D.k)}
  const sp=G.fight?13:f.bite?9:Math.min(24,3+Math.abs(f.vz||0)*5);D.sw.t.value+=d*sp;D.sw.a.value=G.fight?.05:.02+Math.min(.02,Math.abs(f.vz||0)*.02)}}

/* ---- catch: portrait and a fish left on the snow ---- */
const C=new T.Scene(),cc=new T.PerspectiveCamera(19.5,16/9,.1,60);C.environment=S.environment;C.environmentIntensity=.75;
{const l=new T.DirectionalLight(0xffe2c4,2.7);l.position.set(-1.7,3,1.5);l.castShadow=true;l.shadow.mapSize.setScalar(2048);Object.assign(l.shadow.camera,{left:-1.5,right:1.5,top:1.5,bottom:-1.5});l.shadow.normalBias=.01;l.shadow.radius=4;C.add(l);const g=new T.PlaneGeometry(6,6,120,120).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,lump(x*4,z*4)*.012-.045+.05*T.MathUtils.smoothstep(Math.hypot(x/1.1,z*1.7),.45,.8))}g.computeVertexNormals();const n=snowN.clone();n.repeat.set(1,1);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*3);add(C,g,std({color:0xe9eef5,normalMap:snowN,roughness:.92,normalScale:new T.Vector2(1,1)}));cc.position.set(.12,1.75,1.05);cc.lookAt(0,0,.02)}
// a fish that is only looked at once gives its shape back, so a long day of catches does not fill the phone's memory. The skins are shared and stay
const free=o=>o.traverse(m=>m.geometry?.dispose());
let trophy;const lay=(id,p)=>{const o=makeFish(R,id);o.rotation.set(-1.45,0,0);o.userData.sw.t.value=1.2;o.userData.sw.a.value=.022;p.add(o);return o};
FL.portrait=(id,len,c)=>{const o=lay(id,C);o.position.y=.03;const w=1280,h=720;R.setPixelRatio(1);R.setSize(w,h,false);R.setViewport(0,0,w,h);R.setScissor(0,0,w,h);R.toneMappingExposure=.95;R.render(C,cc);c.width=w;c.height=h;c.getContext('2d').drawImage(cv,0,0);C.remove(o);free(o);size=null;
 last=[id,len]};
// keep: lay the last catch on the snow. clear: empty the snow (new hole)
let last;FL.keepFish=()=>{if(!last)return;FL.clearIce();const[id,len]=last;trophy=lay(id,S);const L=Math.min(2.7,len/12*1.5);trophy.scale.setScalar(L);trophy.position.set(-1.0,.05+L*.075,1.75);trophy.rotation.set(-.8,.28,0,'YXZ')};
FL.clearIce=()=>{if(trophy){S.remove(trophy);free(trophy)}trophy=null};

/* ---- control deck: the unit's own dials and keys, close enough to use with a thumb ----
   The page lays out the touch areas; each model is placed over its area (one unit is 100 px) and the picture is copied into the panel. */
const B=new T.Scene(),bc=new T.PerspectiveCamera(20,1,.1,40),el=i=>document.getElementById(i);B.environment=S.environment;
const bl=new T.DirectionalLight(0xfff1e2,3);bl.position.set(-2.6,4.2,6);bl.castShadow=true;bl.shadow.mapSize.setScalar(1024);Object.assign(bl.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.5,far:14});bl.shadow.radius=6;bl.shadow.normalBias=.01;B.add(bl);
const copy=g=>{const n=new T.Group();for(const c of g.children)n.add(c.clone());B.add(n);return n},bk=knobs.map(copy),bq=keys.map(copy);
const bpc=document.createElement('canvas'),bpM=phy({roughness:.5,metalness:.05,normalMap:grain,normalScale:new T.Vector2(.16,.16),clearcoat:.12}),bp=add(B,new T.PlaneGeometry(1,1),bpM);let bkey='',bgeo='',bend=0;
function plateArt(w,h,ks,qs){const k=2.5,x=(bpc.width=Math.round(w*k),bpc.height=Math.round(h*k),bpc.getContext('2d'));x.scale(k,k);let g=x.createLinearGradient(0,0,w*.3,h);g.addColorStop(0,'#74767b');g.addColorStop(1,'#4b4d52');x.fillStyle=g;x.fillRect(0,0,w,h);
 for(let i=0;i<9000;i++){x.fillStyle=i%2?`rgba(255,255,255,${rn()*.05})`:`rgba(0,0,0,${rn()*.08})`;x.fillRect(rn()*w,rn()*h,.8,.8)}
 for(const c of[...ks,...qs]){g=x.createRadialGradient(c.x,c.y+c.r*.08,c.r*.8,c.x,c.y+c.r*.08,c.r*1.4);g.addColorStop(0,'#000a');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(c.x-c.r*2,c.y-c.r*2,c.r*4,c.r*4)}
 const[a,b]=ks;x.textAlign='center';x.textBaseline='middle';['OFF','x1','x2','x4','x10'].forEach((t,j)=>{const q=(230+j*27.7)*Math.PI/180,on=FL.set.range==j;x.fillStyle=on?'#ffb27d':'#fff';x.font=`700 ${a.r*(on?.4:.34)}px "Barlow Condensed",sans-serif`;x.fillText(t,a.x+Math.sin(q)*a.r*1.42,a.y-Math.cos(q)*a.r*1.42)});
 x.strokeStyle='#fff';for(let d=-125;d<125;d+=2){const q=(d-90)*Math.PI/180;x.lineWidth=a.r*(.03+Math.abs(d)/125*.1);x.globalAlpha=d%10?0:.9;x.beginPath();x.arc(b.x,b.y,b.r*1.24,q,q+.035);x.stroke()}x.globalAlpha=1;
 bpM.map?.dispose();const t=new T.CanvasTexture(bpc);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;bpM.map=t;bpM.needsUpdate=true}
function deck(t,d,night){const c=el('deckc');if(!c.offsetParent||!el('rig').classList.contains('open'))return;const w=c.offsetWidth,h=c.offsetHeight;if(w<50||h<50||w>st.clientWidth||h>st.clientHeight)return;
 const s=FL.set,geo=[w,h,s.range,pr,document.fonts?.check?.('700 20px "Barlow Condensed"')].join(),key=[geo,FL.U.fn,FL.U.spin,FL.press,s.lite,s.night,s.buzz].join();if(key!=bkey){bkey=key;bend=t+1100}if(t>bend)return;
 const o=c.getBoundingClientRect(),at=i=>{const q=el(i).getBoundingClientRect();return[q.left-o.left,q.top-o.top,q.width,q.height]};
 const ks=['d-range','d-select'].map(i=>{const[x,y,a,b]=at(i),r=Math.min(a*.34,b*.36);return{x:x+a/2,y:y+b/2+r*.06,r}}),qs=KB.map(n=>{const[x,y,a,b]=at('key-'+n),r=Math.min(a*.46,(b-28)*.54);return{x:x+a/2,y:y+(b-26)/2,r}});
 if(geo!=bgeo){bgeo=geo;plateArt(w,h,ks,qs);bp.scale.set(w/100,h/100,1);}
 const put=(g,q,R0,z)=>{const k=q.r/100/R0;g.scale.setScalar(k);g.position.set((q.x-w/2)/100,(h/2-q.y)/100,z*k)};ks.forEach((q,i)=>{put(bk[i],q,.213,0);bk[i].rotation.z=knobs[i].rotation.z});qs.forEach((q,i)=>put(bq[i],q,.16,(keys[i].position.z-FZ)*1.4));
 bl.intensity=3-1.7*night;B.environmentIntensity=.8-.45*night;bc.aspect=w/h;bc.position.z=h/200/Math.tan(bc.fov*Math.PI/360);bc.updateProjectionMatrix();
 R.toneMappingExposure=.85;R.setViewport(0,0,w,h);R.setScissor(0,0,w,h);R.render(B,bc);const W=Math.round(w*pr),H=Math.round(h*pr);if(c.width!=W||c.height!=H){c.width=W;c.height=H}c.getContext('2d').drawImage(cv,0,cv.height-H,W,H,0,0,W,H)}

/* ---- spinning reel: drawn over the scene in its own corner, where the page puts the Out and In touch areas ---- */
const Q=new T.Scene(),qc=new T.PerspectiveCamera(20,1,.1,40),qg=new T.Group();Q.environment=S.environment;Q.add(qg);
{const l=new T.DirectionalLight(0xffe9d2,3.2);l.position.set(-3,5,5);Q.add(l);const m=new T.DirectionalLight(0x9fc4ff,1.4);m.position.set(4,1,2);Q.add(m)}
const qp=add(Q,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,toneMapped:false,depthWrite:false}),0,0,-1.2);qp.renderOrder=-1;
const crank=new T.Group(),knob2=new T.Group(),rotor=new T.Group(),bail=new T.Group(),spool=new T.Group(),dash=[],AY=-.1;
{const silver=phy({color:0xb4b8bc,metalness:.75,roughness:.36,clearcoat:.5,normalMap:grain,normalScale:new T.Vector2(.08,.08)}),steel=phy({color:0xd6dadd,metalness:1,roughness:.2,clearcoat:.4}),blk=phy({color:0x17191c,roughness:.36,clearcoat:.8,clearcoatRoughness:.2}),rub=phy({color:0x1d1f22,roughness:.62,clearcoat:.15}),dk=phy({color:0x33373b,metalness:.6,roughness:.4}),corkT=new T.TextureLoader().load('cork.webp',t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.center.set(.5,.5);t.rotation=Math.PI/2;t.repeat.set(1,.6);t.needsUpdate=true}),cork=phy({color:0xffffff,map:corkT,roughness:.9}),line=phy({color:0xc9d3c4,roughness:.35,clearcoat:.6});
 for(const m of[silver,steel,blk,line])m.side=T.DoubleSide;
 // profiles are [radius, distance toward the rod tip]; outlines are traced side on
 const turn=(p,m,to)=>add(to,new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),72).rotateZ(Math.PI/2),m),slab=(pts,dep,m,z,bv=.045)=>{const c=new T.CatmullRomCurve3(pts.map(([x,y])=>V((x-600)/430,(480-y)/430,0)),true,'centripetal').getPoints(160).map(q=>new T.Vector2(q.x,q.y));return add(qg,new T.ExtrudeGeometry(new T.Shape(c),{depth:dep,bevelEnabled:true,bevelSize:bv,bevelOffset:-bv,bevelThickness:bv,bevelSegments:6}),m,0,0,z-dep/2)};
 // stem and gearbox, dark rear cover, foot
 slab([[555,40],[650,40],[622,110],[632,170],[700,240],[775,310],[815,390],[850,480],[838,600],[800,655],[730,650],[680,600],[655,500],[662,370],[622,275],[565,205],[548,120]],.17,silver,0,.055);slab([[775,318],[865,420],[945,545],[925,600],[855,655],[815,650],[846,520],[812,390]],.2,blk,0,.03);
 add(qg,new T.CapsuleGeometry(.05,.72,10,24).rotateZ(Math.PI/2),silver,0,1.02,0).scale.z=1.7;
 // rod: blank, cork and the hoods that clamp the foot
 add(qg,new T.CylinderGeometry(.1,.1,2.2,32).rotateZ(Math.PI/2),cork,1.42,1.13,0);add(qg,new T.CylinderGeometry(.085,.085,.8,32).rotateZ(Math.PI/2),blk,0,1.13,0);add(qg,new T.CylinderGeometry(.05,.062,2,24).rotateZ(Math.PI/2),blk,-1.3,1.13,0);for(const x of[-.36,.34])add(qg,new T.CylinderGeometry(.115,.115,.09,32).rotateZ(Math.PI/2),steel,x,1.11,0);
 // rotor: a cup with two arms that carry the bail around the spool
 rotor.position.set(0,AY,0);qg.add(rotor);turn([[.1,-.2],[.28,-.19],[.37,-.12],[.395,.0],[.385,.06],[.35,.06]],blk,rotor);
 for(const k of[1,-1]){const c=new T.Shape();c.moveTo(.16,.3);c.lineTo(.12,.4);c.quadraticCurveTo(0,.5,-.2,.5);c.lineTo(-.42,.49);c.quadraticCurveTo(-.5,.46,-.42,.43);c.lineTo(-.18,.42);c.quadraticCurveTo(-.02,.41,-.02,.3);c.closePath();const g=new T.ExtrudeGeometry(c,{depth:.13,bevelEnabled:true,bevelSize:.018,bevelThickness:.025,bevelSegments:5,curveSegments:14});g.translate(0,0,-.065);if(k<0)g.rotateX(Math.PI);add(rotor,g,blk);add(rotor,new T.CylinderGeometry(.034,.034,.03,24),steel,-.38,k*.515,0)}
 bail.position.set(-.38,0,0);rotor.add(bail);{const q=new T.CatmullRomCurve3([V(0,.48,0),V(-.1,.47,.1),V(-.2,.38,.26),V(-.24,.18,.4),V(-.24,-.06,.42),V(-.2,-.3,.33),V(-.1,-.45,.14),V(0,-.48,0)]);add(bail,new T.TubeGeometry(q,60,.018,12),steel)}
 add(bail,new T.CapsuleGeometry(.036,.1,8,18).rotateZ(1.2),blk,-.05,.475,.04);add(bail,new T.CylinderGeometry(.045,.03,.075,28).rotateX(1.1),steel,-.12,.45,.12);
 // spool: skirt, line, front lip and drag knob
 spool.position.set(0,AY,0);qg.add(spool);turn([[.0,.0],[.325,.0],[.33,.02],[.33,.16]],steel,spool);turn([[.332,.16],[.332,.3]],blk,spool);turn([[.33,.3],[.34,.32],[.34,.36],[.25,.37]],steel,spool);
 const cl=[];for(let i=0;i<=132;i++)cl.push([.264+.009*Math.cos(i/132*11*6.2832),.36+i/132*.24]);turn(cl,line,spool);turn([[.24,.59],[.33,.6],[.355,.62],[.36,.645],[.34,.67],[.27,.69],[.22,.68],[.2,.66]],steel,spool);turn([[.205,.65],[.2,.7],[.17,.725],[0,.73]],rub,spool);{const g=new T.CapsuleGeometry(.045,.26,8,20);add(spool,g,dk,-.745,0,0).scale.x=1.3}
 // side boss, crank arm and the T knob
 add(qg,new T.CylinderGeometry(.19,.215,.05,56).rotateX(Math.PI/2),steel,.4,AY+.01,.15);add(qg,new T.CylinderGeometry(.11,.125,.24,40).rotateX(Math.PI/2),blk,.4,AY+.01,.26);for(const[x,y]of[[.24,.2],[.33,-.35]])add(qg,new T.SphereGeometry(.03,20,12),steel,x,y,.135).scale.z=.4;
 crank.position.set(.4,AY+.01,.4);qg.add(crank);add(crank,new T.SphereGeometry(.105,32,20),silver,0,0,.03).scale.z=.75;
 const arm=new T.Shape();arm.moveTo(0,-.085);arm.lineTo(.52,-.045);arm.quadraticCurveTo(.58,0,.52,.045);arm.lineTo(0,.085);arm.closePath();const ag=add(crank,new T.ExtrudeGeometry(arm,{depth:.045,bevelEnabled:true,bevelSize:.014,bevelThickness:.018,bevelSegments:5}),silver,0,0,.02);
 knob2.position.set(.53,0,.06);crank.add(knob2);add(knob2,new T.CylinderGeometry(.035,.035,.2,18).rotateX(Math.PI/2),steel,0,0,.07);add(knob2,new T.CapsuleGeometry(.092,.28,12,30).rotateZ(Math.PI/2),rub,0,0,.2);
 // line up to the first guide
 const A=V(-.66,.2,.1),Z=V(-2.1,1.02,0),dir=Z.clone().sub(A),L=dir.length(),rot=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.clone().normalize()),ln=new T.MeshBasicMaterial({color:0xcfe3ea,transparent:true,opacity:.6}),lb=new T.MeshBasicMaterial({color:0xffffff});
 const o=add(qg,new T.CylinderGeometry(.009,.009,L,8),ln);o.position.copy(A).addScaledVector(dir,.5);o.quaternion.copy(rot);for(let i=0;i<5;i++){const m=add(qg,new T.CylinderGeometry(.02,.02,.1,8),lb);m.quaternion.copy(rot);dash.push(m)}qg.userData={A,dir}}
qg.rotation.set(.1,.42,0);
let qa=-2.2,qv=0,qr=0,qs='',ql=0,qy=0,qh=.1;
function reel(t,d,night,W,H){const e=el('reel').getBoundingClientRect(),o=st.getBoundingClientRect(),w=e.width,h=e.height,x=e.left-o.left,y=o.bottom-e.bottom;if(w<40||h<40)return;
 const F=FL.G.fight,run=F&&F.run,ho=FL.hold,go=run?1:ho; // a running fish pulls line off the drag and the handle stops
 const e1=Math.min(1,d*12);qv+=((ho<0&&!run?F?-8:-13:0)-qv)*e1;qa+=qv*d;crank.rotation.z=qa;knob2.rotation.z=-qa;
 // the rotor winds line on, then coasts round to rest with the bail toward you. Letting line out flips the bail open
 const R1=6.2832;if(qv<-1)qr-=qv*2.1*d;else{const to=Math.ceil(qr/R1-.02)*R1;qr+=(to-qr)*Math.min(1,d*7)}rotor.rotation.x=qr;bail.rotation.y+=((ho>0&&!run?-1.9:0)-bail.rotation.y)*Math.min(1,d*14);if(run)spool.rotation.x+=d*16;
 ql=(ql+go*d*(run?3.4:go>0?1.2:1.8)+10)%1;dash.forEach((m,i)=>{m.visible=!!go;m.position.copy(qg.userData.A).addScaledVector(qg.userData.dir,(i/5+ql)%1)});qy=run&&!calm?Math.sin(t*.09)*.012:0;qg.position.y=qh+qy;
 const k=[w,h,pr].join();if(k!=qs){qs=k;qc.aspect=w/h;qc.fov=20;qc.position.set(0,0,7);qc.updateProjectionMatrix();const f=2*8.2*Math.tan(10*Math.PI/180);qp.scale.set(f*w/h,f,1);
  const b=Math.min(1.02,w/h*1.05);qg.scale.setScalar(b);qg.position.x=-.03;qp.material.map?.dispose();qp.material.map=canv(Math.round(w*pr),Math.round(h*pr),c=>{c.scale(pr,pr);const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2d373de6');g.addColorStop(1,'#12181cf2');c.fillStyle=g;c.beginPath();c.roundRect(.5,.5,w-1,h-1,12);c.fill();c.strokeStyle='#4a575e';c.stroke()});qp.material.needsUpdate=true}
 Q.environmentIntensity=.95-.45*night;R.toneMappingExposure=.95;const ac=R.autoClear;R.autoClear=false;R.setViewport(x,y,w,h);R.setScissor(x,y,w,h);R.clearDepth();R.render(Q,qc);R.autoClear=ac}

/* ---- frame ---- */
const mc=new T.PerspectiveCamera(30,1,.1,200),look=V(),v=V();let size=null,slow=0,frames=0;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;const mid=new T.Object3D();mid.position.set(0,-.1,FZ);head.add(mid);const P={t:0,b:0,r:0,near:0};let first=1;
// fit the flasher and the hole into the free rectangle, while the picture still fills the screen
function frame(W,H,p){const w=Math.max(160,W-p.r),h=Math.max(110,H-p.t-p.b),A=w/h,port=W<H*.95,k=p.near,mix=(a,b)=>a+(b-a)*k,wide=port?3.42:mix(4.7,3.9),tall=port?2.8:mix(5.5,3.5),f=Math.tan(mc.fov*Math.PI/360),D=Math.max(tall/2/f,wide/2/f/A),sp=2*D*f-tall;
 // upright phones frame the face of the flasher, up against the top of the free space. Whatever height is left over shows the ice and the hole
 look.set(port?-.4:mix(-.02,-.12),port?2.3-sp*mix(.36,.1):mix(1.72-Math.min(.35,sp*.12),2.25),.4);mc.position.set(look.x+.25,look.y+D*.25,look.z+D*.968);mc.lookAt(look);mc.setViewOffset(w,h,0,-p.t,W,H);mc.updateMatrixWorld();S.updateMatrixWorld();
 const u=h/(2*D*f),put=(o,id,a,b)=>{o.getWorldPosition(v).project(mc);const e=document.getElementById(id);e.style.left=(v.x+1)/2*W+'px';e.style.top=(1-v.y)/2*H+'px';e.style.width=a*u+'px';e.style.height=b*u+'px'};
 put(knobs[0],'k-range',.46,.46);put(knobs[1],'k-select',.46,.46);put(mid,'tapu',3.9,3.6);v.set(DX,0,FZ).applyMatrix4(head.matrixWorld).project(mc);FL.dial={x:(v.x+1)/2*W,y:(1-v.y)/2*H,r:DR*u};keys.forEach(k=>put(k,'h-'+k.userData.n,.29,.29))}
FL.draw=(t,d)=>{const W=st.clientWidth,H=st.clientHeight,q0=FL.pad;if(!W||!H||!q0)return;
 // camera window: a strip above the rod controls on tall screens, a column on wide ones
 const cam=FL.cam,up=W-q0.r<H*.95,free=H-q0.dock,cr=!cam?null:up?[0,q0.dock,W,Math.round(free*.4)]:[Math.round((W-q0.r)*.58),0,Math.round((W-q0.r)*.42),H];
 const to={t:q0.t,b:cam&&up?Math.max(q0.b,q0.dock+cr[3]):q0.b,r:q0.r+(cam&&!up?cr[2]:0),near:q0.near||(cam&&up?1:0)};
 let mv=0;for(const k in to){const g=to[k]-P[k];if(Math.abs(g)>(k=='near'?.004:.6)){P[k]+=first||calm?g:g*Math.min(1,d*9);mv=1}else if(g){P[k]=to[k];mv=1}}first=0;
 const key=[W,H,pr].join();if(key!==size){size=key;R.setPixelRatio(pr);R.setSize(W,H,false);mv=1}if(mv)frame(W,H,P);
 // drop resolution on slow devices
 // (30 frames a second is normal in Low Power Mode, so only step down below that, and never past the point where print blurs)
 if(++frames>60&&frames<900){slow+=d>.042?1:-.5;if(slow<0)slow=0;const lo=Math.min(devicePixelRatio||1,pr>2?2:1.5);if(slow>40&&pr>lo){pr=lo;slow=0}}
 const G=FL.G,s=FL.set,n=s.night;if(FL.drawDial(dx,dc.width,t))dt.needsUpdate=true;
 {const e=Math.min(1,d*16);knobs[0].rotation.z+=((130-s.range*27.7)*Math.PI/180-knobs[0].rotation.z)*e;selA+=(-FL.U.spin*.21-selA)*e;knobs[1].rotation.z=selA;
  for(const k of keys){const n=k.userData.n;k.position.z+=((FL.press==n?FZ-.025:FZ)-k.position.z)*e;k.userData.m.emissiveIntensity=(FL.U.fn==n?1.3:.35)+.25*s.lite}}
 skyU.night.value+=(n-skyU.night.value)*Math.min(1,d*2);const q=skyU.night.value;sun.intensity=4.2-3.9*q;sun.color.setHex(q>.5?0x9fc0ff:0xffb27a);fill.intensity=1.5-1.3*q;S.environmentIntensity=.85-.75*q;S.fog.color.setRGB(.5-.485*q,.42-.395*q,.42-.38*q);
 const g=FL.glow,gm=Math.max(.001,...g);glow.color.setRGB(g[0]/gm,g[1]/gm,g[2]/gm);glow.intensity=Math.min(1,gm*3)*(.8+1.6*q);
 const y=(FL.man+G.pat)*.22;setRod(y,G.bend+(G.bend>.2?Math.sin(t*.05)*.03:0));
 {const p=flakes.geometry.attributes.position;for(let i=0;i<p.count;i++){let Y=p.getY(i)-d*(.28+i%5*.06);if(Y<-3)Y+=6;p.setY(i,Y);p.setX(i,p.getX(i)+Math.sin(t*.0008+i)*d*.12)}p.needsUpdate=true}
 water.rotation.y=Math.sin(t*.0002)*.3;water.material.normalScale.setScalar(.1+G.bend*.25+.03*Math.sin(t*.002));
 deck(t,d,q);
 R.toneMappingExposure=.8;R.setViewport(0,0,W,H);R.setScissor(0,0,W,H);R.render(S,mc);
 if(cr){const[x,y,w,h]=cr;under(t,d);uc.aspect=w/h;uc.fov=uc.aspect<.75?58:46;uc.updateProjectionMatrix();R.toneMappingExposure=1.15;R.setClearColor(0x0b1013,1);R.setScissor(x-(up?0:3),y,w+3,h+(up?3:0));R.clear();R.setViewport(x,y,w,h);R.setScissor(x,y,w,h);R.render(U,uc)}
 reel(t,d,q);
 if(!st.classList.contains('r3d')){document.getElementById('reel').classList.add('r3d');st.classList.add('r3d');document.getElementById('panel').classList.add('r3d')}};
