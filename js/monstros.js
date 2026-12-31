// Os monstros vistos na tela: corpo 3D feito das fotos, com esqueleto, animado por código. Quem decide o que eles fazem é a horda.js.
import { baixa, teima } from './baixa.js'; import { projeta } from './luz.js';
import { V, limita, MONSTROS } from './config.js';
import { R } from './recursos.js'; import { posaCria, caiCria } from './cria.js';
const NOMES = ['zumbi', 'golem', 'exp', 'cria'], base = {}, OSSOS = 13;
export async function carregaMonstros() {
  const foto = teima, p = 'assets/monstros/'; R.monstros = {};
  await Promise.all([...NOMES, 'mae'].map(async n => { try { const [d, f, l] = await Promise.all([baixa(p + n + '.json').then(r => r.json()), foto(p + n + '.webp'), n === 'golem' || n === 'exp' || n === 'mae' ? foto(p + n + '_luz.webp') : null]); if (f) R.monstros[n] = { d, f, l }; } catch (e) {} }));
}
export const temMonstros = () => NOMES.every(n => R.monstros && R.monstros[n]);
function prepara(n) {
  const { d, f, l } = R.monstros[n], g = new THREE.BufferGeometry(), tx = i => { if (!i) return null; const t = new THREE.Texture(i); t.anisotropy = 4; t.needsUpdate = true; return t; }; for (const [k, a, q] of [['position', d.p, 3], ['normal', d.n, 3], ['uv', d.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(d.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(d.sw, 4)); g.setIndex(d.i); return base[n] = { g, m: tx(f), l: tx(l), j: d.j, alt: d.alt };
}
const mola = (a, b, k) => a + (b - a) * Math.min(1, k), gB = new THREE.PlaneGeometry(1, 1);
// pele molhada da Cria: escurece os vãos e devolve o brilho das lanternas e das luzes do mapa
function molhado(mat, mae) { // mae = corpo gigante: ganha poros e rugas para não parecer foto esticada
  const P = THREE.MeshLambertMaterial.prototype; mat.onBeforeCompile = function (s) {
    P.onBeforeCompile.call(this, s); s.fragmentShader = s.fragmentShader.replace('float mol=0.,poca=0.;', `{float lu=dot(diffuseColor.rgb,vec3(.33));c*=mix(vec3(.5,.42,.4),vec3(.82,.86,.82),smoothstep(.12,.5,lu));alb*=mix(vec3(.46,.39,.38),vec3(.7,.74,.7),smoothstep(.06,.4,lu));float h=lu;${mae ? 'float dt_=rui(vPb.xy*42.+vPb.z*29.)*.5+rui(vPb.zy*105.+vPb.x*61.)*.5,dk=mix(.55,1.38,smoothstep(.22,.8,dt_));c*=dk;alb*=dk;h+=dt_*.5;' : ''}vec3 p1=dFdx(vW),p2=dFdy(vW),r1=cross(p2,Nw),r2=cross(Nw,p1);float de=dot(p1,r1);vec3 Ns=normalize(abs(de)*Nw-sign(de)*(dFdx(h)*r1+dFdy(h)*r2)*.02);
for(int i=0;i<4;i++){if(uLi[i]<=0.)continue;vec3 L=uLp[i]-vW;float k=cone(i,vW);if(k<.004)continue;c+=vec3(1.,.95,.88)*k*pow(max(0.,dot(Ns,normalize(normalize(L)+Vv))),46.)*.5;}
for(int i=0;i<5;i++){vec3 L=uAp[i]-vW;float r=length(L);if(r>10.)continue;c+=uAc[i]*(pow(max(0.,dot(Ns,normalize(L/r+Vv))),18.)*.8+pow(1.-max(0.,dot(Nw,Vv)),3.)*.35*max(0.,dot(Nw,L/r)))*(1.-r/10.);}}float mol=0.,poca=0.;`);
  }; mat.customProgramCacheKey = function () { return P.customProgramCacheKey.call(this) + (mae ? 'CM' : 'C'); };
}
export class Monstro {
  constructor(tipo) {
    const T = this.T = MONSTROS[tipo], cp = T.corpo && R.monstros[T.corpo] ? T.corpo : T.modelo, b = base[cp] || prepara(cp), o = [], n = (pai, p, de) => { const q = new THREE.Bone(); q.position.set(p[0] - de[0], p[1] - de[1], p[2] - de[2]); if (pai) pai.add(q); o.push(q); return q; }, J = b.j, e = (q, s) => [q[0] * s, q[1], q[2]], lado = (k, s) => J[k + (s < 0 ? 'E' : 'D')] || e(J[k], s), O = [0, 0, 0];
    const raiz = n(null, O, O), tr = n(raiz, J.tronco, O); n(tr, J.cabeca, J.tronco); for (const s of [-1, 1]) n(tr, lado('om', s), J.tronco); for (const s of [-1, 1]) n(o[s < 0 ? 3 : 4], lado('co', s), lado('om', s)); for (const s of [-1, 1]) n(raiz, e(J.cx, s), O); for (const s of [-1, 1]) n(o[s < 0 ? 7 : 8], e(J.j, s), e(J.cx, s)); for (const s of [-1, 1]) n(o[s < 0 ? 9 : 10], e(J.pe, s), e(J.j, s)); if (J.boca) { n(o[2], J.boca, J.cabeca); for (const s of [-1, 1]) n(o[s < 0 ? 5 : 6], e(J.mao, s), e(J.co, s)); } if (J.ventre) { n(tr, J.ventre, J.tronco); n(o[2], J.halo, J.cabeca); n(tr, J.veu, J.tronco); this.mae = 1; this.res = 1; } this.J = J; this.cria = T.modelo === 'cria';
    this.mat = new THREE.MeshLambertMaterial({ map: b.m, skinning: true }); this.fer = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)); this.nf = 0; this.tf = 0; this.manca = 0; this.cai = null; const lv = T.modelo === 'golem', ex = T.modelo === 'exp'; this.mat.feridas = { uF: { value: this.fer }, uFc: { value: lv ? V(.4, .25, .2) : ex ? V(.35, .5, .1) : T.modelo === 'cria' ? V(.09, .02, .018) : V(.42, .04, .03) }, uFg: { value: lv ? V(1.1, .38, .05) : ex ? V(.12, .3, .02) : V() } }; if (b.l) { this.mat.emissiveMap = b.l; this.mat.emissive = new THREE.Color(0xffffff); this.mat.emissiveIntensity = .9; }
    if (this.cria) molhado(this.mat, this.mae); const m = this.malha = new THREE.SkinnedMesh(b.g, this.mat); m.frustumCulled = false; m.add(raiz); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(o)); this.o = o; this.g = new THREE.Group(); this.g.add(m); this.g.scale.setScalar(T.esc);
    this.sombra = new THREE.Mesh(new THREE.CircleGeometry(.45 + T.raio * .5, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .45, depthWrite: false })); this.sombra.position.y = .03; this.sombra.userData.manchaBase = 1; this.g.add(this.sombra); projeta(this.g);
    this.tinta = new THREE.Color(T.tinta === undefined ? 0xffffff : T.tinta); this.golem = !!T.pesado; this.exp = T.modelo === 'exp'; this.ph = Math.random() * 6; this.amp = 0; this.at = 0; this.jo = 0; this.dor = 0; this.queda = 0; this.t = Math.random() * 9; this.nasce = 0; this.tLuz = 0; this.lado = Math.random() < .5 ? -1 : 1; this.alt = b.alt * T.esc;
  }
  // marca de tiro: acha o ponto do corpo que a bala cruzou (o, d em coordenadas do mapa) e guarda na pose de descanso
  fere(o, d, tam = .075) {
    const a = performance.now(); if (a - this.tf < 45) return; this.tf = a; const m = this.malha, inv = m.matrixWorld.clone().invert(), O = o.clone().applyMatrix4(inv), D = d.clone().transformDirection(inv), n = m.geometry.attributes.position.count, passo = Math.max(1, Math.round(n / 420)), v = V(); let melhor = 1e9, qual = -1;
    for (let i = Math.random() * passo | 0; i < n; i += passo) { m.boneTransform(i, v); v.sub(O); const t = v.dot(D); if (t < 0) continue; const p = v.addScaledVector(D, -t).lengthSq(), s = p * 9 + t * .12; if (s < melhor) { melhor = s; qual = i; } }
    if (qual < 0) return; v.fromBufferAttribute(m.geometry.attributes.position, qual); this.fer[this.nf++ % 8].set(v.x, v.y, v.z, tam * (.85 + Math.random() * .4) * (this.golem ? 1.5 : 1));
  }
  // como cair: rumo = direção no mapa, jeito: 'tomba', 'voa' ou 'desaba', dist = quanto é jogado
  morre(rumo, jeito, dist, fica) { const r = rumo - this.g.rotation.y, lx = Math.sin(r), lz = Math.cos(r); this.cai = { eixo: V(lz, 0, -lx), lx, lz, jeito, dist: dist / this.T.esc, al: [0, 1, 2, 3, 4].map(() => Math.random() * 2 - 1) }; this.fica = fica; }
  vida(p) { this.res = p / 100; } salta(t) { this.pu = .0001; this.puT = t; } grito(t = .9) { this.grita = t; }
  ataca() { this.at = .0001; } joga() { this.jo = .0001; } apanha(forte) { this.dor = Math.max(this.dor, forte ? 1 : .55); }
  atualiza(dt, e, mapa) { // e: { x, y, z, yaw, vivo }
    const g = this.g, o = this.o, G = this.golem, dx = e.x - g.position.x, dz = e.z - g.position.z, vel = this.t0 ? Math.min(8, Math.hypot(dx, dz) / Math.max(dt, .004)) : 0; this.t0 = 1; if (e.vivo) this.t += dt; this.fx = (this.fx || 0) + ((e.vivo ? this.manca : 0) - (this.fx || 0)) * Math.min(1, dt * 3); const mk = this.fx; g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw; this.v = mola(this.v || 0, vel, dt * 6); const v = this.v, anda = e.vivo ? limita(v / (G ? 1.6 : 1.7), 0, 1) : 0;
    this.amp = mola(this.amp, anda * (v > 3.4 ? .85 : G ? .5 : .48), dt * 7); this.ph += dt * (G ? 1.9 + v * 1.5 : v > 3.4 ? 10.5 : 2.4 + v * 1.7); const a = this.amp, s = Math.sin(this.ph), rx = (i, q) => { o[i].rotation.x = q; }, rz = (i, q) => { o[i].rotation.z = q; };
    for (const i of [0, 1]) { const f = this.ph + (i ? 0 : Math.PI), manco = !G && i === (this.lado > 0 ? 1 : 0) ? .7 - mk * .5 : 1; rx(7 + i, -Math.sin(f) * a * manco - (G ? .12 : .03)); rx(9 + i, Math.max(0, Math.cos(f)) * a * 1.5 * manco + (G ? .22 : .08)); rx(11 + i, -Math.sin(f - .6) * a * .35 - (G ? .1 : .05)); rz(7 + i, (i ? 1 : -1) * (G ? .06 : .02)); }
    o[0].position.y = Math.abs(Math.cos(this.ph)) * a * (G ? .07 : .05) - (G ? .05 : .03) - a * .05; o[0].rotation.z = s * a * (G ? .09 : .12 + mk * .1) + mk * this.lado * (G ? .05 : .12); o[0].position.y -= mk * Math.max(0, s * this.lado) * a * .13;
    let at = 0; if (this.at) { this.at += dt; const T = this.T.golpe, k = this.at / T; at = k < .55 ? -Math.sin(k / .55 * Math.PI / 2) : k < .72 ? -1 + (k - .55) / .17 * 2 : 1 - Math.min(1, (k - .72) / .5); if (k > 1.22) this.at = 0; }
    let jo = 0; if (this.jo) { this.jo += dt; const k = this.jo / .7; jo = k < .6 ? -Math.sin(k / .6 * Math.PI / 2) : k < .8 ? -1 + (k - .6) / .2 * 2 : 1 - Math.min(1, (k - .8) / .5); if (k > 1.3) this.jo = 0; }
    this.dor = Math.max(0, this.dor - dt * 3.2); const D = this.dor, r = Math.sin(this.t * 1.7) * .05;
    if (this.cria) { if (e.vivo) posaCria(this, dt, e, v, at, jo, D); else caiCria(this, dt); } else if (this.exp) { // experimento: arrasta o braço gigante e bate com ele de cima para baixo
      const w = Math.sin(this.ph + Math.PI) * a, w2 = Math.sin(this.ph) * a; rx(3, -w * .45 + r + (at < 0 ? at * 2.3 : -at * .75) + (jo < 0 ? jo * 1.9 : -jo * .9)); rz(3, -.05 + (at < 0 ? at * .35 : 0)); rx(5, .1 + (at < 0 ? at * .35 : 0) + (jo < 0 ? jo * .5 : 0)); rx(4, -w2 * .8 - .15 + D * .5); rz(4, .08 + D * .3); rx(6, -.35 - Math.max(0, w2) * .3);
      rx(1, .08 + r * .5 + at * .4 + jo * .25 - D * .22); o[1].rotation.y = -s * a * .2 + (at < 0 ? at * .45 : at * .35) + (jo < 0 ? jo * .4 : jo * .3); rx(2, -.05 - at * .15 - D * .35 + jo * .25); o[2].rotation.y = Math.sin(this.t * .9) * .16; rz(2, Math.sin(this.t * 2.3) * .06 + (Math.sin(this.t * 1.1) > .95 ? .25 : 0));
    } else if (G) { // golem: braços pesados; bate com os dois de cima para baixo
      for (const i of [0, 1]) { const l = i ? 1 : -1, w = Math.sin(this.ph + (i ? Math.PI : 0)) * a, jg = i ? jo : 0; rx(3 + i, -w * .9 - .1 + r + (at < 0 ? at * 2.5 : -at * .95) + (jg < 0 ? jg * 2.6 : -jg * 1.4)); rz(3 + i, l * (.06 + (at < 0 ? -at * .25 : 0))); rx(5 + i, -.28 - Math.max(0, -w) * .4 + (at < 0 ? at * .5 : 0) + (jg < 0 ? jg * .8 : 0)); }
      rx(1, .1 + r * .5 + at * .42 + jo * .25 - D * .22); o[1].rotation.y = -s * a * .16 + jo * .35; rx(2, -.08 - at * .2 - D * .3); o[2].rotation.y = Math.sin(this.t * .7) * .12;
    } else { // zumbi: braços esticados, cabeça torta
      for (const i of [0, 1]) { const l = i ? 1 : -1, q = Math.sin(this.t * 2.1 + i * 2) * .1; rx(3 + i, -(1.12 + (i === (this.lado > 0 ? 1 : 0) ? .16 : -.12)) * (v > 3.4 ? .85 : 1) + q + (at < 0 ? at * .95 : at * .55) + (jo < 0 ? jo * .4 : 0)); rz(3 + i, -l * (.1 - (at < 0 ? .25 : 0) * -at)); rx(5 + i, -.32 + q * .8 + (at < 0 ? at * .55 : at * .2)); }
      rx(1, (v > 3.4 ? .3 : .14) + r + at * .3 - D * .5 + (jo ? jo * .3 : 0)); o[1].rotation.y = -s * a * .25 + D * this.lado * .4; rx(2, -.1 - r - at * .1 - D * .3 + jo * .3); rz(2, this.lado * .16 + Math.sin(this.t * 3.1) * .04 + (Math.sin(this.t * 1.3) > .96 ? .35 : 0));
    }
    if (mk > .01 && !this.cria) o[1].rotation.x += mk * (G ? .2 : .16);
    if (e.vivo) this.queda = 0; else this.cairNoChao(dt, G);
    this.nasce = Math.min(1, this.nasce + dt * 1.25); if (!this.cria) if (e.vivo && this.nasce < 1 || e.vivo && !this.ok) { this.ok = this.nasce >= 1; const k = 1 - this.nasce; this.malha.position.y = -k * k * this.alt / this.T.esc * .95; this.sombra.visible = k < .6; }
    if ((this.tLuz -= dt) <= 0) { this.tLuz = .16; const l = mapa.amostra(e.x, e.y + 1.3, e.z), md = (l.r + l.g + l.b) / 3; const k = (this.cria ? .8 : this.exp ? 1.12 : G ? 1.05 : 1.4) / Math.max(1, md * (G ? 1.25 : 1.2)); this.mat.color.setRGB(md, md, md).lerp(l, .5).multiplyScalar(k).multiply(this.tinta); } if (this.mae) this.mat.emissiveIntensity = (1.05 + (this.bate || 0) * (1.1 + (1 - this.res) * .9) + (this.grita > 0 ? .9 : 0) + D * .5) * (e.vivo ? 1 : Math.max(0, 1 - (this.mt || 0) * .22)); else if (this.mat.emissiveMap) this.mat.emissiveIntensity = (.8 + .25 * Math.sin(this.t * 2.6) + (at < 0 ? -at * .8 : 0) + D) * (e.vivo ? 1 : Math.max(0, 1 - (this.mt || 0) * .6)); else { this.mat.emissive.setRGB(D * .25, 0, 0); }
    return !e.vivo && this.mt > this.fica + 2.4; // true = pode tirar da cena
  }
  cairNoChao(dt, G) {
    if (!this.cai) this.morre(this.g.rotation.y + (G ? 0 : Math.PI), 'tomba', 0, 9); const c = this.cai, o = this.o, m = this.malha; this.mt = (this.mt || 0) + dt; const voa = c.jeito === 'voa', des = c.jeito === 'desaba', dur = G ? .95 : voa ? .5 : des ? .95 : .62, k = Math.min(1, this.mt / dur), kj = des ? Math.min(1, k / .45) : 0, kt = des ? Math.max(0, (k - .38) / .62) : k; this.queda = k;
    const q = voa ? 1 - (1 - kt) ** 2 : kt * kt, pulo = this.mt > dur ? Math.exp(-(this.mt - dur) * 9) * Math.sin((this.mt - dur) * 22) * .05 : 0, lado = Math.abs(c.lx), fr0 = c.lz < -.3, alt = (G ? .33 : .17) * (fr0 ? 1 : 1.35) + lado * (G ? .16 : .1), solo = this.mt - this.fica;
    m.quaternion.setFromAxisAngle(c.eixo, (1.52 - (G ? .06 : 0)) * q - pulo); m.position.set(c.lx * c.dist * q, alt * q + (voa ? Math.sin(Math.min(1, k) * Math.PI) * .38 : 0) - Math.sin(Math.min(1, kj) * Math.PI / 2) * (1 - q) * this.alt / this.T.esc * .24 - Math.max(0, solo) * .5, c.lz * c.dist * q);
    const S = (i, x, z = 0) => { o[i].rotation.x += (x - o[i].rotation.x) * Math.min(1, dt * 11); o[i].rotation.z += (z - o[i].rotation.z) * Math.min(1, dt * 11); }, fr = c.lz > .3 ? 1 : c.lz < -.3 ? -1 : 0; o[0].rotation.z *= 1 - Math.min(1, dt * 8);
    for (const i of [0, 1]) { const l = i ? 1 : -1, a = c.al[i]; S(3 + i, fr < 0 ? .12 + a * .12 - (voa || !G ? 1.4 * (1 - kt) : 0) : fr > 0 ? -2.2 + a * .7 : -.8 + a * .8, l * (.35 + Math.abs(a) * .8)); S(5 + i, fr < 0 ? -.12 - Math.abs(a) * .2 : -.35 - Math.abs(a) * .5); S(7 + i, (des ? (1 - kt * .7) * -1 * kj : 0) + (fr > 0 ? .05 : -.12) + c.al[2 + i] * .22, l * (.1 + Math.abs(a) * .14)); S(9 + i, (des ? (1 - kt * .55) * 1.9 * kj : 0) + Math.abs(c.al[2 + i]) * .55); S(11 + i, .5); }
    S(1, fr * .05); S(2, fr < 0 ? .25 : -.2, c.al[4] * .6); o[2].rotation.y = c.al[4] * .7; this.sombra.visible = solo < 0; this.sombra.position.x = m.position.x + c.lx * this.alt / this.T.esc * .45 * q; this.sombra.position.z = m.position.z + c.lz * this.alt / this.T.esc * .45 * q;
  }
  solta(cena) { cena.remove(this.g); this.mat.dispose(); this.sombra.material.dispose(); this.sombra.geometry.dispose(); }
}
