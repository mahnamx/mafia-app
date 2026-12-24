/* افکت‌های سه‌بعدی گرداننده مافیا
   FX.start({intro,onReady}) کتابخانه را می‌گیرد و صحنه‌ها را می‌سازد
   FX.mode('intro'|'amb'|'off')  FX.enter(cb)  FX.trans('night'|'day',cb)  FX.burst('gold'|'win',color) */
window.FX=(()=>{
const LIBS=['three.min.js','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
const BG=0x1b1026,RED=0xe5483d,TEAL=0x2bb3b5,GOLD=0xf0b03a;
let lift=0,T,ren,cv,cur='off',ready=false,still=false,raf=0,last=0,clock=0,W=1,H=1,intro,amb,sky,sparks,trans=null,burst=null,leave=null;
const ptr={x:0,y:0,tx:0,ty:0};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(x,a=0,b=1)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mixn=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a);

/* ---------- ابزار ساخت شکل و بافت ---------- */
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};
const glow=(stops,size=128)=>canvas(size,size,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);stops.forEach(([p,c])=>r.addColorStop(p,c));g.fillStyle=r;g.fillRect(0,0,w,w)});
const sprite=(map,color,op,add)=>new T.Sprite(new T.SpriteMaterial({map,color,opacity:op,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}));
/* ---------- کارت‌ها ---------- */
const CW=.62,CH=.86;
function rounded(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
const backTex=()=>canvas(248,344,(g,w,h)=>{rounded(g,2,2,w-4,h-4,24);g.fillStyle='#f0b03a';g.fill();rounded(g,13,13,w-26,h-26,16);const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#7a2438');l.addColorStop(1,'#2c1230');g.fillStyle=l;g.fill();g.save();g.clip();g.strokeStyle='#ffffff1c';g.lineWidth=2;for(let i=-h;i<w+h;i+=20){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.moveTo(i,h);g.lineTo(i+h,0);g.stroke()}g.restore();
 g.fillStyle='#2c1230';g.beginPath();g.arc(w/2,h/2,62,0,7);g.fill();g.fillStyle='#fdeac8';g.beginPath();g.arc(w/2,h/2,44,0,7);g.fill();g.fillStyle='#2c1230';g.beginPath();g.arc(w/2+19,h/2-9,38,0,7);g.fill();g.fillStyle='#f0b03a';g.beginPath();g.arc(w/2+18,h/2-4,8,0,7);g.fill()});
let backMap,cardGeo;
function card(front){const g=new T.Group(),m=t=>new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,roughness:.5,metalness:.1}),b=new T.Mesh(cardGeo,m(backMap));b.rotation.y=Math.PI;b.position.z=-.006;const f=new T.Mesh(cardGeo,m(front||backMap));f.position.z=.006;g.add(b,f);g.front=f;return g}

/* ---------- شهر پشت سر ---------- */
const city=(seed,col,win,h0)=>canvas(1024,256,(g,w,h)=>{let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.fillStyle=col;let x=-10;while(x<w){const bw=34+r()*60,bh=h*(h0+r()*(.92-h0));g.fillRect(x,h-bh,bw,bh);const k=r();if(k>.7){g.fillRect(x+bw/2-2,h-bh-24,4,24)}else if(k>.5){g.beginPath();g.moveTo(x,h-bh);g.lineTo(x+bw/2,h-bh-18);g.lineTo(x+bw,h-bh);g.fill()}
  if(win){g.fillStyle=win;for(let yy=h-bh+10;yy<h-6;yy+=13)for(let xx=x+7;xx<x+bw-8;xx+=11)if(r()>.72)g.fillRect(xx,yy,4,6);g.fillStyle=col}x+=bw+(r()>.8?8:0)}});
const plane=(map,w,h,o={})=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,...o}));
function dust(n,box,color,size){const p=new Float32Array(n*3),v=[];for(let i=0;i<n;i++){p[i*3]=rand(-box[0],box[0]);p[i*3+1]=rand(-box[1],box[1]);p[i*3+2]=rand(-box[2],box[2]);v.push([rand(-.1,.1),rand(.06,.3)])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.Points(g,new T.PointsMaterial({map:dotMap,color,size,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));
 m.tick=(dt,t)=>{for(let i=0;i<n;i++){p[i*3]+=(v[i][0]+Math.sin(t+i)*.05)*dt;p[i*3+1]+=v[i][1]*dt;if(p[i*3+1]>box[1])p[i*3+1]=-box[1]}g.attributes.position.needsUpdate=true};return m}
let dotMap,softMap;

/* ---------- صفحه ورود ----------
   گنگستر در Blender ساخته و رندر شده است (مدل پایه انسان: MakeHuman، مجوز CC0).
   g-base: کل صحنه؛ g-heads: سر در ۷ چرخش و ۳ خم؛ g-*z: عمق هر نقطه؛ g-close: نمای نزدیک صورت.
   شیدر با عمق، سر را بین قاب‌ها واقعی می‌چرخاند و دود و نور چراغ را زنده می‌کشد. */
const VS='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FSH=`precision highp float;varying vec2 q;
uniform sampler2D base,basez,heads,headz,close;uniform vec4 view,crop,cbox,lamp,W;uniform vec2 tip,eyeL,eyeR,par,zr;uniform vec3 cell;uniform mat4 M[4];uniform vec2 K[4];uniform vec2 C[4],D[4];
uniform float t,half_,ember,flick,eyes,near_,dark,aspect;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec2 cellUV(vec2 s,vec2 k,float pad){s=clamp((s-crop.xy)/(crop.zw-crop.xy),pad,1.-pad);return vec2((k.x+s.x)/cell.x,1.-(k.y+1.-s.y)/cell.y);}
vec2 zAt(vec2 s,vec2 k){vec2 d=texture2D(headz,cellUV(s,k,.002)).rg;return d.x<.002?vec2(0.):vec2(zr.x+(zr.y-zr.x)*(d.x*255.-1.)/254.,d.y);}
/* جای تازه یک نقطه سر بعد از چرخش؛ پوست گردن فقط به اندازه وزنش می‌چرخد */
vec2 move(vec2 s,vec2 d,mat4 m){vec4 p=m*vec4((s*2.-1.)*half_*d.x,-d.x,1.);return mix(s,p.xy/(-p.z*half_)*.5+.5,d.y);}
vec3 seek(vec2 x,vec2 s,mat4 m,vec2 k){vec2 d;for(int i=0;i<4;i++){d=zAt(s,k);if(d.x<=0.)break;s+=x-move(s,d,m);}d=zAt(s,k);return d.x>0.&&length(move(s,d,m)-x)<.0012?vec3(s,d.x):vec3(0.,0.,99.);}
vec4 key(vec2 x,mat4 m,vec2 k,vec2 c,vec2 g){vec3 a=seek(x,x-c,m,k),b=seek(x,x-g,m,k);if(b.z<a.z)a=b;b=seek(x,x,m,k);if(b.z<a.z)a=b;
 if(a.z<90.)return vec4(texture2D(heads,cellUV(a.xy,k,.002)).rgb,1.);
 return vec4(texture2D(heads,cellUV(x,k,.002)).rgb,zAt(x,k).x>0.?.015:1.);}
void main(){vec2 x=view.xy+(q-.5)*view.zw;
 for(int i=0;i<2;i++){float z=texture2D(basez,clamp(view.xy+(q-.5)*view.zw,0.,1.)).r;x=view.xy+(q-.5)*view.zw+par*(z-.42);}
 vec3 c=texture2D(base,clamp(x,0.,1.)).rgb;
 vec2 e=min(x-crop.xy,crop.zw-x);float in_=smoothstep(0.,.018,min(e.x,e.y));
 if(in_>0.){vec4 s=vec4(0.);vec4 r;r=key(x,M[0],K[0],C[0],D[0]);s+=vec4(r.rgb,1.)*r.a*W.x;r=key(x,M[1],K[1],C[1],D[1]);s+=vec4(r.rgb,1.)*r.a*W.y;r=key(x,M[2],K[2],C[2],D[2]);s+=vec4(r.rgb,1.)*r.a*W.z;r=key(x,M[3],K[3],C[3],D[3]);s+=vec4(r.rgb,1.)*r.a*W.w;c=mix(c,s.rgb/max(s.a,1e-4),in_);}
 if(near_>0.){vec2 u=(x-cbox.xy)/(cbox.zw-cbox.xy),b=min(u,1.-u);c=mix(c,texture2D(close,clamp(u,0.,1.)).rgb,near_*smoothstep(0.,.08,min(b.x,b.y)));}
 c*=mix(1.,flick,.55);
 /* نور چراغ در هوا */
 vec2 l=x-lamp.xy;float r=length(l),an=dot(l/max(r,1e-4),lamp.zw),mist=fbm(x*7.+vec2(t*.05,-t*.09)+fbm(x*4.-t*.03)*1.6);
 float cone=smoothstep(.45,.98,an)*exp(-r*5.2)*smoothstep(.0,.05,r),lit=exp(-r*4.6)*(.35+.9*smoothstep(-.3,.9,an));
 vec3 warm=vec3(1.,.62,.32),cold=vec3(.35,.5,.85);
 c+=warm*flick*(cone*(.10+.95*mist*mist)+.16*exp(-r*r*420.)+.05*exp(-r*9.));
 /* دود سیگار: ستون باریک که بالا می‌رود و باز می‌شود */
 vec2 p=x-tip;float y=p.y;float sm=0.;
 if(y>-.004&&y<.62){float a=smoothstep(0.,.3,y);vec2 w=vec2(fbm(vec2(p.x*9.,y*7.-t*.42)+7.),fbm(vec2(p.x*9.+5.,y*7.-t*.38)))-.5;
  float mid=.055*a*sin(y*13.-t*.7)+.03*a*sin(y*27.-t*1.15+1.)+.05*y,d=p.x-mid+w.x*(.02+.34*y)*a,wd=.0019+.19*y*y+.017*y;
  float core=exp(-d*d/(wd*wd)),tex=fbm(vec2(d*34./(1.+6.*y)+w.y*3.,y*17.-t*.95+w.x*4.));float fil=pow(abs(sin(d/(wd*.9+.003)*1.7+tex*5.+w.y*6.)),2.5);
  sm=core*mix(1.,.25+1.1*tex*fil+.45*tex,a)*smoothstep(-.004,.006,y)*(1.-smoothstep(.22,.62,y))*(1.-.45*a)*mix(.42,1.,smoothstep(.0,.10,y));}
 float drift=smoothstep(.56,.95,fbm(x*vec2(3.2,4.4)+vec2(-t*.03,-t*.055)+mist*.9))*smoothstep(.40,.72,x.y)*.8;
 c=c*(1.-.32*sm)+(warm*flick*lit*1.35+cold*.085)*sm*1.5+(warm*flick*lit*.8+cold*.055)*drift;
 /* ذره‌های گرد در نور */
 for(int i=0;i<2;i++){float s=26.+float(i)*17.;vec2 g=x*s+vec2(t*.13,-t*.2)*(1.+float(i)*.4),n=floor(g),f=fract(g)-.5;float o=h1(n+float(i)*9.);vec2 w=(vec2(h1(n+3.),h1(n+8.))-.5)*.7;c+=warm*step(.72,o)*smoothstep(.055,.0,length(f-w))*(.3+.7*sin(t*1.7+o*40.)*.5+.35)*lit*.5;}
 /* آتش سیگار و برق چشم */
 float te=length(p);c+=vec3(1.,.24,.05)*ember*(.55*exp(-te*te*26000.)+.10*exp(-te*te*2200.));
 for(int i=0;i<2;i++){vec2 g=(x-(i==0?eyeL:eyeR))*vec2(1.,1.9);float d=dot(g,g);c+=eyes*(vec3(1.,.16,.05)*exp(-d*160000.)*.75+vec3(1.,.08,.02)*exp(-d*14000.)*.13);}
 vec2 v=q-.5;c*=1.-.42*dot(v,v)*1.6;c+=(h1(q*vec2(913.,617.)+fract(t)*7.)-.5)*.022;
 gl_FragColor=vec4(max(c,0.)*(1.-dark),1.);}`;
const tex=u=>new Promise((ok,no)=>new T.TextureLoader().load(u,t=>{t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;ok(t)},undefined,no));
async function buildIntro(){
 const mt=await(await fetch('g-meta.json')).json(),[base,basez,heads,headz,close]=await Promise.all(['g-base.webp','g-basez.png','g-heads.webp','g-headz.webp','g-close.webp'].map(tex));headz.minFilter=headz.magFilter=T.NearestFilter;
 const S=new T.Scene(),cam=new T.Camera(),V4=T.Vector4,V2=T.Vector2,m4=r=>new T.Matrix4().set(...r.flat()),CW=m4(mt.cam),CI=CW.clone().invert(),A={};for(const k in mt.A){const m=m4(mt.A[k]),p=new T.Vector3(),r=new T.Quaternion(),s=new T.Vector3();m.decompose(p,r,s);A[k]={m,i:m.clone().invert(),p,r}}
 const pj=v=>{const a=v.applyMatrix4(CI);return[a.x/(-a.z*mt.half)*.5+.5,a.y/(-a.z*mt.half)*.5+.5]},lm=pj(new T.Vector3(...mt.lamp)),ld=pj(new T.Vector3(...mt.lampdir)),ln=Math.hypot(ld[0]-lm[0],ld[1]-lm[1]),YS=mt.ys,PS=mt.ps,hc=new T.Vector3(...mt.centre),ct=new T.Vector3(...mt.tip);
 const U={base,basez,heads,headz,close,view:new V4,crop:new V4(mt.crop[0],mt.crop[2],mt.crop[1],mt.crop[3]),cbox:new V4(mt.close[0],mt.close[2],mt.close[1],mt.close[3]),lamp:new V4(lm[0],lm[1],(ld[0]-lm[0])/ln,(ld[1]-lm[1])/ln),W:new V4,tip:new V2,eyeL:new V2,eyeR:new V2,par:new V2,zr:new V2(...mt.zr),cell:new T.Vector3(YS.length,PS.length,0),M:[0,1,2,3].map(()=>new T.Matrix4),K:[0,1,2,3].map(()=>new V2),C:[0,1,2,3].map(()=>new V2),D:[0,1,2,3].map(()=>new V2),t:0,half_:mt.half,ember:0,flick:1,eyes:0,near_:0,dark:0,aspect:1};for(const k in U)U[k]={value:U[k]};
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FSH,depthTest:false,depthWrite:false,toneMapped:false}));mesh.frustumCulled=false;S.add(mesh);
 let yaw=0,pit=-4,idle=0;const pm=new T.Matrix4,pp=new T.Vector3,pr=new T.Quaternion,one=new T.Vector3(1,1,1);
 return{S,cam,size(){const a=W/H;if(a<1){this.vh=.97;this.vw=this.vh*a;this.cx=a<.62?.51:.5;this.cy=.505-lift}else{this.vw=a<1.35?a*.74:1;this.vh=this.vw/a;this.cx=.5;this.cy=clamp(.79-this.vh*.36,.5,.62)}},
 tick(dt,t){const e=leave?clamp((clock-leave.t)/2.3):0,go=smooth(e,0,.3),z=Math.pow(smooth(e,.12,.98),1.25);
  idle=ptr.seen&&clock-ptr.seen<6?Math.max(0,idle-dt):Math.min(1,idle+dt*.4);
  const wy=mixn(ptr.x*33,Math.sin(t*.31)*13+Math.sin(t*.13)*7,idle)*(1-go),wp=mixn(mixn(clamp(-3+ptr.y*10+(ptr.y<0?ptr.y*4:0),-13.9,5.9),-4+Math.sin(t*.23)*3,idle),-11,go);
  yaw+=(wy-yaw)*Math.min(1,dt*(leave?6:3.2));pit+=(wp-pit)*Math.min(1,dt*(leave?6:3.2));
  const by=yaw+Math.sin(t*1.1)*.25,bp=clamp(pit+Math.sin(t*1.5)*.3,-13.99,5.99),i=clamp(Math.floor((by-YS[0])/12),0,YS.length-2),j=clamp(Math.floor((bp-PS[0])/10),0,PS.length-2),fx=clamp((by-YS[i])/12),fy=clamp((bp-PS[j])/10),g=(a,b)=>A[YS[a]+','+PS[b]];
  const a=g(i,j),b=g(i+1,j),c=g(i,j+1),d=g(i+1,j+1);pr.copy(a.r).slerp(b.r,fx).slerp(c.r.clone().slerp(d.r,fx),fy);pp.copy(a.p).lerp(b.p,fx).lerp(c.p.clone().lerp(d.p,fx),fy);pm.compose(pp,pr,one);
  [[a,i,j],[b,i+1,j],[c,i,j+1],[d,i+1,j+1]].forEach(([k,ii,jj],n)=>{U.M.value[n].copy(CI).multiply(pm).multiply(k.i).multiply(CW);U.K.value[n].set(ii,jj);const p=pj(hc.clone().applyMatrix4(k.m)),q=pj(hc.clone().applyMatrix4(pm));U.C.value[n].set(q[0]-p[0],q[1]-p[1]);const u=pj(ct.clone().applyMatrix4(k.m)),w=pj(ct.clone().applyMatrix4(pm));U.D.value[n].set(w[0]-u[0],w[1]-u[1])});
  const sh=x=>x*x*(3-2*x),sx=sh(fx),sy=sh(fy);U.W.value.set((1-sx)*(1-sy),sx*(1-sy),(1-sx)*sy,sx*sy);
  U.tip.value.set(...pj(new T.Vector3(...mt.tip).applyMatrix4(pm)));const E=mt.eyes.map(v=>pj(new T.Vector3(...v).applyMatrix4(pm)));U.eyeL.value.set(...E[0]);U.eyeR.value.set(...E[1]);
  const fc=[(E[0][0]+E[1][0])/2,(E[0][1]+E[1][1])/2-.004],s=Math.pow(.052/Math.min(this.vw,this.vh*.5),z);U.view.value.set(mixn(this.cx,fc[0],1-Math.pow(1-z,2.2)),mixn(this.cy,fc[1],1-Math.pow(1-z,2.2)),this.vw*s*(1+.012*Math.sin(t*.2)),this.vh*s*(1+.012*Math.sin(t*.2)));
  U.par.value.set(-ptr.x*.022,ptr.y*.012).multiplyScalar(1-z);U.t.value=t%600;
  const pf=Math.pow(Math.max(0,Math.sin(t*.9)),3);U.ember.value=.45+.9*pf+.1*Math.sin(t*11);const fl=Math.sin(t*.37)>.975?.72+.28*Math.abs(Math.sin(t*34)):1;U.flick.value=(.97+.03*Math.sin(t*6.3)*Math.sin(t*2.1))*fl;
  U.near_.value=smooth(e,.36,.52);U.eyes.value=smooth(e,.3,.62);U.dark.value=smooth(e,.80,.93);
  if(leave&&e>.93&&!leave.f){leave.f=1;cv.style.transition='opacity .45s';cv.style.opacity=0;leave.cb()}
  if(leave&&clock-leave.t>2.7){const n=leave.next||'amb';leave=null;setMode(n)}}}}

/* ---------- پشت صفحه‌های اپ: کارت‌های معلق ---------- */
function buildAmb(){const S=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,40);S.fog=new T.Fog(BG,3.5,10.5);cam.position.z=5;S.add(new T.HemisphereLight(0xffe0c0,0x4a2050,.8));const l=new T.PointLight(GOLD,1,14);l.position.set(2,3,3);S.add(l);
 const cs=Array.from({length:11},(_,i)=>{const c=card();c.position.set(rand(-1,1),rand(-3.6,3.6),rand(-4.5,.4));c.v=[rand(.12,.4),rand(.12,.4),rand(.05,.16)];c.x0=c.position.x;c.rotation.set(rand(0,6),rand(0,6),0);S.add(c);return c}),d=dust(70,[3,4,3],0xffb35a,.045);S.add(d);
 return{S,cam,size(){cam.aspect=W/H;cam.updateProjectionMatrix();this.w=clamp(W/H*2.4,1.3,4)},tick(dt,t){cs.forEach((c,i)=>{c.rotation.x+=c.v[0]*dt;c.rotation.y+=c.v[1]*dt;c.position.y+=c.v[2]*dt;c.position.x=c.x0*this.w+Math.sin(t*.2+i)*.2;if(c.position.y>4.4)c.position.y=-4.4});d.tick(dt,t);cam.position.x=ptr.x*.25;cam.position.y=-ptr.y*.2-(scrollY||0)*.0012%1.2;cam.lookAt(0,cam.position.y*.6,0)}}}

/* ---------- شب شدن و صبح شدن ---------- */
function buildSky(){const S=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,60);cam.position.set(0,.3,8);
 const bg=(a,b,c)=>canvas(8,256,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,a);l.addColorStop(.6,b);l.addColorStop(1,c);g.fillStyle=l;g.fillRect(0,0,w,h)}),nb=bg('#0c0718','#2a1a4a','#4a2a5a'),db=bg('#2f8fa0','#f0a85a','#f6d08a');
 const mtex=canvas(512,256,(g,w,h)=>{g.fillStyle='#efe2c6';g.fillRect(0,0,w,h);for(let i=0;i<90;i++){const x=rand(0,w),y=rand(20,h-20),r=rand(3,24)*(i<14?1:.45);const q=g.createRadialGradient(x-r*.2,y-r*.2,r*.2,x,y,r);q.addColorStop(0,'#b9a68c99');q.addColorStop(.8,'#cdbb9f88');q.addColorStop(1,'#fff5dd00');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
 const moon=new T.Mesh(new T.SphereGeometry(1.15,48,32),new T.MeshStandardMaterial({map:mtex,bumpMap:mtex,bumpScale:.05,roughness:1})),mh=sprite(softMap,0xcab6ff,.55,true);mh.scale.setScalar(5.4);
 const sun=new T.Mesh(new T.SphereGeometry(1.05,40,28),new T.MeshBasicMaterial({color:0xffd04e,toneMapped:false})),sh=sprite(softMap,0xfff0b0,.95,true);sh.scale.setScalar(6);
 const rays=new T.Group();for(let i=0;i<14;i++){const r=new T.Mesh(new T.ConeGeometry(.13,i%2?.55:.85,4),new T.MeshStandardMaterial({color:0xf0903a,emissive:0xa84a10,flatShading:true}));const a=i/14*Math.PI*2;r.position.set(Math.cos(a)*1.65,Math.sin(a)*1.65,0);r.rotation.z=a-Math.PI/2;rays.add(r)}
 const cl=[-1,1,-1,1].map((s,i)=>{const g=new T.Group(),m=new T.MeshStandardMaterial({color:0xfff2dc,roughness:1});[[0,0,.55],[.6,-.08,.42],[-.6,-.1,.4],[.28,.28,.4],[-.3,.22,.34]].forEach(([x,y,r])=>{const q=new T.Mesh(new T.SphereGeometry(r,22,16),m);q.position.set(x,y,0);g.add(q)});g.s=s;g.position.set(0,-.7+i*.75,1.4-i*.5);S.add(g);return g});
 const p=new Float32Array(420);for(let i=0;i<140;i++){p[i*3]=rand(-7,7);p[i*3+1]=rand(-3,6);p[i*3+2]=rand(-9,-4)}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(p,3));const stars=new T.Points(sg,new T.PointsMaterial({map:dotMap,size:.16,color:0xfff0d0,transparent:true,depthWrite:false}));
 const c1=plane(city(99,'#33204f',0,.3),16,3.2),c2=plane(city(4321,'#170d24','#ffc46acc',.25),13,2.7),c3=plane(city(4321,'#5a3a4a',0,.25),13,2.7),c4=plane(city(99,'#9a5450',0,.3),16,3.2);[c1,c4].forEach(c=>c.position.set(0,-2.1,-1.6));[c2,c3].forEach(c=>c.position.set(.3,-2.5,.6));
 const L=new T.DirectionalLight(0xfff0d8,1.5);L.position.set(-3,2.5,4);S.add(L,new T.HemisphereLight(0xb0a0ff,0x3a2040,.45),moon,mh,sun,sh,rays,stars,c1,c2,c3,c4);
 return{S,cam,size(){cam.aspect=W/H;cam.updateProjectionMatrix();cam.position.z=W<H?9.4:7},
 set(k){const n=k=='night';S.background=n?nb:db;[moon,mh,stars,c1,c2].forEach(o=>o.visible=n);[sun,sh,rays,c3,c4,...cl].forEach(o=>o.visible=!n)},
 tick(dt,t){const e=clamp((clock-trans.t)/1.9),u=1-Math.pow(1-clamp(e*1.35),3),y=mixn(-3.2,.95,u);for(const o of[moon,mh,sun,sh,rays])o.position.set(mixn(1.7,0,u),y,o==moon||o==sun?-3:-3.2);moon.rotation.y=-1.2+u*1.5;rays.rotation.z=t*.35;rays.scale.setScalar(mixn(.4,1,u));cl.forEach((c,i)=>c.position.x=c.s*mixn(.5,1.9+i*.25,u));cam.position.y=mixn(1.1,.2,u);cam.lookAt(0,0,0);stars.rotation.z=t*.02;
  if(e>=.8&&!trans.f){trans.f=1;cv.style.transition='opacity .38s';cv.style.opacity=0;trans.cb()}if(e>=1){trans=null;setMode(cur)}}}}

/* ---------- پاشش کاغذ رنگی، ژتون و جرقه ---------- */
function buildSparks(){const S=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,40),N=130,M=16;cam.position.z=7;S.add(new T.HemisphereLight(0xffffff,0x6a3a5a,.95));const l=new T.DirectionalLight(0xfff0d0,.9);l.position.set(2,4,5);S.add(l);
 const pap=new T.InstancedMesh(new T.PlaneGeometry(.13,.2),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.4,metalness:.3}),N),ctex=canvas(128,128,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);g.fillStyle='#fdeac8';g.beginPath();g.arc(64,64,64,0,7);g.fill();g.fillStyle='#777';for(let i=0;i<8;i++){g.save();g.translate(64,64);g.rotate(i*Math.PI/4);g.fillRect(-9,-64,18,18);g.restore()}g.beginPath();g.arc(64,64,38,0,7);g.fill()}),chip=new T.InstancedMesh(new T.CylinderGeometry(.27,.27,.07,32),new T.MeshStandardMaterial({map:ctex,roughness:.45}),M);
 pap.frustumCulled=chip.frustumCulled=false;S.add(pap,chip);const o=new T.Object3D(),c=new T.Color();let P=[];
 return{S,cam,size(){cam.aspect=W/H;cam.updateProjectionMatrix();cam.position.z=W<H?8:6.4},
 set(k,col){const big=k=='win',cols=(big?[col,'#fdeac8',col,'#f0b03a']:['#f0b03a','#fdeac8','#ffd27a']);this.life=big?3.6:1.5;P=Array.from({length:N+M},(_,i)=>{const ch=i>=N,on=big||!ch&&i<60,a=rand(0,6.28),v=big?rand(2.5,6):rand(1.6,4.4);c.set(cols[i%cols.length]);(ch?chip:pap).setColorAt(ch?i-N:i,c);return{on,p:[rand(-.3,.3),big?-2.4:0,rand(-.5,.5)],v:[Math.cos(a)*v*.62,big?rand(4.5,8.5):Math.sin(a)*v,rand(-1.4,2)],r:[rand(0,6),rand(0,6),rand(0,6)],w:[rand(-7,7),rand(-7,7),rand(-4,4)]}});pap.instanceColor.needsUpdate=chip.instanceColor.needsUpdate=true},
 tick(dt){const e=(clock-burst.t)/this.life,k=1-smooth(e,.72,1);P.forEach((q,i)=>{const ch=i>=N;for(let j=0;j<3;j++){q.p[j]+=q.v[j]*dt;q.r[j]+=q.w[j]*dt}q.v[1]-=(ch?7:5)*dt;if(!ch){q.v[0]*=1-1.1*dt;q.v[1]*=1-1*dt}o.position.set(...q.p);o.rotation.set(...q.r);o.scale.setScalar(q.on?k:0);o.updateMatrix();(ch?chip:pap).setMatrixAt(ch?i-N:i,o.matrix)});pap.instanceMatrix.needsUpdate=chip.instanceMatrix.needsUpdate=true;if(e>=1){burst=null;setMode(cur)}}}}

/* ---------- گرداندن صحنه‌ها ---------- */
const view=()=>trans?sky:burst?sparks:cur=='intro'?intro:cur=='amb'?amb:null;
function fit(){W=innerWidth;H=innerHeight;ren.setSize(W,H,false);[intro,amb,sky,sparks].forEach(v=>v&&v.size())}
function frame(now){raf=0;const v=view();if(!v||document.hidden)return;if(v==amb&&now-last<31){raf=requestAnimationFrame(frame);return}
 const rt=clamp((now-last)/1000||.016,0,.25),dt=Math.min(.05,rt);last=now;clock+=rt;ptr.x+=(ptr.tx-ptr.x)*Math.min(1,dt*4);ptr.y+=(ptr.ty-ptr.y)*Math.min(1,dt*4);v.tick(dt,clock);const q=view();if(q==v)ren.render(v.S,v.cam);if(q&&(!still||trans||burst||leave))kick()}
function kick(){if(!raf&&ready)raf=requestAnimationFrame(frame)}
function setMode(m){cur=m;if(!ready)return;const v=view();cv.style.zIndex=trans?30:burst?25:cur=='intro'?41:-1;cv.style.transition=v?trans?'opacity .2s':'opacity .6s':'none';cv.style.opacity=v?(v==amb?.6:1):0;cv.style.display=v?'block':'none';kick()}
function move(e){ptr.seen=clock;ptr.tx=clamp(e.clientX/W*2-1,-1,1);ptr.ty=clamp(e.clientY/H*2-1,-1,1)}
async function build(o){
 T=window.THREE;cv=document.createElement('canvas');cv.id='gl';cv.setAttribute('aria-hidden','true');cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;z-index:-1;display:none';document.body.append(cv);
 ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;
 dotMap=glow([[0,'#fff'],[.25,'#fffc'],[1,'#fff0']],64);softMap=glow([[0,'#ffffffcc'],[.4,'#ffffff55'],[1,'#ffffff00']]);backMap=backTex();cardGeo=new T.PlaneGeometry(CW,CH);
  if(o.intro)intro=await buildIntro().catch(e=>{console.warn('FX intro',e);return null});amb=buildAmb();sky=buildSky();sparks=buildSparks();ready=true;fit();
 addEventListener('resize',()=>{fit();if(still)kick()});addEventListener('pointermove',move,{passive:true});addEventListener('pointerdown',move,{passive:true});document.addEventListener('visibilitychange',()=>{last=performance.now();kick()});
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;cv.style.display='none';const f=trans?.cb||leave?.cb;trans=leave=burst=null;f&&f();o.onLost&&o.onLost()})}
return{
 start(o){still=!!o.still;lift=o.lift||0;const load=n=>{const s=document.createElement('script');s.src=LIBS[n];s.onload=()=>build(o).then(()=>{setMode(cur);o.onReady&&o.onReady()}).catch(e=>{ready=false;console.warn('FX',e);cv&&cv.remove();o.onLost&&o.onLost()});s.onerror=()=>LIBS[n+1]?load(n+1):o.onLost&&o.onLost();document.head.append(s)};load(0)},
 get ready(){return ready},get intro(){return!!intro},
 /* برگشت به صفحه ورود؛ اگر هنوز ساخته نشده، همان موقع ساخته می‌شود */
 async show(cb){if(!ready)return;if(!intro)intro=await buildIntro().catch(e=>{console.warn('FX intro',e);return null});if(cur=='intro'){fit();last=performance.now();setMode('intro')}cb()},get busy(){return!!(trans||leave)},
 mode(m){if(leave){leave.next=m;return}if(m!=cur)setMode(m)},
 still(v){still=v;kick()},
 enter(cb){if(!ready||still||!intro){setMode('amb');cb();return}leave={t:clock,cb};kick()},
 trans(k,cb){if(!ready||still)return cb();burst=null;sky.set(k);trans={t:clock,cb};last=performance.now();setMode(cur)},
 skip(){if(trans&&!trans.f)trans.t=clock-1.6},
 burst(k,col){if(!ready||still||trans)return;sparks.set(k,col);burst={t:clock};last=performance.now();setMode(cur)}}
})();
