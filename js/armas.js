// Modelos das armas, itens no chão e efeitos (balas, faíscas, sangue).
import { V, ITENS } from './config.js';
import { R } from './recursos.js';
const mat = c => new THREE.MeshLambertMaterial({ color: c }), ESC = mat(0x25272b), MAD = mat(0x6b4425), VER = mat(0x3f4a35);
// recorta a silhueta da arma e dá espessura; a foto cobre os dois lados
function perfil(d) {
  const s = new THREE.Shape(d.pontos.map(([x, y]) => new THREE.Vector2(x, y))); for (const f of d.furos || []) s.holes.push(new THREE.Path(f.map(([x, y]) => new THREE.Vector2(x, y)))); const g = new THREE.ExtrudeGeometry(s, { depth: d.grosso, bevelEnabled: false, steps: 1 }), p = g.attributes.position, uv = g.attributes.uv, [x0, y0, w, h] = d.caixa; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h);
  g.translate(0, 0, -d.grosso / 2); g.rotateY(-Math.PI / 2); const t = new THREE.Texture(d.foto); t.anisotropy = 4; t.needsUpdate = true; return new THREE.Mesh(g, [new THREE.MeshLambertMaterial({ map: t, emissive: 0x0a0a0b }), new THREE.MeshLambertMaterial({ color: 0x2b2d30 })]); // [lados com foto, borda lisa]
}
const bx = (g, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); };
const prontos = {};
export function modeloArma(i) { // cano apontando para +z
  if (!prontos[i] && R.perfil && R.perfil[i]) { prontos[i] = new THREE.Group(); prontos[i].add(perfil(R.perfil[i])); }
  if (!prontos[i]) { // sem a foto: modelo simples de blocos
    const g = prontos[i] = new THREE.Group();
    if (i === 1) { bx(g, ESC, 0, .03, .22, .04, .04, .62); bx(g, MAD, 0, -.02, .2, .06, .05, .2); bx(g, ESC, 0, .01, -.12, .055, .09, .24); bx(g, MAD, 0, -.04, -.32, .05, .1, .24); }
    else { bx(g, ESC, 0, .03, .34, .03, .03, .34); bx(g, VER, 0, .02, .1, .06, .08, .3); bx(g, ESC, 0, .02, -.12, .06, .1, .22); bx(g, ESC, 0, -.12, -.02, .04, .2, .08); bx(g, VER, 0, -.01, -.32, .05, .1, .22); bx(g, ESC, 0, .1, -.08, .03, .04, .16); }
  }
  return prontos[i].clone();
}
export function modeloItem(tipo) {
  const g = new THREE.Group(), it = ITENS[tipo], n = new THREE.Group();
  if (tipo === 'vida') { const b = new THREE.MeshBasicMaterial({ color: 0xe8ece8 }), v = new THREE.MeshBasicMaterial({ color: 0xe03020 }); bx(n, b, 0, 0, 0, .46, .34, .2); bx(n, v, 0, 0, .105, .24, .08, .01); bx(n, v, 0, 0, .105, .08, .24, .011); bx(n, v, 0, 0, -.105, .24, .08, .01); bx(n, v, 0, 0, -.105, .08, .24, .011); }
  else { const a = modeloArma(it.arma); a.scale.setScalar(1.15); a.position.z = -.12; n.add(a); }
  n.position.y = .9; g.add(n); g.userData.n = n;
  const m = new THREE.MeshBasicMaterial({ color: it.cor, transparent: true, opacity: .32, side: 2, depthWrite: false }), c = new THREE.Mesh(new THREE.CylinderGeometry(.42, .55, 1.7, 12, 1, true), m), a = new THREE.Mesh(new THREE.TorusGeometry(.6, .05, 5, 18), m); c.position.y = .85; a.rotation.x = Math.PI / 2; a.position.y = .08; g.add(c, a); return g;
}
export class Efeitos {
  constructor(cena) {
    this.cena = cena; this.v = []; this.gB = new THREE.BoxGeometry(.025, .025, 1).translate(0, 0, .5); this.gC = new THREE.BoxGeometry(.07, .07, .07);
    this.mB = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .8, fog: false, depthWrite: false }); this.mF = new THREE.MeshBasicMaterial({ color: 0xffd860, fog: false }); this.mS = new THREE.MeshBasicMaterial({ color: 0xa80c08 }); this.mP = new THREE.MeshLambertMaterial({ color: 0x9a9488 });
    this.clarao = new THREE.OctahedronGeometry(.13);
  }
  // marca de bala na parede (até 48; as mais velhas somem)
  marca(p, n) {
    const f = R.tex && R.tex.buraco; if (!f || !n) return; if (!this.mM) { const t = new THREE.Texture(f); t.needsUpdate = true; this.mM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); this.gM = new THREE.PlaneGeometry(1, 1); this.ms = []; this.im = 0; }
    let o = this.ms[this.im]; if (!o) { o = this.ms[this.im] = new THREE.Mesh(this.gM, this.mM); this.cena.add(o); } this.im = (this.im + 1) % 48; o.visible = true; o.position.set(p.x + n[0] * .012, p.y + n[1] * .012, p.z + n[2] * .012); o.lookAt(o.position.x + n[0], o.position.y + n[1], o.position.z + n[2]); o.rotateZ(Math.random() * 6.28); o.scale.setScalar(.2 + Math.random() * .08);
  }
  // nuvem de fumaça que cresce e some
  fumo(p, tam = .5, dur = .7, op = .4) {
    const f = R.tex && R.tex.fumaca; if (!f || this.v.filter(q => q.cresce).length > 26) return; if (!this.tF) { this.tF = new THREE.Texture(f); this.tF.needsUpdate = true; }
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tF, transparent: true, depthWrite: false, opacity: op, rotation: Math.random() * 6.28 })); o.position.copy(p); o.scale.setScalar(tam); this.add(o, dur); Object.assign(this.v[this.v.length - 1], { cresce: tam, op });
  }
  // poça onde alguém caiu
  poca(p) {
    const f = R.tex && R.tex.sangue; if (!f) return; if (!this.mPo) { const t = new THREE.Texture(f); t.needsUpdate = true; this.mPo = new THREE.MeshBasicMaterial({ map: t, color: 0x9a8c8c, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); this.gPo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.pos = []; this.ip = 0; }
    let o = this.pos[this.ip]; if (!o) { o = this.pos[this.ip] = new THREE.Mesh(this.gPo, this.mPo); this.cena.add(o); } this.ip = (this.ip + 1) % 10; o.visible = true; o.position.set(p.x, p.y + .015 + this.ip * .001, p.z); o.rotation.y = Math.random() * 6.28; o.scale.setScalar(1.7 + Math.random() * .6);
  }
  add(o, dur, v) { if (this.v.length > 160) this.tira(0); this.cena.add(o); this.v.push({ o, t: 0, dur, v }); }
  tira(i) { this.cena.remove(this.v[i].o); if (this.v[i].cresce) this.v[i].o.material.dispose(); this.v.splice(i, 1); }
  traco(a, b) { const d = a.distanceTo(b); if (d < 1) return; const m = new THREE.Mesh(this.gB, this.mB); m.position.copy(a); m.lookAt(b); m.scale.z = d; this.add(m, .06); }
  fogo(p) { const m = new THREE.Mesh(this.clarao, this.mF); m.position.copy(p); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); this.add(m, .05); }
  cubos(p, n, mt, f) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(this.gC, mt); m.position.copy(p); m.scale.setScalar(.5 + Math.random()); this.add(m, .5 + Math.random() * .4, V((Math.random() - .5) * f, Math.random() * f * .7, (Math.random() - .5) * f)); } }
  faisca(p) { this.cubos(p, 3, this.mP, 3); }
  sangue(p, n = 7) { this.cubos(p, n, this.mS, 4.5); }
  atualiza(dt) { for (let i = this.v.length - 1; i >= 0; i--) { const q = this.v[i]; q.t += dt; if (q.cresce) { const k = Math.min(1, q.t / q.dur); q.o.scale.setScalar(q.cresce * (1 + k * 1.6)); q.o.position.y += dt * .35; q.o.material.opacity = q.op * (1 - k) ** 1.4; } if (q.v) { q.v.y -= 14 * dt; q.o.position.addScaledVector(q.v, dt); if (q.o.position.y < .03) { q.o.position.y = .03; q.v.set(0, 0, 0); } } if (q.t > q.dur) this.tira(i); } }
  limpa() { while (this.v.length) this.tira(0); for (const o of [...this.ms || [], ...this.pos || []]) o.visible = false; }
}
