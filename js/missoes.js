// Missões pela cidade, no Modo Monstros: tarefas em etapas que passam pelo posto, floresta, hospital e metrô. São opcionais e valem prêmio.
// Para mudar textos, lugares ou prêmios, mexa só em MISSOES. Etapas: pegar (pts = [x, z]) e segurar (ficar no círculo por s segundos)
import { vidaMax, maxGran, preco } from './melhorias.js';
export const MISSOES = [
  { nome: 'O COFRE DO POSTO', din: 260, item: 'arma5', ganha: 'lança-granadas', etapas: [
    { mapa: 'hospital', tipo: 'pegar', obj: 'cartao', txt: 'Ache o cartão do gerente', fala: 'O gerente do posto fugiu para o hospital com o cartão do cofre. Ele não saiu de lá.', pts: [[18.4, 15.6]] },
    { mapa: 'metro', tipo: 'segurar', txt: 'Ligue a energia da linha 3', fala: 'O cofre é elétrico. Religue o gerador dentro do trem e fique perto. O barulho vai chamar eles!', p: [-9, -8.6], r: 3.4, s: 25 },
    { mapa: 'posto', tipo: 'segurar', txt: 'Abra o cofre da loja', fala: 'Energia voltou. O cofre fica na loja do posto. Aguente até ele abrir!', p: [-1.7, -7.4], r: 3, s: 12 }] },
  { nome: 'SINAL NA MATA', din: 220, item: 'municao', ganha: 'munição, granadas e pilhas', etapas: [
    { mapa: 'posto', tipo: 'pegar', obj: 'celula', txt: 'Junte as baterias', fala: 'Tem um rádio velho na floresta. Com três baterias ele fala com o helicóptero.', pts: [[16.4, -18.2], [-20.4, -15], [4, -17]] },
    { mapa: 'floresta', tipo: 'segurar', txt: 'Chame o helicóptero', fala: 'Ligue as baterias perto da fogueira e segure a posição enquanto o sinal sobe!', p: [0, 0], r: 4.6, s: 28 },
    { mapa: 'hospital', tipo: 'pegar', obj: 'fusivel', txt: 'Pegue a caixa que caiu no hospital', fala: 'Eles soltaram uma carga! Caiu pelo telhado do hospital. Corre antes que estraguem tudo.', pts: [[-18.6, -8.6]] }] },
  { nome: 'A CURA', din: 240, item: 'vida', ganha: '+25 de vida máxima', etapas: [
    { mapa: 'floresta', tipo: 'pegar', obj: 'pagina', txt: 'Ache a fórmula nas cabanas', fala: 'O médico escondeu a fórmula na mata, em duas partes. Uma em cada cabana.', pts: [[-15.5, -11.6], [16.2, 11.2]] },
    { mapa: 'hospital', tipo: 'pegar', obj: 'amostra', txt: 'Recolha as amostras', fala: 'Agora o hospital. Preciso de três amostras do líquido verde.', pts: [[18.2, -14], [4.6, 18.6], [-18.6, -8.6]] },
    { mapa: 'metro', tipo: 'segurar', txt: 'Prepare a cura no trem', fala: 'O trem do metrô tem geladeira e energia. Misture lá dentro e não deixe ninguém chegar perto!', p: [-9, -8.6], r: 3.4, s: 30 }] }];
// roda só no aparelho do anfitrião
export class Missoes {
  constructor(S) { this.S = S; this.fila = [0, 1, 2].sort(() => Math.random() - .5); this.n = 0; this.k = -1; this.i = 0; this.pts = []; this.t = 0; this.espera = 14; this.ta = 0; }
  get E() { return this.k < 0 ? null : MISSOES[this.k].etapas[this.i]; }
  resumo() { const E = this.E; return E ? [this.k, this.i, this.pts, E.tipo === 'segurar' ? Math.floor(this.t / E.s * 100) : 0] : 0; }
  avisa(novo) { this.S.todos({ t: 'mis', m: this.resumo(), novo: novo ? 1 : 0 }); }
  abre() { const E = this.E; this.t = 0; this.susto = 0; this.pts = E.tipo === 'pegar' ? E.pts.map(p => [...p]) : []; this.avisa(1); }
  premia() {
    const S = this.S, M = MISSOES[this.k]; S.todos({ t: 'misok', k: this.k }); for (const q of S.j.values()) {
      if (q.bot) continue; S.paga(q, M.din + this.n * 40); if (!q.vivo) continue; q.hp = vidaMax(q.up); const manda = k => S.envia(q.id, { t: 'comprou', k, d: q.din, u: q.up, hp: q.hp, g: q.gran, e: q.esp, gratis: 1 });
      if (M.item === 'arma5') q.esp = 5; else if (M.item === 'vida') { if (preco(q.up, 'vida', 'on') !== null) q.up.vida = (q.up.vida || 0) + 1; q.hp = vidaMax(q.up); } else q.gran = maxGran(q.up); manda(M.item); manda('pilha');
    }
  }
  passa() { this.i++; if (this.E) { this.abre(); return; } this.premia(); this.k = -1; this.n++; this.espera = 35; this.avisa(); }
  tick(dt) {
    const S = this.S, h = S.h; if (!h || !h.onda) return; if (this.k < 0) { if ((this.espera -= dt) <= 0) { this.k = this.fila[this.n % 3]; this.i = 0; this.abre(); } return; }
    const E = this.E; if (S.sala.mapa !== E.mapa || S.voo || S.pas) return; const g = [...S.j.values()].filter(q => !q.bot && q.vivo && q.y < 1.4);
    if (E.tipo === 'pegar') { this.pts.forEach((p, i) => { if (!p) return; const q = g.find(q => Math.hypot(q.x - p[0], q.z - p[1]) < 1.5); if (!q) return; this.pts[i] = 0; S.todos({ t: 'pegou', i, id: q.id }); if (this.pts.every(p => !p)) this.passa(); else this.avisa(); }); return; }
    if (!g.some(q => Math.hypot(q.x - E.p[0], q.z - E.p[1]) < E.r)) return; this.t += dt; if (!this.susto && this.t > E.s * .25) { this.susto = 1; for (const k of ['corredor', 'zumbi', 'corredor']) if (h.m.size < 14) h.nasce(k); } // o barulho chama companhia
    if (this.t >= E.s) this.passa(); else if ((this.ta -= dt) <= 0) { this.ta = .5; this.avisa(); }
  }
}
