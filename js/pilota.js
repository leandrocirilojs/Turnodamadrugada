// O voo da nave até Marte, visto da cabine: espaço, entrada na atmosfera, descida e pouso.
// Só quem pilota desenha isto. Quem ficou na nave vê Marte crescer pela janela (mapas.js, viaja).
import { V, limita, cfg } from './config.js';
import { textura, criaMapa } from './mapas.js';
import { R } from './recursos.js';
import { desenha } from './pos.js';
import * as Luz from './luz.js';
import * as Som from './som.js';
import { SOL } from './marte.js'; import { navioVoo, temNavio, SOBE } from './navio.js'; import { PLANETAS, DESTINOS, foto } from './planetas.js'; import { solo, vista } from './solos.js';
const PI = Math.PI, $ = i => document.getElementById(i), S = Som.S, sv = k => { k = limita(k, 0, 1); return k * k * (3 - 2 * k); }, un = v => ({ value: v }), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const H1 = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, rui = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = sv(x - i), b = sv(y - j); return (H1(i, j) * (1 - a) + H1(i + 1, j) * a) * (1 - b) + (H1(i, j + 1) * (1 - a) + H1(i + 1, j + 1) * a) * b; }, fbm = (x, y) => rui(x, y) * .55 + rui(x * 2.1 + 9, y * 2.1) * .29 + rui(x * 4.3, y * 4.3 + 5) * .16;
const CAB = [4.6, 2.3], T_SAI = 4.2; // a cabine fica no bico: tanto à frente do meio e acima do chão da nave
const ALVO = V(0, 0, -1000), T_ENTRA = 8.4, FORTE = 5.2, T_POUSO = 8, T_DEC = 4.4, T_DOCA = 7, FASES = ['decola', 'saida', 'espaco', 'entrada', 'descida', 'pouso', 'doca', 'fim'];
let RM = 230, ENTRA = 285, SOL_E = V(1, 0, 0); // tamanho do planeta de destino, onde começa a atmosfera e de onde vem o sol
let v = null; // o voo em andamento
export const voando = () => !!v;
export const presa = () => !v || v.segue || v.fase !== 'espaco' || v.t < 1.5; // depois que entra na atmosfera, não dá mais para soltar
const frente = (y, p) => V(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));

/* ---------- cabine ---------- */
const VS_C = 'varying vec3 vP,vN;varying vec2 vU;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vP=position;vN=normal;vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS_C = `uniform sampler2D f;uniform vec3 jan,cor;uniform float aviso,tela;varying vec3 vP,vN;varying vec2 vU;
vec3 borda(vec3 p,vec3 n,vec3 c,float k){vec3 d=c-p;float l=length(d);return jan*k*pow(max(0.,dot(n,d/l)),1.3)/(.35+l*l);}
void main(){vec3 n=normalize(vN),t=texture2D(f,vU).rgb;if(tela>.5){gl_FragColor=vec4(t*(1.05+aviso*.2),1.);return;}
vec3 l=vec3(.06,.07,.08)+jan*.09;l+=borda(vP,n,vec3(0.,.1,-1.75),1.15)+borda(vP,n,vec3(-1.7,.1,-1.7),.8)+borda(vP,n,vec3(1.7,.1,-1.7),.8);
vec3 d=vec3(vP.x*.7,-.5,-.92)-vP;float r=length(d);l+=vec3(.13,.36,.33)*(.35+.65*max(0.,dot(n,d/r)))/(1.+r*r*7.);
vec3 e=vec3(0.,1.05,-.3)-vP;l+=vec3(.13,.12,.10)*max(0.,dot(n,normalize(e)));l+=vec3(.55,.03,.01)*aviso*(.25+.6*max(0.,dot(n,normalize(e))));
vec3 h=normalize(vec3(0.,.1,-1.7)-vP+vec3(0.,0.,1.));l+=jan*.35*pow(max(0.,dot(n,h)),24.);gl_FragColor=vec4(t*cor*l*2.1,1.);}`;
function cabine(U) {
  const g = new THREE.Group(), mat = (k, cor = 0xffffff, tela = 0) => new THREE.ShaderMaterial({ uniforms: { f: un(textura(k)), jan: U.jan, aviso: U.aviso, cor: un(new THREE.Color(cor)), tela: un(tela) }, vertexShader: VS_C, fragmentShader: FS_C, side: 2 });
  const metal = mat('metal', 0x8b9097), escuro = mat('metal', 0x4a4e54), painel = mat('painel', 0xffffff, 1), preto = mat('casco', 0x34373b);
  const poe = (geo, m, pai = g) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; pai.add(o); return o; }, uv = (geo, k) => { const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); c >= a && c >= b ? u.setXY(i, p.getX(i) * k, p.getY(i) * k) : a > b ? u.setXY(i, p.getZ(i) * k, p.getY(i) * k) : u.setXY(i, p.getX(i) * k, p.getZ(i) * k); } return geo; };
  // moldura: três vidros recortados numa chapa grossa de quinas chanfradas
  const f = new THREE.Shape(); f.moveTo(-3.6, -2.4); f.lineTo(3.6, -2.4); f.lineTo(3.6, 2.4); f.lineTo(-3.6, 2.4); f.closePath();
  const furo = P => { const h = new THREE.Path(), n = P.length, r = .09; P.forEach((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r]; i ? h.lineTo(...q) : h.moveTo(...q); h.quadraticCurveTo(p[0], p[1], p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r); }); h.closePath(); f.holes.push(h); };
  furo([[-1.24, -.46], [1.24, -.46], [1.06, .84], [-1.06, .84]]); for (const s of [-1, 1]) furo([[s * 1.42, -.46], [s * 3.2, -.32], [s * 2.9, .86], [s * 1.23, .84]]);
  poe(uv(new THREE.ExtrudeGeometry(f, { depth: .2, bevelEnabled: true, bevelThickness: .05, bevelSize: .045, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -1.62), .55), metal);
  // réguas parafusadas sobre a moldura
  const regua = (w, h, d, x, y, z, rz = 0, m = escuro) => { const b = uv(new THREE.BoxGeometry(w, h, d), .8); b.rotateZ(rz).translate(x, y, z); return poe(b, m); };
  for (const s of [-1, 1]) regua(.045, 1.36, .05, s * 1.235, .19, -1.35, s * .138);
  // console: mesa inclinada com os instrumentos, aba e laterais
  const tela = (w, h, x, y, z, rx, a = 0, b = 1) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, a + u.getX(i) * (b - a)); q.rotateX(rx).translate(x, y, z); return poe(q, painel); }, RX = -1.02;
  { const b = uv(new THREE.BoxGeometry(5, .42, .05), .7); b.rotateX(RX).translate(0, -.59, -1.02); poe(b, preto); } tela(1.72, .3, 0, -.555, -1.0, RX); for (const s of [-1, 1]) { tela(.8, .3, s * 1.3, -.555, -1.0, RX, s < 0 ? .4 : 0, s < 0 ? .78 : .4); regua(.03, .035, .34, s * .88, -.55, -1.0, 0, metal); } regua(5, .035, .05, 0, -.475, -1.2, 0, metal);
  // manche com dois punhos
  const mn = new THREE.Group(); mn.position.set(0, -.43, -.72); g.add(mn); const tubo = (P, r, m) => poe(uv(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), 26, r, 10), 2), m, mn);
  tubo([[-.2, .1, .02], [-.215, .02, 0], [-.19, -.06, 0], [-.08, -.085, 0], [0, -.085, 0], [.08, -.085, 0], [.19, -.06, 0], [.215, .02, 0], [.2, .1, .02]], .017, metal); for (const s of [-1, 1]) { tubo([[s * .213, .03, 0], [s * .2, .105, .02]], .026, preto); const b = new THREE.SphereGeometry(.011, 10, 8); b.translate(s * .192, .135, .026); poe(b, new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff4030 : 0x50ffa0, fog: false }), mn); }
  poe(uv(new THREE.BoxGeometry(.13, .075, .06).translate(0, -.085, 0), 3), preto, mn); tubo([[0, -.09, 0], [0, -.2, -.05], [0, -.34, -.16]], .03, escuro); g.userData.manche = mn; return g;
}

// a cabine em foto: janelas vazadas, telas que acendem, luz de fora que tinge o metal e o manche com as mãos, que gira de verdade
const FC = [1344, 756], temFoto = () => !!(R.tex && R.tex.cabine && R.tex.cabine_luz && R.tex.manche);
function cabineFoto(U) {
  const tx = k => { const t = textura(k); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return un(t); }, u = { f: tx('cabine'), g: tx('cabine_luz'), h: tx('manche'), jan: U.jan, aviso: U.aviso, t: U.t, vis: un(new THREE.Vector4(0, 0, 1344, 756)), rolo: un(0), giro: un(0), puxa: un(0) };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'uniform vec4 vis;varying vec2 p;void main(){p=vis.xy+vec2(uv.x,1.-uv.y)*vis.zw;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D f,g,h;uniform vec3 jan;uniform float aviso,t,rolo,giro,puxa;varying vec2 p;
vec2 rot(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c+v.y*s,v.y*c-v.x*s);}
vec4 mao(vec2 q){vec2 c=(rot(q-vec2(672.,716.+puxa*13.),giro)/(.664*(1.+puxa*.045))+vec2(672.,553.));if(c.y<238.)return vec4(0.);return texture2D(h,vec2(clamp(c.x,3.,1341.)/1344.,1.-(clamp(c.y,236.,752.)-236.)/520.));}
void main(){vec2 q=rot(p-vec2(672.,378.),rolo)+vec2(672.,378.),k=vec2(q.x/1344.,1.-q.y/756.),e=clamp(k,.002,.998);vec4 c=texture2D(f,e);vec3 m=texture2D(g,e).rgb;float fo=max(max(-q.y,q.y-756.),0.);c.rgb*=exp(-fo*.006);if(fo>0.)c.a=1.;
float pis=.94+.06*sin(t*31.)*sin(t*7.3)-aviso*.35*step(.55,fract(sin(floor(t*17.))*43.7));vec3 l=vec3(.56)+jan*(.20+m.g*1.25);vec3 r=c.rgb*l;
vec2 d=(q-vec2(593.,475.))/vec2(53.,38.);float R=length(d),a=fract((atan(d.y,d.x)+3.14159)/6.28318-t*.22);r=mix(r,c.rgb*1.22*pis,m.b);r+=vec3(.15,.95,.35)*pow(1.-a,7.)*step(R,.97)*.55*pis*step(.2,m.b);
float s=fract(t*.31)*118.+347.;r+=vec3(1.,.55,.15)*exp(-abs(q.x-s)*.28)*step(441.,q.y)*step(q.y,497.)*step(347.,q.x)*step(q.x,465.)*.4*m.b;
r+=c.rgb*m.r*vec3(.10,.24,.21);r+=c.rgb*vec3(1.5,.12,.05)*aviso*.85;
float so=mao(q+vec2(-9.,-15.)).a*.5+mao(q+vec2(-15.,-22.)).a*.3;r*=1.-so*.55*(1.-m.b*.4);vec4 M=mao(q);vec3 n=M.rgb*(vec3(.60)+jan*.55+vec3(.02,.07,.06))+M.rgb*vec3(1.2,.1,.05)*aviso*.7;
float A=max(c.a,M.a);gl_FragColor=vec4(mix(r,n,M.a),A);}` })); o.frustumCulled = false; o.renderOrder = 30; return o;
}
// que pedaço da foto aparece em cada formato de tela e onde fica o meio da janela (a direção do voo)
function enquadra(cam, trem) {
  const W = innerWidth, H = innerHeight, A = W / H, lw = Math.min(1310, Math.max(A < 1 ? 660 : 0, A * 737)), lh = lw / A, y0 = lh > 756 ? -(lh - 756) * .42 : (756 - lh) * .3, x0 = 672 - lw / 2, u = v.foto.material.uniforms, bx = limita(v.ty - v.yaw, -.4, .4) * 16, by = limita(v.tp - v.pitch, -.4, .4) * 10;
  u.vis.value.set(limita(x0 + trem(900) + bx, 2, 1342 - lw), y0 + trem(900) - by, lw, lh); u.rolo.value = trem(.12); u.giro.value = v.mx * .2 + v.rola * .1; u.puxa.value = v.my * .8; v.sx_ = p => (p - x0) / lw * W; v.sy_ = p => (p - y0) / lh * H; v.hy = v.sy_(212) / H;
  const k = [W, H].join(); if (v.kv !== k + 1) { v.kv = k + 1; cam.aspect = A; cam.fov = A < 1 ? 96 : 76; cam.setViewOffset(W, H, 0, (.5 - v.hy) * H, W, H); }
}

/* ---------- espaço ---------- */
const ROCHA_V = 'varying vec3 vN,vQ,vW;void main(){vec4 q=vec4(position,1.);vec3 n=normal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;n=mat3(instanceMatrix)*n;\n#endif\nvQ=position;vN=n;q=modelMatrix*q;vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
function pedregulho(s, det) { // bola cortada por planos ao acaso
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, q = V(), C = Array.from({ length: 13 }, (_, i) => [V(H1(s, i) - .5, H1(s, i + 20) - .5, H1(s, i + 40) - .5).normalize(), .55 + H1(s, i + 60) * .35]);
  for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); for (const [n, d] of C) { const k = q.dot(n) - d; if (k > 0) q.addScaledVector(n, -k * .92); } q.multiplyScalar(1 + (fbm(q.x * 3 + s, q.y * 3 + q.z * 2.3) - .5) * .3); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g;
}
const N_AST = 120, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = V();
function espaco(U) {
  const c = new THREE.Scene(), W = { c }; c.background = new THREE.Color(0x010103);
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 24), new THREE.ShaderMaterial({ uniforms: { f: un(textura('ceu_nave')) }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D f;varying vec2 u;void main(){vec3 c=texture2D(f,u).rgb;gl_FragColor=vec4(c*.55,1.);}', side: 1, depthWrite: false })); ceu.rotation.y = 2.2; ceu.frustumCulled = false; ceu.renderOrder = -3; c.add(ceu); W.ceu = ceu;
  { const n = 2600, P = [], C = []; for (let i = 0; i < n; i++) { const y = H1(i, 1) * 2 - 1, a = H1(i, 2) * 6.283, r = Math.sqrt(1 - y * y), k = .25 + H1(i, 3) ** 6 * .9, h = H1(i, 4); P.push(Math.cos(a) * r * 2800, y * 2800, Math.sin(a) * r * 2800); C.push(k * (h < .3 ? 1 : .86), k * .93, k * (h < .3 ? .8 : 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false })); o.renderOrder = -2; o.frustumCulled = false; ceu.add(o); }
  const mu = v.mu; if (v.dest === 'nave') estacao(c, W); else if (mu.disco) planetaDisco(c, mu, W); else if (v.dest !== 'marte') planeta(c, mu); else {
  // Marte: a foto do disco sempre de frente, com a borda acesa e o lado da noite
  const d = textura('marte_disco'); d.generateMipmaps = true; d.minFilter = THREE.LinearMipmapLinearFilter; d.needsUpdate = true;
  const pl = new THREE.Mesh(new THREE.SphereGeometry(RM, 128, 80), new THREE.ShaderMaterial({ uniforms: { f: un(d), s: un(textura('solo_marte')), c: un(ALVO), R: un(RM), l: un(SOL_E) }, vertexShader: 'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform sampler2D f,s;uniform vec3 c,l;uniform float R;varying vec3 p;void main(){vec3 v=cameraPosition-c;float D=length(v);v/=D;vec3 x=normalize(cross(vec3(0.,1.,0.),v)),y=cross(v,x),n=(p-c)/R;vec2 q=vec2(dot(n,x),dot(n,y))/sqrt(1.-R*R/(D*D));float r=length(q);vec3 t=texture2D(f,.5+.4925*q*min(1.,.994/max(r,.001))).rgb;
float z=smoothstep(3.2,1.3,D/R);vec3 g=texture2D(s,n.xy*5.).rgb;t*=mix(1.,.55+g.r*.95,z*.55);float k=dot(n,l);t*=.05+1.0*smoothstep(-.18,.75,k);float b=pow(min(r,1.),9.);t=mix(t,vec3(.95,.62,.42)*smoothstep(-.3,.6,k),b*.55);gl_FragColor=vec4(t,1.);}` })); pl.position.copy(ALVO); pl.geometry.computeBoundingSphere(); c.add(pl); }
  const at = new THREE.Mesh(new THREE.PlaneGeometry(RM * 3, RM * 3), new THREE.ShaderMaterial({ uniforms: { k: un(1), s: un(new THREE.Vector2()), ar: un(new THREE.Color(...mu.ar)) }, vertexShader: 'varying vec2 u;void main(){u=uv*3.-1.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 ar;uniform float k;uniform vec2 s;varying vec2 u;void main(){float r=length(u)/k;float a=exp(-max(0.,r-1.)*26.)*smoothstep(.9,1.,r)*step(r,1.49);a*=.25+.75*smoothstep(-.7,.8,dot(u/max(r,.01),s));gl_FragColor=vec4(ar*a*.75,1.);}', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); at.position.copy(ALVO); at.visible = v.dest !== 'nave'; c.add(at); W.at = at;
  // campo de asteroides no caminho
  const mt = new THREE.ShaderMaterial({ uniforms: { f: un(textura('rocha_marte')), l: un(SOL_E), m: un(ALVO) }, vertexShader: ROCHA_V, fragmentShader: 'uniform sampler2D f;uniform vec3 l,m;varying vec3 vN,vQ,vW;void main(){vec3 n=normalize(vN),a=abs(normalize(vQ));vec2 u=a.x>a.y&&a.x>a.z?vQ.yz:a.y>a.z?vQ.xz:vQ.xy;vec3 t=texture2D(f,u*.42+.5).rgb;t=mix(vec3(dot(t,vec3(.33))),t,.35);vec3 c=t*(vec3(1.5,1.42,1.3)*max(0.,dot(n,l))+vec3(.30,.12,.05)*max(0.,dot(n,normalize(m-vW)))+.018);gl_FragColor=vec4(c,1.);}' });
  W.ast = []; W.im = [0, 1, 2].map(k => { const o = new THREE.InstancedMesh(pedregulho(k * 7.3 + 2, 3), mt, N_AST / 3); o.frustumCulled = false; c.add(o); return o; });
  for (let i = 0; i < N_AST; i++) { const k = i / N_AST, a = H1(i, 7) * 6.283, l = i % 3 ? 6 + H1(i, 8) * 46 : 50 + H1(i, 8) * 170; W.ast.push({ p: V(Math.cos(a) * l, Math.sin(a) * l * .7, -95 - k * 560 + H1(i, 9) * 20), v: V(H1(i, 10) - .5, H1(i, 11) - .5, H1(i, 12) - .5).multiplyScalar(2.4), r: 1.1 + H1(i, 13) ** 2 * (l > 50 ? 13 : 5.5), e: V(H1(i, 14) * 6, H1(i, 15) * 6, H1(i, 16) * 6), w: V(H1(i, 17) - .5, H1(i, 18) - .5, H1(i, 19) - .5).multiplyScalar(.7), s: V(1, .72 + H1(i, 20) * .3, .8 + H1(i, 21) * .5) }); }
  for (let i = 0; i < N_AST; i++) if (Math.floor(i / 3) % mu.pedras) { W.ast[i].r = 0; W.ast[i].p.set(0, 9000, 0); } // perto da Terra e da estação há menos pedras
  // poeira passando: dá a sensação de velocidade
  const NP = 170, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 6), 3)); W.po = Array.from({ length: NP }, () => V((Math.random() - .5) * 90, (Math.random() - .5) * 60, -Math.random() * 120)); W.li = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fb4c8, transparent: true, opacity: .32, fog: false, depthWrite: false })); W.li.frustumCulled = false; c.add(W.li); if (temNavio()) { W.nv = navioVoo(SOL_E, [1.45, 1.36, 1.24], [.07, .08, .11], [.09, .06, .05]); c.add(W.nv); } return W;
}
// planeta redondo de verdade: foto do dia de um lado, luzes da noite do outro
function planeta(c, mu) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(RM, 128, 80), new THREE.ShaderMaterial({ uniforms: { d: un(foto(mu.dia)), nt: un(foto(mu.noite)), l: un(SOL_E), t: v.U.t, b: un(new THREE.Vector3(...mu.brilho)), ar: un(new THREE.Color(...mu.ar)), pu: un(mu.pulsa || 0), ng: un(textura(mu.pulsa ? 'carne' : 'concreto')) }, vertexShader: 'varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform sampler2D d,nt,ng;uniform vec3 l,b,ar;uniform float t,pu;varying vec2 u;varying vec3 n,w;
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float k=dot(N,l),D=length(cameraPosition-w),pe=smoothstep(520.,120.,D);vec3 dia=texture2D(d,u).rgb,noi=texture2D(nt,u).rgb;float g=texture2D(ng,u*vec2(46.,23.)).g;dia*=mix(1.,.55+g,pe*.6);vec3 lu=max(noi-vec3(.03,.035,.06)*(1.-pu),0.)*b*(1.+pu*.35*sin(t*2.2));
vec3 c=dia*(vec3(.018,.02,.028)+1.25*smoothstep(-.1,.7,k))+lu*(1.-smoothstep(-.15,.2,k))*1.5+lu*pu*.35;float bo=pow(1.-max(0.,dot(N,V)),3.2);c=mix(c,ar*(.08+1.05*smoothstep(-.35,.6,k)),bo*.75);gl_FragColor=vec4(c,1.);}` }));
  const [lon, lat] = mu.gira; o.rotation.set(lat, -PI / 2 - lon, 0, 'XYZ'); o.position.copy(ALVO); c.add(o);
  if (!mu.pulsa) { const nu = new THREE.Mesh(new THREE.SphereGeometry(RM * 1.006, 96, 60), new THREE.ShaderMaterial({ uniforms: { l: un(SOL_E), t: v.U.t }, transparent: true, depthWrite: false, vertexShader: 'varying vec3 p,n;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 l;uniform float t;varying vec3 p,n;float h(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}float r(vec3 x){vec3 i=floor(x),f=fract(x);f*=f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){vec3 q=p*.022+vec3(t*.004,0.,0.);q+=vec3(r(q*1.7),r(q*1.7+9.),0.)*1.3;float a=r(q)*.5+r(q*2.3)*.27+r(q*5.1)*.15+r(q*11.)*.08;a=smoothstep(.5,.78,a);float k=smoothstep(-.12,.6,dot(normalize(n),l));gl_FragColor=vec4(vec3(.92,.95,1.)*(.03+k),a*(.25+.65*k));}' })); nu.position.copy(ALVO); c.add(nu); }
}
// planeta em foto (O Ventre): o disco fica sempre de frente, o sangue pulsa e o anel acompanha
function planetaDisco(c, mu, W) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(RM, 128, 80), new THREE.ShaderMaterial({ uniforms: { f: un(foto(mu.disco)), g: un(foto(mu.chao[1])), c: un(ALVO), R: un(RM), l: un(SOL_E), t: v.U.t }, vertexShader: 'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform sampler2D f,g;uniform vec3 c,l;uniform float R,t;varying vec3 p;void main(){vec3 v=cameraPosition-c;float D=length(v);v/=D;vec3 x=normalize(cross(vec3(0.,1.,0.),v)),y=cross(v,x),n=(p-c)/R;vec2 q=vec2(dot(n,x),dot(n,y))/sqrt(1.-R*R/(D*D));float r=length(q);vec3 a=texture2D(f,.5+.497*q*min(1.,.994/max(r,.001))).rgb;
float z=smoothstep(3.,1.3,D/R);a*=mix(1.,.6+texture2D(g,n.xy*3.).r*1.15,z*.7);float sg=smoothstep(.10,.30,a.r-a.g*1.25);a+=vec3(.55,.03,.02)*sg*(.25+.75*pow(.5+.5*sin(t*2.1-r*3.),3.));float k=dot(n,l);a*=.24+.72*smoothstep(-.5,.6,k);a=mix(a,vec3(.5,.34,.28)*smoothstep(-.4,.6,k),pow(min(r,1.),10.)*.4);gl_FragColor=vec4(a,1.);}` })); o.position.copy(ALVO); c.add(o);
  const L = RM * 1024 / 379, a = new THREE.Mesh(new THREE.PlaneGeometry(L, L), new THREE.MeshBasicMaterial({ map: foto(mu.anel), transparent: true, depthWrite: false, depthTest: false, fog: false })); a.position.copy(ALVO); a.renderOrder = 1; c.add(a); W.anel = a;
}
// a estação em foto. De longe é um painel; na chegada a câmera fica onde a foto foi tirada e a nave de verdade entra no hangar
const FOTO_E = { f: 2550, C: V(1.692, .033, -81.82).multiplyScalar(.8), X: V(.6211, .1529, -.7686), Y: V(0, .981, .1947).normalize(), N: V(.7837, -.1206, .6093).normalize(), boca: [[540, 291], [880, 223], [905, 263], [905, 427], [880, 452], [548, 550], [506, 512], [506, 335]] };
function estacao(c, W) {
  const t = foto('estacao.webp'), F = FOTO_E, longe = new THREE.Mesh(new THREE.PlaneGeometry(300, 300 * 756 / 1344), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false })); longe.position.copy(ALVO); c.add(longe); W.longeE = longe;
  const g = W.doca = new THREE.Group(), z = 420, fundo = new THREE.Mesh(new THREE.PlaneGeometry(1344 * z / F.f, 756 * z / F.f), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false })); fundo.position.z = -z; fundo.renderOrder = -1; g.add(fundo);
  const B = F.boca, dentro = B.map(([x, y], i) => { const [a, b] = B[(i + 1) % B.length]; return `step(0.,(${(a - x).toFixed(1)})*(q.y-${y.toFixed(1)})-(${(b - y).toFixed(1)})*(q.x-${x.toFixed(1)}))`; }).join('*');
  const frente_ = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({ uniforms: { f: un(t) }, vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D f;varying vec3 p;void main(){if(p.z>-8.)discard;vec2 q=vec2(672.+${F.f}.*p.x/-p.z,378.-${F.f}.*p.y/-p.z);if(q.x<440.||q.x>935.||q.y<190.||q.y>600.)discard;if(${dentro}>.5)discard;vec4 c=texture2D(f,vec2(q.x/1344.,1.-q.y/756.));if(c.a<.6)discard;gl_FragColor=vec4(c.rgb,1.);}` })); frente_.matrixAutoUpdate = false; frente_.matrix.makeBasis(F.X, F.Y, F.N).setPosition(F.C); g.add(frente_); g.visible = false; c.add(g);
  const m = textura('marte_disco'), o = new THREE.Mesh(new THREE.CircleGeometry(520, 80), new THREE.ShaderMaterial({ uniforms: { f: un(m) }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D f;varying vec2 u;void main(){vec2 q=(u-.5)*2.;float r=length(q);vec3 c=texture2D(f,.5+q*.4925*.995).rgb;gl_FragColor=vec4(c*(.12+.8*smoothstep(-.9,.7,-q.x*.6+q.y*.6))+vec3(1.,.55,.32)*pow(r,14.)*.25,smoothstep(1.,.992,r));}', transparent: true })); o.position.set(620, -330, -2300); o.renderOrder = -2; c.add(o); W.marte = o;
}
function atraca(N, cam, dt) {
  const W = v.E, F = FOTO_E, A = cam.aspect, vis = (A >= 1 ? Math.min(756, 1344 / A) : 820 / A) * .96, k = v.fase === 'fim' ? 1 : limita(v.tf / T_DOCA, 0, 1), s = 40 - 55 * (1 - (1 - k) ** 1.7), kv = 'doca' + A; W.doca.visible = true; W.longeE.visible = W.li.visible = false; for (const o of W.im) o.visible = false; W.marte.position.set(470, -232, -2300); W.marte.scale.setScalar(.21);
  if (v.kv !== kv) { v.kv = kv; cam.clearViewOffset(); cam.far = 6200; } cam.fov = 2 * Math.atan(vis * (1.03 - .03 * k) / 2 / F.f) * 180 / PI; cam.updateProjectionMatrix(); cam.position.set(0, 0, 0); cam.quaternion.set(0, 0, 0, 1); cam.updateMatrixWorld();
  const p = F.C.clone().addScaledVector(F.N, s).addScaledVector(F.Y, -3.1 + .9 * (1 - sv(k * 1.15)) + Math.sin(v.t * 1.3) * .06 * (1 - k)).addScaledVector(F.X, 1.4 * (1 - sv(k * 1.3))), x = F.N.clone().negate(), z = x.clone().cross(F.Y); N.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, F.Y, z)); N.position.copy(p);
  const de = sv((6 - s) / 14), U = N.children[0].material.uniforms; U.l.value = V(-.35, .82, .45).normalize(); U.c.value.setRGB(1.25 - .85 * de, 1.2 - .95 * de, 1.12 - 1. * de); U.a.value.setRGB(.13 + .3 * de, .14 + .17 * de, .17 + .05 * de); U.b.value.setRGB(.05 + .25 * de, .05 + .13 * de, .06 + .03 * de);
  for (const o of N.userData.fogo) { o.userData.s = o.userData.s || o.scale.x; o.scale.setScalar(o.userData.s * (.55 * (1 - sv(k * 1.2)) + .02) * (.9 + Math.random() * .2)); } for (const o of N.userData.jatos) o.visible = false; void dt;
}
function animaEspaco(W, dt, cam, vel) {
  W.ceu.position.copy(cam.position); const D = cam.position.distanceTo(ALVO), s = 1 / Math.sqrt(Math.max(.05, 1 - RM * RM / (D * D))); W.at.lookAt(cam.position); W.at.material.uniforms.k.value = s; const x = V(1, 0, 0).applyQuaternion(W.at.quaternion), y = V(0, 1, 0).applyQuaternion(W.at.quaternion); W.at.material.uniforms.s.value.set(x.dot(SOL_E), y.dot(SOL_E)).normalize(); W.at.scale.setScalar(Math.max(1, s * .8)); W.at.material.uniforms.k.value = s / W.at.scale.x;
  if (W.anel) { W.anel.lookAt(cam.position); W.anel.scale.setScalar(s); } if (W.longeE) W.longeE.lookAt(cam.position);
  W.ast.forEach((a, i) => { a.p.addScaledVector(a.v, dt); a.e.addScaledVector(a.w, dt); q4.setFromEuler(new THREE.Euler(a.e.x, a.e.y, a.e.z)); m4.compose(a.p, q4, e4.copy(a.s).multiplyScalar(a.r)); W.im[i % 3].setMatrixAt(i / 3 | 0, m4); }); for (const o of W.im) o.instanceMatrix.needsUpdate = true;
  const f = frente(v.yaw, v.pitch), P = W.li.geometry.attributes.position, L = limita(vel * .045, .15, 4); W.po.forEach((p, i) => { const d = p.clone().sub(cam.position), k = d.dot(f); if (k < -4 || d.lengthSq() > 19600) { const a = Math.random() * 6.283, l = 5 + Math.random() * 45, r = V(Math.cos(v.yaw), 0, Math.sin(v.yaw)), u = r.clone().cross(f); p.copy(cam.position).addScaledVector(f, 50 + Math.random() * 80).addScaledVector(r, Math.cos(a) * l).addScaledVector(u, Math.sin(a) * l * .7); } P.setXYZ(i * 2, p.x, p.y, p.z); P.setXYZ(i * 2 + 1, p.x + f.x * L, p.y + f.y * L, p.z + f.z * L); }); P.needsUpdate = true;
}

/* ---------- Marte visto do alto: o mapa de verdade no meio de um deserto enorme ---------- */
const CRAT = [[420, 620, 150, 34], [-560, 900, 210, 46], [-260, 420, 70, 16], [820, -260, 190, 40], [-900, -300, 260, 52], [160, 1500, 260, 50], [-420, -760, 170, 36], [560, -960, 240, 48], [980, 1240, 230, 44], [250, 330, 46, 11], [-1300, 1500, 300, 60]];
function altura(x, z) {
  const r = Math.hypot(x, z); if (r < 43) return -9; let h = (fbm(x * .0042 + 11, z * .0042 + 5) - .42) * 62 * sv((r - 230) / 500) + (fbm(x * .02, z * .02) - .5) * 7;
  const m = fbm(x * .0016 + 3, z * .0016 + 21); h += sv((m - .52) / .16) * (58 + fbm(x * .013, z * .013) * 46) * sv((r - 420) / 700); // mesas de topo plano
  for (const [a, b, R_, p] of CRAT) { const q = Math.hypot(x - a, z - b) / R_; if (q < 1.9) h += q < 1 ? -p * (1 - q ** 2.4) + p * .42 * q ** 4 : p * .42 * Math.exp(-((q - 1) * 4.2)); } h += r > 1900 ? (r - 1900) * .06 * fbm(x * .003, z * .003) * 2 : 0;
  return h * sv((r - 120) / 160) + (fbm(x * .05, z * .05) - .35) * 3.4 * sv((r - 46) / 20) - 6 * (1 - sv((r - 43) / 9));
}
const CEU = [.66, .52, .41], NEBLINA = 'vec3 nev(vec3 c,float d,float y){float k=1.-exp(-d*.00036*(1.+exp(-max(0.,y)*.014)));return mix(c,vec3(.66,.52,.41),k*k*(3.-2.*k)*.95);}';
function deserto(m) {
  const g = new THREE.Group(), N = 230, L = 3400, P = [], I = [], f = i => { const k = i / N * 2 - 1; return Math.sign(k) * (Math.abs(k) * .1 + Math.abs(k) ** 2.4 * .9) * L; };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = f(i), z = f(j); P.push(x, altura(x, z), z); } for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals();
  const t = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { a: un(textura('solo_marte')), b: un(textura('penhasco')), e: un(textura('areia')), l: un(SOL) }, vertexShader: 'varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D a,b,e;uniform vec3 l;varying vec3 p,n;${NEBLINA}
void main(){vec3 N=normalize(n);float d=length(cameraPosition-p);vec3 g1=texture2D(a,p.xz/7.3).rgb,g2=texture2D(a,p.zx/61.+.3).rgb,g3=texture2D(a,p.xz/530.+.7).rgb,s=texture2D(e,p.xz/23.).rgb;
vec3 c=mix(g1,g2,smoothstep(40.,260.,d));c=mix(c,g2*.6+g3*.45,smoothstep(300.,1100.,d));float ar=smoothstep(.36,.62,g3.r*.6+texture2D(a,p.zx/210.).g*.7);c=mix(c,s*vec3(.92,.56,.38),ar*.45);c*=vec3(1.04,.9,.8)*(.42+g3.r*1.05);
float ing=smoothstep(.86,.62,N.y);vec2 w=vec2(p.x+p.z,p.y)/46.;c=mix(c,texture2D(b,vec2(w.x,w.y*1.4)).rgb*.95,ing*.8);
float k=max(0.,dot(N,l));k=pow(k,1.35)*1.5;c*=vec3(.24,.20,.21)+vec3(1.12,.92,.72)*k*(.75+.5*g2.r);gl_FragColor=vec4(nev(c,d,p.y),1.);}` })); t.frustumCulled = false; g.add(t);
  const mt = new THREE.ShaderMaterial({ uniforms: { f: un(textura('rocha_marte')), l: un(SOL) }, vertexShader: ROCHA_V, fragmentShader: `uniform sampler2D f;uniform vec3 l;varying vec3 vN,vQ,vW;${NEBLINA}
void main(){vec3 n=normalize(vN),a=abs(normalize(vQ));vec2 u=a.x>a.y&&a.x>a.z?vQ.yz:a.y>a.z?vQ.xz:vQ.xy;vec3 c=texture2D(f,u*.5+.5).rgb*(vec3(.28,.25,.25)+vec3(1.15,.95,.78)*max(0.,dot(n,l)));gl_FragColor=vec4(nev(c,length(cameraPosition-vW),vW.y),1.);}` });
  for (let k = 0; k < 2; k++) { const n = 520, o = new THREE.InstancedMesh(pedregulho(k * 5 + 31, 2), mt, n); o.frustumCulled = false; for (let i = 0; i < n; i++) { const a = H1(i, k + 30) * 6.283, r = 215 + H1(i, k + 32) ** 1.6 * 1300, x = Math.cos(a) * r, z = Math.sin(a) * r, s = .7 + H1(i, k + 34) ** 4 * 11; m4.compose(V(x, altura(x, z) + s * .15, z), q4.setFromEuler(new THREE.Euler(0, H1(i, 36) * 6, 0)), V(s, s * .7, s * 1.1)); o.setMatrixAt(i, m4); } g.add(o); }
  return g;
}
// poeira do pouso e luzes no chão, em qualquer lugar
function fumos(W) {
  const c = W.c;  W.po = []; const F = textura('fumaca'); for (let i = 0; i < 34; i++) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: F, color: DESTINOS[v.dest].po, transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.7, fog: false })); o.renderOrder = 4; c.add(o); W.po.push({ o, t: i / 34 }); }
  // farol de pouso: anel e luzes no chão
  const L = new THREE.Group(); L.position.set(W.meio[0], W.y + .06, W.meio[1]); W.farol = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, o = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x60ffb0, fog: false })); o.position.set(Math.cos(a) * (Math.abs(Math.sin(W.rumo)) > .5 ? 8.6 : 5), .1, Math.sin(a) * (Math.abs(Math.sin(W.rumo)) > .5 ? 5 : 8.6)); L.add(o); W.farol.push(o); } c.add(L); W.L = L;
}
function descida() {
  if (v.dest !== 'marte') { const W = solo(v.dest, v.U, R, criaMapa); fumos(W); return W; }
  const c = new THREE.Scene(), m = criaMapa('marte', R, { pouso: 2 }), W = { c, m, meio: [-14.2, -3], cab: [-9.6, -3], rumo: PI / 2, y: 0, alt: altura, cam: [-4.3, 1.55, 5.4], ini: [330, 760, 2250], luz: [.78, .6, .46] }; c.background = new THREE.Color(...CEU); c.fog = new THREE.Fog(new THREE.Color(...CEU), 260, 2900); m.baixa = null;
  c.add(new THREE.AmbientLight(0xffffff, .62)); const s = new THREE.DirectionalLight(0xffffff, .55); s.position.set(.6, 1, .4); c.add(s); c.add(m.cena); if (m.areal) m.areal.visible = false; c.add(deserto(m)); if (m.ceuO) m.ceuO.scale.setScalar(19);
  fumos(W);  if (temNavio()) { W.nv = navioVoo(SOL, [1.12, .92, .72], [.62, .52, .45], [.42, .27, .19]); W.nv.visible = false; c.add(W.nv); } return W;
}
function soltaDescida(W) {
  const m = W.m; if (m) W.c.remove(m.cena); Luz.esquece(); W.c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); if (m) m.descarta();
}

/* ---------- fogo da entrada ---------- */
const plasma = U => { const o = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.ShaderMaterial({ uniforms: { t: U.t, k: U.fogo, d: U.lado }, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,k;uniform vec2 d;varying vec2 u;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float r(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}float b(vec2 p){return r(p)*.5+r(p*2.1+3.)*.28+r(p*4.4+7.)*.15+r(p*9.)*.07;}
void main(){vec2 p=(u-d*2.)/5.+vec2(0.,.62);float l=length(p),a=atan(p.y,p.x);vec2 q=vec2(a*2.6,log(l+.12)*2.1-t*2.7);float n=b(q*vec2(1.6,1.)+b(q*2.+t*.4)*.9),f=b(vec2(a*9.,log(l+.1)*1.6-t*6.));float e=smoothstep(.95-k*.95,1.35-k*.55,n+l*.42+f*.22);
float br=smoothstep(.93,1.,k);vec3 c=mix(vec3(.55,.06,.01),vec3(1.,.36,.07),e);c=mix(c,vec3(1.,.8,.46),pow(e*(n*.55+f*.7),3.4));c+=vec3(1.,.7,.4)*pow(f*smoothstep(.05,.6,l),6.)*k*1.6;c*=.72+.4*n;float al=clamp(e*k*1.25+k*.18,0.,1.);c=mix(c,vec3(1.,.88,.7),br*.86);al=max(al,br);gl_FragColor=vec4(c,al);}`, transparent: true, depthWrite: false })); o.position.z = -7; o.frustumCulled = false; o.renderOrder = 8; return o; };

/* ---------- voo ---------- */
// dest = para onde; origem = { mapa, cena } quando a nave decola do chão; segue = só assiste, quem pilota é outro
export function comeca({ dest, origem, segue, aoAndar, aoChegar }) {
  const U = { jan: un(new THREE.Color(.5, .5, .6)), aviso: un(0), t: un(0), fogo: un(0), lado: un(new THREE.Vector2()) }, cam = new THREE.PerspectiveCamera(68, 1, .12, 6200);
  v = { U, cam, fase: !temNavio() ? 'espaco' : origem && origem.mapa.navio ? 'decola' : 'saida', dest, mu: PLANETAS[DESTINOS[dest].p], D_: DESTINOS[dest], origem, segue, t: 0, tf: 0, pos: V(0, 0, 0), yaw: .5, pitch: -.2, ty: .5, tp: -.2, rola: 0, gas: .7, vel: 0, casco: 100, calor: 0, ocioso: 9, treme: 0, aviso: 0, sx: 0, sy: 0, aoAndar, aoChegar, tm: 0, bate: 0, dica: 11, msg: '', tMsg: 0, ultA: 0 };
  RM = dest === 'nave' ? 62 : 230; ENTRA = dest === 'nave' ? 200 : RM * 1.24; SOL_E = V(...v.mu.sol).normalize(); if (v.fase === 'decola') decolagem();
  if (temFoto()) { v.foto = cabineFoto(U); cam.add(v.foto); v.cab = new THREE.Group(); v.cab.userData.manche = new THREE.Group(); } else v.cab = cabine(U); cam.add(v.cab); v.pl = plasma(U); cam.add(v.pl); v.E = espaco(U); v.E.c.add(cam); document.body.classList.add('voando'); $('bC').textContent = 'TURBO'; H_(); Som.motor(.3, 0); if (v.fase === 'espaco') fala(FALA.espaco(), 4);
}
export function termina() { if (!v) return; const q = v; if (q.O) { q.O.cena.remove(q.O.nv, q.O.g); q.O.mapa.navio.visible = true; } v = null; Som.motor(null); document.body.classList.remove('voando', 'podeSoltar', 'cinema'); $('bC').textContent = 'CORRER'; if (q.D) soltaDescida(q.D); q.E.c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); cortina(0); }
export function cortina(k, seg = .5) { const c = $('vooF'); c.style.transition = `opacity ${seg}s`; c.style.opacity = k; }
const FALA = { espaco: () => v.dest === 'nave' ? 'COMANDO ASSUMIDO. SIGA PARA A ESTAÇÃO' : `${v.segue ? 'ROTA TRAÇADA' : 'COMANDO ASSUMIDO'}. SIGA PARA ${v.mu.nome}`, entrada: () => v.segue ? 'ENTRADA NA ATMOSFERA. SEGURE-SE' : 'ENTRADA NA ATMOSFERA. FIQUE NO CORREDOR', descida: () => `ESCUDO SOLTO. ${v.D_.alvo} À FRENTE`, pouso: () => 'RETROFOGUETES. POUSO AUTOMÁTICO' };
// a nave levanta do chão do mapa em que a partida está
function decolagem() {
  const { mapa: m, cena } = v.origem, E = m.embarque, c = m.amostra(E.x, 6, E.z), MT = m.id === 'marte', nv = navioVoo(MT ? SOL : V(.4, .8, .4).normalize(), MT ? [1.12, .92, .72] : [c.r * .6, c.g * .6, c.b * .6], MT ? [.62, .52, .45] : [c.r * 1.1 + .06, c.g * 1.1 + .06, c.b * 1.1 + .07], [.34, .22, .14]), g = new THREE.Group(), po = []; nv.position.set(E.x, E.y, E.z); nv.rotation.y = E.r; m.navio.visible = false; cena.add(nv, g);
  for (let i = 0; i < 26; i++) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura('fumaca'), color: DESTINOS[m.id].po, transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.7, fog: false })); o.renderOrder = 4; g.add(o); po.push({ o, t: i / 26, a: i * 2.4, l: 2 + i % 4 }); }
  const ru = PI / 2 - E.r; v.O = { cena, mapa: m, nv, g, po, E, cam: MT ? [-4.3, 1.55, 5.4] : vista(m.mundo, E.x, E.z, E.y, ru), rumo: ru }; for (const o of nv.userData.fogo) { o.userData.s = o.scale.x; o.scale.setScalar(.01); }
}
function quadroDecola(tela, dt, t, nivel) {
  const O = v.O, k = Math.max(0, v.tf - 1.1), J = sv(v.tf / .9), h = .55 * k * k * (1 + k * .42), av = Math.max(0, k - 1.5) ** 2 * 5.5, cam = v.cam, W = innerWidth / innerHeight, trem = q => (Math.random() - .5) * q, sh = .05 * J * Math.max(.2, 1 - h / 22); O.nv.position.set(O.E.x + Math.sin(O.rumo) * av + trem(sh * .5), O.E.y + h, O.E.z - Math.cos(O.rumo) * av); O.nv.rotation.set(0, O.E.r, Math.min(.3, av * .02), 'YXZ');
  for (const o of O.nv.userData.jatos) { o.visible = true; o.material.uniforms.k.value = J * (1 + Math.random() * .5); o.scale.y = 1 + Math.random() * .3; o.rotation.y = Math.atan2(cam.position.x - O.nv.position.x, cam.position.z - O.nv.position.z) - O.nv.rotation.y; } for (const o of O.nv.userData.fogo) o.scale.setScalar(o.userData.s * sv(k - 1) * 1.2 + .01);
  const s = J * sv((16 - h) / 12); for (const p of O.po) { p.t += dt * .55; if (p.t > 1) p.t -= 1; const l = p.l + 2 + p.t * 15; p.o.position.set(O.E.x + Math.cos(p.a) * l, O.E.y + .6 + p.t * 3, O.E.z + Math.sin(p.a) * l); p.o.scale.setScalar(4 + p.t * 10); p.o.material.opacity = s * .6 * Math.sin(p.t * PI); }
  cam.position.set(O.cam[0] + trem(sh), O.cam[1] + trem(sh), O.cam[2] + trem(sh)); if (v.kv !== 'dec' + W) { v.kv = 'dec' + W; cam.aspect = W; cam.fov = W < 1 ? 84 : 64; cam.clearViewOffset(); cam.updateProjectionMatrix(); } cam.up.set(0, 1, 0); cam.lookAt(O.nv.position.x, O.E.y + 2 + h * .8, O.nv.position.z); cam.updateMatrixWorld(); v.fora = 1; Som.motor(.25 + J * .7, .1 * J);
  O.mapa.olho = cam.position; Luz.quadro(tela, O.cena, cam, O.mapa, t, dt, { nivel: 0, pos: nivel, L: { x: O.E.x, y: 0, z: O.E.z, hp: 1, max: 1, vivo: false }, lig: false, outros: [], pessoas: [], jogo: false, som() {} });
}
const fala = (s, t = 3) => { v.msg = s; v.tMsg = t; };
function pancada(f) { v.casco = Math.max(5, v.casco - f); v.treme = Math.max(v.treme, .05 + f * .004); v.aviso = 1; S.pancada(null, true); Som.ruido(.5, 1.1, 300); if (cfg.vib && navigator.vibrate) navigator.vibrate(70); fala(v.casco < 35 ? 'CASCO CRÍTICO' : 'IMPACTO NO CASCO', 1.8); }
function passo(dt, ent, a, touch) {
  const mexe = Math.abs(ent.yaw) + Math.abs(ent.pitch) + Math.abs(a.x) + (touch ? Math.abs(a.y) : 0); v.ocioso = mexe > .002 ? 0 : v.ocioso + dt; v.gx = -ent.yaw * 16 + a.x; v.gy = ent.pitch * 16 + (touch ? a.y : 0);
  if (!touch) v.gas = limita(v.gas + a.y * dt * .7, .25, 1); else v.gas += (.8 - v.gas) * dt; const turbo = a.corre ? 1.7 : 1; v.turbo = a.corre; const dx = -ent.yaw * .75 + a.x * dt * .75, dy = ent.pitch * .75 + (touch ? a.y * dt * .6 : 0); ent.yaw = ent.pitch = 0;
  const F = v.fase; v.tf += dt; v.t += dt; const mira = (alvo, k) => { const d = alvo.clone().sub(v.pos), y = Math.atan2(d.x, -d.z), p = Math.asin(limita(d.y / d.length(), -1, 1)); v.ey = ang(y - v.yaw); v.ep = p - v.pitch; const f = k * (v.ocioso > .7 ? 1 : Math.abs(v.ey) > 1 ? 1.2 : .12) * dt; v.ty += limita(ang(y - v.ty), -.9, .9) * f; v.tp += limita(p - v.tp, -.7, .7) * f; };
  if (F === 'espaco' || F === 'descida') { v.ty += dx; v.tp = limita(v.tp + dy, -1.2, .9); v.yaw += (v.ty - v.yaw) * Math.min(1, dt * 2.6); v.pitch += (v.tp - v.pitch) * Math.min(1, dt * 2.6); }
  if (F === 'decola') { v.p = 0; v.vel = 0; if (v.tf > T_DEC) { v.fase = 'saida'; v.tf = 0; } }
  else if (F === 'saida') { v.vel = 4 + v.tf * v.tf * 1.3; v.pos.addScaledVector(frente(v.yaw, v.pitch), v.vel * dt); v.p = 0; v.dist = 4.3e6; if (v.tf > T_SAI) { v.fase = 'espaco'; v.tf = 0; fala(FALA.espaco(), 4); } }
  else if (F === 'espaco') {
    const D0 = v.pos.distanceTo(ALVO); mira(ALVO, .75); v.vel += (v.gas * 46 * turbo - v.vel) * Math.min(1, dt * 1.1); v.pos.addScaledVector(frente(v.yaw, v.pitch), v.vel * dt); const D = v.pos.distanceTo(ALVO); v.dist = (D - RM) * 5.6e3; v.p = .45 * limita(1 - (D - ENTRA) / (1000 - ENTRA), 0, 1); void D0;
    for (const s of v.E.ast) { const d = s.p.distanceTo(v.pos); if (d < s.r * .9 + 1.7) { const n = s.p.clone().sub(v.pos).normalize(); s.p.copy(v.pos).addScaledVector(n, s.r + 3); s.v.copy(n).multiplyScalar(v.vel * .9 + 6); s.w.multiplyScalar(5); v.vel *= .45; v.ty += (Math.random() - .5) * .35; v.tp += (Math.random() - .5) * .25; pancada(8 + Math.min(16, s.r * 2.2)); } }
    if (D < ENTRA) { v.tf = 0; v.vel0 = v.vel; if (v.dest === 'nave') { v.fase = 'doca'; v.p0 = v.pos.clone(); } else { v.fase = 'entrada'; fala(FALA.entrada(), 4); S.pavor('fundo'); } }
  } else if (F === 'doca') { const k = limita(v.tf / T_DOCA, 0, 1), h = ALVO, n = V(0, 0, 1), a = h.clone().addScaledVector(n, 95); v.pos.copy(v.p0).lerp(a, sv(k * 1.6)).lerp(h, sv((k - .35) / .65)); const y = Math.atan2(-n.x, n.z); v.yaw = v.ty = v.yaw + ang(y - v.yaw) * Math.min(1, dt * 1.6); v.pitch = v.tp = v.pitch * Math.exp(-dt * 2); v.vel = 20 * (1 - k); v.p = .5 + .5 * k; v.dist = v.pos.distanceTo(h) * 40; if (k >= 1) { v.fase = 'fim'; v.tf = 1.3; S.pancada(null, true); fala('ATRACADO', 5); }
  } else if (F === 'entrada') {
    const k = v.tf / T_ENTRA, forca = sv(v.tf / 1.6) * sv((T_ENTRA - v.tf) / 1.6); v.p = .45 + .15 * k; v.sx = limita(v.sx + dx * 1.7 + (Math.sin(v.t * 1.3) * .32 + Math.sin(v.t * 2.9 + 1) * .2) * forca * dt * 1.7, -1, 1); v.sy = limita(v.sy + dy * 1.7 + (Math.cos(v.t * 1.05) * .3 + Math.sin(v.t * 2.3) * .2) * forca * dt * 1.5, -1, 1);
    if (v.ocioso > .7) { v.sx *= Math.exp(-dt * 1.5); v.sy *= Math.exp(-dt * 1.5); } const e = Math.hypot(v.sx, v.sy); v.calor += ((e > .4 ? 1 : .35) * forca - v.calor) * Math.min(1, dt * 1.4); if (e > .4 && forca > .4) { v.casco = Math.max(5, v.casco - dt * 9 * (e - .2)); v.aviso = Math.max(v.aviso, .6); if (v.tMsg <= 0) fala('FORA DO CORREDOR', 1); }
    v.treme = Math.max(v.treme, (.014 + e * .022) * forca); v.vel = v.vel0 * (1 - k * .5); if (!v.D) { const d = ALVO.clone().sub(v.pos).normalize(); const y = Math.atan2(d.x, -d.z), p = Math.asin(d.y); v.ty = v.yaw += ang(y + v.sx * .25 - v.yaw) * Math.min(1, dt * 1.5); v.tp = v.pitch += (p + .22 + v.sy * .2 - v.pitch) * Math.min(1, dt * 1.5); if (v.pos.distanceTo(ALVO) > RM * 1.05) v.pos.addScaledVector(d, v.vel * .22 * dt); }
    if (!v.D && v.tf > FORTE) { v.D = descida(); v.D.c.add(v.cam); v.pos.set(...v.D.ini); v.yaw = v.ty = -.1; v.pitch = v.tp = -.34; } if (v.D) { v.pos.addScaledVector(frente(v.yaw, v.pitch), 95 * dt); v.yaw = v.ty = -.1 + v.sx * .2; v.pitch = v.tp = -.34 + v.sy * .15; }
    v.dist = 12e4 * (1 - k) + v.pos.y * k; if (v.tf > T_ENTRA) { v.fase = 'descida'; v.tf = 0; v.vel = 110; v.sx = v.sy = 0; fala(FALA.descida(), 4); S.onda(); }
  } else if (F === 'descida') {
    const [CX, CZ] = v.D.cab, A = V(CX, 34, CZ), dh = Math.hypot(v.pos.x - A.x, v.pos.z - A.z), solo = Math.max(0, v.D.alt(v.pos.x, v.pos.z)); mira(A, .95); const q = limita(dh * .23, 36, 160) * (.55 + v.gas * .6) * (a.corre ? 1.35 : 1); v.vel += (q - v.vel) * Math.min(1, dt * .9); v.pos.addScaledVector(frente(v.yaw, v.pitch), v.vel * dt); const alt = v.pos.y - solo; v.dist = alt; v.dh = dh; v.p = Math.max(v.p, .6 + .3 * limita(1 - (dh - 60) / 2200, 0, 1));
    if (alt < 9) { v.pos.y = solo + 9; if (v.bate <= 0) { v.bate = 1.4; pancada(9); } v.tp = Math.max(v.tp, .3); } else if (alt < 45 && dh > 260 && v.tMsg <= 0) { fala('SUBA! SUBA!', .7); v.aviso = Math.max(v.aviso, .8); } v.pos.y = Math.min(v.pos.y, 1100); v.treme = Math.max(v.treme, .0035 + (v.turbo ? .004 : 0));
    if (dh < 85 && v.pos.y < 190 || v.tf > 75) { v.fase = 'pouso'; v.tf = 0; v.p0 = v.pos.clone(); v.y0 = v.yaw; v.pi0 = v.pitch; v.sx = v.sy = 0; fala(FALA.pouso(), 4); Som.ruido(1.4, 1, 500); }
  } else if (F === 'pouso') {
    const k = limita(v.tf / T_POUSO, 0, 1), h = sv(k * 1.5), y = 1 - (1 - k) ** 2.2, w = 1 - sv((k - .55) / .35); v.sx = limita(v.sx + dx * 6, -4, 4) * Math.exp(-dt * .5); v.sy = limita(v.sy + dy * 6, -4, 4) * Math.exp(-dt * .5); const c = Math.cos(v.yaw), s = Math.sin(v.yaw), ox = v.sx * w, oz = v.sy * w; const [CX, CZ] = v.D.cab; v.pos.set(v.p0.x + (CX - v.p0.x) * h + c * ox + s * oz, v.p0.y + (CAB[1] + SOBE + v.D.y - v.p0.y) * y, v.p0.z + (CZ - v.p0.z) * h + s * ox - c * oz);
    v.yaw = v.y0 + ang(v.D.rumo - v.y0) * sv(k * 1.2); v.pitch = v.pi0 * (1 - sv(k * 3)) - .62 * sv(k * 3) * (1 - sv((k - .62) / .3)); v.ty = v.yaw; v.tp = v.pitch; v.vel = v.p0.y * 2.2 / T_POUSO * (1 - k) ** 1.2; v.dist = Math.max(0, v.pos.y - CAB[1] - SOBE); v.p = .9 + .1 * k; v.treme = Math.max(v.treme, .005 + k * .009);
    if (k >= 1) { v.fase = 'fim'; v.tf = 0; v.treme = .16; S.pancada(null, true); S.explode(V(9, 0, 9)); Som.ruido(.9, 1, 240); fala('POUSO CONFIRMADO', 9); Som.motor(.04, 0); if (cfg.vib && navigator.vibrate) navigator.vibrate([120, 40, 60]); }
  } else { v.vel = 0; v.dist = 0; v.p = 1; if (v.tf > 2 && !v.foi) { v.foi = 1; cortina(1, .7); } if (v.tf > 2.8 && v.foi === 1) { v.foi = 2; v.aoAndar(1); v.aoChegar(); } }
}
// quem assiste: recebe do piloto onde a nave está e só alisa entre um aviso e outro
const PARADO = { x: 0, y: 0 };
export const retrato = () => v && [FASES.indexOf(v.fase), v.tf, v.pos.x, v.pos.y, v.pos.z, v.yaw, v.pitch, v.ty, v.tp, v.sx, v.sy, v.gas, v.vel, v.casco, v.calor, v.dist || 0, v.turbo ? 1 : 0, v.mx || 0, v.my || 0, v.t].map(n => Math.round(n * 1000) / 1000);
export function recebe(e) { if (v && v.segue && e && e.length > 19 && !(v.e && e[19] <= v.e[19])) { v.e = e; v.eq = performance.now(); } }
function assiste(dt) {
  const e = v.e; if (!e) { if (v.fase === 'decola' || v.fase === 'saida') passo(dt, { yaw: 0, pitch: 0 }, PARADO, false); return; } const id = Math.min(.5, (performance.now() - v.eq) / 1000), f = FASES[e[0]] || 'espaco'; v.t += dt; v.tf += dt; let pula = false;
  if (f !== v.fase) { v.fase = f; v.tf = e[1] + id; pula = f !== 'doca'; if (FALA[f]) fala(FALA[f](), 4); if (f === 'entrada') S.pavor('fundo'); if (f === 'descida') S.onda(); if (f === 'pouso') Som.ruido(1.4, 1, 500); if (f === 'fim') { v.treme = .16; S.pancada(null, true); fala('POUSO CONFIRMADO', 9); } }
  if (!v.D && v.dest !== 'nave' && (f === 'descida' || f === 'pouso' || f === 'fim' || f === 'entrada' && e[1] > FORTE)) { v.D = descida(); v.D.c.add(v.cam); pula = true; } if (f === 'entrada' && !v.D) v.tf = Math.min(v.tf, FORTE + .05);
  const k = pula ? 1 : Math.min(1, dt * 7), q = frente(e[5], e[6]).multiplyScalar(e[12] * id), A = v.pos; v.tf += limita(e[1] + id - v.tf, -.5, .5) * k; A.x += (e[2] + q.x - A.x) * k; A.y += (e[3] + q.y - A.y) * k; A.z += (e[4] + q.z - A.z) * k; v.yaw += ang(e[5] - v.yaw) * k; v.pitch += (e[6] - v.pitch) * k; v.ty = v.yaw + (e[7] - e[5]); v.tp = v.pitch + (e[8] - e[6]); v.sx += (e[9] - v.sx) * k; v.sy += (e[10] - v.sy) * k; v.gas = e[11]; v.vel += (e[12] - v.vel) * k; if (e[13] < v.casco - 5) { v.treme = .1; v.aviso = 1; S.pancada(null, true); Som.ruido(.5, 1.1, 300); fala('IMPACTO NO CASCO', 1.8); } v.casco = e[13]; v.calor = e[14]; v.dist = e[15]; v.turbo = !!e[16]; v.gx = e[17]; v.gy = e[18];
  const [gx, gz] = v.D ? v.D.cab : [0, 0]; v.dh = Math.hypot(A.x - gx, A.z - gz); if (f === 'entrada') v.treme = Math.max(v.treme, .02); if (f === 'pouso') v.treme = Math.max(v.treme, .006); if (f === 'fim' && v.tf > 2 && !v.foi) { v.foi = 1; cortina(1, .7); }
}
export function quadro(tela, dt, t, { ent, a, touch, nivel }) {
  if (v.segue) { ent.yaw = ent.pitch = 0; assiste(dt); } else passo(dt, ent, a, touch); if (!v) return; if (v.fase === 'decola') { v.U.t.value = v.t; document.body.classList.add('cinema'); quadroDecola(tela, dt, t, nivel); painel(touch); avisa(dt); return; }
  if (v.O && v.O.nv.parent) v.O.cena.remove(v.O.nv, v.O.g); const U = v.U, cam = v.cam, D = !!v.D, F = v.fase; U.t.value = v.t; v.tMsg -= dt; v.bate -= dt; v.dica -= dt; v.aviso *= Math.exp(-dt * .9);
  const fogo = F === 'entrada' ? v.D ? sv((T_ENTRA + .6 - v.tf) / 2.9) : sv(v.tf / FORTE) : F === 'descida' ? .18 * sv(1 - v.tf / 1.2) : 0; U.fogo.value = fogo; U.lado.value.set(-v.sx, -v.sy); v.pl.visible = fogo > .01;
  const al = v.aviso > .08 || v.casco < 35 ? (.5 + .5 * Math.sin(v.t * 9)) * Math.max(v.aviso, .5) : 0; U.aviso.value = al; if (al > .1 && (v.ultA -= dt) <= 0) { v.ultA = .7; Som.tom(620, .22, .1, 'square', null, 540); }
  // a luz de fora muda a cor da cabine: azulada no espaço, laranja no fogo, areia em Marte
  const J = U.jan.value, perto = D ? 0 : sv(1 - (v.pos.distanceTo(ALVO) - RM) / 600), alvo = D ? v.D.luz : [.16 + perto * .62 * v.mu.ar[0], .18 + perto * .56 * v.mu.ar[1], .24 + perto * .4 * v.mu.ar[2] * (v.dest === 'marte' ? .3 : 1)], tr = .8 + .4 * H1(Math.floor(v.t * 24), 3); J.setRGB(alvo[0] * (1 - fogo) + 2.3 * fogo * tr, alvo[1] * (1 - fogo) + 1.05 * fogo * tr, alvo[2] * (1 - fogo) + .32 * fogo * tr);
  const W = innerWidth / innerHeight; if (!v.foto && Math.abs(cam.aspect - W) > .001) { cam.aspect = W; cam.fov = W < 1 ? 84 : 68; cam.updateProjectionMatrix(); }
  v.rola += (limita((v.ty - v.yaw) * 1.3, -.6, .6) * (F === 'pouso' ? 0 : 1) + (F === 'entrada' ? v.sx * .3 : 0) - v.rola) * Math.min(1, dt * 3); const r = v.treme; v.treme *= Math.exp(-dt * 5); const trem = k => (Math.random() - .5) * r * k;
  cam.position.copy(v.pos); cam.position.x += trem(.6); cam.position.y += trem(.6); const f = frente(v.yaw, v.pitch); cam.up.set(0, 1, 0); cam.lookAt(cam.position.clone().add(f)); cam.rotateZ(-v.rola + trem(.35)); cam.rotateX(trem(.3)); v.cab.position.set(trem(.5) - v.rola * .03, trem(.5) + (F === 'fim' ? -.02 * Math.exp(-v.tf * 5) : 0), 0);
  const M = v.cab.userData.manche; v.mx = (v.mx || 0) + (limita(v.gx || 0, -1, 1) - (v.mx || 0)) * Math.min(1, dt * 7); v.my = (v.my || 0) + (limita(v.gy || 0, -1, 1) - (v.my || 0)) * Math.min(1, dt * 7);
  const fora = v.fora = F === 'saida' || F === 'doca' && temNavio() || F === 'fim' && v.dest === 'nave' || !!(D && v.D.nv) && (F === 'pouso' && v.tf > T_POUSO * .5 || F === 'fim'); v.cab.visible = !fora; if (v.foto) { v.foto.visible = !fora; if (fora) { const k = innerWidth + ',' + innerHeight; if (v.kv !== k) { v.kv = k; cam.aspect = W; cam.fov = W < 1 ? 84 : 60; cam.clearViewOffset(); cam.updateProjectionMatrix(); } } else enquadra(cam, trem); } document.body.classList.toggle('cinema', fora); { const N = D ? v.D.nv : v.E.nv; if (N) { N.visible = fora; if (fora) deFora(N, cam, F, dt, t, trem); } }
  M.rotation.z = -v.mx * .75; M.rotation.x = v.my * .22; M.position.z = -.72 + v.my * .03;
  Som.motor(F === 'fim' ? .03 : .22 + v.gas * .3 + (v.turbo ? .3 : 0) + (F === 'pouso' ? .45 : 0), F === 'entrada' ? fogo : D && F !== 'fim' ? .22 : 0);
  if (D) {
    const w = v.D; w.farol.forEach((o, i) => { const k = (t * 1.6 + i / 12) % 1; o.scale.setScalar((1 + k) * limita(cam.position.distanceTo(w.L.position) / 45, 1, 12)); o.material.color.setRGB(.3 + k * .3, 1, .6 + k * .2); });
    const s = F === 'pouso' ? sv((26 + w.y - v.pos.y) / 20) : F === 'fim' ? Math.exp(-v.tf * .5) : 0; w.po.forEach((p, i) => { p.t += dt * (.34 + i % 4 * .06); if (p.t > 1) { p.t -= 1; p.a = Math.random() * 6.283; p.l = 2 + Math.random() * 3; } const l = (p.l || 3) + p.t * 19; p.o.position.set(w.meio[0] + Math.cos(p.a || i) * (l + 3), w.y + .6 + p.t * 3.4, w.meio[1] + Math.sin(p.a || i) * l); p.o.scale.setScalar(4 + p.t * 12); p.o.material.opacity = s * .75 * Math.sin(Math.min(1, p.t * 1.05) * PI) ** .8; p.o.material.rotation += dt * .15; });
    if (!w.m) { cam.updateMatrixWorld(); desenha(tela, w.c, cam, FALSO, t, dt, { nivel, jogo: false, L: { hp: 1, max: 1 } }); } else {
    { const m = w.m; m.emJogo = false; m.olho = cam.position; m.nivel = nivel; m.gente = () => []; for (const f of m.anima) f(dt, t); }
    Luz.quadro(tela, w.c, cam, w.m, t, dt, { nivel: 0, pos: nivel, L: { x: w.meio[0], y: 0, z: w.meio[1], hp: 1, max: 1, vivo: false }, lig: false, outros: [], pessoas: [], jogo: false, som() {} }); }
  } else { animaEspaco(v.E, dt, cam, v.vel); cam.updateMatrixWorld(); desenha(tela, v.E.c, cam, FALSO, t, dt, { nivel, jogo: false, L: { hp: 1, max: 1 } }); }
  document.body.classList.toggle('podeSoltar', !presa()); painel(touch); avisa(dt);
}
function avisa(dt) { if (!v.segue && (v.tm -= dt) <= 0) { v.tm = .12; v.aoAndar(v.p, retrato()); } }
const FALSO = { id: 'voo', amostra: () => new THREE.Color(.75, .75, .75) };

// câmera de fora: a nave partindo para Marte e, no fim, tocando o chão
function deFora(N, cam, F, dt, t, trem) {
  if (!v.D && F !== 'saida') { atraca(N, cam, dt); return; }
  const f = frente(v.yaw, F === 'saida' ? v.pitch : 0), c = v.pos.clone().addScaledVector(f, -CAB[0]); c.y -= CAB[1]; N.position.copy(c); N.rotation.set(0, Math.atan2(-f.z, f.x), F === 'saida' ? v.pitch : 0, 'YXZ'); const pt = cam.aspect < 1 ? 1.55 : 1, gas = F === 'saida' ? .6 + v.tf * .22 : F === 'fim' ? Math.exp(-v.tf * 3) * .5 : .45;
  for (const o of N.userData.fogo) { o.userData.s = o.userData.s || o.scale.x; o.scale.setScalar(o.userData.s * gas * (.9 + Math.random() * .2)); } const J = F === 'pouso' ? 1 : F === 'fim' ? Math.max(0, 1 - v.tf * 3) : 0; for (const o of N.userData.jatos) { o.visible = J > .01; o.material.uniforms.k.value = J * (.8 + Math.random() * .4); o.scale.y = .8 + Math.random() * .25; o.rotation.y = Math.atan2(cam.position.x - c.x, cam.position.z - c.z) - N.rotation.y; }
  const q = c.clone(); q.y += 2; if (F === 'saida') { if (!v.cf) { const m = ALVO.clone().sub(c).normalize(), l = V(-f.z, 0, f.x); v.cf = c.clone().addScaledVector(l, 9.4 * pt).addScaledVector(m, -7 * pt).add(V(0, 2.2, 0)); v.cm = m; } v.cd = (v.cd || 0) + v.vel * .8 * dt; cam.position.copy(v.cf).addScaledVector(f, v.cd).addScaledVector(v.cm, v.tf * .9); q.addScaledVector(v.cm, 4); }
  else { const D = v.D, m = pt > 1 ? .2 : 0; cam.position.set(D.cam[0] + (D.cam[0] - D.meio[0]) * m, D.cam[1], D.cam[2] + (D.cam[2] - D.meio[1]) * m); q.set(D.meio[0] + Math.sin(D.rumo) * 1.6, D.y + Math.max(1.9, 1.9 + (c.y - D.y) * .62), D.meio[1] - Math.cos(D.rumo) * 1.6); cam.position.x += trem(.7); cam.position.y += trem(.7); }
  cam.up.set(0, 1, 0); cam.lookAt(q); cam.updateMatrixWorld();
}

/* ---------- mostrador no vidro ---------- */
let tela2 = null, cx = null; function H_() { tela2 = $('vooH'); cx = tela2.getContext('2d'); }
const num = m => m >= 1e6 ? (m / 1e6).toFixed(2).replace('.', ',') + ' mil km' : m >= 1e3 ? Math.round(m / 1e3) + ' km' : Math.round(m) + ' m';
function painel(touch) {
  const k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; if (tela2.width !== Math.round(W * k) || tela2.height !== Math.round(H * k)) { tela2.width = Math.round(W * k); tela2.height = Math.round(H * k); } const g = cx; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); if (v.fora) { const b = Math.round(H * .09); g.fillStyle = '#000'; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); return; } // de fora, faixas de cinema
  const C = '#a8f5e2', A = '#ffb347', R_ = '#ff5a3c', X = W / 2, Y = H * (v.foto ? v.hy : .46), Q = v.foto ? v.sy_(374) / H - v.sy_(52) / H : .75, e = limita(H / 560, .88, 1.35), txt = (s, x, y, t = 20, c = C, al = 'left') => { g.font = `${Math.round(t * e)}px VT, monospace`; g.textAlign = al; g.fillStyle = c; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(s, x, y); g.shadowBlur = 0; }; g.lineWidth = 1.5 * e; g.globalAlpha = .92;
  const F = v.fase, L = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }; g.strokeStyle = C;
  // mira fixa da nave
  if (F !== 'fim' && F !== 'pouso') { const s = 9 * e; L(X - s * 3, Y, X - s, Y, X, Y + s * .8, X + s, Y, X + s * 3, Y); }
  const proj = p => { const q = p.clone().project(v.cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, tras: q.z > 1 }; };
  if (F === 'espaco') { const p = proj(ALVO), d = v.pos.distanceTo(ALVO), r = Math.asin(RM / d) / (v.cam.fov * PI / 180) * H * 1.04; alvoHUD(p, r, v.mu.nome, C, X, Y, W, H, e, L, txt, g);
    for (const s of v.E.ast) { const q = s.p.clone().sub(v.pos), l = q.length(); if (l > 75 || l < 4) continue; const f = q.dot(frente(v.yaw, v.pitch)); if (f < 0) continue; const lat = Math.sqrt(Math.max(0, l * l - f * f)); if (lat > s.r + 5) continue; const o = proj(s.p), z = limita(s.r / l * H * .9, 14, H * .3); g.strokeStyle = R_; L(o.x - z, o.y - z * .6, o.x - z, o.y - z, o.x - z * .6, o.y - z); L(o.x + z, o.y + z * .6, o.x + z, o.y + z, o.x + z * .6, o.y + z); txt('DESVIE', o.x, o.y - z - 6, 17, R_, 'center'); } }
  else if (F === 'entrada') { const r = H * .23 * Q, x = X - v.sx * H * .56 * Q, y = Y + v.sy * H * .5 * Q, fora = Math.hypot(v.sx, v.sy) > .4; g.strokeStyle = fora ? R_ : A; for (let i = 0; i < 4; i++) { const q = r * (1 - i * .2), dx = (X - x) * i * .12, dy = (Y - y) * i * .12; g.globalAlpha = .95 - i * .2; g.beginPath(); for (let j = 0; j <= 6; j++) { const a = j / 6 * 2 * PI + PI / 6; g.lineTo(x + dx + Math.cos(a) * q, y + dy + Math.sin(a) * q); } g.stroke(); } g.globalAlpha = .92; txt('CORREDOR', x, y - r - 8 * e, 18, fora ? R_ : A, 'center'); }
  else if (F === 'descida') { alvoHUD(proj(V(v.D.cab[0], v.D.y + 4, v.D.cab[1])), 16 * e, v.D_.alvo + ' ' + num(v.dh || 0), C, X, Y, W, H, e, L, txt, g); }
  // números: à esquerda velocidade e potência, à direita distância e casco
  const m = v.foto ? Math.max(v.sx_(238), 22) : Math.max(W * .1, 24), y = v.foto ? v.sy_(W < H ? -112 : 96) : W < H ? H * .105 : H * .3, barra = (x, yy, q, c, dir) => { const l = 104 * e; g.strokeStyle = c; g.globalAlpha = .55; g.strokeRect(dir ? x - l : x, yy, l, 7 * e); g.globalAlpha = .92; g.fillStyle = c; const z = (l - 4) * limita(q, 0, 1); g.fillRect(dir ? x - 2 - z : x + 2, yy + 2, z, 7 * e - 4); };
  g.fillStyle = '#04100ec0'; g.globalAlpha = .62; const bx = 124 * e, by = (F === 'entrada' ? 118 : 82) * e; g.fillRect(m - 10 * e, y - 18 * e, bx, 90 * e); g.fillRect(W - m - bx + 10 * e, y - 18 * e, bx, by + 8 * e); g.globalAlpha = .95;
  txt('VELOCIDADE', m, y, 15, C); txt(F === 'espaco' ? (v.vel * .31).toFixed(1).replace('.', ',') + ' km/s' : F === 'entrada' ? (5.6 - v.tf * .55).toFixed(1).replace('.', ',') + ' km/s' : Math.round(v.vel * 3.6) + ' km/h', m, y + 24 * e, 27); txt(v.turbo ? 'TURBO' : 'POTÊNCIA', m, y + 50 * e, 15, v.turbo ? A : C); barra(m, y + 56 * e, v.turbo ? 1 : v.gas, v.turbo ? A : C);
  const cc = v.casco < 35 ? R_ : v.casco < 65 ? A : C; txt(F === 'espaco' ? 'DISTÂNCIA' : 'ALTITUDE', W - m, y, 15, C, 'right'); txt(num(Math.max(0, v.dist || 0)), W - m, y + 24 * e, 27, C, 'right'); txt('CASCO ' + Math.round(v.casco) + '%', W - m, y + 50 * e, 15, cc, 'right'); barra(W - m, y + 56 * e, v.casco / 100, cc, 1);
  if (F === 'entrada') { txt('CALOR', W - m, y + 86 * e, 15, v.calor > .6 ? R_ : A, 'right'); barra(W - m, y + 92 * e, v.calor, v.calor > .6 ? R_ : A, 1); }
  if (v.tMsg > 0) txt(v.msg, X, v.foto ? v.sy_(W < H ? 88 : 82) : H * (W < H ? .235 : .125), W < H ? 19 : 25, /IMPACTO|CRÍTICO|FORA|SUBA/.test(v.msg) ? R_ : C, 'center'); else if (v.dica > 0 && F === 'espaco') { const D = v.segue ? ['Você está a bordo', 'Aproveite a vista'] : touch ? ['Analógico ou arraste: virar a nave   ·   botão TURBO: acelera', 'Solte tudo e o piloto automático segue a rota'] : ['Mouse ou A e D: virar   ·   W e S: potência   ·   Shift: turbo', 'Solte tudo e o piloto automático segue a rota']; D.forEach((s, i) => txt(s, X, (v.foto ? v.sy_(W < H ? 82 : 74) : H * (W < H ? .22 : .085)) + i * 22 * e, W < H ? 14 : 19, '#e8fff8', 'center')); }
}
function alvoHUD(p, r, nome, C, X, Y, W, H, e, L, txt, g) {
  const mx = v.foto ? Math.min(W * .4, v.sx_(1090) - X) : W * .4, my = v.foto ? (v.sy_(350) - v.sy_(74)) / 2 : H * .3, fora = p.tras || Math.abs(p.x - X) > mx || Math.abs(p.y - Y) > my; g.strokeStyle = C; if (!fora) { r = Math.min(r, v.foto ? my * .86 : H * .24); const s = r * .32; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L(p.x + a * r, p.y + b * (r - s), p.x + a * r, p.y + b * r, p.x + a * (r - s), p.y + b * r); { const alto = p.y - r - 8 * e, cobre = v.foto && alto < v.sy_(112); txt(nome, p.x, cobre ? p.y + r + 20 * e : alto, 20, C, 'center'); } return; }
  let dx = p.x - X, dy = p.y - Y; if (p.tras) { dx = v.ey > 0 ? 1 : -1; dy = 0; } const q = Math.min(mx / Math.max(1e-3, Math.abs(dx)), my / Math.max(1e-3, Math.abs(dy))), x = X + dx * q, y = Y + dy * q, a = Math.atan2(dy, dx), s = 13 * e; L(x + Math.cos(a + 2.5) * s, y + Math.sin(a + 2.5) * s, x + Math.cos(a) * s, y + Math.sin(a) * s, x + Math.cos(a - 2.5) * s, y + Math.sin(a - 2.5) * s); txt(nome, x, y - 18 * e, 18, C, 'center');
}
export const dados = () => v;
