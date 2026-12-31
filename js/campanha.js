// Modo Campanha: segue as etapas da historia.js. Herda os monstros da horda.js e roda só no aparelho do anfitrião.
import { MONSTROS } from './config.js';
import { Horda } from './horda.js';
import { CAPS } from './historia.js';
import { vidaMax, PREMIO_ETAPA } from './melhorias.js';
const VOLTA = 5;
export class Campanha extends Horda {
  constructor(S) { super(S); const c = this.cap = S.sala.cap, C = this.C = CAPS[c]; this.camp = true; this.inicio = C.inicio; this.onda = 1 + c * .8; this.pausa = 0; this.i = -1; this.tNasce = 3; this.fimT = 0; this.vidas = 2 + [...S.j.values()].filter(q => !q.bot).length; this.fila = []; }
  get E() { return this.C.etapas[this.i]; }
  // resumo: [capítulo, progresso, vida do chefe, etapa, vidas]
  resumo() { const c = [...this.m.values()].filter(q => this.alvos && this.alvos.has(q.id)); return [this.cap, this.prog(), c.length ? Math.max(1, Math.ceil(c.reduce((s, q) => s + q.hp, 0) / this.hpT * 100)) : 0, this.i, this.vidas]; }
  prog() { const E = this.E; if (!E) return 0; return E.tipo === 'pegar' ? this.pts.filter(p => !p).length : E.tipo === 'segurar' ? Math.floor(this.t / E.s * 100) : E.tipo === 'matar' ? Math.min(this.k, E.n) : 0; }
  etapa() { return { t: 'etapa', i: this.i, c: this.cap, pts: this.pts || [] }; }
  proxima() {
    const S = this.S; this.i++; if (this.i) for (const q of S.j.values()) S.paga(q, PREMIO_ETAPA + this.cap * 10); const E = this.E; if (!E) { this.venceu = true; S.fim(); return; } this.t = 0; this.k = 0; this.pts = E.tipo === 'pegar' ? E.pts.map(p => [...p]) : []; this.alvos = null; const jog = S.j.size; this.vida = .8 + this.cap * .045 + this.i * .03 + (jog - 1) * .06; this.mult = 1 + (jog - 1) * .3;
    if (this.i) for (const q of S.j.values()) { if (!q.vivo) S.nasce(q); else q.hp = Math.min(vidaMax(q.up), q.hp + 50); } S.todos({ ...this.etapa(), hp: this.i ? [...S.j.values()].map(q => [q.id, q.hp]) : [] }); // cada etapa vencida cura a equipe
    if (E.tipo === 'chefe') { this.alvos = new Set(); this.hpT = 0; for (const k of E.quem) { const v = this.vida; this.vida = (MONSTROS[k].chefe ? .5 + this.cap * .035 : 1) * (1 + (jog - 1) * .35); this.nasce(k); this.vida = v; const m = [...this.m.values()].pop(); this.alvos.add(m.id); this.hpT += m.max; } this.tNasce = 6; } else this.tNasce = Math.min(this.tNasce, this.i ? 2 : 3);
  }
  morreu(m) { this.k++; if (this.alvos && this.alvos.has(m.id)) { this.alvos.delete(m.id); if (!this.alvos.size) this.fimT = 1.6; } }
  caiu(q) {
    if (q.bot) { q.volta = this.S.t + 12; q.semVida = 0; return VOLTA; } if (this.vidas > 0) { this.vidas--; q.volta = this.S.t + VOLTA; q.semVida = 0; return VOLTA; } q.volta = 1e9; q.semVida = 1; if (![...this.S.j.values()].some(o => !o.bot && (o.vivo || !o.semVida))) { this.acaba = 1.2; } return null;
  }
  sorteia() { const h = this.C.horda, x = Math.random(), gr = [...this.m.values()].filter(q => q.T.pesado).length < 1 + this.cap / 4; if (gr && x < h.golem) return 'golem'; if (gr && x > 1 - h.exp) return 'exp'; return Math.random() < h.corredor ? 'corredor' : 'zumbi'; }
  tick(dt) {
    const S = this.S; if (this.acaba && (this.acaba -= dt) <= 0) { S.fim(); return; } const hum = [...S.j.values()].filter(q => !q.bot); if (this.i < 0) { if (S.t > 1.2) this.proxima(); return; }
    for (const q of S.j.values()) if (!q.vivo && S.t >= q.volta) S.nasce(q); const E = this.E, viv = hum.filter(q => q.vivo), perto = (q, x, z, r) => Math.hypot(q.x - x, q.z - z) < r;
    if (E.tipo === 'pegar') { this.pts.forEach((p, i) => { if (!p) return; const q = viv.find(q => q.y < 1.2 && perto(q, p[0], p[1], 1.5)); if (q) { this.pts[i] = 0; S.todos({ t: 'pegou', i, id: q.id }); } }); if (this.pts.every(p => !p)) { this.proxima(); return; } }
    else if (E.tipo === 'segurar') { const n = viv.some(q => perto(q, E.p[0], E.p[1], E.r)); this.t = Math.max(0, this.t + (n ? dt : -dt * .15)); if (this.t >= E.s) { this.proxima(); return; } }
    else if (E.tipo === 'matar') { if (this.k >= E.n) { this.proxima(); return; } } else if (E.tipo === 'ir') { if (!E.voo && viv.some(q => perto(q, E.p[0], E.p[1], E.r))) { this.proxima(); return; } }
    if (this.fimT && (this.fimT -= dt) <= 0) { this.fimT = 0; this.proxima(); return; }
    // monstros chegam sem parar, mais rápido nas etapas de defesa
    const calor = E.tipo === 'segurar' || E.tipo === 'matar' ? 1.3 : E.tipo === 'chefe' ? .6 : 1, teto = Math.min(14, (3.6 + this.cap * .3) * this.mult * (E.tipo === 'chefe' ? .7 : calor > 1 ? 1.3 : 1));
    if ((this.tNasce -= dt) <= 0) { this.tNasce = Math.max(1, (4.2 - this.cap * .14) / calor / this.mult); if (this.m.size < teto) this.nasce(this.sorteia()); } this.avanca(dt);
  }
}
