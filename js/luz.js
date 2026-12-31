// Lanternas, sombras, chuva, neblina e poeira. Tudo é somado no desenho dos materiais comuns do jogo (Basic e Lambert).
// Nível 0 = sem sombras · 1 = sombras dos personagens · 2 = o cenário também faz sombra na lanterna, e a chuva espelha o posto
import { V, OLHO, direcao, limita } from './config.js';
import { desenha } from './pos.js';
const N = 4, NL = 10, u = v => ({ value: v }), v3 = n => Array.from({ length: n }, () => V());
const BR = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat); BR.needsUpdate = true;
export const U = {
  uPasse: u(0), uT: u(0), uLp: u(v3(N)), uLd: u(v3(N)), uLi: u([0, 0, 0, 0]), uLr: u([24, 24, 24, 24]), uLm: u(new THREE.Matrix4()), uLs: u(BR), uLsOn: u(0),
  uOm: u(new THREE.Matrix4()), uOs: u(BR), uOf: u(0), uOd: u(V(0, 1, 0)), uPc: u(v3(3)), uCp: u(V()), uCi: u(0), uCc: u(V(1, .75, .4)),
  uAl: u(BR), uTam: u(new THREE.Vector2(1, 1)), uChuva: u(0), uRaio: u(0), uAp: u(v3(NL)), uAc: u(v3(NL)), uSeu: u(V(.05, .07, .1)), uRf: u(BR), uRfM: u(new THREE.Matrix4()), uRfOn: u(0),
  uOlho: u(V()), uNc: u(V(.1, .13, .16)), uNd: u(0), uNh: u(1), uAgua: u(0), uProf: u(0), uCau: u(BR), uSol: u(V(-.40, 1, .27).normalize()), uAgH: u(V(.021, .132, .154)), uAgT: u(V(.075, .345, .365)), uAgF: u(V(.003, .026, .038)),
};
// a água: a mesma conta serve para os materiais, o céu visto de baixo e os raios de luz
export const AGUAG = `uniform sampler2D uCau;uniform vec3 uSol,uAgH,uAgT,uAgF;
vec3 aguaCor(vec3 d){vec3 c=mix(uAgH,uAgT,smoothstep(.02,.95,d.y));c=mix(c,uAgF,smoothstep(.12,-.65,d.y));return c+uAgT*.55*pow(max(0.,dot(d,uSol)),7.);}
float caus(vec3 p,float t,float b){vec2 q=(p.xz-uSol.xz/uSol.y*p.y)*.115;q+=vec2(sin(q.y*7.+t*.55)+sin(q.y*15.-t*.8)*.4,cos(q.x*6.-t*.47)+sin(q.x*13.+t*.7)*.4)*.011;float x=texture2D(uCau,q+t*vec2(.013,.008),b).r,y=texture2D(uCau,mat2(.8,-.6,.6,.8)*q*.83-t*vec2(.009,-.012)+.37,b).r;return max(x*.80+y*.25,y*.72);}`;
const COMUM = `uniform float uT,uLi[${N}],uLr[${N}],uCi,uChuva,uRaio;uniform vec3 uLp[${N}],uLd[${N}],uCp,uCc,uAp[${NL}],uAc[${NL}];
float cone(int i,vec3 p){vec3 d=p-uLp[i];float r=length(d);float a=dot(d/max(r,.01),uLd[i]);float k=max(0.,1.-r/uLr[i]);return uLi[i]*(smoothstep(.8,.93,a)*.45+smoothstep(.91,.99,a)*.75)*k*sqrt(k);}
float ale(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rui(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ale(i),ale(i+vec2(1,0)),f.x),mix(ale(i+vec2(0,1)),ale(i+vec2(1,1)),f.x),f.y);}
`;
const FRAG = `varying vec3 vW;
#ifdef L_LISO
varying vec3 vNl;
#endif
#ifdef L_NORMAL
varying vec3 vNw;
#endif
#ifdef L_MAPA
varying vec3 vPi;varying vec4 vTo;
#endif
#ifdef L_FERIDA
varying vec3 vPb;uniform vec4 uF[8];uniform vec3 uFc,uFg;
#endif
uniform vec3 uOlho;uniform float uPasse,uLsOn,uOf,uRfOn,uNd,uNh,uAgua,uProf;uniform vec3 uOd,uPc[3],uSeu,uNc;uniform mat4 uLm,uOm,uRfM;uniform sampler2D uLs,uOs,uAl,uRf;uniform vec2 uTam;
${COMUM}
${AGUAG}
vec4 emb(float v){v=clamp(v,0.,.9999);vec4 r=fract(v*vec4(1.,255.,65025.,16581375.));return r-r.yzww*vec4(1./255.,1./255.,1./255.,0.);}
float dem(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float sL(vec3 p,float r){vec4 q=uLm*vec4(p,1.);if(q.w<=0.)return 1.;vec2 c=q.xy/q.w*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 1.;float z=(r-.09-r*.012)/30.,s=0.;for(int i=0;i<4;i++){vec2 o=(vec2(i==0||i==2?-.6:.6,i<2?-.6:.6))/512.;s+=step(z,dem(texture2D(uLs,c+o)));}return s*.25;}
float sO(vec3 p){vec3 c=(uOm*vec4(p,1.)).xyz*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return 0.;float s=0.;for(int i=0;i<4;i++){vec2 o=(vec2(i==0||i==2?-.7:.7,i<2?-.7:.7))/768.;float d=c.z-.002-dem(texture2D(uOs,c.xy+o));s+=step(0.,d)*(1.-smoothstep(.05,.11,d));}vec2 b=abs(c.xy-.5);return s*.25*(1.-smoothstep(.4,.5,max(b.x,b.y)));}
`;
const FIM = `{
vec3 c=gl_FragColor.rgb,Vv=uOlho-vW;float dist=length(Vv);
#ifdef L_NORMAL
vec3 Nw=normalize(vNw);
#elif defined(L_LISO)
vec3 Nw=normalize(vNl);
#else
vec3 Nw=normalize(cross(dFdx(vW),dFdy(vW)));
#endif
if(dot(Nw,Vv)<0.)Nw=-Nw;Vv/=dist;
#ifdef L_MAPA
alb*=vTo.rgb;
vec2 pw=abs(Nw.y)>.7?vW.xz:vec2(vW.x+vW.z,vW.y);float su=vTo.w*(rui(pw*.42+3.)*.6+rui(pw*1.6)*.4),sj=mix(1.,.62+su*.62,vTo.w);
if(abs(Nw.y)<.5)sj*=1.-vTo.w*((1.-smoothstep(0.,.35+.6*rui(vec2(pw.x*1.7,3.)),vW.y))*.42+smoothstep(.62,.9,rui(vec2(pw.x*2.6,pw.y*.28)))*.3);
c*=sj;alb*=sj;c+=alb*(vPi.x*uPc[0]+vPi.y*uPc[1]+vPi.z*uPc[2]);
#endif
vec3 Np=Nw;
#ifdef L_MAPA
#ifdef USE_MAP
{float al=dot(texelColor.rgb,vec3(.33)),ap=vTo.w*(1.-smoothstep(5.,13.,dist));vec3 p1=dFdx(vW),p2=dFdy(vW),r1=cross(p2,Nw),r2=cross(Nw,p1);float de=dot(p1,r1);vec3 gr=sign(de)*(dFdx(al)*r1+dFdy(al)*r2);if(ap>.01)Np=normalize(abs(de)*Nw-gr*.05*ap);
c*=1.+clamp(dot(Np-Nw,normalize(uOd+vec3(.25,.3,.15))),-.45,.45)*.9;}
#endif
#endif
#ifdef L_FERIDA
{float fw=0.,fc=0.;for(int i=0;i<8;i++){if(uF[i].w<=0.)continue;float d=length(vPb-uF[i].xyz)/uF[i].w+(rui(vPb.xy*46.+vPb.z*31.)-.5)*.7;fw=max(fw,1.-smoothstep(.5,1.,d));fc=max(fc,1.-smoothstep(.12,.34,d));}c=mix(c,c*uFc,fw);alb=mix(alb,alb*uFc,fw);c*=1.-fc*.75;alb*=1.-fc*.75;c+=uFg*fc;}
#endif
if(uPasse>1.5)gl_FragColor=emb(length(vW-uLp[0])/30.);else if(uPasse>.5)gl_FragColor=emb(gl_FragCoord.z);else{
vec2 bq=vec2(0.);
#ifdef L_MOLHA
bq=vec2(rui(vW.xz*.9),rui(vW.xz*.9+17.))*1.8-.9;
#endif
float alto=texture2D(uAl,(vW.xz+bq)/uTam*.5+.5).r*16.,ceu=1.-smoothstep(.25,1.,alto-vW.y);
c+=alb*uRaio*ceu*(.35+.65*max(Nw.y,0.))*vec3(.7,.8,1.);
#ifndef L_NORMAL
if(uOf>0.)c*=1.-uOf*sO(vW)*smoothstep(-.1,.35,dot(Nw,uOd));
#endif
float mol=0.,poca=0.;vec3 Nm=Nw;
#ifdef L_MOLHA
if(Nw.y>.85&&vW.y<.3&&uChuva>0.){mol=ceu*uChuva;float n=rui(vW.xz*.33+7.)*.65+rui(vW.xz*1.25)*.35;poca=smoothstep(.5,.6,n)*mol;c*=1.-mol*.36;alb*=1.-mol*.12;
vec2 g=vec2(0.);for(int k=0;k<2;k++){vec2 q=vW.xz*(k==0?2.6:3.7)+float(k)*5.3,id=floor(q),f=fract(q)-.5;float h=ale(id),t=fract(uT*(.8+h*.5)+h*7.),r=length(f);g+=f/max(r,.02)*sin((r-t*.5)*42.)*smoothstep(.07,0.,abs(r-t*.5))*(1.-t);}
Nm=normalize(vec3(0.,1.,0.)+vec3(rui(vW.xz*9.)-.5,0.,rui(vW.xz*9.+31.)-.5)*mix(.2,.012,poca)+vec3(g.x,0.,g.y)*.075*poca);}
#endif
#ifdef L_UMIDO
if(Nw.y>.6){float n=rui(vW.xz*.33+7.)*.65+rui(vW.xz*1.25)*.35,lu=dot(texelColor.rgb,vec3(.33));poca=clamp(smoothstep(.54,.64,n)*.85+(1.-smoothstep(.1,.27,lu)),0.,1.);mol=.75;c*=1.-poca*.22;Nm=normalize(vec3(0.,1.,0.)+vec3(Np.x,0.,Np.z)*(1.-poca)*.7+vec3(rui(vW.xz*7.+uT*.4)-.5,0.,rui(vW.xz*7.+31.-uT*.3)-.5)*mix(.16,.05,poca));}
#endif
float bri=mix(38.,420.,poca);
for(int i=0;i<${N};i++){if(uLi[i]<=0.)continue;float k=cone(i,vW);if(k<=.002)continue;vec3 L=uLp[i]-vW;float r=length(L);L/=r;float nl=max(0.,dot(Np,L))*.82+.18;if(i==0&&uLsOn>.5)k*=sL(vW+Nw*.05,r);c+=alb*vec3(1.,.96,.86)*k*nl*3.3*min(1.,.3+r*.14);
if(mol>0.)c+=vec3(1.,.96,.86)*k*pow(max(0.,dot(Nm,normalize(L+Vv))),bri)*mix(.35,1.6,poca)*mol;}
if(uCi>0.){vec3 L=uCp-vW;float r=length(L);c+=alb*uCc*uCi*max(0.,1.-r/9.)*max(0.,1.-r/9.)*(max(0.,dot(Np,L/max(r,.01)))*.8+.2);}
if(mol>0.){for(int i=0;i<${NL};i++){vec3 L=uAp[i]-vW;float r=length(L);if(r>26.)continue;L/=r;c+=uAc[i]*pow(max(0.,dot(Nm,normalize(L+Vv))),bri)*mix(.3,1.5,poca)*mol*(1.-r/26.);}
float fr=.05+.95*pow(1.-max(0.,dot(Nm,Vv)),4.);vec3 esp=uSeu+uRaio*.3;if(uRfOn>.5){vec4 q=uRfM*vec4(vW,1.);esp=texture2D(uRf,clamp(q.xy/q.w*.5+.5+Nm.xz*.22,.002,.998)).rgb;}c=mix(c,esp,clamp(fr*(poca*.95+mol*.18)+poca*.12,0.,.92));}
if(uNd>0.){float k=(vW.y-uOlho.y)/uNh,q=abs(k)<.02?1.:(1.-exp(-k))/k,f=exp(-max(0.,uOlho.y)/uNh)*q*min(dist,45.)*uNd*(.55+.9*rui(vW.xz*.14+uT*.13));vec3 nb=uNc+uCc*uCi*.05;for(int i=0;i<4;i++)if(uLi[i]>0.)nb+=vec3(.5,.52,.5)*cone(i,vW-Vv*-.8)*.35;c=mix(c,nb,1.-exp(-f));}
float mx=max(c.r,max(c.g,c.b));if(mx>.7)c*=(.7+.3*(1.-exp((.7-mx)/.45)))/mx;gl_FragColor.rgb=c;
if(uAgua>0.){
// cáusticas: a luz do sol focada pelas ondas, com as cores levemente separadas; some debaixo de teto
float ct=1.-smoothstep(.25,1.,alto-vW.y),nl=max(0.,dot(Np,uSol)*.85+.15);if(ct>.01&&dist<34.&&nl>.02){float b=.4+dist*.06,k=smoothstep(34.,5.,dist)*ct*nl;vec3 q=vW,e=vec3(.016,0.,.012);vec3 cs=vec3(caus(q-e,uT,b),caus(q,uT,b),caus(q+e,uT,b));cs=pow(cs,vec3(2.3))*2.5*(.35+1.1*rui(vW.xz*.13+vec2(uT*.09,-uT*.05)));c+=alb*cs*vec3(.50,.95,.90)*k;c*=1.+(cs.g-.4)*.20*k;}
// absorção: o vermelho some primeiro, depois o amarelo; quanto mais fundo e mais longe, mais azul e escuro
float fundo_=max(0.,13.-vW.y);c*=exp(-dist*vec3(.120,.026,.019)-fundo_*vec3(.030,.006,.004));
// turbidez: a água suja espalha a luz e fecha a visão, em nuvens que andam com a corrente
vec3 pm=mix(uOlho,vW,.6);float tur=.70+.75*rui(pm.xz*.055+vec2(uT*.035,-uT*.02))+.55*exp(-max(0.,pm.y)*.9)*rui(pm.xz*.16-uT*.05);c=mix(c,aguaCor(-Vv),1.-exp(-dist*.046*tur));
}else{
#include <fog_fragment>
}
#ifdef L_OPACO
gl_FragColor.rgb=uAgua>0.?c:gl_FragColor.rgb;if(uProf>0.)gl_FragColor.a=clamp(sqrt(dist/70.),.02,1.);
#else
if(uAgua>0.)gl_FragColor.rgb=c;
#endif
}}`;

/* ---------- entra em todos os materiais comuns ---------- */
const fora = m => m.fog === false || m.blending === THREE.AdditiveBlending;
function chave() { const d = this.userData; return fora(this) ? 'nada' : 'luz' + (this.transparent ? 'T' : '') + (d.mapa ? 'M' : '') + (d.molha ? 'W' : '') + (d.umido ? 'U' : '') + (d.liso ? 'S' : '') + (d.galho ? 'G' : '') + (d.escuro ? 'E' : '') + (this.feridas ? 'F' : ''); }
function compila(s) {
  if (fora(this)) return; const d = this.userData, lam = this.isMeshLambertMaterial, df = (this.transparent ? '' : '#define L_OPACO\n') + (lam ? '#define L_NORMAL\n' : '') + (d.mapa ? '#define L_MAPA\n' : '') + (d.molha ? '#define L_MOLHA\n' : '') + (d.umido ? '#define L_UMIDO\n' : '') + (d.liso ? '#define L_LISO\n' : '') + (this.feridas ? '#define L_FERIDA\n' : ''); Object.assign(s.uniforms, U, this.feridas || {});
  s.vertexShader = df + s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n#ifdef L_NORMAL\nvarying vec3 vNw;\n#endif\n#ifdef L_LISO\nvarying vec3 vNl;\n#endif\n#ifdef L_MAPA\nattribute vec3 pisca;attribute vec4 tom;varying vec3 vPi;varying vec4 vTo;\n#endif\n#ifdef L_FERIDA\nvarying vec3 vPb;\n#endif')
    .replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 qW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nqW=instanceMatrix*qW;\n#endif\nvW=(modelMatrix*qW).xyz;\n#ifdef L_NORMAL\nvNw=(vec4(transformedNormal,0.)*viewMatrix).xyz;\n#endif\n#ifdef L_LISO\nvNl=mat3(modelMatrix)*normal;\n#endif\n#ifdef L_MAPA\nvPi=pisca;vTo=tom;\n#endif\n#ifdef L_FERIDA\nvPb=position;\n#endif\n}');
  s.fragmentShader = df + s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', '#include <map_fragment>\nvec3 alb=diffuse;\n#ifdef USE_MAP\nalb=texelColor.rgb;\n#endif\n' + (d.escuro ? 'alb*=.6;\n' : '') + (d.galho ? 'if(uPasse<.5&&gl_FragCoord.w*2.6>1.)discard;\n' : '')).replace('#include <fog_fragment>', FIM);
}
for (const M of [THREE.MeshBasicMaterial, THREE.MeshLambertMaterial]) { M.prototype.onBeforeCompile = compila; M.prototype.customProgramCacheKey = chave; M.prototype.extensions = { derivatives: true }; }

/* ---------- lâmpadas com defeito e fogo ---------- */
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches, h1 = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
// coração: tum-tá a cada 1,3 s
export const batida = t => { const p = t % 1.3; return calma ? .4 : Math.min(1, Math.exp(-(((p - .12) / .075) ** 2)) + .62 * Math.exp(-(((p - .4) / .085) ** 2))); };
export function estado(tipo, g, t) { if (calma) return 1; if (tipo === 'bate') return .2 + 1.1 * batida(t); if (tipo === 'fogo') return .86 + .1 * Math.sin(t * 7.3 + g) + .08 * Math.sin(t * 12.7 + g * 2) + .05 * Math.sin(t * 3.1); const n = Math.sin(t * .83 + g * 2.1) + Math.sin(t * .37 + g * 4.3); return n < .55 ? 1 : h1(Math.floor(t * 5.5) + g * 31) > .5 ? 1 : .08; }

/* ---------- partículas ---------- */
const VP = `uniform vec3 uCam,uBox;uniform float uPx;uniform sampler2D uAl;uniform vec2 uTam;varying float vA;varying vec3 vC;${COMUM}
vec3 luzes(vec3 p){vec3 c=vec3(0.);for(int i=0;i<${N};i++)if(uLi[i]>0.)c+=vec3(1.,.96,.86)*cone(i,p);for(int i=0;i<${NL};i++){float r=length(uAp[i]-p);c+=uAc[i]*max(0.,1.-r/9.)*.4;}if(uCi>0.)c+=uCc*uCi*max(0.,1.-length(uCp-p)/8.)*.6;return c+uRaio*.5;}
float alt(vec2 x){return texture2D(uAl,x/uTam*.5+.5).r*16.;}`, FP = 'varying float vA;varying vec3 vC;void main(){if(vA<=.004)discard;gl_FragColor=vec4(vC,vA);}';
function particulas(n, vert, box, linha, frag) { // caixa de partículas que acompanha a câmera
  const p = [], e = []; for (let i = 0; i < n; i++) { const q = [Math.random(), Math.random(), Math.random()]; p.push(...q); e.push(0); if (linha) { p.push(...q); e.push(1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('pt', new THREE.Float32BufferAttribute(e, 1));
  const uni = { uCam: u(V()), uBox: u(V(...box)), uPx: u(1) }; for (const k of ['uT', 'uLp', 'uLd', 'uLi', 'uLr', 'uCp', 'uCi', 'uCc', 'uAp', 'uAc', 'uChuva', 'uRaio', 'uAl', 'uTam', 'uAgH', 'uAgT']) uni[k] = U[k];
  const m = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: 'attribute float pt;' + VP + vert, fragmentShader: frag || FP, transparent: true, depthWrite: false }), o = linha ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.onBeforeRender = (r, c, cam) => { uni.uCam.value.setFromMatrixPosition(cam.matrixWorld); uni.uPx.value = r.domElement.height / 360; }; return o;
}
const VOLTA = 'mod(q-uCam+uBox*.5,uBox)+uCam-uBox*.5';
const CHUVA = `void main(){vec3 q=position*uBox+vec3(uT*1.6,-uT*(13.+position.x*4.),0.);q=${VOLTA};vec3 w=q;q+=vec3(-.05,.42,0.)*pt;float d=length(q-uCam);vC=vec3(.42,.5,.6)*.62+luzes(w)*1.1;vA=(w.y<alt(w.xz)?0.:1.)*(.62-pt*.4)*smoothstep(uBox.x*.5,3.,d)*smoothstep(.4,1.2,d);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
const PINGO = `void main(){float f=uT*2.6+position.y*9.,n=floor(f);f=fract(f);vec3 q=vec3(ale(position.xy+n*.013),0.,ale(position.zx+n*.017))*uBox;q=${VOLTA};float y=alt(q.xz);q.y=y+.03+f*.09;vec4 v=viewMatrix*vec4(q,1.);vC=vec3(.4,.48,.56)*.6+luzes(q)*.7;vA=(1.-f)*.55*smoothstep(uBox.x*.5,2.,length(q.xz-uCam.xz));gl_PointSize=clamp(uPx*(9.*(.4+f))/-v.z,1.,5.);gl_Position=projectionMatrix*v;}`;
const POEIRA = `void main(){vec3 q=position*uBox+vec3(sin(uT*.21+position.y*30.)*.5+uT*.07,sin(uT*.17+position.x*40.)*.35-uT*.04,cos(uT*.19+position.z*35.)*.5);q=${VOLTA};float d=length(q-uCam);vec4 v=viewMatrix*vec4(q,1.);vC=vec3(1.,.95,.84)*luzes(q)*1.1;vA=min(1.,dot(vC,vec3(.33)))*.62*smoothstep(uBox.x*.5,2.,d)*smoothstep(.25,.8,d);gl_PointSize=clamp(uPx*(3.5+position.x*5.)/-v.z,1.,2.5);gl_Position=projectionMatrix*v;}`;
const AREIA = `void main(){vec3 q=position*uBox+vec3(uT*(5.+position.x*4.),sin(uT*.8+position.z*20.)*.25,uT*(1.5+position.y));q=${VOLTA};q.y=abs(q.y);float d=length(q-uCam);q+=vec3(-.34,0.,-.1)*pt;vC=vec3(.93,.66,.46);vA=.34*(1.-pt)*smoothstep(uBox.x*.5,3.,d)*smoothstep(.6,1.6,d)*(1.-smoothstep(.5,4.,q.y)*.75);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
// neve marinha: restos orgânicos, pó e microbolhas suspensos, em cardumes que a corrente empurra. Perto do olho saem do foco
const NEVE = `uniform vec3 uAgH,uAgT;varying float vS,vF;void main(){float lim=uBox.x;vec3 s=position*uBox;float mb=step(.86,position.y);vec3 q=s+vec3(uT*.11+sin(uT*.23+s.y*1.7+s.z)*.42+sin(uT*.61+s.x*2.)*.10,-uT*(.035+position.x*.05)+mb*uT*.30+sin(uT*.31+s.x*1.3)*.22,cos(uT*.19+s.x*1.1+s.y)*.42-uT*.06);q=${VOLTA};float d=length(q-uCam);vec4 v=viewMatrix*vec4(q,1.);float dens=smoothstep(.22,.72,rui(q.xz*.21+vec2(uT*.05,3.))*.7+rui(q.xy*.6+7.)*.3);
vec3 l=luzes(q);vC=(uAgT*1.35+uAgH*.6)+l*vec3(.85,.95,.88)*1.15;vS=fract(position.x*37.+position.z*11.);float r=mix(.0055+.016*pow(vS,5.),.005,mb)*(lim<8.?1.7:1.);float px=uPx*360.*r*1.45/max(-v.z,.12),des=smoothstep(1.15,.25,d);vF=mix(.35,-.9,des);px*=1.+des*2.2;
vA=(.30+.55*dens)*(.55+.45*step(alt(q.xz),q.y))*smoothstep(lim*.5,lim*.28,d)*smoothstep(.12,.4,d)*exp(-d*.05)*min(1.,px*.8)*(1.-des*.72)*step(.02,q.y);vA*=.55+min(1.2,dot(l,vec3(.4)));gl_PointSize=clamp(px,1.3,uPx*15.);gl_Position=projectionMatrix*v;}`;
const NEVE_F = `varying float vA,vS,vF;varying vec3 vC;void main(){if(vA<=.004)discard;vec2 p=gl_PointCoord*2.-1.;float r=length(p*vec2(1.,1.+vS*.9))*(1.+.30*sin(atan(p.y,p.x)*3.+vS*25.)+.16*sin(atan(p.y,p.x)*5.-vS*40.)),a=smoothstep(1.,vF,r);if(a<=.01)discard;gl_FragColor=vec4(vC,min(.9,vA)*a);}`;
export function clima(m) { // chamado ao terminar de montar o mapa
  const W = m.mundo, T = 160, a = new Uint8Array(T * T * 4); for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const x = ((i + .5) / T * 2 - 1) * W.lx, z = ((j + .5) / T * 2 - 1) * W.lz, y = m.clima === 'chuva' || m.ar || m.agua ? 15.5 - W.raio(x, 15.5, z, 0, -1, 0, 15.5) : 0, k = (j * T + i) * 4; a[k] = a[k + 1] = a[k + 2] = limita(Math.round(y / 16 * 255), 0, 255); a[k + 3] = 255; }
  m.altura = new THREE.DataTexture(a, T, T, THREE.RGBAFormat); m.altura.needsUpdate = true; m.gotas = [];
  if (m.clima === 'chuva') m.gotas.push(particulas(1900, CHUVA, [22, 12, 22], true), particulas(420, PINGO, [17, 1, 17])); if (m.vento) m.gotas.push(particulas(m.vento, AREIA, [20, 9, 20], true)); if (m.neve) m.gotas.push(particulas(m.neve, NEVE, [17, 9, 17], false, NEVE_F), particulas(m.neve / 6 | 0, NEVE, [6, 4, 6], false, NEVE_F)); if (m.poeira) m.gotas.push(particulas(m.poeira, POEIRA, [13, 5, 13])); if (m.gotas.length) m.cena.add(...m.gotas);
}

/* ---------- passes de sombra e reflexo ---------- */
let alvoL = null, alvoO = null, alvoR = null, visto = null, tDom = 0, tLuz = 0, proxRaio = 14, raioT = 9, forcaO = 0; const camL = new THREE.PerspectiveCamera(76, 1, .12, 30), camO = new THREE.OrthographicCamera(-11, 11, 11, -11, 1, 41), camR = new THREE.PerspectiveCamera(), dom = V(0, 1, 0), domA = V(0, 1, 0), P = V();
const alvo = (t, a, liso) => new THREE.WebGLRenderTarget(t, a, { minFilter: liso ? THREE.LinearFilter : THREE.NearestFilter, magFilter: liso ? THREE.LinearFilter : THREE.NearestFilter });
camL.layers.set(1); camO.layers.set(1);
const solido = m => ![].concat(m.material).some(q => q.transparent || q.isShaderMaterial || q.isSpriteMaterial || q.side === THREE.BackSide || q.fog === false);
export const projeta = (g, n = 1) => g.traverse(o => { if (o.isMesh && solido(o)) o.layers.enable(n); });
export function flash(p, forca, dura = .07) { if (forca < U.uCi.value * .8) return; U.uCp.value.copy(p); U.uCi.value = forca; flash.t = dura; flash.d = dura; flash.f = forca; }
// luz mais forte num ponto: dá a direção da sombra
function dominante(m, x, y, z) {
  const s = V(); let tot = (m.amb.r + m.amb.g + m.amb.b) / 3 * .8; for (const l of m.luzes) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz); if (d > l.alc || d < .3 || m.mundo.raio(x, y, z, dx / d, dy / d, dz / d, d) < d - .5) continue; const k = (1 - d / l.alc) ** 1.3 * (l.c.r + l.c.g + l.c.b) / 3 * (l.g === undefined ? 1 : m.est[l.g]); s.addScaledVector(P.set(dx / d, dy / d, dz / d), k); tot += k * .6; }
  const f = s.length(); if (f > .02) { s.y = Math.max(s.y, f * .5); s.normalize(); dom.copy(s); } return limita(f / tot * .8, 0, .72);
}
// q = { nivel, L, lig, terceira, outros: [{ x, y, z, yaw, pitch }], eu: grupo do meu soldado, pessoas: [grupos], jogo, som(tipo) }
export const esquece = () => { visto = null; };
export function quadro(tela, cena, cam, m, t, dt, q) {
  U.uT.value = t % 600; m.tempo(t);
  if (visto !== m) { visto = m; U.uAl.value = m.altura; U.uTam.value.set(m.mundo.lx, m.mundo.lz); U.uChuva.value = m.clima === 'chuva' ? 1 : 0; U.uNd.value = m.baixa ? m.baixa[0] : 0; U.uSeu.value.set(...(m.seu || [.05, .07, .1])); if (m.baixa) { U.uNh.value = m.baixa[1]; const c = new THREE.Color(m.baixa[2]); U.uNc.value.set(c.r, c.g, c.b); } tLuz = 0; forcaO = 0; projeta(m.cena, 2); }
  for (let i = 0; i < 3; i++) { const l = m.luzes.find(l => l.g === i); if (l) U.uPc.value[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(m.est[i]); else U.uPc.value[i].set(0, 0, 0); }
  // lâmpadas mais próximas: brilho no molhado, na chuva e na poeira
  if ((tLuz -= dt) <= 0) { tLuz = m.clima ? 1e9 : .4; m.perto = (m.clima ? m.luzes.filter(l => l.alc >= 11 || l.y > 3.5) : [...m.luzes].filter(l => l.alc < 60).sort((a, b) => Math.hypot(a.x - cam.position.x, a.z - cam.position.z) - Math.hypot(b.x - cam.position.x, b.z - cam.position.z))).slice(0, NL); }
  for (let i = 0; i < NL; i++) { const l = m.perto[i]; if (l) { U.uAp.value[i].set(l.x, l.y, l.z); U.uAc.value[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(l.g === undefined ? 1 : m.est[l.g]); } else { U.uAp.value[i].set(0, -500, 0); U.uAc.value[i].set(0, 0, 0); } }
  // relâmpago de vez em quando
  if (m.clima === 'chuva') { proxRaio -= dt; raioT += dt; if (proxRaio < 0) { proxRaio = 24 + Math.random() * 30; raioT = 0; if (q.jogo) q.som(); } U.uRaio.value = calma || raioT > 1.4 ? 0 : raioT < .06 ? raioT / .06 * .55 : .55 * Math.exp(-(raioT - .06) * 4.5); } else U.uRaio.value = 0; if (m.ceuM) m.ceuM.color.setScalar((m.ceuB || 1) * (1 + U.uRaio.value * 2.2));
  U.uAgua.value = m.agua && !m.seco ? 1 : 0; U.uProf.value = U.uAgua.value && (q.pos || q.nivel) ? 1 : 0; if (m.agua && U.uCau.value === BR) { const t = m.foto('caustica'); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; U.uCau.value = t; } if (U.uCi.value > 0) { flash.t -= dt; U.uCi.value = flash.t > 0 ? flash.f * (flash.t / flash.d) : 0; }
  // lanternas: a minha é a 0; as dos outros param na parede
  const L = q.L, lig = q.jogo && q.lig && L.vivo, li = U.uLi.value; li.fill(0);
  if (lig) { const d = direcao(L.yaw, L.pitch), lado = V(-d.z, 0, d.x).normalize(); U.uLd.value[0].copy(d); const p = U.uLp.value[0].set(L.x, L.y + (q.terceira ? 1.38 : OLHO - .16), L.z).addScaledVector(lado, .16), fr = q.terceira ? .5 : .05, l = m.mundo.raio(p.x, p.y, p.z, d.x, d.y, d.z, fr + .15); p.addScaledVector(d, Math.max(0, Math.min(fr, l - .15))); li[0] = 1.15 * (q.forca === undefined ? 1 : q.forca); }
  q.outros.slice(0, N - 1).forEach((o, i) => { const d = direcao(o.yaw, o.pitch), p = U.uLp.value[i + 1].set(o.x, o.y + 1.38, o.z).addScaledVector(d, .5); U.uLd.value[i + 1].copy(d); U.uLr.value[i + 1] = o.alc || Math.min(20, m.mundo.raio(o.x, o.y + 1.38, o.z, d.x, d.y, d.z, 20) * 1.25 + 1.5); li[i + 1] = o.forca || .95; });
  const nv = q.jogo ? q.nivel : 0; for (const g of q.pessoas) g.traverse(o => { if (o.userData.manchaBase !== undefined) o.material.opacity = nv ? .2 : .45; });
  U.uLsOn.value = nv && lig ? 1 : 0; U.uRfOn.value = 0; const fundo = cena.background, eu = q.eu, euV = eu && eu.visible, cor = tela.getClearColor(new THREE.Color()), al = tela.getClearAlpha();
  if (nv) {
    if (!alvoL) { alvoL = alvo(512, 512); alvoO = alvo(768, 768); U.uLs.value = alvoL.texture; U.uOs.value = alvoO.texture; } cena.background = null; tela.setClearColor(0xffffff, 1);
    if ((tDom -= dt) <= 0) { tDom = .12; quadro.alvoF = dominante(m, L.x, L.y + 1, L.z); } domA.lerp(dom, Math.min(1, dt * 5)).normalize(); forcaO += ((quadro.alvoF || 0) - forcaO) * Math.min(1, dt * 5); U.uOf.value = forcaO; U.uOd.value.copy(domA);
    if (forcaO > .03) { if (eu) eu.visible = L.vivo || euV; camO.up.set(0, 1, 0); if (domA.y > .98) camO.up.set(0, 0, 1); const e = 22 / 768 * 4; P.set(Math.round(L.x / e) * e, L.y, Math.round(L.z / e) * e); camO.position.copy(P).addScaledVector(domA, 20); camO.lookAt(P); camO.updateMatrixWorld(); U.uOm.value.multiplyMatrices(camO.projectionMatrix, camO.matrixWorldInverse.copy(camO.matrixWorld).invert()); U.uPasse.value = 1; U.uOs.value = U.uLs.value = BR; tela.setRenderTarget(alvoO); tela.clear(); tela.render(cena, camO); if (eu) eu.visible = euV; }
    if (lig) { if (eu) eu.visible = false; camL.layers.set(1); if (nv > 1) camL.layers.enable(2); camL.position.copy(U.uLp.value[0]); camL.lookAt(P.copy(camL.position).add(U.uLd.value[0])); camL.updateMatrixWorld(); U.uLm.value.multiplyMatrices(camL.projectionMatrix, camL.matrixWorldInverse.copy(camL.matrixWorld).invert()); U.uPasse.value = 2; U.uOs.value = U.uLs.value = BR; tela.setRenderTarget(alvoL); tela.clear(); tela.render(cena, camL); if (eu) eu.visible = euV; }
    U.uPasse.value = 0; U.uLs.value = alvoL.texture; U.uOs.value = alvoO.texture; cena.background = fundo; tela.setClearColor(cor, al);
  } else U.uOf.value = 0;
  if (nv > 1 && m.clima === 'chuva' && m.pisos.length) {
    const H = Math.round(tela.domElement.height * .6), W = Math.round(H * cam.aspect); if (!alvoR) { alvoR = alvo(W, H, true); U.uRf.value = alvoR.texture; } else if (alvoR.height !== H || alvoR.width !== W) alvoR.setSize(W, H);
    cam.updateMatrixWorld(); const d = cam.getWorldDirection(P); camR.position.set(cam.position.x, -cam.position.y, cam.position.z); camR.up.set(0, 1, 0); camR.lookAt(camR.position.x + d.x, camR.position.y - d.y, camR.position.z + d.z); camR.projectionMatrix.copy(cam.projectionMatrix); camR.projectionMatrixInverse.copy(cam.projectionMatrixInverse); camR.updateMatrixWorld(); U.uRfM.value.multiplyMatrices(camR.projectionMatrix, camR.matrixWorldInverse.copy(camR.matrixWorld).invert());
    const some = [...m.pisos, ...m.gotas]; for (const o of some) o.visible = false; if (eu) eu.visible = L.vivo || euV; U.uOlho.value.copy(camR.position); U.uRf.value = BR; tela.setRenderTarget(alvoR); tela.clear(); tela.render(cena, camR); U.uRf.value = alvoR.texture; for (const o of some) o.visible = true; if (eu) eu.visible = euV; U.uRfOn.value = 1;
  }
  cam.updateMatrixWorld(); U.uOlho.value.setFromMatrixPosition(cam.matrixWorld); // o three não passa a posição da câmera para estes materiais
  desenha(tela, cena, cam, m, t, dt, q.pos ? { ...q, nivel: q.pos } : q);
}
