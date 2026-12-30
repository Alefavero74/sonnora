/* Sombreadores da sala em tempo real. Materiais físicos (GGX) procedurais, reflexo planar, névoa com feixes de luz, TAA e borrão de movimento */
window.Sala3D = window.Sala3D || {};
{ const COM = `
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;
const VS = COM + `
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in uint aI;
uniform sampler2D uP,uM;uniform mat4 uVP,uVPa;uniform vec2 uJ;uniform float uEsp,uT;uniform vec4 uFx;
out vec3 vW,vR,vL,vN,vG;out vec4 vA,vB;flat out int vI;
vec4 T(int k){return texelFetch(uP,ivec2(k,int(aI)),0);}
vec3 mv(int p,int o,vec3 w){vec4 v=vec4(w,1);return vec3(dot(texelFetch(uM,ivec2(o,p),0),v),dot(texelFetch(uM,ivec2(o+1,p),0),v),dot(texelFetch(uM,ivec2(o+2,p),0),v));}
void main(){vec4 c=T(0),q=T(2),x=T(7);vec3 w=c.xyz+qr(q,aP),n=qr(q,aN.xyz),a=w,b=w;int fx=int(x.w+.5);vec3 ond=vec3(0),ondA=ond;if(fx==11||fx==12){float am=(fx==11?uFx.x:uFx.y)*sin(3.14159*(aP.y/T(1).y*.5+.5)),sd=T(4).z;vec3 e=qr(q,vec3(1,0,0));ond=e*am*sin(uT*151.+sd);ondA=e*am*sin((uT-.0166)*151.+sd);}int p=int(x.x+.5);vR=w;a+=ond;b+=ondA;w=a;vL=aP;vN=aN.xyz;vI=int(aI);
 if(p>0){a=mv(p,0,a);b=mv(p,4,b);vec3 o=mv(p,0,vec3(0));n=mv(p,0,n)-o;}
 vW=a;vG=n;vec3 r=a,rb=b;if(uEsp>.5){r.y=2.*FY-r.y;rb.y=2.*FY-rb.y;}
 vA=uVP*vec4(r,1);vB=uVPa*vec4(rb,1);gl_Position=vA;gl_Position.xy+=uJ*vA.w;}`;
/* tapete: camadas de fios sobre a base */
const CORES = `const vec3 SOLC=vec3(.15,.38,1.)*50.,FIL=vec3(.66,.62,.76)*3.9,LAM=vec3(1.,.45,.14)*.86,NE1=vec3(1.,.045,.05)*.46,NE2=vec3(1.,.09,.05)*.20,TVC=vec3(.55,.62,1.)*3.4*.31;
float vh(float n){return fract(sin(n*91.7)*4375.85);}
`;
const TAPV = COM + `
uniform sampler2D uP;uniform int uId,uNp;uniform mat4 uVP,uVPa;uniform vec2 uJ;
out vec3 vW,vR,vL,vN,vG;out vec4 vA,vB;flat out int vI;flat out float vH;
void main(){vec4 c=texelFetch(uP,ivec2(0,uId),0),s=texelFetch(uP,ivec2(1,uId),0);vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float h=(float(uNp-gl_InstanceID))/float(uNp);vH=h;
 vL=vec3(k.x*(s.x+.035),s.y,k.y*(s.z+.02));vW=c.xyz+vL+vec3(0,h*.013,0);vR=vec3(vW.x,c.y+s.y+.001,vW.z);vN=vec3(0,1,0);vG=vN;vI=uId;vA=uVP*vec4(vW,1);vB=uVPa*vec4(vW,1);gl_Position=vA;gl_Position.xy+=uJ*vA.w;}`;
const SOMBRA = `in vec3 vL;flat in int vI;uniform sampler2D uP;void main(){}`;

const FS = COM + CORES + `
in vec3 vW,vR,vL,vN,vG;in vec4 vA,vB;flat in int vI;
#ifdef PELO
flat in float vH;
#endif
uniform sampler2D uP,uAt,uSd,uN,uZr,uRe;uniform sampler2DArray uL;uniform samplerCube uE;uniform sampler2DShadow uSo;
uniform vec3 uOlho;uniform vec4 uLz,uLK,uWin,uFx,uMx;uniform float uTem,uEx,uEsp,uT,uAmb,uSom;uniform vec2 uRes;uniform mat4 uMS;
layout(location=0) out vec4 O;layout(location=1) out vec4 Ov;
const float PI=3.14159265;
vec4 T(int k){return texelFetch(uP,ivec2(k,vI),0);}
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 N4(vec2 u){return texture(uN,u);}
float lum(vec3 c){return dot(c,vec3(.25,.6,.15));}
struct M{vec3 al,em;float ro,me,co,cr,h,oc,sh;vec3 shc;}; /* cor, emissão, rugosidade, metal, verniz, rugosidade do verniz, relevo, oclusão, felpa */

/* madeira: anéis deformados, poros alongados e veios finos. g = ao longo da fibra */
vec4 fibra(vec2 p,float s){vec2 q=vec2(p.x+s*.37,p.y+s*.71);float w=N4(q*vec2(.35,1.1)).r-.5,k=N4(q*vec2(.12,.6)+.3).r-.5;float an=q.y*34.+w*9.+k*16.;float r=.5+.5*sin(an);r=pow(r,1.6);float po=N4(q*vec2(1.3,5.)).b,fi=N4(q*vec2(2.6,17.)+.2).b;float por=smoothstep(.60,.78,N4(q*vec2(3.2,26.)+.7).b);return vec4(r,po,fi,por);}
vec3 nogueira(vec3 c,vec4 f){vec3 e=c*vec3(.34,.27,.22),l=c*vec3(1.55,1.42,1.2);vec3 a=mix(e,l,clamp(f.x*.42+f.y*.52+.02,0.,1.));a*=mix(.78,1.18,f.z);return a*(1.-.55*f.w);}

vec3 tap(vec2 P,out float em){vec2 u=vec2(P.x+.1,P.y-.22);vec3 A=vec3(.035,.010,.022),B=vec3(.60,.045,.08),C=vec3(.78,.55,.36),D=vec3(.115,.045,.34),E=vec3(.85,.24,.05);vec3 k=A;float v=u.y*2.6+abs(fract(u.x*1.9)-.5)*1.15,b=fract(v*.62);if(b<.16)k=B;else if(b<.21)k=C;else if(b>.42&&b<.56)k=D;else if(b>.62&&b<.655)k=C;else if(b>.7&&b<.74)k=E;vec2 ed=vec2(1.25-abs(u.x),min(u.y,1.6-u.y));em=min(ed.x,ed.y);if(em<.07)k=B;if(em<.045)k=C;if(em<.03)k=A;return k;}

float sd2(vec2 p,vec4 e){vec2 u=clamp(p/e.y*.5+.5,.004,.996);return textureLod(uSd,vec2((e.x+u.x)/NF,u.y),0.).r*e.y;}

/* tela do fliperama: o quadro do jogo, na curva do vidro e com máscara de fósforo */
uniform sampler2D uJg;
vec3 corrida(vec2 u){vec2 p=u*2.-1.;p*=1.+.05*dot(p.yx,p.yx);if(max(abs(p.x),abs(p.y))>1.)return vec3(0);vec2 q=p*.5+.5;vec3 c=texture(uJg,vec2(q.x,1.-q.y),-.8).rgb;return c*(1.-.2*dot(p,p));}

M mat(vec3 n,float px){vec4 c0=T(0),h=T(1),c=T(3),e=T(4),x7=T(7);int m=int(h.w+.5),ty=int(c0.w+.5),fx=int(x7.w+.5);M r;r.al=c.rgb;r.ro=c.a;r.em=vec3(0);r.me=e.w;r.co=x7.y;r.cr=.07;r.h=0.;r.oc=1.;r.sh=0.;r.shc=vec3(1);float uso=x7.z,sd=e.z;vec3 an=abs(vN);
 vec2 uv=an.z>max(an.x,an.y)?vL.xy:an.x>an.y?vL.zy:vL.xz;vec2 us=uv+vec2(sd*.31,sd*.17);
 vec4 g1=N4(us*2.1),g2=N4(us*7.3+.4);float nuv=g1.r,gra=N4(us*22.).g,ris=N4(us*1.7+.13).a;
 if(m==1){vec3 s=h.xyz;vec2 p;if(s.y>s.x&&s.y>s.z)p=an.z>an.x?vL.yx:vL.yz;else if(s.z>s.x)p=an.y>an.x?vL.zx:vL.zy;else p=an.y>an.z?vL.xz:vL.xy;vec4 f=fibra(p,sd);r.al=nogueira(c.rgb*1.15,f);r.ro=mix(.42,.6,f.w);r.h=-f.w*.00035-f.z*.00008;r.co=max(r.co,.75);r.cr=.13+.16*ris*uso+.10*max(0.,g2.r-.45);
  float bd=min(min(s.x-abs(vL.x),s.y-abs(vL.y)),s.z-abs(vL.z));}
 else if(m==2){float w=.235,x=vW.x/w,i=floor(x),k=fract(x);vec4 f=fibra(vec2(vW.y*.8+i*3.1,vW.x+i*.77),i*1.7);r.al=nogueira(vec3(.155,.062,.036),f)*mix(.72,1.22,hs(vec2(i,3.)));float a=min(k,1.-k)*w,ca=smoothstep(.009,.002,a);r.al*=1.-.93*ca;r.h=-ca*.004-smoothstep(.02,.006,a)*.0012-f.w*.0006-f.z*.00022;r.ro=.42+.2*f.w;r.co=.55;r.cr=.22+.22*g2.r*nuv+.1*ris;r.oc=1.-.8*ca;}
 else if(m==3){float w=.19,i=floor(vW.z/w),fz=fract(vW.z/w),x=vW.x+hs(vec2(i,7.))*3.,L=1.5,j=floor(x/L),fq=fract(x/L),s=hs(vec2(i,j+4.));vec4 f=fibra(vec2(x*.75,vW.z+s*4.),s*23.);r.al=nogueira(vec3(.25,.092,.044),f)*mix(.62,1.25,s);float a=min(min(fz,1.-fz)*w,min(fq,1.-fq)*L),ca=smoothstep(.0035,.0008,a);r.al*=1.-.92*ca;vec2 q=vW.xz;float pe=N4(q*.42).r,ma=N4(q*.9+.2).a,ma2=N4(q*2.7).a;r.al*=1.-.25*ma2;r.h=-ca*.0016-smoothstep(.008,.001,a)*.0006-f.w*.00020+(s-.5)*.0006;r.ro=.5;r.co=.95;r.cr=clamp(.05+.17*smoothstep(.38,.66,pe)+.20*ma+.16*ma2,.06,.5);r.oc=1.-.85*ca;}
 else if(m==4){float ed;r.al=tap(vW.xz,ed);
#ifdef PELO
  vec2 q=vW.xz;float pu=N4(q*1.6).r-.5;q+=vec2(pu,N4(q*1.3+.5).r-.5)*vH*.018;vec2 ce=q*330.;vec2 id=floor(ce),ff=fract(ce)-.5;float al=hs(id),ra=hs(id+17.);r.al=tap((id+.5)/330.,ed);bool fr=abs(vL.x)>T(1).x;if(fr){float fi=floor(vW.z*95.);r.al=vec3(.62,.47,.33);float y=abs(fract(vW.z*95.+(hs(vec2(fi,2.))-.5)*(abs(vL.x)-T(1).x)*14.)-.5);if(vH>.30||y>.30||abs(vL.x)-T(1).x>.022+.012*hs(vec2(fi,5.))||abs(vL.z)>T(1).z)discard;}
  else if(abs(vL.z)>T(1).z||vH>.35+.65*al||length(ff+(vec2(ra,al)-.5)*.35)>mix(.56,.20,vH))discard;
  r.al*=mix(.30,1.28,vH)*mix(.72,1.2,ra);r.oc=mix(.35,1.,vH);r.sh=.6;r.shc=r.al*1.4+.02;
#else
  r.al*=.25;
#endif
  r.ro=1.;}
 else if(m==5){bool fr=fx==7?vN.y>.5:vN.z>.5;if(fr){vec2 u=(fx==7?vec2(vL.x,-vL.z)/h.xz:vL.xy/h.xy)*.5+.5;vec4 a=T(6);vec2 k=vec2(a.x+u.x*a.z,a.y+(1.-u.y)*a.w);vec3 x=texture(uAt,k,-.7).rgb;r.al=x*.92;
   if(e.y>0.){r.em=x*e.y;r.al=vec3(.01);r.ro=.06;r.co=0.;
    if(fx==2){r.em=corrida(u)*.8;}
    else if(fx==3){r.em*=.9+.1*sin(u.x*900.);}
    else if(fx==5){float y=u.y;r.em*=.88+.12*sin(uT*2.);if(y<.17&&u.x<.6){float s=clamp(uSom*1.6+.12*sin(uT*3.),0.,1.);r.em=mix(vec3(.1,.02,.01)*.4,r.em,step(u.x/.6,.35+s*.65));}r.em*=mix(.13,1.,uMx.x);}}
   else if(e.y<0.){r.al=vec3(.01);r.ro=.05;r.em=(x*1.5+vec3(.16,.05,.13))*1.5*uLz.w;}
   else if(fx==4){/* deck: luzes do medidor e carretéis */vec2 q=u*vec2(1000.,280.);q.y=280.-q.y;if(q.x>750.&&q.y>36.&&q.y<186.){float co=floor((q.x-764.)/18.),li=floor((186.-q.y)/20.);float al=.5+.5*sin(uT*(5.+co*1.3)+co*2.1);al=uSom>.01?clamp(uSom*2.1*al+.12,0.,1.)*7.:.6;vec2 z=fract(vec2((q.x-764.)/18.,(186.-q.y)/20.));float on=step(li,al)*step(.0,co)*step(co,9.)*step(z.x,.74)*step(z.y,.66);r.em=(li>3.?vec3(1.,.12,.06):vec3(.08,1.,.26))*on*1.7;r.al=vec3(.015);}}
   else if(r.ro<.45){r.h=-(gra-.5)*.00005;}}
  else{r.al*=mix(.9,1.06,gra);if(c.r>c.b*2.&&h.y*2.>.15){vec4 f=fibra(vL.zy,sd);r.al=nogueira(c.rgb,f);r.co=.6;r.cr=.2;}r.h=(gra-.5)*.00012;}
  if(fr&&fx==14){/* painel anodizado: escovado fino, tinta da serigrafia por cima */float l=dot(r.al,vec3(.33)),tn=smoothstep(.16,.42,l),s=N4(vec2(vL.y*16.,vL.x*.30)).b;r.al=mix(r.al*mix(.80,1.16,s),r.al*1.25,tn);r.me=.62*(1.-tn);r.ro=mix(.34+.10*s,.55,tn);r.co=.12;r.cr=.3;r.h=(s-.5)*.00004*(1.-tn)+tn*.00006;}
  if(fr&&fx==1){float s=N4(vec2(vL.y*9.,vL.x*.35)).b;r.al*=mix(.84,1.1,s);r.me=.85;r.ro=.30+.12*s;r.h=(s-.5)*.00006;}}
 else if(m==7){r.al=vec3(.3);if(ty==3){float y=vL.y/h.y,a=atan(vL.z,vL.x);float pl=abs(sin(a*46.)),te=N4(vec2(a*3.,vL.y*9.)).b,tr=N4(vec2(a*2.,vL.y*30.)).g;float ho=exp(-pow((y+.12)*1.5,2.));r.em=c.rgb*e.y*mix(.42,1.5,ho)*mix(.74,1.06,pow(pl,.35))*mix(.86,1.08,te)*uLz.y;r.em*=mix(vec3(1.),vec3(1.12,.86,.62),smoothstep(.55,1.,abs(y)));float vi=step(.93,abs(y));r.em*=1.-.72*vi;r.al=mix(vec3(.62,.46,.30),vec3(.30,.16,.07),vi)*mix(.8,1.,tr);r.h=(pl-.5)*.0012;r.ro=.95;r.sh=.25;}
  else{float on=uLz.z;float fc=clamp(dot(normalize(vG),normalize(uOlho-vW)),0.,1.);r.em=mix(c.rgb*e.y*.75,(c.rgb+vec3(.55,.42,.5))*e.y*1.1,smoothstep(.55,.95,fc))*on*(.93+.07*sin(uT*73.));r.al=vec3(.55,.5,.5)*.5;r.ro=.08;}}
 else if(m==10){/* courvin de amplificador */vec2 q=us*46.;vec4 a=N4(q*.55),b=N4(q*1.1+.4);float v=abs(a.r-.5)*2.,ru=smoothstep(.0,.34,v)*.7+b.r*.5;r.h=ru*.0005+gra*.00012;r.al*=mix(.55,1.35,ru)*mix(.9,1.1,nuv);r.ro=mix(.62,.40,ru)+.1*ris;r.oc=mix(.55,1.,smoothstep(.1,.7,ru));}
 else if(m==11){if(ty==0){/* tela trançada */vec2 q=vL.xy*vec2(150.,150.);vec2 i=floor(q),f=fract(q)-.5;float ch=mod(i.x+i.y,2.),d=ch<.5?f.x:f.y,al=ch<.5?f.y:f.x;float t=sqrt(max(0.,1.-4.*d*d));float am=clamp(1.6-px*150.*1.1,0.,1.);r.h=t*.0011*am;float li=step(.86,fract(vL.x*11.));vec3 k=mix(c.rgb*vec3(1.35,1.25,1.05),vec3(.72,.56,.30),li);r.al=k*mix(.80,mix(.30,1.12,t),am)*mix(.86,1.1,hs(i));r.ro=.72;r.sh=.12;if(li>.5){r.me=.35;r.ro=.42;}}
  else{/* lata pintada sobre alumínio */float a=atan(vL.z,vL.x),y=vL.y/h.y;vec4 q6=T(6);float on=.05+.17*sin(a*1.+.6),fa=smoothstep(.012,.0,abs(abs(y-on)-.16)-.05*(1.+sin(a+2.)));vec3 v=vec3(.72,.012,.022);{vec2 u=vec2(fract(.25-(a-1.9)/6.2831853),clamp(.5-y*.56,.004,.996));vec2 k=vec2(q6.x+u.x*q6.z,q6.y+u.y*q6.w);vec2 da=vec2(dFdx(a),dFdy(a));da-=6.2831853*round(da/6.2831853);r.al=textureGrad(uAt,k,vec2(-da.x*.159*q6.z,dFdx(k.y)),vec2(-da.y*.159*q6.z,dFdy(k.y))).rgb;}float b=smoothstep(.90,.93,abs(y));r.al=mix(r.al,vec3(.82),b);r.me=mix(.55,1.,b);r.ro=.24;r.co=.9*(1.-b);r.cr=.05+.12*ris;r.h=(N4(vec2(a*.6,y*.5)).r-.5)*.0006;}}
 else if(ty==4){vec4 q5=T(5);float dd=-sd2(vL.xy,q5);
  if(fx==9){/* vinil da lateral do fliperama */r.al=c.rgb;if(abs(vN.z)>.7){float t=vL.y+abs(fract(vL.x*1.35+.18)-.5)*.95,b=(t-.02)/.052;if(b>0.&&b<4.&&fract(b)<.84){float i=floor(b);r.al=i<1.?vec3(.48,.022,.40):i<2.?vec3(.73,.012,.045):i<3.?vec3(1.,.21,.025):vec3(1.,.58,.05);r.al*=.62;}float b2=(t+.36)/.018;if(b2>0.&&b2<3.&&fract(b2)<.5)r.al=vec3(.20,.03,.42);}r.h=(gra-.5)*.00010;r.cr=.10+.16*ris*uso+.05*g2.r;}
  else if(fx==10){r.cr=.12;}
  else if(q5.w>.5){vec4 f=fibra(vL.yx*1.4,3.);vec3 w=nogueira(vec3(.72,.36,.10),f)*1.05;r.al=mix(vec3(.010,.005,.004),mix(vec3(.27,.028,.010),w,smoothstep(.030,.080,dd+.012*(N4(vL.xy*3.).r-.5))),smoothstep(.004,.036,dd));if(abs(vN.z)<.6)r.al=vec3(.010,.005,.004);r.ro=.35;r.co=1.;r.cr=.045+.10*ris*uso;}
   else if(c.r>c.b*2.){vec4 f=fibra(vL.yx*1.8,sd);r.al*=mix(.78,1.12,f.y*.7+f.z*.3);vec4 a=T(6);if(a.z>0.&&vN.z>.5){vec2 u=vL.xy/h.xy*.5+.5;r.al*=mix(.03,1.,texture(uAt,vec2(a.x+u.x*a.z,a.y+(1.-u.y)*a.w),-.6).r);}r.co=.85;r.cr=.09+.1*ris;r.ro=.45;}
   else if(c.a<.10){/* pintura metálica com verniz */float fl=N4(vL.xy*41.).g;r.al*=mix(.82,1.2,fl);r.me=.25;r.ro=.38;r.co=1.;r.cr=.035+.11*ris*uso+.03*g2.r;}
   else{/* escudo de três camadas */if(abs(vN.z)<.75)r.al=mix(vec3(.02),vec3(.8,.76,.7),step(.5,fract(vL.z*420.)));r.co=.8;r.cr=.06+.12*ris;}}
 else{/* plástico, metal e pintura */if(m==0&&e.y>0.)r.em=c.rgb*e.y;
  if(r.me>.5){float s;if(ty==1&&an.y>.6){float a=atan(vL.z,vL.x),R=length(vL.xz);s=N4(vec2(R*30.,a*.02)).b;r.h=(s-.5)*.00005;}else{vec2 q=ty==1?vec2(atan(vL.z,vL.x)*.3,vL.y*14.):vec2(us.x*.6,us.y*14.);s=N4(q).b;}r.al*=mix(.80,1.06,s);r.ro=clamp(r.ro+.12*(s-.5)+.22*ris*uso+.14*(g2.r-.5),.05,.8);if(fx==6){float az=smoothstep(.45,.7,g2.r*nuv*2.2);r.al=mix(r.al,vec3(.28,.17,.09),az*.6);r.ro+=.3*az;}}
  else{r.h=(gra-.5)*(r.ro>.3?.00030:.00005);r.ro=clamp(r.ro+.16*ris*uso+.16*(g2.r-.5)*uso,.05,1.);r.al*=mix(.93,1.05,gra);if(fx==13){float R=length(vL.xz);r.h+=sin(R*900.)*.00022;r.al*=mix(.8,1.15,N4(vec2(atan(vL.z,vL.x)*1.2,R*3.)).b);r.sh=.15;}if(fx==8&&an.y<.6){float k=step(.35,abs(fract(atan(vL.z,vL.x)*5.73)-.5)*2.);r.h+=k*.0009;r.oc=mix(.6,1.,k);}}}
#ifndef LEVE
 /* cantos gastos e poeira assentada */
 if(ty==0&&m!=2&&m!=3&&m!=4&&m!=7&&e.y==0.){vec3 b=h.xyz-abs(vL);float k=an.x+an.y+an.z;float ar=smoothstep(1.02,1.35,k)*uso;float ga=smoothstep(.42,.62,N4(us*5.+.2).r+.25*ris);if(r.me<.5){r.al=mix(r.al,r.al*1.9+.018,ar*ga*.8);r.ro=mix(r.ro,.55,ar*ga*.6);}else r.ro=mix(r.ro,.16,ar*.6);}
 if(m!=2&&m!=3&&m!=4&&m!=7){float po=smoothstep(.72,.98,n.y)*uso*(.35+.9*smoothstep(.35,.7,N4(vW.xz*1.9).r))*mix(.6,1.,gra);r.al=mix(r.al,vec3(.30,.25,.23),po*.16);r.cr+=po*.22;r.ro=mix(r.ro,1.,po*.25);}
#endif
 return r;}

float lin(float d){return 14./(14.5-(2.*d-1.)*13.5);}
/* luz difusa calculada, buscada do ponto de repouso, com cuidado nas bordas */
void luz(vec3 p,out vec3 E[4],out float vale){float k=3.8/(3.8-min(p.z,3.)),x=uEx+(p.x-uEx)*k,y=.9+(p.y-.9)*k;vec2 u=vec2((x-uWin.x)/(uWin.y-uWin.x),(uWin.z-y)/(uWin.z-uWin.w));float z0=3.8-p.z;vec2 px=1./vec2(textureSize(uZr,0));vec3 s[4];for(int i=0;i<4;i++)s[i]=vec3(0);float W=0.;vec2 uc=clamp(u,.002,.998);
#if defined(LEVE)||defined(PELO)
 const int NT=1;
#else
 const int NT=3;
#endif
 for(int j=0;j<NT;j++){vec2 o=j==0?vec2(0):(j==1?vec2(1,.6):vec2(-1,-.6))*1.7;vec2 q=clamp(uc+o*px,.001,.999);float dz=lin(texture(uZr,vec2(q.x,1.-q.y)).r)-z0;float w=exp(-abs(dz)*(j==0?45.:70.))*(j==0?1.5:1.)+1e-5;W+=w;for(int i=0;i<4;i++){vec3 t=textureLod(uL,vec3(q,float(i)),0.).rgb;s[i]+=t*t*w;}}
 vale=smoothstep(.02,.25,W);for(int i=0;i<4;i++){vec3 t=textureLod(uL,vec3(uc,float(i)),4.5).rgb;E[i]=mix(t*t*.8,s[i]/W,vale)*uLK[i];}}

float D(float a,float nh){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
/* brilho de uma fonte com tamanho r */
vec3 bri(vec3 n,vec3 v,vec3 L,float dist,float r,float ro,vec3 f0){vec3 h=normalize(v+L);float nl=max(dot(n,L),0.),nv=max(dot(n,v),.03),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),a=max(ro*ro,.0025),a1=clamp(a+r/(2.*dist),0.,1.),no=a/a1;no*=no;float k=(ro+1.)*(ro+1.)/8.,G=1./(mix(nv,1.,k)*mix(nl,1.,k)*4.);vec3 F=f0+(1.-f0)*pow(1.-vh,5.);return F*D(a1,nh)*no*G*nl;}
vec3 perto(vec3 a,vec3 b,vec3 P,vec3 R){vec3 l0=a-P,l1=b-P,ld=l1-l0;float rl=dot(R,ld),t=(dot(R,l0)*rl-dot(l0,ld))/max(1e-5,dot(ld,ld)-rl*rl);return l0+ld*clamp(t,0.,1.);}
vec3 amb(vec3 P,vec3 R,float ro){vec3 mn=vec3(-2.7,FY,WZ),mx=vec3(2.9,1.7,3.6),c=vec3(-.3,.05,1.1);vec3 i=1./R,a=(mx-P)*i,b=(mn-P)*i,m=max(a,b);float t=min(min(m.x,m.y),m.z);vec3 q=P+R*max(t,0.)-c;return textureLod(uE,q,ro*6.2).rgb;}
vec3 dfg(vec3 f0,float ro,float nv){vec4 r=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;vec2 k=vec2(-1.04,1.04)*a+r.zw;return f0*k.x+k.y;}

void main(){
 vec4 h1=T(1);int m=int(h1.w+.5);
#ifdef LEVE
 if(uEsp>.5&&(m==3||vW.y<FY+.0005))discard;
#endif
 vec3 e=uOlho;if(uEsp>.5)e.y=2.*FY-e.y;vec3 V=e-vW;float dv=length(V);V/=dv;vec3 ng=normalize(vG);if(dot(ng,V)<0.)ng=-ng;
 vec3 dx=dFdx(vW),dy=dFdy(vW);float px=length(fwidth(vL));
 M s=mat(ng,px);vec3 n=ng;
#ifndef LEVE
 {/* relevo: inclina a normal pela variação da altura */float hx=dFdx(s.h),hy=dFdy(s.h);vec3 r1=cross(dy,ng),r2=cross(ng,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2);n=normalize(max(abs(dt),1e-12)*ng-g*clamp(1.25-px*60.,.0,1.));if(dot(n,V)<.02)n=normalize(n+V*(.02-dot(n,V)+.02));}
#endif
 float vale;vec3 E[4];luz(vR,E,vale);if(uTem<.5){for(int i=0;i<4;i++)E[i]=vec3(.25);}
 vec3 LL=vec3(1.36,.58,LAZ),SO=vec3(-5.6,1.35,4.9),TV=vec3(-.11,0.,.006);
 vec3 l0=vec3(.2,2.,2.9)-vW,l1=LL-vW,l2=NEON+vec3(0,.02,0)-vW,l3=TV-vW;float d0=length(l0),d1=length(l1),d2=length(l2),d3=length(l3);l0/=d0;l1/=d1;l2/=d2;l3/=d3;
 /* o relevo também muda a luz difusa: compara a normal fina com a lisa em relação a cada fonte */
#define RZ(L) ((max(dot(n,L),0.)+.30)/(max(dot(ng,L),0.)+.30))
 vec3 e0=E[0]*mix(RZ(l0),RZ(normalize(SO-vW)),.5),e1=E[1]*RZ(l1),e2=E[2]*RZ(l2),e3=E[3]*RZ(l3);
 vec3 dif=e0*uLz.x+e1*uLz.y+e2*uLz.z+e3*uLz.w;
 float nv=max(dot(n,V),.001);vec3 f0=mix(vec3(.04),s.al,s.me),cd=s.al*(1.-s.me);vec3 Rf=reflect(-V,n),Rc=reflect(-V,ng);if(dot(Rf,ng)<0.)Rf-=2.*dot(Rf,ng)*ng;
 float ob=clamp(lum(dif)*3.2+.10,0.,1.)*s.oc;
 vec3 col=cd*dif*s.oc,sp=vec3(0),cl=vec3(0);
#ifndef PELO
 if(uAmb<.5){
  /* visibilidade de cada fonte: luz calculada dividida pela que chegaria sem obstáculo */
  float v1=clamp(e1.r/(.62*max(dot(n,l1),.06)/(d1*d1)+1e-3)*.9,0.,1.)*uLz.y,v2=clamp(e2.r/(.32*max(dot(n,l2),.06)/(d2*d2)+1e-3)*.8,0.,1.)*uLz.z,v3=clamp(e3.b/(.30*max(dot(n,l3),.08)*max(-l3.z,.1)/(d3*d3)+1e-3)*.9,0.,1.)*uLz.w;
  float so=0.;{vec4 q=uMS*vec4(vW+ng*.006,1);vec3 k=q.xyz/q.w*.5+.5;if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.&&vW.x>-2.7){vec2 t=vec2(1.3/2048.);so=.25*(texture(uSo,vec3(k.xy+t,k.z))+texture(uSo,vec3(k.xy-t,k.z))+texture(uSo,vec3(k.xy+vec2(t.x,-t.y),k.z))+texture(uSo,vec3(k.xy+vec2(-t.x,t.y),k.z)));}}
  vec3 ls=SO-vW;float ds=length(ls);ls/=ds;vec3 is=SOLC*PI/(ds*ds)*so*uLz.x,i0=FIL*PI/(d0*d0)*ob*uLz.x,i1=LAM*PI/(d1*d1)*v1;
  sp+=bri(n,V,ls,ds,.25,s.ro,f0)*is+bri(n,V,l0,d0,.45,s.ro,f0)*i0*.6+bri(n,V,l1,d1,.30,s.ro,f0)*i1;
#ifndef LEVE
  if(s.co>.01){vec3 c4=vec3(.04);cl+=bri(ng,V,ls,ds,.25,s.cr,c4)*is+bri(ng,V,l0,d0,.45,s.cr,c4)*i0*.6+bri(ng,V,l1,d1,.30,s.cr,c4)*i1;}
  if(v2>.012&&d2<2.4)for(int k=0;k<2;k++){float q=k==0?NQ.x:NQ.y;vec3 A=NEON+vec3(0,q*1.05,0),B=NEON+vec3(q,-q*.72,0),C=NEON+vec3(-q,-q*.72,0),I=(k==0?NE1:NE2)*PI/3.;
   for(int j=0;j<3;j++){vec3 a=j==0?A:j==1?B:C,b=j==0?B:j==1?C:A,r=perto(a,b,vW,Rf);float d=length(r);sp+=bri(n,V,r/d,d,.02,max(s.ro,.12),f0)*I/(d*d+.01)*v2;if(s.co>.01){r=perto(a,b,vW,Rc);d=length(r);cl+=bri(ng,V,r/d,d,.02,max(s.cr,.10),vec3(.04))*I/(d*d+.01)*v2;}}}
  if(vW.z>.02){vec3 R=s.co>.3?Rc:Rf;float t=R.z<-.02?(.006-vW.z)/R.z:99.;vec3 q=vW+R*t;q.xy=TV.xy+clamp(q.xy-TV.xy,vec2(-.31,-.25),vec2(.31,.25));vec3 r=vec3(q.xy,.006)-vW;float d=length(r);r/=d;vec3 I=TVC*max(-r.z,0.)/(d*d)*v3;sp+=bri(n,V,r,d,.28,s.ro,f0)*I;if(s.co>.01)cl+=bri(ng,V,r,d,.28,s.cr,vec3(.04))*I;}
#endif
  vec3 am=amb(vW,Rf,s.ro);sp+=am*dfg(f0,s.ro,nv)*mix(ob,1.,.25);
#ifndef LEVE
  if(s.co>.01){float nc=max(dot(ng,V),.001);vec3 rc=amb(vW,Rc,s.cr);
   if(m==3){/* reflexo planar no verniz do piso */vec2 u=gl_FragCoord.xy/uRes;vec2 o=(n.xz-ng.xz)*vec2(.55,.9);float lo=clamp(log2(1.+s.cr*uRes.y*.055),0.,6.);vec3 a=textureLod(uRe,u+o,lo).rgb,b=textureLod(uRe,u+o*1.4+vec2(0,.006),lo+1.3).rgb;rc=mix(a,b,.35)*2.1;}
   float F=.04+.96*pow(1.-nc,5.);F=mix(F,dfg(vec3(.04),s.cr,nc).x,.7);cl+=rc*F*(m==3?1.:mix(ob,1.,.35));col*=1.-s.co*F;sp*=1.-s.co*F;}
#endif
 }
#endif
 if(s.sh>0.)col+=s.shc*dif*s.sh*pow(1.-nv,3.)*.8;
 col+=sp+cl*s.co;
 vec3 em=s.em;if(uAmb>.5)em=min(em,vec3(.9));col+=em;
#ifdef LEVE
 if(uEsp>.5)col=min(col,vec3(9.));
#endif
 if(any(isnan(col))||any(isinf(col)))col=vec3(0);O=vec4(min(col,vec3(40.)),1.);vec2 ve=(vA.xy/vA.w-vB.xy/vB.w)*.5;Ov=vec4(ve,0.,1.);}`;

const TELA = `void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;

/* névoa: marcha pelo raio olhando o mapa de sombra da janela, mais o halo de cada fonte */
const VOL = CORES + `uniform sampler2D uZ,uN;uniform sampler2DShadow uSo;uniform vec3 uOlho;uniform vec4 uW,uLz;uniform mat4 uMS;uniform float uT,uQ;uniform vec2 uRes;out vec4 O;
float lin(float d){return 14./(14.5-(2.*d-1.)*13.5);}
float halo(vec3 o,vec3 d,float t,vec3 c,float r){vec3 q=o-c;float b=dot(q,d),D=sqrt(max(dot(q,q)-b*b,0.)+r*r);return (atan((t+b)/D)-atan(b/D))/D;}
void main(){vec2 u=gl_FragCoord.xy/uRes;float z=lin(textureLod(uZ,u,0.).r);vec3 a=vec3(mix(uW.x,uW.y,u.x),mix(uW.w,uW.z,u.y),0.),d=a-uOlho;d/=-d.z;float T=min(z,4.7);vec3 r=normalize(d);float k=length(d);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uQ,vec2(.06711056,.00583715))));vec3 L=vec3(0);const int N=22;float t0=1.6,st=(T-t0)/float(N);float s=0.;
 for(int i=0;i<N;i++){float t=t0+(float(i)+j)*st;vec3 p=uOlho+d*t;if(p.x<-2.7)continue;vec4 q=uMS*vec4(p,1);vec3 c=q.xyz/q.w*.5+.5;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.)continue;float v=texture(uSo,c);if(v<=0.)continue;float n=textureLod(uN,p.xy*.21+vec2(uT*.008,-uT*.005)+p.z*.13,1.).r*.6+textureLod(uN,p.zy*.53-vec2(uT*.011,uT*.004),1.).r*.6;vec3 l=vec3(-5.6,1.35,4.9)-p;float d2=dot(l,l),mu=dot(r,normalize(l)),g=.35,ph=(1.-g*g)/pow(1.+g*g-2.*g*-mu,1.5);s+=v*ph*smoothstep(.25,.95,n)/d2;}
 L+=SOLC*s*st*k*.050*uLz.x;float t=T*k;
 L+=vec3(1.,.40,.11)*halo(uOlho,r,t,vec3(1.36,.62,LAZ),.16)*.0066*uLz.y;
 L+=vec3(1.,.035,.05)*halo(uOlho,r,t,NEON,.17)*.0085*uLz.z;
 L+=vec3(.42,.52,.95)*halo(uOlho,r,t,vec3(-.1,0.,.22),.26)*.0052*uLz.w;
 L+=vec3(.9,.12,.5)*halo(uOlho,r,t,vec3(1.63,.5,.40),.24)*.0046;
 O=vec4(L,1);}`;

/* reconstrução temporal: a cena é desenhada menor e com desvio de meio ponto; o histórico, na resolução cheia, junta os quadros */
const TAA = `uniform sampler2D uC,uV,uH,uVo,uZ;uniform vec2 uRes,uIn,uJp;uniform float uNovo;uniform vec4 uTe;layout(location=0) out vec4 O;
vec3 Y(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 Z(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec3 k(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 ik(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}
/* histórico com filtro Catmull-Rom, para não borrar ao mover a câmera */
vec4 hist(vec2 u){vec2 p=u*uRes,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o=w2/w12;vec2 a=(c-1.)/uRes,b=(c+o)/uRes,d=(c+2.)/uRes;
 vec4 r=textureLod(uH,vec2(b.x,a.y),0.)*w12.x*w0.y+textureLod(uH,vec2(a.x,b.y),0.)*w0.x*w12.y+textureLod(uH,b,0.)*w12.x*w12.y+textureLod(uH,vec2(d.x,b.y),0.)*w3.x*w12.y+textureLod(uH,vec2(b.x,d.y),0.)*w12.x*w3.y;return r/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y);}
void main(){vec2 u=gl_FragCoord.xy/uRes,q=u*uIn+uJp;ivec2 p=ivec2(floor(q)),L=ivec2(uIn)-1;vec3 c=vec3(0),m=vec3(0),s2=vec3(0);float zm=2.,W=0.,wm=0.,es=uRes.x/uIn.x;ivec2 pz=p;
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 o=clamp(p+ivec2(x,y),ivec2(0),L);vec3 s=Y(k(texelFetch(uC,o,0).rgb));m+=s;s2+=s*s;vec2 d=(vec2(p+ivec2(x,y))+.5-q);float w=exp(-dot(d,d)*2.3);c+=s*w;W+=w;vec2 dd=d*es;wm=max(wm,exp(-dot(dd,dd)*1.1));float z=texelFetch(uZ,o,0).r;if(z<zm){zm=z;pz=o;}}
 c/=W;m/=9.;s2=sqrt(max(s2/9.-m*m,0.));vec3 vo=textureLod(uVo,u,0.).rgb*.4;vec2 h=1.5/vec2(textureSize(uVo,0));vo+=(textureLod(uVo,u+h,0.).rgb+textureLod(uVo,u-h,0.).rgb+textureLod(uVo,u+vec2(h.x,-h.y),0.).rgb+textureLod(uVo,u+vec2(-h.x,h.y),0.).rgb)*.15;
 vec3 base=ik(Z(c))+vo;vec2 v=texelFetch(uV,clamp(pz,ivec2(0),L),0).xy,uh=u-v;vec3 r=base;
 if(uNovo<.5&&uh.x>0.&&uh.x<1.&&uh.y>0.&&uh.y<1.){vec3 H=Y(k(max(hist(uh).rgb,0.))),vv=Y(k(ik(Z(m))+vo));float mo=clamp(length(v*uRes)*.10,0.,1.);vec3 g=s2*mix(1.75,1.15,mo)+.004;H=clamp(H,vv-g,vv+g);float a=mix(.022+.105*wm,.20,mo);/* a tela do fliperama muda o tempo todo: quase sem histórico, para não borrar */if(u.x>uTe.x&&u.x<uTe.z&&u.y>uTe.y&&u.y<uTe.w)a=max(a,.12+.45*wm);r=ik(Z(mix(H,Y(k(base)),a)));}
 O=vec4(max(r,0.),1.);}`;

const BLOOM = `uniform sampler2D uC;uniform vec2 uPx;uniform int uK;out vec4 O;
void main(){vec2 u=gl_FragCoord.xy;vec3 c=vec3(0);if(uK<2){u*=uPx*2.;c=texture(uC,u).rgb*.5;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;c+=texture(uC,u+o*uPx*1.2).rgb*.125;}if(uK==0){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.32,1.3,l);c=min(c,vec3(9.));}}
 else{u*=uPx*.5;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(uC,u+vec2(x,y)*uPx*1.1).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;c*=.82;}O=vec4(c,1);}`;

const FINAL = `uniform sampler2D uC,uB,uV;uniform vec2 uRes;uniform float uT,uObt;out vec4 O;
vec3 tom(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 u=gl_FragCoord.xy/uRes,v=texture(uV,u).xy;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)*2.-1.)*9./uRes,w=texture(uV,u+o).xy;if(dot(w,w)>dot(v,v))v=w;}v*=uObt;float l=length(v*uRes);if(l>uRes.y*.05)v*=uRes.y*.05/l;
 vec3 c;if(l<.7)c=texture(uC,u).rgb;else{c=vec3(0);float j=ig(gl_FragCoord.xy+uT*3.1)-.5;for(int i=0;i<10;i++)c+=texture(uC,u+v*((float(i)+.5+j)/10.-.5)).rgb;c/=10.;}
 if(l<.7){vec2 p=1./vec2(textureSize(uC,0));vec3 b=(texture(uC,u+vec2(p.x,0)).rgb+texture(uC,u-vec2(p.x,0)).rgb+texture(uC,u+vec2(0,p.y)).rgb+texture(uC,u-vec2(0,p.y)).rgb)*.25;c=max(c+(c-b)*.38,c*.5);}
 c+=texture(uB,u).rgb*vec3(.105,.085,.085);c=tom(c*2.3);{float y=dot(c,vec3(.25,.6,.15));c=mix(c,c*c*(3.-2.*c)*1.12,.55);c=mix(c*vec3(.90,1.0,1.12)+vec3(.0004,.0010,.0022),c*vec3(1.05,1.,.93),smoothstep(.02,.42,y));vec2 q=u-.5;c*=1.-.62*smoothstep(.30,.82,length(q*vec2(1.,.9)));}c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));float g=ig(gl_FragCoord.xy+uT*7.)+ig(gl_FragCoord.yx+uT*13.)-1.;c+=g*mix(.026,.012,dot(c,vec3(.33)));O=vec4(c,1);}`;
/* partículas suspensas: acendem quando cruzam o feixe da janela ou passam perto das luzes */
const PO = CORES + `uniform mat4 uVP,uMS;uniform sampler2DShadow uSo;uniform vec4 uLz;uniform vec3 uOlho;uniform float uT,uAlt;out vec3 vC;
void main(){float i=float(gl_VertexID)+1.;vec3 h=vec3(vh(i),vh(i+371.),vh(i+733.));float v=.35+h.z;vec3 p=vec3(uW2.x+h.x*uW2.y,mod(h.y*2.6+uT*.012*v,2.6)+FY,-.55+h.z*2.9);p+=.07*vec3(sin(uT*.23*v+i),.5*sin(uT*.31+i*1.7),cos(uT*.19*v+i*.6));
 vec4 q=uMS*vec4(p,1);vec3 c=q.xyz/q.w*.5+.5;float s=(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.)?texture(uSo,c):0.;vec3 a=p-vec3(1.36,.6,LAZ),b=p-NEON,d=p-vec3(-.1,0.,.1);
 vC=vec3(.35,.6,1.)*s*.75*uLz.x+vec3(1.,.5,.18)*.085/(dot(a,a)+.05)*uLz.y+vec3(1.,.08,.07)*.06/(dot(b,b)+.05)*uLz.z+vec3(.5,.6,1.)*.035/(dot(d,d)+.08)*uLz.w+.018;vC*=.45+.55*sin(uT*(.5+h.x)+i*3.)*sin(uT*.37+i);vC=max(vC,0.);
 gl_Position=uVP*vec4(p,1);float z=length(uOlho-p);float bo=h.x>.93?3.2:1.;gl_PointSize=clamp(uAlt*(.0045+.004*h.y)*bo/z*1.9,1.2,26.);vC/=bo*bo*.55+.45;}`.replace('uniform float uT,uAlt;','uniform float uT,uAlt;uniform vec2 uW2;');
const POF = `in vec3 vC;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;O=vec4(vC*smoothstep(1.,.15,d),0.);}`;
Sala3D.GLSL = { PO, POF, VS, FS, TELA, VOL, TAA, BLOOM, FINAL, SOMBRA, TAPV }; }
