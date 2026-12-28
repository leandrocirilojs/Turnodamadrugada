// O T-Rex: malha e ossos em assets/monstros/rex.json, movimentos feitos por código.
import { projeta } from './luz.js';
import { V, limita, MONSTROS } from './config.js';
import { R } from './recursos.js';
import { Monstro } from './monstros.js';
let base = null; const N = {}, DUR = 1.9;
export async function carregaRex() {
  try { const p = 'assets/monstros/rex', [d, f] = await Promise.all([fetch(p + '.json').then(r => { if (!r.ok) throw 0; return r.json(); }), new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = p + '.webp'; })]); R.rex = { d, f }; } catch (e) {}
}
export const temRex = () => !!R.rex;
function prepara() {
  const { d, f } = R.rex, g = new THREE.BufferGeometry(), t = new THREE.Texture(f); t.anisotropy = 4; t.needsUpdate = true; for (const [k, a, q] of [['position', d.p, 3], ['normal', d.n, 3], ['uv', d.u.map((v, i) => i % 2 ? 1 - v : v), 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(d.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(d.sw, 4)); g.setIndex(d.i); d.o.forEach((o, i) => { N[o[0]] = i; }); return base = { g, t, o: d.o, alt: d.alt };
}
const suave = k => k * k * (3 - 2 * k), rampa = (x, a, b) => suave(limita((x - a) / (b - a), 0, 1));
export class Rex {
  constructor(tipo, esc) {
    const T = this.T = MONSTROS[tipo], b = base || prepara(), E = this.esc = esc || T.esc, o = this.o = b.o.map(() => new THREE.Bone()); b.o.forEach(([, pai, x, y, z], i) => { const p = pai < 0 ? [0, 0, 0, 0, 0] : b.o[pai]; o[i].position.set(x - p[2], y - p[3], z - p[4]); if (pai >= 0) o[pai].add(o[i]); }); this.y0 = o[0].position.y;
    this.mat = new THREE.MeshLambertMaterial({ map: b.t, skinning: true }); this.fer = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)); this.nf = 0; this.tf = 0; this.mat.feridas = { uF: { value: this.fer }, uFc: { value: V(.42, .04, .03) }, uFg: { value: V() } };
    const m = this.malha = new THREE.SkinnedMesh(b.g, this.mat); m.frustumCulled = false; m.add(o[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(o)); this.g = new THREE.Group(); this.g.add(m); this.g.scale.setScalar(E);
    this.sombra = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(.95, 1, 2.6), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .4, depthWrite: false })); this.sombra.position.y = .03; this.sombra.userData.manchaBase = 1; this.g.add(this.sombra); projeta(this.g);
    this.golem = true; this.alt = b.alt * E; this.ph = Math.random() * 6; this.amp = this.v = this.at = this.ru = this.dor = this.manca = this.fx = this.curva = this.t0 = this.tLuz = 0; this.t = Math.random() * 9; this.nasce = 0; this.cai = null;
  }
  ataca() { this.at = .0001; } joga() {} ruge() { this.ru = .0001; } apanha(forte) { this.dor = Math.max(this.dor, forte ? .8 : .35); }
  morre(rumo, jeito, dist, fica) { const s = Math.sin(rumo - this.g.rotation.y) < 0 ? -1 : 1; this.cai = { lx: s, lz: 0, jeito: 'desaba', dist: 0, al: [0, 1, 2, 3].map(() => Math.random() * 2 - 1) }; this.fica = fica; } // sempre tomba de lado
  atualiza(dt, e, mapa) {
    const g = this.g, o = this.o, dx = e.x - g.position.x, dz = e.z - g.position.z, vel = this.t0 ? Math.min(9, Math.hypot(dx, dz) / Math.max(dt, .004)) / this.esc : 0, giro = this.t0 ? Math.atan2(Math.sin(e.yaw - g.rotation.y), Math.cos(e.yaw - g.rotation.y)) / Math.max(dt, .004) : 0; this.t0 = 1; g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw; if (e.vivo) this.t += dt;
    const M = (a, b, k) => a + (b - a) * Math.min(1, k * dt); this.v = M(this.v, vel, 6); this.curva = M(this.curva, limita(giro, -1.6, 1.6), 4); this.fx = M(this.fx, e.vivo ? this.manca : 0, 3); const v = this.v, cor = limita((v - 2.4) / 1.6, 0, 1), t = this.t, mk = this.fx; this.amp = M(this.amp, e.vivo ? limita(v / 1.5, 0, 1) : 0, 6); const a = this.amp; this.ph += dt * (Math.abs(giro) > .4 && a < .2 ? 2.5 : 1.2 + v * 1.55);
    const X = (n, q) => { o[N[n]].rotation.x = q; }, Y = (n, q) => { o[N[n]].rotation.y = q; }, Z = (n, q) => { o[N[n]].rotation.z = q; }, s = Math.sin(this.ph), pisa = Math.max(a, Math.min(.35, Math.abs(this.curva) * .3));
    // pernas: coxa vai e volta, canela dobra na passada e os dedos ficam retos com o chão
    for (const [l, f] of [['E', this.ph], ['D', this.ph + Math.PI]]) { const manco = l === 'D' ? 1 - mk * .4 : 1, w = Math.sin(f), sobe = Math.max(0, Math.cos(f)), cx = -w * (.36 + cor * .2) * pisa * manco - .04, ca = sobe * (.62 + cor * .4) * pisa * manco + .03, pe = -sobe * .5 * pisa + Math.max(0, -w) * .28 * pisa; X('coxa' + l, cx); X('canela' + l, ca); X('pe' + l, pe); X('dedos' + l, limita(-(cx + ca + pe) + sobe * .45 * pisa, -.9, .9)); }
    let at = 0; if (this.at) { this.at += dt; const k = this.at / this.T.golpe; at = k < .42 ? -rampa(k, 0, .38) : k < .62 ? -1 + 2 * rampa(k, .42, .6) : 1 - rampa(k, .66, 1.15); if (k > 1.18) this.at = 0; }
    let ru = 0; if (this.ru) { this.ru += dt; const k = this.ru / DUR; ru = k < .22 ? rampa(k, 0, .22) : 1 - rampa(k, .8, 1); if (k > 1) this.ru = 0; } const treme = ru * Math.sin(t * 46) * .02;
    this.dor = Math.max(0, this.dor - dt * 2.6); const D = this.dor, r = Math.sin(t * 1.35), W = Math.max(0, -at), G = Math.max(0, at), i0 = 1 - a, olha = Math.sin(t * .55) * .22 * i0 * (1 - ru);
    o[0].position.y = this.y0 - a * .05 + Math.abs(Math.cos(this.ph)) * a * (.07 + cor * .06) + r * .012 - ru * .06 - G * .16 - mk * (.06 + Math.max(0, s) * .1); o[0].position.z = b0(base) + G * .28 - W * .16; X('quadril', cor * .05 + G * .13 - W * .06 - ru * .07 + D * .05); Y('quadril', s * a * .09); Z('quadril', Math.cos(this.ph) * a * .05 + mk * .05);
    X('dorso', r * .012 + G * .06 - ru * .03); Y('dorso', -s * a * .08 + this.curva * .07); Z('dorso', -Math.cos(this.ph) * a * .03); X('peito', r * .02 + G * .1 - W * .04 - ru * .05); Y('peito', this.curva * .09 - s * a * .05);
    X('pesc1', G * .34 - W * .13 - ru * .02 - cor * .04 + Math.sin(this.ph * 2) * a * .035 - D * .12); Y('pesc1', this.curva * .13 + olha * .6 + D * .1); X('pesc2', G * .24 - W * .1 - ru * .02); Y('pesc2', this.curva * .1 + olha * .5); X('cabeca', -G * .16 + W * .1 + ru * .04 + treme - Math.sin(this.ph * 2 + .6) * a * .03 + cor * .08 + r * .015); Y('cabeca', olha * .5); Z('cabeca', G * .16 * (this.lado || 1) + treme * 1.5 + D * .12);
    X('boca', .05 + (r + 1) * .025 + cor * .14 + W * .62 + G * (this.at / this.T.golpe < .56 ? .5 : 0) + ru * .58 + D * .3 + treme); for (const [l, q] of [['E', 0], ['D', 2]]) { X('braco' + l, Math.sin(this.ph + q) * a * .14 + r * .05 - W * .3 + ru * .2); X('mao' + l, -.1 + Math.sin(t * 1.1 + q) * .09 - ru * .3); }
    ['rabo2', 'rabo3', 'rabo4', 'rabo5'].forEach((n, i) => { const at_ = .5 + i * .55; Y(n, Math.sin(this.ph - at_) * a * .1 + Math.sin(t * .8 - at_) * .05 * i0 - this.curva * .11 - (G - W) * .05 * (this.lado || 1)); X(n, -.012 + Math.sin(this.ph * 2 - at_) * a * .022 + r * .012 - ru * .05 + G * -.05); });
    if (!e.vivo) this.cairNoChao(dt); if (at > 0 && this.at / this.T.golpe > 1) this.lado = Math.random() < .5 ? -1 : 1;
    this.nasce = Math.min(1, this.nasce + dt * .8); if (e.vivo) { const k = 1 - this.nasce; this.malha.position.y = -k * k * 3; this.sombra.visible = k < .5; }
    if ((this.tLuz -= dt) <= 0) { this.tLuz = .16; const l = mapa.amostra(e.x, e.y + 1.6 * this.esc, e.z), md = (l.r + l.g + l.b) / 3; this.mat.color.setRGB(md, md, md).lerp(l, .5).multiplyScalar(.98 / Math.max(1, md * 1.2)); } this.mat.emissive.setRGB(D * .1, 0, 0);
    return !e.vivo && this.mt > this.fica + 2.4;
  }
  cairNoChao(dt) { // as pernas falham, ele tomba de lado, quica e a cauda bate depois
    if (!this.cai) this.morre(Math.random() * 6, 'desaba', 0, 9); const c = this.cai, o = this.o, m = this.malha, s = c.lx; this.mt = (this.mt || 0) + dt; const q = this.mt, cede = rampa(q, 0, .7), k = limita((q - .45) / 1.05, 0, 1), k2 = k * k, quica = q > 1.5 ? Math.exp(-(q - 1.5) * 5) * Math.sin((q - 1.5) * 13) * .045 : 0, solo = q - this.fica, fim = rampa(q, 1.3, 2.3);
    m.rotation.z = -s * (1.43 * k2 - quica); m.position.set(s * .5 * k2, .62 * k2 - cede * .45 * (1 - k2) - Math.max(0, solo) * .6, 0); const S = (n, x, y = 0, z = 0) => { const b = o[N[n]].rotation, f = cede; b.x += (x - b.x) * f; b.y += (y - b.y) * f; b.z += (z - b.z) * f; };
    for (const [l, i] of [['E', 0], ['D', 1]]) { S('coxa' + l, -.5 + .45 * k + c.al[i] * .22); S('canela' + l, .75 - .3 * k + Math.abs(c.al[i + 2]) * .3); S('pe' + l, -.35 + .5 * k); S('dedos' + l, .5 * k); } const ab = .5 * (1 - rampa(q, 1.2, 2.6)) + .16; S('boca', ab); S('pesc1', .1 - .25 * k, 0, -s * .1 * fim); S('pesc2', .05 - .2 * k, 0, -s * .12 * fim); S('cabeca', -.08, 0, -s * .1 * fim); S('peito', .04); S('quadril', 0); S('dorso', 0); ['rabo2', 'rabo3', 'rabo4', 'rabo5'].forEach((n, i) => S(n, (1 - k) * -.12, (rampa(q, .9 + i * .16, 1.5 + i * .16) - .35) * -.05 * s, 0));
    this.sombra.visible = solo < 0; this.sombra.position.x = s * 1.6 * k2;
  }
}
const b0 = b => b.o[0][4]; Rex.prototype.fere = Monstro.prototype.fere; Rex.prototype.solta = Monstro.prototype.solta;
