// Ventilação da nave: dutos no teto e a coisa que anda dentro deles, em cima de você.
import { V, limita } from './config.js'; import * as Som from './som.js'; import { brilhoDe } from './comporta.js';
const XC = -2.6, RAMOS = [-12, 1.3, 12], PONTA = 18.6, Y0 = 3.32, ALT = .5; // duto do corredor, ramos que entram nas salas
export const GRADES = [...[-18, -6, 6.5, 18].map(z => [XC, z]), ...RAMOS.flatMap(z => [-17, -12, -7, 7, 12, 17].map(x => [x, z]))];
export function poeDutos(m, textura) {
  const op = { solido: false, cor: 0x96a0a6 }, anel = { solido: false, cor: 0x6c757b }; m.caixa(XC, 0, .8, 49.6, Y0, ALT, 'metal', op); for (let z = -24; z <= 24; z += 2.4) m.caixa(XC, z, .9, .08, Y0 - .04, ALT + .08, 'metal', anel);
  for (const z of RAMOS) { m.caixa(0, z, PONTA * 2, .8, Y0 + .01, ALT - .02, 'metal', op); for (let x = -PONTA; x <= PONTA; x += 2.4) if (Math.abs(x - XC) > .6) m.caixa(x, z, .08, .9, Y0 - .03, ALT + .06, 'metal', anel); for (const s of [-1, 1]) m.caixa(s * PONTA, z, .1, .86, Y0 - .03, ALT + .06, 'metal', anel); }
  for (const [x, z] of GRADES) m.caixa(x, z, .62, .62, Y0 - .012, .02, 'liso', { solido: false, cor: 0x020304 });
  let I = null, olhos = null; const caidas = new Map(), P = m.vent = { x: XC, z: 0, olho: 0, cai(i) { caidas.set(i, 0); } };
  m.anima.push(dt => {
    if (!I) { // uma grade por boca, para poder cair
      const p = [], ix = [], ba = (x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), o = p.length / 3; p.push(...g.attributes.position.array); ix.push(...[...g.index.array].map(v => v + o)); }; for (const s of [-1, 1]) { ba(s * .34, 0, 0, .06, .05, .74); ba(0, 0, s * .34, .74, .05, .06); } for (let i = -3; i <= 3; i++) ba(i * .085, 0, 0, .022, .03, .66);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const M = new THREE.MeshBasicMaterial({ color: 0xffffff }); M.userData = { liso: 1, escuro: 1 }; I = new THREE.InstancedMesh(g, M, GRADES.length); I.frustumCulled = false; GRADES.forEach(([x, z], i) => { I.setMatrixAt(i, new THREE.Matrix4().setPosition(x, Y0 - .03, z)); const l = m.amostra(x, 2.8, z); I.setColorAt(i, new THREE.Color(l.r * .26 + .03, l.g * .27 + .03, l.b * .28 + .035)); }); m.cena.add(I);
      olhos = [-1, 1].map(s => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoDe(), color: 0xd8ff48, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); o.scale.set(.24, .24, 1); o.visible = false; o.userData.s = s; m.cena.add(o); return o; });
    }
    for (const [i, t] of caidas) { if (t > 20) { caidas.delete(i); I.setMatrixAt(i, new THREE.Matrix4().setPosition(GRADES[i][0], Y0 - .03, GRADES[i][1])); I.instanceMatrix.needsUpdate = true; continue; } caidas.set(i, t + dt); if (t > 1) continue; const k = Math.min(1, t / .62), [x, z] = GRADES[i], e = new THREE.Euler(k * .16, k * 1.9, k * 3.0); I.setMatrixAt(i, new THREE.Matrix4().makeRotationFromEuler(e).setPosition(x + k * .5, (Y0 - .06) * (1 - k * k) + .05, z + k * .3)); I.instanceMatrix.needsUpdate = true; }
    for (const o of olhos) { o.visible = P.olho > .02; o.material.opacity = P.olho; if (o.visible) o.position.set(P.x + (P.lado ? 0 : o.userData.s * .085), Y0 - .07, P.z + (P.lado ? o.userData.s * .085 : 0)); }
  });
}
/* ---------- a coisa: cada um ouve a sua ---------- */
const linha = p => Math.abs(p.x - XC) < .05 ? -1 : RAMOS.findIndex(z => Math.abs(p.z - z) < .05);
// ponto do duto mais perto de (x, z)
function noDuto(x, z) { let b = { x: XC, z: limita(z, -24, 24) }, d = Math.hypot(b.x - x, b.z - z); for (const r of RAMOS) { const q = { x: limita(x, -PONTA + .4, PONTA - .4), z: r }, e = Math.hypot(q.x - x, q.z - z); if (e < d - .2) { b = q; d = e; } } return b; }
export class Coisa {
  constructor(mapa) { this.mapa = mapa; this.x = XC; this.z = 0; this.t = 0; this.modo = 'some'; this.espera = 9 + Math.random() * 6; this.passo = 0; this.par = 0; this.resta = 0; this.fuga = 0; this.visto = 0; this.alvo = null; }
  // anda pelos dutos até o alvo, passando pelo corredor quando muda de sala
  anda(a, v, dt) { const l = linha(this), la = linha(a); let p = a; if (l !== la || l < 0 && la >= 0) { if (l >= 0 && Math.abs(this.x - XC) > .04) p = { x: XC, z: this.z }; else if (la >= 0 && Math.abs(this.z - a.z) > .04) p = { x: XC, z: a.z }; } const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz), k = Math.min(d, v * dt); if (d > .001) { this.x += dx / d * k; this.z += dz / d * k; } this.lado = Math.abs(dx) > Math.abs(dz); return k; }
  bate(v, fx) { const p = { x: this.x, z: this.z }; this.par = !this.par; Som.tom(this.par ? 118 : 96, .11, .5 * v, 'triangle', p, 58); Som.ruido(.06, .55 * v, this.par ? 1500 : 1150, 'bandpass', p); if (Math.random() < .3) setTimeout(() => Som.ruido(.09, .22 * v, 3400, 'bandpass', p), 70); if (fx && Math.random() < .4) fx(this.x, this.z, .25); }
  atualiza(dt, L, dir, fx) { // L = jogador; dir = para onde ele olha
    this.t += dt; const M = this.mapa.vent, vj = this.ax === undefined ? 0 : Math.hypot(L.x - this.ax, L.z - this.az) / Math.max(dt, .004); this.ax = L.x; this.az = L.z; this.vj = (this.vj || 0) + (Math.min(vj, 7) - (this.vj || 0)) * Math.min(1, dt * 5); this.espera -= dt; let andou = 0;
    if (this.fuga > 0) { this.fuga -= dt; M.olho = 0; andou = this.anda(this.alvo, 7.5, dt); if (this.fuga <= 0) { this.modo = 'some'; this.espera = 14 + Math.random() * 14; } }
    else if (this.modo === 'some') { M.olho = 0; if (this.espera <= 0) { const p = noDuto(L.x, L.z); if (linha(p) < 0) { this.x = XC; this.z = limita(p.z + (Math.random() < .5 ? -9 : 9), -23, 23); } else { this.z = p.z; this.x = limita(p.x + (p.x > 0 ? -9 : 9), -PONTA + 1, PONTA - 1); } this.modo = 'segue'; this.espera = 28 + Math.random() * 18; } }
    else if (this.modo === 'segue') { // copia você: anda quando você anda, e dá uns passos a mais depois que você para
      M.olho = 0; const p = noDuto(L.x, L.z), d = Math.hypot(p.x - this.x, p.z - this.z); if (this.vj > .7 || d > 5) this.resta = .75 + Math.random() * .5; else this.resta -= dt; if (this.resta > 0 && d > .5) andou = this.anda(p, d > 4 ? 6 : Math.max(2.4, this.vj * .95), dt); else if (this.resta < -2.6 && Math.random() < dt * .3) { this.resta = 0; const q = { x: this.x, z: this.z }; Som.ruido(1.1, .3, 900, 'bandpass', q); Som.tom(210, 1, .05, 'sawtooth', q, 150); if (fx) fx(this.x, this.z, .5); }
      if (this.espera < 0) { let b = null, bd = 9; for (const [x, z] of GRADES) { const e = Math.hypot(x - L.x, z - L.z); if (e > 2.6 && e < bd && this.mapa.mundo.ve(L.x, L.y + 1.6, L.z, x, 3, z)) { b = { x, z }; bd = e; } } if (b) { this.modo = 'espia'; this.alvo = b; this.espera = 14; this.visto = 0; } else this.espera = 3; } }
    else if (this.modo === 'espia') { // para numa grade e fica olhando. Se você encara, ela foge
      const d = Math.hypot(this.alvo.x - this.x, this.alvo.z - this.z); if (d > .05) andou = this.anda(this.alvo, 3, dt); else { M.x = this.x; M.z = this.z; M.lado = Math.abs(L.x - this.x) < Math.abs(L.z - this.z) ? 0 : 1; const pisca = this.t % 3.7 > .13 ? 1 : 0; M.olho = pisca * Math.min(1, (M.olho || 0) + dt * 1.5 + .001); const vx = this.x - L.x, vy = 3.25 - (L.y + 1.62), vz = this.z - L.z, l = Math.hypot(vx, vy, vz) || 1; if ((vx * dir.x + vy * dir.y + vz * dir.z) / l > .955) this.visto += dt; if (this.visto > .85 || l < 2.4) { this.fuga = 1.5; this.alvo = { x: XC, z: this.z > 0 ? -22 : 22 }; const q = { x: this.x, z: this.z }; Som.S.cria('chia2', .8, q, .8); Som.ruido(.2, .8, 900, 'lowpass', q); if (fx) fx(this.x, this.z, .8); } }
      if (this.espera < 0) { this.modo = 'segue'; this.espera = 20 + Math.random() * 15; } }
    if (andou) { this.passo += andou; const l = this.fuga > 0 ? .62 : .8; if (this.passo > l) { this.passo = 0; this.bate(this.fuga > 0 ? 1.1 : .85, fx); } }
  }
  estoura(i) { const [x, z] = GRADES[i]; this.x = x; this.z = z; this.modo = 'some'; this.fuga = 0; this.espera = 22 + Math.random() * 16; this.mapa.vent.olho = 0; }
}
/* ---------- anfitrião: de vez em quando ela desce ---------- */
export class Queda {
  constructor(S) { this.S = S; this.t = 34 + Math.random() * 20; this.g = -1; }
  tick(dt) {
    const S = this.S, h = S.h; if (!S.mapa.vent || !h || h.exped || !h.m.size && this.g < 0) return; if (this.g >= 0) { if ((this.t -= dt) > 0) return; const [x, z] = GRADES[this.g]; this.g = -1; this.t = 45 + Math.random() * 35; const k = h.fila.findIndex(t => t === 'zumbi' || t === 'corredor'); if (k >= 0) h.fila.splice(k, 1); h.nasce('corredor', { x, z, ry: Math.random() * 6 }); return; }
    if ((this.t -= dt) > 0) return; this.t = 4; if (h.m.size > 11) return; const g = h.gente().filter(q => !q.bot), q = g[Math.random() * g.length | 0]; if (!q) return; const c = GRADES.map(([x, z], i) => [i, Math.hypot(x - q.x, z - q.z)]).filter(([i, d]) => d > 2.8 && d < 9 && S.mundo.livre(GRADES[i][0], 0, GRADES[i][1], .4) && S.mundo.ve(q.x, q.y + 1.6, q.z, GRADES[i][0], 1.5, GRADES[i][1])); if (!c.length) return; this.g = c[Math.random() * c.length | 0][0]; this.t = 1.7; S.todos({ t: 'vent', g: this.g });
  }
}
