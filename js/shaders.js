// Todos os shaders do jogo. GL.cena(mundo) monta o shader do fractal com a "forma" e a "pele" do mundo.
window.GL = {};
GL.quad = `#version 300 es
out vec2 vUv;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0,1);}`;

// ---- universo: a mesma conta do arquivo fractal.js, para a placa de vídeo
GL.universo = `
layout(std140) uniform Genes{vec4 uA[42];vec4 uB[42];vec4 uD[42];vec4 uX[42];vec4 uY[42];vec4 uZ[42];vec4 uE[42];vec4 uF[42];vec4 uQ[24];};
uniform vec4 uGal;uniform vec4 uRhoE;uniform ivec3 uOff;uniform int uSem,uN; // uGal: meia célula, vizinhos ligados, raio, margem
uint sorteio(ivec3 c){uint h=uint(c.x)*374761393u+uint(c.y)*668265263u+uint(c.z)*2246822519u+uint(uSem);h=(h^(h>>13u))*1274126177u;return h^(h>>16u);}
// em que estrutura o ponto está: devolve posição local, escala, primeiro gene, distância até a esfera que a contém
void celula(vec3 p,out vec3 q,out float s,out int o,out float fora,out float borda,out uint h,out mat3 Q){
  q=p;s=1.;o=0;borda=1e9;h=0u;Q=mat3(1.);
  if(uGal.y>.5){
    vec3 c=floor(p/(2.*uGal.x)+.5);q=p-2.*uGal.x*c;borda=uGal.x-max(abs(q.x),max(abs(q.y),abs(q.z)))+uGal.w;ivec3 C=ivec3(c)+uOff;
    if(C!=ivec3(0)){
      h=sorteio(C);if((h&3u)==0u){fora=1e9;return;}
      float e=.42+.70*float((h>>7u)&255u)/255.,j=max(0.,uGal.x-uGal.z*1.04*e-uGal.w);
      q-=(vec3(float((h>>15u)&31u),float((h>>20u)&31u),float((h>>25u)&31u))/31.*2.-1.)*j;fora=length(q)-uGal.z*1.04*e;
      int r=int((h>>4u)&7u)*3,t=int((h>>2u)&3u);Q=mat3(uQ[r].xyz,uQ[r+1].xyz,uQ[r+2].xyz);s=uRhoE[t]/(uGal.z*e);q=(q*Q)*s;o=18+t*6;return;
    }
  }
  fora=length(q)-uGal.z*1.04;
}
void nivel(inout vec3 p,inout float s,int j){
  vec4 A=uA[j],D=uD[j];int k=int(A.x);
  if(k==0)p=clamp(p,-1.,1.)*2.-p;
  else if(k==1){p=abs(p);if(p.x<p.y)p.xy=p.yx;if(p.x<p.z)p.xz=p.zx;if(p.y<p.z)p.yz=p.zy;if(D.z>0.)p.z=D.z-abs(p.z-D.z);}
  else if(k==2){p.yz=abs(p.yz);vec4 E=uE[j];p.xy-=max(0.,dot(p.xy,E.xy))*2.*E.xy;p.xy-=max(0.,dot(p.xy,E.zw))*2.*E.zw;E=uF[j];p.xy-=max(0.,dot(p.xy,E.xy))*2.*E.xy;p.xy-=max(0.,dot(p.xy,E.zw))*2.*E.zw;}
  else{vec3 n=vec3(-.5,D.z,D.w);int m=int(D.x);for(int i=0;i<m;i++){p.xy=abs(p.xy);p-=2.*min(0.,dot(p,n))*n;}}
  if(A.w>0.){float m=clamp(A.w/max(dot(p,p),1e-12),1.,A.w/A.z);p*=m;s*=m;}
  p=uX[j].xyz*p.x+uY[j].xyz*p.y+uZ[j].xyz*p.z+uB[j].xyz;s*=A.y;
}
// distância até tudo; "e" = tamanho do pixel ali
float mapa(vec3 p,float e){
  vec3 q;float s,fora,borda;int o;uint h;mat3 Q;celula(p,q,s,o,fora,borda,h,Q);
  if(fora>.12*uGal.z)return min(fora,borda);
  // cada nível termina numa esfera que contém tudo o que vem depois: de longe, nada fica de fora
  float r=fora;
  for(int i=0;i<18;i++){
    if(i>=uN)break;int j=o>0?o+i%6:i;nivel(q,s,j);float z=uD[j].y/s;r=length(q)/s-z;if(z<max(e*3.2,r*.45))break; // detalhe só do tamanho que a distância pede
  }
  float w=clamp(fora/(.12*uGal.z),0.,1.);return min(mix(r,min(r,fora),w),borda);
}
`;

// Pré-passe: um raio por bloco de 8x8 pixels mede o espaço vazio à frente; o passe principal já começa de lá.
GL.pre = `#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes;uniform vec3 uCam;uniform mat3 uView;uniform float uLente,uNevoa,uBloco;uniform int uZero;uniform sampler2D uPre;out vec4 o; // uBloco: 8, depois 2
${GL.universo}
void main(){
  vec2 uv=(gl_FragCoord.xy*uBloco-.5*uRes)/uRes.y;vec3 rd=normalize(uView*vec3(uv*uLente,1.));bool fino=uBloco<4.;
  float c=uLente/uRes.y*(uBloco*.707+.75),t=fino?texelFetch(uPre,ivec2(gl_FragCoord.xy)/4,0).x:0.;
  for(int i=uZero;i<64;i++){float d=mapa(uCam+rd*t,c*t)*.86-c*t;if(d<c*t*.25+1e-7||t>uNevoa)break;t+=d;}
  o=vec4(t*(fino?.997:.985),0,0,1);
}`;

GL.cena = `#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes,uJit;uniform vec3 uCam,uSol;uniform mat3 uView,uCeuM;
uniform float uLente,uT,uBat,uFase,uVel,uNevoa,uOnda,uNivel,uFino,uCinza;uniform vec3 uCeu; // uCeu: matiz, brilho, -
uniform sampler2D uPal,uPre;uniform int uZero,uPassos,uLeituras;
out vec4 o;
${GL.universo}
vec3 pal(float t){return textureLod(uPal,vec2(t,.5),0.).rgb;}
// linha periódica suavizada: x em ciclos de pi, w = espessura, f = tamanho do pixel em x
float fio(float x,float w,float f){float d=1.-abs(fract(x/3.14159)-.5)*2.;f=clamp(f*.64,0.,1.);
  return mix(smoothstep(w+f,max(w-f,0.),d),w,smoothstep(.35,1.,f));}
float quad(vec2 p){p=abs(p);return max(p.x,p.y);}
// as cinco estampas, uma por foto. q = posição no plano, k = nível, f = pixel, b = borda (0 de frente, 1 de lado)
void estampa(int e,vec2 q,float k,float f,float b,float fs,out vec3 cor,out vec3 luz,out float bri){
  float r=length(q),an=atan(q.y,q.x),d=quad(q);
  if(e==0){ // filamentos
    float a=fio(an*9.+5.*sin(r*2.2+k+uT*.12),.20,f*12./max(r,.15)),z=smoothstep(.1,.95,.5+.5*sin(r*2.6+an+k*1.7));
    cor=pal(.3+r*.1+k*.13+fs)*.25;luz=pal(.45+k*.21+r*.12+fs)*(a*z*(1.6+b)+b*b*.25);bri=1.2;
  }else if(e==1){ // barbante esticado
    vec3 c=vec3(0),g=vec3(0);for(int i=0;i<2;i++){vec2 w=abs(q)-(i==0?vec2(.98,.0):vec2(.0,.98));float l=length(w);vec3 h=pal(mix(.72,i==0?.04:.26,smoothstep(.02,.95,l))+fs+k*.03);c+=fio(atan(w.y,w.x)*15.+l*3.,.24,f*16./max(l,.08))*h;g+=h*exp(-l*2.2);}
    cor=pal(.12+.12*sin(k*2.)+fs)*.2;luz=c*1.25+g*.22;bri=.35;
  }else if(e==2){ // quadrados que giram enquanto encolhem: espiral
    float a=log(d+.02)*.55+uT*.05;q=vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a));d=quad(q);float x=log(d+.02)*2.3;
    vec3 c=pal(x*.36+atan(q.y,q.x)/6.2832*2.+k*.125+fs);float g=abs(fract(x)-.5),w=f*2.3/max(d,.05);
    c=mix(c,vec3(.78,.74,.97),smoothstep(.075+w,.045,g)*(1.-smoothstep(.2,.8,w)));c=mix(c,pal(.02),smoothstep(.022+w,.012,g)*(1.-smoothstep(.1,.5,w)));
    cor=c*1.05;luz=c*.30;bri=1.3;
  }else if(e==3){ // mandala de pontos
    float R=r*8.-uT*.18,m=floor(R),g=fract(R)-.5,N=max(6.,floor(6.2832*(m+.5+uT*.18))),am=(fract(an/6.2832*N+.5*mod(m,2.))-.5)*6.2832/N*r*8.,h=m*.13+k*.17+fs,tp=mod(m,4.);
    vec3 c=pal(h)*smoothstep(.36+f*8.,.22-f*2.,length(vec2(g,am)))*step(tp,2.5)+pal(h+.3)*fio(an*8.+.9*sin(r*8.),.26,f*9./max(r,.1))*step(2.5,tp);
    cor=pal(h+.5)*.10;luz=c*1.25;bri=.2;
  }else{ // volutas entalhadas
    float v=log(r+.03)*2.1+an*.5,h=.36*sin(v*2.+k)+r*.15+k*.17+fs-.12;vec3 c=pal(h);
    c=mix(c,pal(h+.40)*1.15,fio(v*9.+1.2*sin(an*4.),.20,f*20./max(r,.08))*.6);c=mix(c,vec3(.01,.003,.02),fio(v*3.,.13,f*7./max(r,.08))*.9);
    float ol=smoothstep(.22+f,.19,r)-smoothstep(.09+f,.06,r)*.9;c=mix(c,pal(h+.45),clamp(ol,0.,1.)*.85);
    cor=c*1.25;luz=c*.34+pal(.86+fs)*b*b*.3;bri=.8;
  }
}
// pintura sem fim: cada nível tem o próprio desenho e eles se revezam conforme o tamanho na tela
void pinta(vec3 p,vec3 n,vec3 v,float t,float px,out vec3 cor,out vec3 luz,out float bri){
  vec3 q;float s,fora,borda;int o;uint h;mat3 Q;celula(p,q,s,o,fora,borda,h,Q);n=n*Q;v=v*Q;
  float alvo=log(1.15/(1.05*t)),soma=1e-4,sg=1e-4,fs=uFase+float(h&15u)*.0625,k0=o>0?float((h>>8u)&31u):uNivel;vec3 grad=vec3(0);cor=luz=vec3(0);bri=0.;
  alvo=max(alvo,log(s)+.5);
  for(int i=0;i<18;i++){
    int j=o>0?o+i%6:i;vec4 A=uA[j],D=uD[j];int k=int(A.x);
    if(k==0){vec3 g=1.-2.*vec3(greaterThan(abs(q),vec3(1)));q=clamp(q,-1.,1.)*2.-q;n*=g;v*=g;}
    else if(k==1){vec3 g=vec3(greaterThanEqual(q,vec3(0)))*2.-1.;q*=g;n*=g;v*=g;if(q.x<q.y){q.xy=q.yx;n.xy=n.yx;v.xy=v.yx;}if(q.x<q.z){q.xz=q.zx;n.xz=n.zx;v.xz=v.zx;}if(q.y<q.z){q.yz=q.zy;n.yz=n.zy;v.yz=v.zy;}if(D.z>0.&&q.z>D.z){q.z=2.*D.z-q.z;n.z=-n.z;v.z=-v.z;}}
    else if(k==2){vec2 g=vec2(greaterThanEqual(q.yz,vec2(0)))*2.-1.;q.yz*=g;n.yz*=g;v.yz*=g;vec4 E=uE[j],H=uF[j];for(int c=0;c<4;c++){vec2 m=c==0?E.xy:c==1?E.zw:c==2?H.xy:H.zw;if(dot(q.xy,m)>0.){q.xy-=2.*dot(q.xy,m)*m;n.xy-=2.*dot(n.xy,m)*m;v.xy-=2.*dot(v.xy,m)*m;}}}
    else{vec3 m=vec3(-.5,D.z,D.w);int M=int(D.x);for(int c=0;c<M;c++){vec2 g=vec2(greaterThanEqual(q.xy,vec2(0)))*2.-1.;q.xy*=g;n.xy*=g;v.xy*=g;if(dot(q,m)<0.){q-=2.*dot(q,m)*m;n-=2.*dot(n,m)*m;v-=2.*dot(v,m)*m;}}}
    if(A.w>0.){float r2=max(dot(q,q),1e-12),m=clamp(A.w/r2,1.,A.w/A.z);if(r2>A.z&&r2<A.w){n-=2.*dot(n,q)/r2*q;v-=2.*dot(v,q)/r2*q;}q*=m;s*=m;}
    q=uX[j].xyz*q.x+uY[j].xyz*q.y+uZ[j].xyz*q.z+uB[j].xyz;n=(uX[j].xyz*n.x+uY[j].xyz*n.y+uZ[j].xyz*n.z)/A.y;v=(uX[j].xyz*v.x+uY[j].xyz*v.y+uZ[j].xyz*v.z)/A.y;s*=A.y;
    float ls=log(s),w=max(0.,1.-abs(ls-alvo)/.95),r=length(q),kk=k0+float(i+1);
    // cor de fundo larga, que atravessa os desenhos e costura os níveis
    float wg=exp(-pow((ls-alvo+.9)*.8,2.));grad+=wg*pal(r*.30+kk*.085+.11*sin(atan(q.y,q.x)*4.+r*3.)+fs);sg+=wg;
    if(w>0.){vec3 a=abs(n),c,l;float b;vec2 g=a.x>a.y&&a.x>a.z?q.yz:(a.y>a.z?q.xz:q.xy);
      estampa(int(uB[j].w),g*.8,kk,px*t*s*.8,1.-clamp(dot(n,v),0.,1.),fs,c,l,b);cor+=c*w;luz+=l*w;bri+=b*w;soma+=w;}
    if(ls>alvo+1.1)break;
  }
  cor=cor/soma*.75+grad/sg*.72;luz=luz/soma*1.05+grad/sg*.10;bri/=soma;
}
// céu: névoa colorida e estrelas, fixos no universo
float ruido(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);uvec3 u=uvec3(ivec3(i)+4096);
  #define H(a) (float(((u.x+uint(a.x))*73856093u^(u.y+uint(a.y))*19349663u^(u.z+uint(a.z))*83492791u)*2654435761u>>16u)/65535.)
  return mix(mix(mix(H(ivec3(0,0,0)),H(ivec3(1,0,0)),f.x),mix(H(ivec3(0,1,0)),H(ivec3(1,1,0)),f.x),f.y),mix(mix(H(ivec3(0,0,1)),H(ivec3(1,0,1)),f.x),mix(H(ivec3(0,1,1)),H(ivec3(1,1,1)),f.x),f.y),f.z);}
vec3 ceu(vec3 rd,float r){
  vec3 d=uCeuM*rd;float a=ruido(d*2.3+3.)*.6+ruido(d*5.1+9.)*.28+ruido(d*11.+17.)*.12,b=ruido(d*1.7+31.);
  vec3 c=pal(uFase+uCeu.x+b*.22)*(.03+.95*pow(smoothstep(.36,.85,a),1.8))*uCeu.y+pal(uFase+uCeu.x+.45)*pow(smoothstep(.52,.9,a),2.)*.35*uCeu.y;
  vec3 g=d*46.,i=floor(g);uvec3 u=uvec3(ivec3(i)+4096);uint h=((u.x*73856093u)^(u.y*19349663u)^(u.z*83492791u))*2654435761u;
  if((h>>22u)<34u){vec3 w=fract(g)-.5;c+=vec3(.8,.88,1.)*.55*smoothstep(.16,.0,length(w))*float((h>>8u)&255u)/255.;}
  return c;
}
void main(){
  vec2 uv=(gl_FragCoord.xy+uJit-.5*uRes)/uRes.y;
  vec3 rd=normalize(uView*vec3(uv*uLente,1.)),ro=uCam;
  float px=uLente/uRes.y*uFino,t=texelFetch(uPre,ivec2(gl_FragCoord.xy)/2,0).x,d=0.;
  for(int i=uZero;i<120;i++){
    if(i>=uPassos||t>uNevoa)break;
    d=mapa(ro+rd*t,px*t);if(d<px*t*.7)break;
    t+=d*.86;
  }
  // raio que rasou uma borda e ficou sem passos: é ar, não superfície
  float raso=smoothstep(3.,14.,d/(px*t+1e-9));if(raso>=1.)t=uNevoa;
  float r=length(uv);vec3 fundo=ceu(rd,r),c=fundo;
  if(t<uNevoa){
    // relevo (3 leituras, viradas para quem olha), oclusão (3) e sombra projetada (até 9) no mesmo laço: uma única chamada ao universo
    vec3 p=ro+rd*t,n=vec3(0),sg=1.-2.*step(vec3(0),rd);float e=px*t*1.3,ao=0.,w=1.,sh=1.,a=t*.02,dif=0.,z=t/uNevoa;
    for(int i=uZero;i<uLeituras;i++){
      vec3 q,g=vec3(0);float l,h=0.;
      if(i<3){g[i]=sg[i];q=p+g*e*1.4;l=px*t;}
      else if(i<6){if(i==3){n=normalize(n+1e-9);dif=dot(n,uSol);}float k=float((i-2)*(i-2));h=min(t*.024,uNevoa*.002)*k;q=p+n*h;l=max(e*2.,h*.10);}
      else{if(dif<=0.||sh<.04||a>uNevoa*.35)break;q=p+n*e*2.+uSol*a;l=max(e*3.,a*.035);} // é a sombra que revela o tamanho das coisas
      float m=mapa(q,l);
      if(i<3)n+=g*(m-d);else if(i<6){ao+=(h-m*1.1)/h*w;w*=.72;}else{sh=min(sh,8.*m/a);a+=clamp(m*1.15,t*.03,uNevoa*.08);}
    }
    ao=clamp(1.-.46*ao,0.,1.);sh=clamp(sh,0.,1.);sh=sh*sh*(3.-2.*sh);dif=max(dif,0.);
    vec3 cor,luz;float bri;pinta(p,n,-rd,t,px,cor,luz,bri);
    // Obsidiana: prata pura parada; com a velocidade ganha cor de película de óleo
    if(uCinza>.5){float f=1.-max(dot(n,-rd),0.);vec3 oleo=.5+.5*cos(6.2832*(f*.7+luz.r*.2+z*2.+uFase+vec3(0,.33,.67)));oleo=mix(vec3(1),oleo*oleo*2.1,uVel*.95);cor*=oleo*.8;luz*=oleo*1.9;}
    float fr=max(dot(n,-rd),0.),on=exp(-pow((z-uOnda)*14.,2.)),face=.22+.62*dif*sh+.30*fr;
    vec3 h=normalize(uSol-rd),ar=pal(uFase+uCeu.x+.10+z*.35);float ne=min(ar.r,min(ar.g,ar.b));ar=max(ar-ne*.85,0.);ar/=max(max(ar.r,max(ar.g,ar.b)),.25);if(uCinza>.5)ar=vec3(.8,.86,1.);
    c=cor*(.07+1.30*dif*sh+.20*fr)*ao+luz*face*(.25+.75*ao)*(1.+uBat*.35+on*1.7);
    c+=cor*pow(1.-fr,3.)*.35*ao+pow(max(dot(n,h),0.),40.)*bri*ao*sh;
    // ar entre as camadas: cada distância tem seu tom, até sumir
    c=mix(c,dot(c,vec3(.3,.55,.15))*ar*1.7+c*.45,smoothstep(.03,.5,z)*.55);
    c=mix(c,fundo*.8+ar*.012*uCeu.y,1.-exp(-pow(z*2.5,1.5)));c=mix(c,fundo,raso);
  }

  o=vec4(min(c,vec3(12.)),min(t,uNevoa));
}`;

// poeira de luz: pontos mínimos que passam rente. Dão velocidade enquanto o gigante ao fundo quase não se mexe.
GL.poeiraV = `#version 300 es
precision highp float;uniform mat3 uView;uniform vec3 uPo;uniform vec2 uRes;uniform float uLente,uEsc,uForca,uRastro;uniform vec3 uVelC;uniform sampler2D uCena;uniform vec2 uSub;out float vK;out vec2 vP;
float h(float n){return fract(sin(n*91.345)*47453.5453);}
void main(){
  float i=float(gl_InstanceID);vec3 b=vec3(h(i+1.),h(i+77.),h(i+153.)),w=(fract(b-uPo)-.5)*7.;float l=length(w);
  vec3 c=transpose(uView)*w;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=q;
  float tam=(.006+.010*h(i+9.))*uRes.y/900.;tam=max(tam,.0022*c.z);
  vec2 dir=uVelC.xy*c.z-uVelC.z*c.xy;float dl=length(dir);dir=dl>1e-5?dir/dl:vec2(1,0);float ras=clamp(uRastro*dl/max(c.z,.2),0.,.35*c.z);
  c.xy+=(dir*q.x*(tam+ras)+vec2(-dir.y,dir.x)*q.y*tam);
  vec4 P=vec4(c.xy/uLente*2.*vec2(uRes.y/uRes.x,1.),0.,c.z);vec2 s=P.xy/max(P.w,1e-4)*.5+.5;
  float t=textureLod(uCena,clamp(s,0.,1.)*uSub,0.).a;
  vK=uForca*smoothstep(3.4,1.8,l)*smoothstep(.12,.5,c.z)*step(l*uEsc,t)*(.35+.65*h(i+31.))*tam/(tam+ras*.5);
  gl_Position=c.z<.05?vec4(2,2,2,1):P;
}`;
GL.poeiraF = `#version 300 es
precision highp float;in float vK;in vec2 vP;uniform vec3 uTom;out vec4 o;void main(){float d=dot(vP,vP);o=vec4(mix(vec3(1),uTom,.45)*vK*exp(-d*3.)*smoothstep(1.,.5,d),0.);}`;

// Reconstrução temporal: o fractal é calculado em resolução variável e cada quadro contribui com amostras
// novas para uma imagem sempre em resolução cheia. A qualidade muda sem salto e sem recriar nada.
GL.taa = `#version 300 es
precision highp float;
uniform sampler2D uCena,uHist;uniform vec2 uRes,uSai,uJit;uniform mat3 uView,uViewA;uniform vec3 uMov;uniform float uLente,uLenteA,uNovo,uFunde;
in vec2 vUv;out vec4 o;
vec3 comp(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 hist(vec2 uv){ // Catmull-Rom em 5 leituras: não borra ao reaproveitar
  vec2 p=uv*uSai,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
  vec2 a=(c-1.)/uSai,b=(c+w2/w12)/uSai,d=(c+2.)/uSai;
  vec4 r=vec4(texture(uHist,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture(uHist,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y+vec4(texture(uHist,b).rgb,1.)*w12.x*w12.y+vec4(texture(uHist,vec2(d.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture(uHist,vec2(b.x,d.y)).rgb,1.)*w12.x*w3.y;
  return max(r.rgb/r.a,0.);
}
void main(){
  vec2 x=vUv*uRes;ivec2 I=ivec2(floor(x-uJit)),M=ivec2(uRes)-1;
  vec3 m1=vec3(0),m2=vec3(0),cur=vec3(0);float t=1e9,ws=0.,perto=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    ivec2 P=clamp(I+ivec2(i,j),ivec2(0),M);vec4 s=texelFetch(uCena,P,0);vec3 k=comp(s.rgb);
    vec2 d=x-(vec2(P)+.5+uJit);float w=exp(-2.4*dot(d,d));cur+=k*w;ws+=w;m1+=k;m2+=k*k;t=min(t,s.a);
    vec2 e=d*uSai/uRes;perto=max(perto,exp(-1.6*dot(e,e)));}
  cur/=max(ws,1e-4);m1/=9.;vec3 dp=sqrt(max(m2/9.-m1*m1,0.));
  vec3 p=normalize(uView*vec3((vUv-.5)*vec2(uSai.x/uSai.y,1.)*uLente,1.))*t+uMov;
  vec3 q=transpose(uViewA)*p;vec2 h=q.xy/(max(q.z,1e-9)*uLenteA)*vec2(uSai.y/uSai.x,1.)+.5;
  float k=.035+.105*perto;if(q.z<=0.||h.x<0.||h.y<0.||h.x>1.||h.y>1.)k=1.;
  k=max(k,uNovo);float mv=length((h-vUv)*uSai);k=mix(k,max(k,.62),clamp(mv*.011,0.,1.));dp*=mix(1.,.6,clamp(mv*.02,0.,1.));
  vec3 b=comp(hist(clamp(h,0.,1.))),lim=clamp(b,m1-1.4*dp,m1+1.4*dp);b=mix(lim,b,uFunde);k=mix(k,min(k,.07),uFunde);
  vec3 r=mix(b,cur,k);o=vec4(r/max(1.-max(r.r,max(r.g,r.b)),.02),1.);
}`;

// Penumbra mínima atrás do homem (só o quadradinho em volta dele).
GL.sombra = `#version 300 es
precision highp float;uniform vec2 uRes;uniform vec4 uHom;out vec4 o;
void main(){vec2 d=(gl_FragCoord.xy-uHom.xy)/uHom.z*vec2(1.35,1.);o=vec4(vec3(0),uHom.w*exp(-dot(d,d)*2.2)*smoothstep(1.6,1.1,length(d)));}`;

GL.OSSOS = 28;
// Homem de prata: pequeno, magro e parado na tela. Corpo em campos de distância, reflexo do próprio mundo.
GL.homem = `#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes;uniform vec3 uPos,uTom;uniform mat3 uCorpo;uniform float uLente,uBat;uniform int uZero;
uniform vec4 uA[${GL.OSSOS}],uB[${GL.OSSOS}];uniform sampler2D uAmb;
out vec4 o;
float mapa(vec3 p){
  float d=1e3;
  for(int i=0;i<${GL.OSSOS};i++){
    vec4 a=uA[i],b=uB[i];vec3 pa=p-a.xyz,ba=b.xyz-a.xyz;
    float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.,1.),e=length(pa-ba*h)-mix(a.w,b.w,h);
    float k=i<9?.030:.014,m=max(k-abs(d-e),0.)/k;d=min(d,e)-m*m*k*.25;
  }
  return d;
}
vec4 amostra(vec2 f){
  vec2 uv=(f-.5*uRes)/uRes.y;
  vec3 rw=normalize(vec3(uv*uLente,1.)),rd=transpose(uCorpo)*rw,ro=transpose(uCorpo)*(-uPos);
  float b=dot(ro,rd),q=dot(ro,ro)-.66*.66,h=b*b-q;if(h<0.)return vec4(0);h=sqrt(h);
  float t=max(-b-h,.02),fim=-b+h,px=uLente/uRes.y*length(uPos)*.5,mn=1e3,tm=t;
  for(int i=uZero;i<40;i++){float d=mapa(ro+rd*t);if(d<mn){mn=d;tm=t;}if(d<px*.2||t>fim)break;t+=d*.95;}
  float al=clamp(1.2-mn/px,0.,1.);if(al<=0.)return vec4(0);
  vec3 p=ro+rd*tm,n=vec3(0);float e=max(px,.004);
  for(int i=uZero;i<4;i++){vec3 g=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.);n+=g*mapa(p+g*e);}
  vec3 N=uCorpo*normalize(n+1e-6),r=reflect(rw,N);float ndv=max(dot(N,-rw),0.);
  float ao=clamp(.45+mapa(p+uCorpo[1]*0.+normalize(n+1e-6)*.05)/.05*.55,0.,1.);
  vec2 ua=r.xy/max(abs(r.z),.25)*vec2(uRes.y/uRes.x,1.)*.5+.5;vec3 a=vec3(0);
  for(int i=uZero;i<6;i++){vec2 k=ua+vec2(cos(float(i)*2.4),sin(float(i)*2.4))*.022*sqrt(float(i)+.5);a+=min(textureLod(uAmb,1.-abs(1.-mod(k,2.)),0.).rgb,vec3(1.4));}a/=6.;a=mix(a,vec3(dot(a,vec3(.25,.6,.15))),.4);
  float y=r.y,est=y>0.?mix(.12,1.25,smoothstep(.0,.8,y)):mix(.03,.5,smoothstep(-.12,-.95,y)),lx=abs(r.x);
  est+=1.5*smoothstep(.84,.97,dot(r,normalize(vec3(-.55,.55,-.6))))+.8*smoothstep(.90,.98,dot(r,normalize(vec3(.75,.25,-.55))));
  est+=.9*smoothstep(.34,.42,lx)*smoothstep(.66,.56,lx)*smoothstep(.75,.35,abs(y));
  vec3 prata=vec3(.93,.955,1.),c=prata*(est*.62+a*.9)*ao;c=c*c*1.2/(c+.24);
  c+=pow(1.-ndv,3.)*(.55+uBat*.3)*mix(prata,uTom,.3);
  return vec4(c*al,al);
}
void main(){vec4 s=vec4(0);for(int i=uZero;i<4;i++)s+=amostra(gl_FragCoord.xy+vec2(i==0?-.125:i==1?.375:i==2?-.375:.125,i==0?-.375:i==1?-.125:i==2?.125:.375));o=s*.25;}`;

GL.desce = `#version 300 es
precision highp float;uniform sampler2D uTex;uniform vec2 uPx;uniform float uCorte;in vec2 vUv;out vec4 o;
vec3 s(vec2 d){vec3 c=min(texture(uTex,vUv+d*uPx).rgb,vec3(8.));if(uCorte>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(uCorte,uCorte*2.2,m);}return c;}
void main(){o=vec4(s(vec2(0))*.5+(s(vec2(-1))+s(vec2(1))+s(vec2(1,-1))+s(vec2(-1,1)))*.125,1.);}`;
GL.sobe = `#version 300 es
precision highp float;uniform sampler2D uTex;uniform vec2 uPx;in vec2 vUv;out vec4 o;
#define S(x,y) texture(uTex,vUv+vec2(x,y)*uPx).rgb
void main(){o=vec4((S(-1.,0.)+S(1.,0.)+S(0.,-1.)+S(0.,1.))/6.+(S(-.5,-.5)+S(.5,-.5)+S(-.5,.5)+S(.5,.5))/12.,1.);}`;

GL.final = `#version 300 es
precision highp float;uniform sampler2D uTex,uGlow;uniform vec2 uRes;uniform float uVel,uT,uGlowK,uEfeito,uEscuro;in vec2 vUv;out vec4 o;
void main(){
  vec2 asp=vec2(uRes.x/uRes.y,1.),d=(vUv-.5)*asp,e=1./uRes;float r=length(d);
  vec2 u=vUv+d/asp*.006*uEfeito*sin(r*6.-uT*.9)*smoothstep(.12,.6,r); // respiração leve da imagem
  float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),bl=.034*uVel*uVel*uEfeito*smoothstep(.10,.8,r)*r;
  vec3 c;
  if(bl*uRes.y<1.2){ // parado ou no centro: nitidez
    c=textureLod(uTex,u,0.).rgb;vec3 v=(textureLod(uTex,u+vec2(e.x,0),0.).rgb+textureLod(uTex,u-vec2(e.x,0),0.).rgb+textureLod(uTex,u+vec2(0,e.y),0.).rgb+textureLod(uTex,u-vec2(0,e.y),0.).rgb)*.25;
    c=max(c+(c-v)*.32,0.);
  }else{ // correndo: rastro radial, com o vermelho e o azul se abrindo um pouco
    vec2 v=(u-.5)*bl/max(r,.05);c=vec3(0);vec3 w=vec3(0);
    for(int i=0;i<6;i++){float k=(float(i)+j)/6.;vec3 p=vec3(1.45-k,1.,.45+k);c+=textureLod(uTex,u-v*k,0.).rgb*p;w+=p;}
    c/=w;
  }
  c+=textureLod(uGlow,u,0.).rgb*uGlowK;
  c*=1.28*(1.-.30*smoothstep(.5,1.2,r));
  // saturação alta e compressão pelo canal mais forte (não lava as cores)
  float l=dot(c,vec3(.2627,.678,.0593));c=max(mix(vec3(l),c,1.30),0.);c*=.55+.75*smoothstep(0.,.45,l);
  float m=max(c.r,max(c.g,c.b)),k=m<.55?1.:(.55+.45*(1.-exp(-(m-.55)/.45*.75)))/m;
  c*=k;c=mix(c,vec3(1),smoothstep(1.6,7.,m)*.75)*uEscuro;
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  o=vec4(c+(j-.5)/255.,1.);
}`;
