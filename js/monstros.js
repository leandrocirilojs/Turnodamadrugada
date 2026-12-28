// Os monstros vistos na tela: corpo 3D feito das fotos, com esqueleto, animado por código. Quem decide o que eles fazem é a horda.js.
import { projeta } from './luz.js';
import { V, limita, MONSTROS } from './config.js';
import { R } from './recursos.js';
const NOMES = ['zumbi', 'golem', 'exp'], base = {}, OSSOS = 13;
export async function carregaMonstros() {
  const foto = u => new Promise(ok => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ok(null); m.src = u; }), p = 'assets/monstros/'; R.monstros = {};
  await Promise.all(NOMES.map(async n => { try { const [d, f, l] = await Promise.all([fetch(p + n + '.json').then(r => { if (!r.ok) throw 0; return r.json(); }), foto(p + n + '.webp'), n !== 'zumbi' ? foto(p + n + '_luz.webp') : null]); if (f) R.monstros[n] = { d, f, l }; } catch (e) {} }));
}
export const temMonstros = () => NOMES.every(n => R.monstros && R.monstros[n]);
function prepara(n) {
  const { d, f, l } = R.monstros[n], g = new THREE.BufferGeometry(), tx = i => { if (!i) return null; const t = new THREE.Texture(i); t.anisotropy = 4; t.needsUpdate = true; return t; }; for (const [k, a, q] of [['position', d.p, 3], ['normal', d.n, 3], ['uv', d.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(d.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(d.sw, 4)); g.setIndex(d.i); return base[n] = { g, m: tx(f), l: tx(l), j: d.j, alt: d.alt };
}
const mola = (a, b, k) => a + (b - a) * Math.min(1, k), gB = new THREE.PlaneGeometry(1, 1);
export class Monstro {
  constructor(tipo) {
    const T = this.T = MONSTROS[tipo], b = base[T.modelo] || prepara(T.modelo), o = [], n = (pai, p, de) => { const q = new THREE.Bone(); q.position.set(p[0] - de[0], p[1] - de[1], p[2] - de[2]); if (pai) pai.add(q); o.push(q); return q; }, J = b.j, e = (q, s) => [q[0] * s, q[1], q[2]], lado = (k, s) => J[k + (s < 0 ? 'E' : 'D')] || e(J[k], s), O = [0, 0, 0];
    const raiz = n(null, O, O), tr = n(raiz, J.tronco, O); n(tr, J.cabeca, J.tronco); for (const s of [-1, 1]) n(tr, lado('om', s), J.tronco); for (const s of [-1, 1]) n(o[s < 0 ? 3 : 4], lado('co', s), lado('om', s)); for (const s of [-1, 1]) n(raiz, e(J.cx, s), O); for (const s of [-1, 1]) n(o[s < 0 ? 7 : 8], e(J.j, s), e(J.cx, s)); for (const s of [-1, 1]) n(o[s < 0 ? 9 : 10], e(J.pe, s), e(J.j, s));
    this.mat = new THREE.MeshLambertMaterial({ map: b.m, skinning: true }); if (b.l) { this.mat.emissiveMap = b.l; this.mat.emissive = new THREE.Color(0xffffff); this.mat.emissiveIntensity = .9; }
    const m = this.malha = new THREE.SkinnedMesh(b.g, this.mat); m.frustumCulled = false; m.add(raiz); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(o)); this.o = o; this.g = new THREE.Group(); this.g.add(m); this.g.scale.setScalar(T.esc);
    this.sombra = new THREE.Mesh(new THREE.CircleGeometry(.45 + T.raio * .5, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .45, depthWrite: false })); this.sombra.position.y = .03; this.sombra.userData.manchaBase = 1; this.g.add(this.sombra); projeta(this.g);
    this.tinta = new THREE.Color(T.tinta === undefined ? 0xffffff : T.tinta); this.golem = !!T.pesado; this.exp = T.modelo === 'exp'; this.ph = Math.random() * 6; this.amp = 0; this.at = 0; this.jo = 0; this.dor = 0; this.queda = 0; this.t = Math.random() * 9; this.nasce = 0; this.tLuz = 0; this.lado = Math.random() < .5 ? -1 : 1; this.alt = b.alt * T.esc;
  }
  ataca() { this.at = .0001; } joga() { this.jo = .0001; } apanha(forte) { this.dor = Math.max(this.dor, forte ? 1 : .55); }
  atualiza(dt, e, mapa) { // e: { x, y, z, yaw, vivo }
    const g = this.g, o = this.o, G = this.golem, dx = e.x - g.position.x, dz = e.z - g.position.z, vel = this.t0 ? Math.min(8, Math.hypot(dx, dz) / Math.max(dt, .004)) : 0; this.t0 = 1; this.t += dt; g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw; this.v = mola(this.v || 0, vel, dt * 6); const v = this.v, anda = e.vivo ? limita(v / (G ? 1.6 : 1.7), 0, 1) : 0;
    this.amp = mola(this.amp, anda * (v > 3.4 ? .85 : G ? .5 : .48), dt * 7); this.ph += dt * (G ? 1.9 + v * 1.5 : v > 3.4 ? 10.5 : 2.4 + v * 1.7); const a = this.amp, s = Math.sin(this.ph), rx = (i, q) => { o[i].rotation.x = q; }, rz = (i, q) => { o[i].rotation.z = q; };
    for (const i of [0, 1]) { const f = this.ph + (i ? 0 : Math.PI), manco = !G && i === (this.lado > 0 ? 1 : 0) ? .7 : 1; rx(7 + i, -Math.sin(f) * a * manco - (G ? .12 : .03)); rx(9 + i, Math.max(0, Math.cos(f)) * a * 1.5 * manco + (G ? .22 : .08)); rx(11 + i, -Math.sin(f - .6) * a * .35 - (G ? .1 : .05)); rz(7 + i, (i ? 1 : -1) * (G ? .06 : .02)); }
    o[0].position.y = Math.abs(Math.cos(this.ph)) * a * (G ? .07 : .05) - (G ? .05 : .03) - a * .05; o[0].rotation.z = s * a * (G ? .09 : .12);
    let at = 0; if (this.at) { this.at += dt; const T = this.T.golpe, k = this.at / T; at = k < .55 ? -Math.sin(k / .55 * Math.PI / 2) : k < .72 ? -1 + (k - .55) / .17 * 2 : 1 - Math.min(1, (k - .72) / .5); if (k > 1.22) this.at = 0; }
    let jo = 0; if (this.jo) { this.jo += dt; const k = this.jo / .7; jo = k < .6 ? -Math.sin(k / .6 * Math.PI / 2) : k < .8 ? -1 + (k - .6) / .2 * 2 : 1 - Math.min(1, (k - .8) / .5); if (k > 1.3) this.jo = 0; }
    this.dor = Math.max(0, this.dor - dt * 3.2); const D = this.dor, r = Math.sin(this.t * 1.7) * .05;
    if (this.exp) { // experimento: arrasta o braço gigante e bate com ele de cima para baixo
      const w = Math.sin(this.ph + Math.PI) * a, w2 = Math.sin(this.ph) * a; rx(3, -w * .45 + r + (at < 0 ? at * 2.3 : -at * .75) + (jo < 0 ? jo * 1.9 : -jo * .9)); rz(3, -.05 + (at < 0 ? at * .35 : 0)); rx(5, .1 + (at < 0 ? at * .35 : 0) + (jo < 0 ? jo * .5 : 0)); rx(4, -w2 * .8 - .15 + D * .5); rz(4, .08 + D * .3); rx(6, -.35 - Math.max(0, w2) * .3);
      rx(1, .08 + r * .5 + at * .4 + jo * .25 - D * .22); o[1].rotation.y = -s * a * .2 + (at < 0 ? at * .45 : at * .35) + (jo < 0 ? jo * .4 : jo * .3); rx(2, -.05 - at * .15 - D * .35 + jo * .25); o[2].rotation.y = Math.sin(this.t * .9) * .16; rz(2, Math.sin(this.t * 2.3) * .06 + (Math.sin(this.t * 1.1) > .95 ? .25 : 0));
    } else if (G) { // golem: braços pesados; bate com os dois de cima para baixo
      for (const i of [0, 1]) { const l = i ? 1 : -1, w = Math.sin(this.ph + (i ? Math.PI : 0)) * a, jg = i ? jo : 0; rx(3 + i, -w * .9 - .1 + r + (at < 0 ? at * 2.5 : -at * .95) + (jg < 0 ? jg * 2.6 : -jg * 1.4)); rz(3 + i, l * (.06 + (at < 0 ? -at * .25 : 0))); rx(5 + i, -.28 - Math.max(0, -w) * .4 + (at < 0 ? at * .5 : 0) + (jg < 0 ? jg * .8 : 0)); }
      rx(1, .1 + r * .5 + at * .42 + jo * .25 - D * .22); o[1].rotation.y = -s * a * .16 + jo * .35; rx(2, -.08 - at * .2 - D * .3); o[2].rotation.y = Math.sin(this.t * .7) * .12;
    } else { // zumbi: braços esticados, cabeça torta
      for (const i of [0, 1]) { const l = i ? 1 : -1, q = Math.sin(this.t * 2.1 + i * 2) * .1; rx(3 + i, -(1.12 + (i === (this.lado > 0 ? 1 : 0) ? .16 : -.12)) * (v > 3.4 ? .85 : 1) + q + (at < 0 ? at * .95 : at * .55) + (jo < 0 ? jo * .4 : 0)); rz(3 + i, -l * (.1 - (at < 0 ? .25 : 0) * -at)); rx(5 + i, -.32 + q * .8 + (at < 0 ? at * .55 : at * .2)); }
      rx(1, (v > 3.4 ? .3 : .14) + r + at * .3 - D * .5 + (jo ? jo * .3 : 0)); o[1].rotation.y = -s * a * .25 + D * this.lado * .4; rx(2, -.1 - r - at * .1 - D * .3 + jo * .3); rz(2, this.lado * .16 + Math.sin(this.t * 3.1) * .04 + (Math.sin(this.t * 1.3) > .96 ? .35 : 0));
    }
    this.queda = e.vivo ? 0 : Math.min(1, this.queda + dt * (G ? 1.5 : 2.3)); if (!e.vivo) { const q = this.queda ** 2; this.mt = (this.mt || 0) + dt; this.malha.rotation.x = G ? 1.45 * q : -1.5 * q; this.malha.position.y = (G ? .42 : .2) * q - Math.max(0, this.mt - 3) * .55; for (const i of [3, 4]) rx(i, G ? -1.2 * q : -.6 - q); this.sombra.visible = this.mt < 3; }
    this.nasce = Math.min(1, this.nasce + dt * 1.25); if (e.vivo) { const k = 1 - this.nasce; this.malha.position.y = -k * k * this.alt / this.T.esc * .95; this.sombra.visible = k < .6; }
    if ((this.tLuz -= dt) <= 0) { this.tLuz = .16; const l = mapa.amostra(e.x, e.y + 1.3, e.z), md = (l.r + l.g + l.b) / 3; const k = (this.exp ? 1.12 : G ? 1.05 : 1.4) / Math.max(1, md * (G ? 1.25 : 1.2)); this.mat.color.setRGB(md, md, md).lerp(l, .5).multiplyScalar(k).multiply(this.tinta); } if (this.mat.emissiveMap) this.mat.emissiveIntensity = (.8 + .25 * Math.sin(this.t * 2.6) + (at < 0 ? -at * .8 : 0) + D) * (e.vivo ? 1 : Math.max(0, 1 - (this.mt || 0) * .6)); else { this.mat.emissive.setRGB(D * .25, 0, 0); }
    return !e.vivo && this.mt > 5.2; // true = pode tirar da cena
  }
  solta(cena) { cena.remove(this.g); this.mat.dispose(); this.sombra.material.dispose(); this.sombra.geometry.dispose(); }
}
