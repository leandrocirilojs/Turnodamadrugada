// Acabamento da imagem, como numa câmera: brilho das lâmpadas, contraste, cor de cada mapa, granulado e olhos que se acostumam ao escuro.
import { limita } from './config.js'; import { U as UL, AGUAG } from './luz.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', q = v => ({ value: v }), quadC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), quadS = new THREE.Scene(); quadM.frustumCulled = false; quadS.add(quadM);
const mat = (uni, fs) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, depthTest: false, depthWrite: false });
const claro = mat({ a: q(null), p: q(new THREE.Vector2()) }, 'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);c+=texture2D(a,u+o*p).rgb;}c*=.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.,m),1.);}');
const borra = mat({ a: q(null), d: q(new THREE.Vector2()) }, 'uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316;c+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
const junta = mat({ a: q(null), b1: q(null), b2: q(null), t: q(0), ex: q(1), som: q(new THREE.Vector3()), luz: q(new THREE.Vector3(1, 1, 1)), dor: q(0), ca: q(1), gr: q(1), asp: q(1), sat: q(.86), ag: q(0), m: q(null), mp: q(new THREE.Vector2()), px: q(new THREE.Vector2()), cal: q([new THREE.Vector4(), new THREE.Vector4()]), on: q(new THREE.Vector4()) }, `uniform sampler2D a,b1,b2,m;uniform vec2 mp,px;uniform vec4 cal[2],on;uniform float t,ex,dor,ca,gr,asp,sat,ag;uniform vec3 som,luz;
float ale(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract(p.x*p.y);}
void main(){vec2 d=u-.5;float r2=dot(d,d);vec2 o=d*r2*.0125*(ca+dor*1.6+ag*.5),w=u;vec3 c;
if(ag>.5){w+=vec2(sin(u.y*17.+t*1.25)+sin(u.y*41.-t*1.9)*.4,cos(u.x*13.+t*1.05)+sin(u.x*37.+t*1.6)*.3)*.0016;float dp=texture2D(a,u).a;dp*=dp*70.;
for(int i=0;i<2;i++){if(cal[i].w<=0.)continue;vec2 q=(u-cal[i].xy)*vec2(asp,1.);float h=q.y/cal[i].z,f=smoothstep(.55,.0,abs(q.x)/(cal[i].z*(.30+max(h,0.)*.35)))*smoothstep(-.08,.12,h)*smoothstep(1.5,.2,h)*step(cal[i].w,dp+.8);w+=vec2(sin(h*26.-t*9.+sin(q.x*60.+t*4.)),cos(h*19.-t*7.5))*f*.0042;}
if(on.w>0.){vec2 q=(u-on.xy)*vec2(asp,1.);float r=length(q),f=exp(-pow((r-on.z)/.055,2.));w-=q/max(r,.01)*f*on.w*.05;}
w=clamp(w,.001,.999);vec2 e=px*smoothstep(5.,42.,dp)*2.1;c=vec3(0.);for(int i=0;i<4;i++){vec2 k=vec2(i<2?-1.:1.,i==0||i==2?-.6:.6);if(i==1||i==2)k=k.yx;c+=vec3(texture2D(a,w-o+k*e).r,texture2D(a,w+k*e).g,texture2D(a,w+o+k*e).b)*.25;}
vec3 ra=texture2D(m,w).rgb*.2;for(int i=0;i<4;i++){vec2 k=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);ra+=texture2D(m,w+k*mp*1.3).rgb*.12+texture2D(m,w+(i==1||i==2?vec2(k.x,0.):vec2(0.,k.y))*mp*2.6).rgb*.08;}c+=ra*(1.-min(c,1.)*.55);}
else c=vec3(texture2D(a,w-o).r,texture2D(a,w).g,texture2D(a,w+o).b);
float l0=max(c.r,max(c.g,c.b));c*=mix(ex,.86,smoothstep(.35,1.,l0));vec3 b=texture2D(b1,u).rgb*.2+texture2D(b2,u).rgb*.32;c+=b*(1.-min(c,1.)*.8);
float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat-dor*.55);c+=som*(1.-smoothstep(0.,.45,l));c*=mix(vec3(1.),luz,smoothstep(.15,.8,l));
c=max(c,0.);vec3 k=max(vec3(0.),c-.7);c=min(c,.7)+k/(1.+k*3.33);c=mix(c,c*c*(3.-2.*c),.28);
c*=1.-smoothstep(.12,.62,r2*(1.+dor*.7))*(.22+dor*.4);c+=vec3(.16,0.,0.)*dor*smoothstep(.1,.5,r2);
float g=ale(u*vec2(asp,1.)*(1.+fract(t*7.13))+fract(t*3.7))-.5;c+=g*gr*(.036-.018*smoothstep(.1,.7,l));gl_FragColor=vec4(c,1.);}`);
// raios de sol e facho da lanterna na água turva: anda pelo olhar em passos e soma a luz que as partículas devolvem
let raios = null, m3 = null; const onda_ = { p: null, t: 9 };
export function pressao(p) { onda_.p = p.clone(); onda_.t = 0; } // onda de choque de uma explosão
function fazRaios() {
  const K = { a: q(null), pi: q(new THREE.Matrix4()), cw: q(new THREE.Matrix4()), olho: q(new THREE.Vector3()), np: q(14), sup: q(30) }; for (const k of ['uCau', 'uSol', 'uAgH', 'uAgT', 'uAgF', 'uT', 'uAl', 'uTam', 'uLp', 'uLd', 'uLi', 'uLr', 'uAp', 'uAc', 'uCp', 'uCi', 'uCc']) K[k] = UL[k];
  return mat(K, `uniform sampler2D a,uAl;uniform mat4 pi,cw;uniform vec3 olho,uLp[4],uLd[4],uAp[10],uAc[10],uCp,uCc;uniform float np,sup,uT,uLi[4],uLr[4],uCi;uniform vec2 uTam;${AGUAG}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float r(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){vec4 v=pi*vec4(u*2.-1.,1.,1.);vec3 d=normalize(mat3(cw)*(v.xyz/v.w));float D=texture2D(a,u).a;D=min(D*D*70.,30.);float dt=D/np,s=dt*h(gl_FragCoord.xy*.731+fract(uT*7.3)*31.);vec3 S=vec3(0.),L=vec3(0.);float fase=.35+1.5*pow(max(0.,dot(d,uSol)),5.)+.35*pow(max(0.,dot(d,uSol)),2.);
for(int i=0;i<18;i++){if(float(i)>=np)break;vec3 p=olho+d*s;float te=texture2D(uAl,p.xz/uTam*.5+.5).r*16.,ex=exp(-s*.055),de=.55+.9*r(p.xz*.32+p.y*.21+vec2(uT*.10,-uT*.06));
vec2 Q=p.xz-uSol.xz/uSol.y*p.y;float c=smoothstep(.50,.74,r(Q*.40+vec2(uT*.06,-uT*.04))*.55+r(Q*1.05-uT*.09)*.45);c*=.55+1.1*caus(p*.8,uT*.7,1.6);S+=vec3(.55,.95,.92)*c*de*ex*step(te,p.y+.05)*exp(-(sup-p.y)*.022)*dt;
for(int j=0;j<4;j++){if(uLi[j]<=0.)continue;vec3 q=p-uLp[j];float g=length(q),k=dot(q/max(g,.01),uLd[j]),f=max(0.,1.-g/uLr[j]);k=(smoothstep(.80,.95,k)*.30+smoothstep(.93,.995,k)*.70)*f*f/(1.+g*.35);L+=vec3(.70,.95,.88)*uLi[j]*k*de*exp(-(s+g)*vec3(.12,.035,.03))*dt;}
for(int j=0;j<5;j++){vec3 q=p-uAp[j];float g=dot(q,q);if(g>90.)continue;L+=uAc[j]*de*ex*.045/(.35+g)*dt;}
if(uCi>0.){vec3 q=p-uCp;L+=uCc*uCi*.12*exp(-s*.05)/(.4+dot(q,q))*dt;}s+=dt;}
gl_FragColor=vec4(S*fase*.21+L*.075,1.);}`);
}
function passaRaios(tela, cam, m, W, H, nv) {
  if (!raios) raios = fazRaios(); const w = Math.max(2, W / 3 | 0), h = Math.max(2, H / 3 | 0); if (!m3 || m3.width !== w || m3.height !== h) { if (m3) m3.dispose(); m3 = rt(w, h); } const K = raios.uniforms; K.a.value = A.texture; K.pi.value.copy(cam.projectionMatrix).invert(); K.cw.value.copy(cam.matrixWorld); K.olho.value.setFromMatrixPosition(cam.matrixWorld); K.np.value = nv > 1 ? 18 : 11; passa(tela, raios, m3);
}
const pq = new THREE.Vector3();
// cor de cada mapa: [sombras r, g, b], [luzes r, g, b], saturação
const COR = { voo: [[.002, .005, .01], [1.03, 1, .95], .9], posto: [[.004, .008, .022], [1.05, 1, .92], .84], nave: [[0, .012, .018], [.97, 1.02, 1.03], .86], marte: [[.012, .006, .004], [1.02, 1, .96], .8], hospital: [[.004, .012, .006], [1.02, 1.03, .93], .78], floresta: [[0, .008, .02], [1.05, .99, .92], .8], metro: [[.004, .008, .014], [1.02, 1.01, .95], .82], abismo: [[0, .010, .015], [.95, 1.02, 1.03], .95], ventre: [[.001, .004, .004], [1.03, 1, .92], .74] };
let A = null, m1, m1b, m2, m2b, expo = 1, dor = 0, ant = '';
const rt = (w, h, ms) => { const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: ms ? THREE.RGBAFormat : THREE.RGBAFormat }, r = ms ? new THREE.WebGLMultisampleRenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o); if (ms) r.samples = 4; return r; };
const passa = (tela, m, alvo) => { quadM.material = m; tela.setRenderTarget(alvo); tela.render(quadS, quadC); };
// q = { nivel, L, jogo, amostra }
export function desenha(tela, cena, cam, m, t, dt, q_) {
  if (!q_.nivel) { tela.setRenderTarget(null); tela.render(cena, cam); return; }
  const W = tela.domElement.width, H = tela.domElement.height, ms = q_.nivel > 1 && tela.capabilities.isWebGL2, k = [W, H, ms].join(); if (k !== ant) { ant = k; for (const r of [A, m1, m1b, m2, m2b]) if (r) r.dispose(); A = rt(W, H, ms); const a = Math.max(2, W >> 2), b = Math.max(2, H >> 2); m1 = rt(a, b); m1b = rt(a, b); m2 = rt(a >> 1, b >> 1); m2b = rt(a >> 1, b >> 1); }
  tela.setRenderTarget(A); tela.render(cena, cam);
  claro.uniforms.a.value = A.texture; claro.uniforms.p.value.set(1 / W, 1 / H); passa(tela, claro, m1); const bl = (de, por, para) => { borra.uniforms.a.value = de.texture; borra.uniforms.d.value.set(1 / de.width, 0); passa(tela, borra, por); borra.uniforms.a.value = por.texture; borra.uniforms.d.value.set(0, 1 / de.height); passa(tela, borra, para); };
  bl(m1, m1b, m1); borra.uniforms.a.value = m1.texture; borra.uniforms.d.value.set(1 / m1.width, 0); passa(tela, borra, m2); bl(m2, m2b, m2); bl(m2, m2b, m2);
  const AG = m.agua && !m.seco; if (AG) passaRaios(tela, cam, m, W, H, q_.nivel); const L = q_.L, c = m.amostra(cam.position.x, cam.position.y, cam.position.z), lum = (c.r + c.g + c.b) / 3, alvo = m.id === 'marte' ? 1 : m.id === 'ventre' ? 1.04 : m.id === 'abismo' ? 1.08 : limita(1.38 - lum * .46, .92, 1.3); expo += (alvo - expo) * Math.min(1, dt * .9); const v = q_.jogo && L.vivo ? limita(1 - L.hp / L.max / .38, 0, 1) : 0; dor += (v * (.8 + .2 * Math.sin(t * 6.5)) - dor) * Math.min(1, dt * 5);
  const U = junta.uniforms, C = COR[m.id] || COR.posto; U.a.value = A.texture; U.b1.value = m1.texture; U.b2.value = m2.texture; U.t.value = t % 97; U.ex.value = expo; U.som.value.set(...C[0]); U.luz.value.set(...C[1]); U.sat.value = C[2]; U.dor.value = dor; U.ag.value = AG ? 1 : 0; if (AG) { U.m.value = m3.texture; U.mp.value.set(1 / m3.width, 1 / m3.height); U.px.value.set(1 / W, 1 / H); const C2 = (m.fontes || []).map(f => [f, Math.hypot(f[0] - cam.position.x, f[1] - cam.position.y, f[2] - cam.position.z)]).sort((x, y) => x[1] - y[1]); for (let i = 0; i < 2; i++) { const o = U.cal.value[i]; o.w = 0; if (!C2[i] || C2[i][1] > 24) continue; const [f, d] = C2[i]; pq.set(f[0], f[1], f[2]).project(cam); if (pq.z < 1) o.set(pq.x * .5 + .5, pq.y * .5 + .5, 1.5 * cam.projectionMatrix.elements[5] / d, d); }
    const O = U.on.value; O.w = 0; if (onda_.t < .7) { onda_.t += dt; pq.copy(onda_.p).project(cam); const d = Math.max(1, cam.position.distanceTo(onda_.p)); if (pq.z < 1) O.set(pq.x * .5 + .5, pq.y * .5 + .5, onda_.t * 13 / d * cam.projectionMatrix.elements[5] * .5, (1 - onda_.t / .7) ** 2 * Math.min(1, 7 / d)); } } U.asp.value = W / H; passa(tela, junta, null);
}
