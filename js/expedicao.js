// Modo Expedição: sete ninhos espalhados pelo mundo aberto alimentam o Portal. Destruídos todos, ele abre e a Mãe sai.
// Herda os monstros da horda.js e roda só no aparelho do anfitrião.
import { MONSTROS, OLHO } from './config.js';
import { Horda } from './horda.js';
import { vidaMax } from './melhorias.js';
const r2 = v => Math.round(v * 100) / 100, PREMIO_NINHO = 120, VOLTA = 6;
export class Expedicao extends Horda {
  constructor(S) { super(S); this.exped = true; this.pausa = 0; this.onda = 1; this.passo = 0; this.bits = 0; this.calma = 1; this.tNasce = 8; this.tCalma = 0; this.fimT = 0; this.vidas = 4 + [...S.j.values()].filter(q => !q.bot).length; S.mapa.poeNinhos(true); }
  // resumo: [ninhos destruídos (bits), vidas, vida da Mãe %, passo (0 ninhos, 1 portal aberto, 2 chefe, 3 venceu), calma, ninhos acordados (bits), nível]
  resumo() { const c = this.mae; return [this.bits, this.vidas, c && c.vivo ? Math.max(1, Math.ceil(c.hp / c.max * 100)) : 0, this.passo, this.calma, this.acordados().reduce((b, m) => b | 1 << m.ni, 0), Math.round(this.onda)]; }
  ninhos() { return [...this.m.values()].filter(m => m.T.ninho); }
  acordados() { return this.ninhos().filter(m => m.des); }
  soltos() { return this.m.size - this.ninhos().length; }
  get mortos() { let n = 0; for (let b = this.bits; b; b >>= 1) n += b & 1; return n; }
  avisa(k, o = {}) { this.S.todos({ t: 'exp', k, ...o }); }
  comecaExp() {
    const S = this.S, jog = S.j.size, T = MONSTROS.ninho; this.pronta = 1; this.jog = jog;
    S.mapa.ninhos.forEach((n, i) => { const id = this.id++, hp = T.hp * (1 + (jog - 1) * .38); this.m.set(id, { id, tipo: 'ninho', T, ni: i, x: n.x, y: r2(n.y), z: n.z, yaw: 0, hp, max: hp, ult: hp, vivo: true, vx: 0, vz: 0, dorme: 0, at: 0, tc: 4, marco: .67, fora: 0 }); });
  }
  pensa(m, dt) { if (!m.T.ninho) super.pensa(m, dt); } // ninho não anda nem morde
  sorteia() { const n = this.mortos, x = Math.random(), gr = [...this.m.values()].filter(q => q.T.pesado && !q.T.ninho && !q.T.chefe).length; if (n >= 3 && !gr && x < .08 + n * .012) return 'matriarca'; if (n >= 1 && x > .86 - n * .015) return 'cuspe'; return x < .34 + n * .03 ? 'saltadora' : 'cria'; }
  acorda(m) { if (m.des) return; m.des = 1; m.fora = 0; m.tc = 3; this.tNasce = Math.min(this.tNasce, .8); this.avisa('acorda', { i: m.ni }); }
  fere(q, m, dano, a, cab) { this.quem = q; if (m.T.ninho && m.vivo) this.acorda(m); super.fere(q, m, dano, a, cab); }
  morreu(m) {
    const S = this.S, q = this.quem; if (m === this.mae) { this.passo = 3; this.fimT = 5; this.avisa('fecha'); this.limpaPerto(m, 400, q); return; } if (!m.T.ninho) return;
    this.bits |= 1 << m.ni; const n = this.mortos; this.onda = 1 + n * 1.2; this.vida = .8 + n * .06 + (S.j.size - 1) * .06; this.vidas++; this.tNasce = 24; this.limpaPerto(m, 45, q); // as crias do ninho caem junto com ele
    for (const o of S.j.values()) { S.paga(o, PREMIO_NINHO + n * 10); if (!o.vivo) S.nasce(o); else o.hp = Math.min(vidaMax(o.up), o.hp + 60); }
    const falta = S.mapa.ninhos.length - n; this.avisa('morto', { i: m.ni, f: falta, hp: this.gente().map(o => [o.id, o.hp]) }); if (!falta) { this.passo = 1; this.avisa('portal'); }
  }
  limpaPerto(m, r, q) { for (const o of [...this.m.values()]) if (o !== m && !o.T.ninho && !o.T.chefe && Math.hypot(o.x - m.x, o.z - m.z) < r) { o.vivo = false; this.m.delete(o.id); this.S.todos({ t: 'mm', v: o.id, k: q ? q.id : -1, a: 6, c: 0, kk: q ? q.k : 0, s: 0, m: 1 }); } this.pedras = []; }
  caiu(q) {
    const S = this.S; if (q.bot) { q.volta = S.t + 12; return VOLTA; } if (this.vidas > 0) { this.vidas--; q.volta = S.t + VOLTA; q.semVida = 0; return VOLTA; }
    q.volta = 1e9; q.semVida = 1; if (![...S.j.values()].some(o => !o.bot && (o.vivo || !o.semVida))) this.acaba = 1.4; return null;
  }
  chamaMae() {
    const S = this.S, C = S.mapa.casulos, i = S.mapa.casuloPortal, c = C[i], v = this.vida; this.passo = 2; this.vida = 1 + (S.j.size - 1) * .42; const cas = this.casulo; this.casulo = () => i; this.nasce('mae'); this.casulo = cas; this.vida = v; const m = this.mae = [...this.m.values()].pop(); m.dorme = 3.2; m.marco = .7; this.tNasce = 9; this.avisa('chefe');
  }
  tick(dt) {
    const S = this.S, W = S.mundo; if (this.acaba && (this.acaba -= dt) <= 0) { S.fim(); return; } if (!this.pronta) { this.vida = .8 + (S.j.size - 1) * .06; this.comecaExp(); }
    for (const q of S.j.values()) if (!q.vivo && S.t >= (q.volta || 0)) { q.semVida = 0; S.nasce(q); }
    if (this.fimT) { if ((this.fimT -= dt) <= 0) { this.venceu = true; S.fim(); } return; }
    const g = this.gente(), hum = g.filter(q => !q.bot), d = (m, L) => L.length ? Math.min(...L.map(q => Math.hypot(q.x - m.x, q.z - m.z))) : 99;
    for (const m of this.ninhos()) {
      const l = d(m, hum); if (!m.des) { if (l < 20) this.acorda(m); continue; } if (l > 48) { if ((m.fora += dt) > 8) { m.des = 0; this.avisa('dorme', { i: m.ni }); } } else m.fora = 0;
      if (m.hp < m.max * m.marco) { m.marco -= .33; for (let i = 0; i < 1 + this.jog / 2; i++) if (this.soltos() < 14) this.nasce(this.sorteia()); this.avisa('grita', { i: m.ni }); } // a cada terço de vida ele chama ajuda
      if ((m.tc -= dt) <= 0) { const q = g.filter(o => Math.hypot(o.x - m.x, o.z - m.z) < 21 && W.ve(m.x, m.y + 2.4, m.z, o.x, o.y + 1.2, o.z)).sort(() => Math.random() - .5)[0]; m.tc = q ? 3.6 + Math.random() * 1.6 - this.mortos * .15 : .8; if (q) { const L = Math.hypot(q.x - m.x, q.z - m.z), tv = .55 + L / 11, px = q.x + (q.vx || 0) * tv * .5, pz = q.z + (q.vz || 0) * tv * .5, p = { x: r2(px), y: r2(W.chao(px, q.y + .2, pz)), z: r2(pz), t: tv + .42, r: 1.9, d: 15 + this.mortos * 2, m }; this.pedras.push(p); S.todos({ t: 'pedra', id: m.id, a: 2, o: [r2(m.x), r2(m.y + 2.9), r2(m.z)], p: [p.x, p.y, p.z], v: r2(tv) }); } }
    }
    const ac = this.acordados().length, n = this.mortos;
    if (this.passo === 1 && hum.some(q => Math.hypot(q.x - S.mapa.portal.x, q.z - S.mapa.portal.z) < 17)) this.chamaMae();
    if (this.passo === 2) { const m = this.mae; if (m.hp < m.max * m.marco) { m.marco -= .28; m.vel *= 1.1; m.trava = 1.3; m.at = 0; this.avisa('maeGrita', { id: m.id }); for (let i = 0; i < 1.5 + this.jog / 2; i++) if (this.soltos() < 13) this.nasce(this.sorteia()); } }
    // crias chegam sem parar perto de um ninho acordado; na estrada aparecem poucas
    if ((this.tNasce -= dt) <= 0) { const teto = ac ? Math.min(13, 1.8 + this.jog * 1.2 + n * .35) : this.passo === 2 ? 1 + this.jog : Math.min(6, .8 + this.jog * .5 + n * .2); this.tNasce = ac ? Math.max(1.1, 5 - n * .22 - this.jog * .35) : this.passo === 2 ? 5 : 12 + Math.random() * 9; if (this.soltos() < teto && S.t > 6) this.nasce(this.sorteia()); }
    // calma: ninguém por perto. Dá para abrir a loja
    if ((this.tCalma -= dt) <= 0) { this.tCalma = .4; this.calma = !ac && this.passo < 2 && ![...this.m.values()].some(m => !m.T.ninho && d(m, g) < 24) ? 1 : 0; }
    this.avanca(dt);
  }
}
