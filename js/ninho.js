// O ninho visto na tela. O corpo dele faz parte do mapa (ermo.js); aqui só chega o que acontece com ele: levou tiro, quanto resta de vida.
export class Ninho {
  constructor(T) { this.T = T; this.g = new THREE.Group(); this.alt = 2.6; this.v = 0; this.cai = null; this.tf = 0; this.manca = 0; this.k = null; }
  apanha(forte) { if (this.k) this.k.uN.value.y = forte ? 1 : .6; } vida(p) { if (this.k) this.k.uN.value.x = p / 100; }
  fere() {} morre() {} ataca() {} joga() { if (this.k) this.k.uN.value.y = .7; } atira() {} solta(c) { c.remove(this.g); }
  atualiza(dt, e, m) { if (!this.k && m.ninhos) this.k = m.ninhos.find(n => Math.hypot(n.x - e.x, n.z - e.z) < 1); this.g.position.set(e.x, e.y, e.z); return false; }
}
