// Regras da partida. Roda só no aparelho do anfitrião: vida, dano, placar, itens e bots são decididos aqui.
import { VERSAO, MAX_JOGADORES, VIDA, RENASCE, PROTECAO, ARMAS, ITENS, MAPAS, MODOS, LIMITES, OLHO, limita } from './config.js';
import { pensa } from './bots.js';
import { VISCERA, ARPAO, passo, PAVIO, GRANADA, LANCADA } from './explosivo.js';
import { vidaMax, maxGran, granInicio, limpaPerm, preco, CONSUMO, MELHORIAS, PRECO_ARMA } from './melhorias.js';
import { Horda } from './horda.js';
import { Campanha } from './campanha.js'; import { Expedicao } from './expedicao.js';
import { CAPS } from './historia.js'; import { DESTINOS, ALCANCE, longe } from './planetas.js'; import { naPorta } from './passagens.js'; import { Missoes } from './missoes.js'; import { Trilho } from './trem.js'; import { Vacuo } from './comporta.js'; import { Queda } from './ventilacao.js';
const NOMES = ['Jurandir', 'Marilene', 'Cabo Dias', 'Dona Cida', 'Toninho', 'Wesley', 'Gilson', 'Frentista'];
const num = (v, a, b) => { v = +v; return Number.isFinite(v) ? limita(v, a, b) : 0; }, r2 = v => Math.round(v * 100) / 100;

const PREMIO_LUGAR = 60;
export class Servidor {
  constructor(envia, sala) { this.envia = envia; this.sala = { modo: 'mata', mapa: 'posto', tempo: 5, abates: 20, ondas: 10, bots: 0, cap: 0, ...sala }; if (!CAPS[this.sala.cap]) this.sala.cap = 0; if (this.sala.modo === 'campanha') this.sala.mapa = CAPS[this.sala.cap].mapa; if (this.sala.modo === 'exped') this.sala.mapa = 'ventre'; if (!MODOS[this.sala.modo]) this.sala.modo = 'mata'; this.h = null; this.j = new Map(); this.fase = 'lobby'; this.t = 0; this.itens = []; }
  todos(m, v) { this.envia(null, m, v); }
  estado() { return { t: 'sala', fase: this.fase, sala: this.sala, resta: this.resta || 0, j: [...this.j.values()].map(q => ({ id: q.id, nome: q.nome, cor: q.cor, co: q.co, bot: q.bot ? 1 : 0, k: q.k, m: q.m, vivo: q.vivo ? 1 : 0 })), itens: this.itens.map(i => i.volta > 0 ? 0 : 1), h: this.h ? this.h.resumo() : 0, mi: this.mi ? this.mi.resumo() : 0, cp: this.vacuo ? this.vacuo.resumo() : 0, e: this.h && this.h.camp && this.h.i >= 0 ? this.h.etapa() : 0, v: this.voo ? [this.voo.id, this.voo.p, this.voo.d, this.voo.geral ? 1 : 0] : 0 }; }
  avisa() { this.todos(this.estado()); }
  cria(id, nome, cor, bot, co) {
    nome = String(nome || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 12) || 'Soldado'; const usados = [...this.j.values()]; let n = nome, i = 2; while (usados.some(q => q.nome === n)) n = nome.slice(0, 10) + i++;
    cor = num(cor, 0, 7) | 0; for (let k = 0; k < 8 && usados.some(q => q.cor === cor); k++) cor = (cor + 1) % 8;
    const q = { id, nome: n, cor, co: co ? 1 : 0, bot, k: 0, m: 0, hp: VIDA, vivo: false, volta: 0, prot: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fl: 0, arma: 0, n: 0, ult: -9 }; this.j.set(id, q); return q;
  }
  entra(id, m) {
    if (this.j.has(id)) return;
    if (m.v !== VERSAO) { this.envia(id, { t: 'tchau', m: 'Sua versão do jogo é diferente da do anfitrião. Atualize a página.' }); return; }
    if (this.j.size >= MAX_JOGADORES) { const b = [...this.j.values()].reverse().find(q => q.bot); if (!b) { this.envia(id, { t: 'tchau', m: 'A sala está cheia (8 jogadores).' }); return; } this.j.delete(b.id); }
    const q = this.cria(id, m.nome, m.cor, undefined, m.co); q.perm = limpaPerm(m.perm); this.zera(q); this.envia(id, { t: 'eu', id }); this.avisa(); this.todos({ t: 'msg', m: q.nome + ' entrou' }); if (this.fase === 'jogo') this.nasce(q);
  }
  // dinheiro e melhorias do começo da partida. Quem entra no meio das ondas ganha uma ajuda
  zera(q) { const c = this.h && this.h.camp; q.up = c && q.perm ? { ...q.perm.up } : {}; q.ini = c && q.perm ? q.perm.arma : 0; q.din = this.h && !c && !q.bot ? Math.max(0, this.h.onda - 1) * 70 : 0; }
  corpo(q) { q.hp = vidaMax(q.up); q.gran = granInicio(q.up); q.esp = q.ini || 0; }
  avisaNasce(q) { this.todos({ t: 'nasce', id: q.id, x: q.x, z: q.z, yaw: r2(q.yaw), n: q.n, ...(this.h ? { hp: q.hp, g: q.gran, e: q.esp, u: q.up, d: q.din || 0 } : {}) }); }
  paga(q, n) { if (q.bot) return; q.din = (q.din || 0) + Math.round(n); this.envia(q.id, { t: 'din', d: q.din, n: Math.round(n) }); }
  // compra na loja das ondas: só no intervalo
  compra(q, k) {
    const h = this.h; if (!h || h.camp || !(h.exped ? h.calma : h.pausa > 0) || !h.onda || !q.vivo) return; k = String(k); let p = null, f = null;
    if (MELHORIAS[k]) { p = preco(q.up, k, 'on'); f = () => { q.up[k] = (q.up[k] || 0) + 1; if (k === 'vida') q.hp += 25; if (k === 'gran') q.gran++; }; }
    else if (k === 'cura') { if (q.hp < vidaMax(q.up)) { p = CONSUMO.cura.on; f = () => { q.hp = vidaMax(q.up); }; } } else if (k === 'granadas') { if (q.gran < maxGran(q.up)) { p = CONSUMO.granadas.on; f = () => { q.gran = Math.min(maxGran(q.up), q.gran + 2); }; } } else if (k === 'pilha') { p = CONSUMO.pilha.on; f = () => {}; } else if (k === 'municao') { if (q.esp) { p = CONSUMO.municao.on; f = () => {}; } }
    else if (/^arma[1-57]$/.test(k)) { const a = +k[4]; if (q.esp !== a) { p = PRECO_ARMA[a].on; f = () => { q.esp = a; }; } }
    if (p === null || p > q.din) return; q.din -= p; f(); this.envia(q.id, { t: 'comprou', k, d: q.din, u: q.up, hp: q.hp, g: q.gran, e: q.esp });
  }
  saiu(id) { const q = this.j.get(id); if (!q) return; if (this.voo && this.voo.id === id) this.larga(); this.j.delete(id); this.todos({ t: 'msg', m: q.nome + ' saiu' }); this.ajustaBots(); this.avisa(); }
  ajustaBots() {
    const humanos = [...this.j.values()].filter(q => !q.bot).length, quer = Math.min(this.sala.bots, MAX_JOGADORES - humanos), bots = [...this.j.values()].filter(q => q.bot);
    while (bots.length > quer) this.j.delete(bots.pop().id);
    for (let i = 0, c = bots.length; c < quer && i < 8; i++) if (!this.j.has(100 + i)) { const q = this.cria(100 + i, NOMES[i], i + 3, {}, i % 2); c++; if (this.fase === 'jogo') this.nasce(q); }
  }
  muda(s) { if (this.fase === 'jogo') return; if (MAPAS[s.mapa]) this.sala.mapa = s.mapa; if (MODOS[s.modo]) this.sala.modo = s.modo; if (s.cap !== undefined && CAPS[+s.cap]) this.sala.cap = +s.cap; if (this.sala.modo === 'campanha') this.sala.mapa = CAPS[this.sala.cap].mapa; if (this.sala.modo === 'exped') this.sala.mapa = 'ventre'; for (const k in LIMITES) if (LIMITES[k].includes(+s[k])) this.sala[k] = +s[k]; this.ajustaBots(); this.avisa(); }
  inicia(mapa) {
    this.voo = this.pas = null; this.tPas = 0; this.trilho = new Trilho(this); this.vacuo = new Vacuo(this); this.queda = new Queda(this); this.mapa = mapa; this.mundo = mapa.mundo; this.achados = new Set(); this.fase = 'jogo'; this.h = this.sala.modo === 'monstros' ? new Horda(this) : this.sala.modo === 'campanha' ? new Campanha(this) : this.sala.modo === 'exped' ? new Expedicao(this) : null; this.resta = this.sala.tempo * 60; this.t = 0; this.mi = this.sala.modo === 'monstros' ? new Missoes(this) : null; this.itens = this.poeItens(mapa); this.ajustaBots();
    for (const q of this.j.values()) { Object.assign(q, { k: 0, m: 0, vivo: false, volta: 0, seq: 0 }); this.zera(q); } this.avisa(); this.gr = []; this.idG = 1; this.todos({ t: 'ini' }); for (const q of this.j.values()) this.nasce(q);
  }
  poeItens(m) { return m.itens.map(([tipo, x, y, z]) => ({ tipo, x, y, z, volta: tipo === 'pilha' && !this.h ? 1e9 : 0 })); } // no mata-mata a lanterna não gasta
  // voo: um jogador assume os comandos e, no pouso, a partida inteira continua no destino. geral = todos embarcam junto
  pilota(q, d) {
    const E = this.h && this.h.camp ? this.h.E : null, P = this.mapa.embarque; if (this.h && this.h.camp) d = 'marte'; if (this.voo || this.pas || !P || !q.vivo || !DESTINOS[d] || d === this.mapa.id || longe(P, q.x, q.z) > ALCANCE[P.t] + 1.6 || this.h && this.h.camp && !(E && E.voo)) return;
    const geral = !(this.mapa.id === 'nave' && d === 'marte'); this.voo = { id: q.id, p: 0, t: performance.now(), d, geral }; if (P.t === 'console') Object.assign(q, { x: 0, y: 0, z: -22.9, yaw: Math.PI }); for (const o of this.j.values()) if (o === q || geral) o.prot = 1e9; if (geral) this.gr = []; this.todos({ t: 'pilota', id: q.id, x: q.x, z: q.z, d, g: geral ? 1 : 0 });
  }
  larga() { if (!this.voo) return; for (const q of this.j.values()) if (q.prot > 1e8) q.prot = this.t + 3; this.voo = null; this.todos({ t: 'pilota', id: -1 }); }
  pousa(q) {
    const V_ = this.voo; if (performance.now() - V_.t < 12000) return; const pil = q.id; if (this.h && this.h.camp) { this.voo = null; q.prot = this.t + 3; this.h.proxima(); return; } this.voo = null; this.leva(q.id, V_.d);
  }
  // porta de um lugar para outro: quem abre avisa a equipe e, em seguida, todos atravessam juntos
  passa(q, i) { // i = número da porta, ou 100 para embarcar no trem parado
    const T = i === 100 && this.mapa.passagens ? this.trilho.porta(q) : null, P = T || (this.mapa.passagens || [])[i]; if (!P || this.voo || this.pas || !q.vivo || this.t < this.tPas || this.h && (this.h.camp || this.h.exped) || !T && !naPorta(P, q.x, q.y, q.z, 1.2)) return;
    const s = [...this.j.values()].filter(o => !o.bot).length > 1 ? 3.5 : T ? 2.6 : .7; this.pas = { id: q.id, d: P.d, t: this.t + s, v: T ? T.i + 1 : 0 }; if (T) q.prot = this.t + s + 2; this.todos({ t: 'passa', id: q.id, d: P.d, s, ...(T ? { v: T.i + 1, x: r2(T.x) } : {}) });
  }
  // troca o mapa com a partida andando. porta = veio a pé, e chega pela porta do outro lado
  leva(pil, d, porta, vagao) {
    if (!this.troca) return; const de = this.mapa.id; this.origem = this.origem || this.sala.mapa; this.sala.mapa = d; this.mapa = this.troca(d, 1); this.mundo = this.mapa.mundo; this.achados = new Set(); this.gr = []; this.itens = this.poeItens(this.mapa); if (this.h) this.h.mudaMapa(de, d); this.tPas = this.t + 4; const ch = porta && (this.mapa.passagens || []).find(p => p.d === de);
    const perto = ch ? ch.chega : this.mapa.embarque ? this.mapa.embarque.chega : this.mapa.nascer.map(([x, z]) => [x, z, 0]), espalha = !this.h, longe_ = [...this.mapa.nascer].sort(() => Math.random() - .5); let i = 1; const pos = [];
    for (const o of this.j.values()) { o.prot = 0; if (!o.vivo) continue; const p = o.id === pil ? perto[0] : espalha ? longe_[i++ % longe_.length] : perto[i++ % perto.length]; Object.assign(o, { x: p[0], z: p[1], y: r2(this.mundo.chao(p[0], (p[3] || this.mundo.terra(p[0], p[1])) + .3, p[1])), yaw: p.length > 2 ? p[2] : Math.atan2(-p[0], -p[1]), pitch: 0, n: o.n + 1, prot: this.t + 5, ultPos: this.t }); if (o.bot) Object.assign(o.bot, { cam: null, alvo: null, vendo: 0 }); pos.push([o.id, r2(o.x), o.y, r2(o.z), r2(o.yaw), o.n]); }
    this.todos({ ...this.estado(), t: 'muda', pos, id: pil, ...(porta ? { de } : {}), ...(vagao ? { v: vagao } : {}) });
  }
  volta() { if (this.origem) { this.sala.mapa = this.origem; this.origem = null; } this.voo = this.pas = null; } // a próxima partida começa de novo no mapa escolhido
  lobby() { this.volta(); this.fase = 'lobby'; this.h = null; for (const q of this.j.values()) q.vivo = false; this.avisa(); }
  nasce(q) {
    if (this.h) { this.nasceJunto(q); return; }
    const vivos = [...this.j.values()].filter(o => o !== q && o.vivo), pts = this.mapa.nascer.map(([x, z]) => ({ x, z, d: vivos.length ? Math.min(...vivos.map(o => Math.hypot(o.x - x, o.z - z) + (this.mundo.ve(o.x, o.y + OLHO, o.z, x, 1.2, z) ? 0 : 14))) : Math.random() * 40 })).sort((a, b) => b.d - a.d), p = pts[Math.random() * Math.min(3, pts.length) | 0];
    Object.assign(q, { x: p.x, y: 0, z: p.z, yaw: Math.atan2(-p.x, -p.z), pitch: 0, vivo: true, prot: this.t + PROTECAO, arma: 0, n: q.n + 1, ultPos: this.t }); this.corpo(q); if (q.bot) q.bot = { mun: 7 };
    this.avisaNasce(q);
  }
  // Modo Monstros: a equipe nasce perto uma da outra e longe dos monstros
  nasceJunto(q) {
    const am = [...this.j.values()].filter(o => o !== q && o.vivo), mo = [...this.h.m.values()], pts = this.mapa.nascer.map(([x, z]) => ({ x, z, n: (am.length ? -Math.min(...am.map(o => Math.hypot(o.x - x, o.z - z))) : this.h.camp ? -Math.hypot(...(this.t < 3 ? [this.h.inicio[0] - x, this.h.inicio[1] - z] : [q.x - x, q.z - z])) * (this.t < 3 ? 3 : .5) : Math.random() * 9) + (mo.length ? Math.min(12, ...mo.map(o => Math.hypot(o.x - x, o.z - z))) * 2.5 : 0) + (am.some(o => Math.hypot(o.x - x, o.z - z) < 1) ? -40 : 0) })).sort((a, b) => b.n - a.n), p = pts[0];
    if (this.mapa.vasto && (am.length || this.h.exped && this.t > 5 && q.n > 0)) { const c = am.find(o => !o.bot) || am[0] || q, w = this.mundo.perto(c.x, c.z, ...(c === q ? [18, 30] : [3, 9])); if (w) [p.x, p.z] = w; } // no mundo aberto você volta ao lado da equipe
    Object.assign(q, { x: p.x, y: r2(this.mundo.chao(p.x, this.mundo.terra(p.x, p.z), p.z)), z: p.z, yaw: Math.atan2(-p.x, -p.z), pitch: 0, vivo: true, prot: this.t + PROTECAO + 1, arma: 0, n: q.n + 1, ultPos: this.t }); this.corpo(q); if (q.bot) q.bot = { mun: 7 }; this.avisaNasce(q);
  }
  recebe(id, m) {
    if (m.t === 'oi') { this.entra(id, m); return; } const q = this.j.get(id); if (!q) return;
    if (m.t === 'perm') { if (this.fase !== 'jogo') q.perm = limpaPerm(m.perm); return; }
    if (m.t === 'ping') { this.envia(id, { t: 'pong', a: m.a }, true); return; }
    if (this.fase !== 'jogo') return;
    if (m.t === 'p') { // posição: ignora a de antes de renascer e saltos impossíveis
      if (!q.vivo || m.n !== q.n || !Array.isArray(m.p)) return; const [x, y, z, yaw, pitch, fl, arma] = m.p, nx = num(x, -200, 200), nz = num(z, -200, 200), dt = Math.max(.05, this.t - q.ultPos);
      if (Math.hypot(nx - q.x, nz - q.z) > 9 * dt + 2.5) { this.envia(id, { t: 'volta', x: q.x, y: q.y, z: q.z }); q.ultPos = this.t; return; }
      q.x = nx; q.y = num(y, 0, 40); q.z = nz; q.yaw = num(yaw, -1e4, 1e4); q.pitch = num(pitch, -1.5, 1.5); q.fl = num(fl, 0, 15) | 0; q.arma = arma && q.esp === arma ? arma : 0; q.ultPos = this.t;
    } else if (m.t === 'tiro') this.tiro(q, m); else if (m.t === 'pega') this.pega(q, m.i | 0); else if (m.t === 'gran') this.granada(q, m); else if (m.t === 'compra') this.compra(q, m.k); else if (m.t === 'pilota') this.pilota(q, m.d); else if (m.t === 'passa') this.passa(q, m.i | 0); else if (m.t === 'comp') this.vacuo.abre(q, m.i | 0); else if (this.voo && this.voo.id === q.id && (m.t === 'larga' || m.t === 'voo' || m.t === 'chega')) { if (m.t === 'larga') this.larga(); else if (m.t === 'chega') this.pousa(q); else { this.voo.p = Math.max(this.voo.p, num(m.p, 0, 1)); this.todos({ t: 'voo', p: this.voo.p, ...(this.voo.geral && Array.isArray(m.e) ? { e: m.e.slice(0, 20).map(Number) } : {}) }, true); } } else if (m.t === 'pronto' && this.h && this.h.pronto) this.h.pronto(q);
  }
  tiro(q, m) {
    const a = m.a | 0, A = ARMAS[a]; if (!A || a > 4 || !q.vivo || (a && q.esp !== a) ) return; const ag = performance.now() / 1000; q.cad = Math.max(q.cad || 0, ag) + A.int * .85; if (q.cad - ag > A.int + .4) { q.cad -= A.int * .85; return; } q.ult = this.t; q.prot = 0;
    const lim = v => Array.isArray(v) && v.length === 3 ? v.map(n => r2(num(n, -200, 200))) : null, o = lim(m.o), f = (Array.isArray(m.f) ? m.f : []).slice(0, A.balas).map(lim).filter(Boolean); if (!o) return;
    this.todos({ t: 'tiro', id: q.id, a, o, f }); let sobra = A.balas;
    for (const h of (Array.isArray(m.h) ? m.h : []).slice(0, 8)) {
      const v = this.h ? this.h.m.get(h[0]) : this.j.get(h[0]), c = limita(h[1] | 0, 0, sobra); sobra -= c; const cab = limita(h[2] | 0, 0, sobra); sobra -= cab; if (!v || v === q || !v.vivo || !(c + cab)) continue;
      const d = Math.hypot(v.x - q.x, v.z - q.z); if (d > A.alc + 3) continue;
      const olho = q.y + OLHO, ve = [[0, 1.65], [0, 1.1], [0, .4], [.45, 1.2], [-.45, 1.2]].some(([l, y]) => this.mundo.ve(q.x, olho, q.z, v.x + l * (v.z - q.z) / (d || 1), v.y + y, v.z - l * (v.x - q.x) / (d || 1))); if (!ve) continue;
      this.fere(q, v, this.danoDe(a, c, cab, d), a, cab > 0);
    }
  }
  // granada de mão (a = 6) ou do lança-granadas (a = 5): o voo e a explosão são calculados aqui
  granada(q, m) {
    const a = m.a === 5 || m.a === 7 || m.a === 8 ? m.a : 6, lim = (v, n) => Array.isArray(v) && v.length === 3 ? v.map(k => num(k, -n, n)) : null, o = lim(m.o, 200), v = lim(m.v, 40); if (!q.vivo || !o || !v || Math.hypot(o[0] - q.x, o[2] - q.z) > 3 || Math.abs(o[1] - q.y) > 3) return;
    const ag = performance.now() / 1000; if (ag < (q.cadG || 0)) return; if (a !== 6 ? q.esp !== a : !(q.gran > 0)) return; q.cadG = ag + (a === 5 ? .7 : a === 7 ? .33 : a === 8 ? 1.1 : .55); if (a === 6) q.gran--; q.prot = 0; this.lanca(q, a, o, v);
  }
  lanca(q, a, o, v) { const M = a === 5 ? 27 : a === 7 ? VISCERA.vel + 2 : a === 8 ? ARPAO.vel + 2 : 17, k = Math.min(1, M / (Math.hypot(...v) || 1)), g = { id: this.idG++, a, q, x: o[0], y: o[1], z: o[2], vx: v[0] * k, vy: v[1] * k, vz: v[2] * k, t: a !== 6 ? 4 : PAVIO }; this.gr.push(g); this.todos({ t: 'gran', id: q.id, g: g.id, a, o: o.map(r2), v: [g.vx, g.vy, g.vz].map(r2) }); }
  moveGranadas(dt) {
    this.infecta(dt);
    for (const g of [...this.gr]) { let fim = false; const np = g.a === 6 ? 3 : Math.max(3, Math.ceil(Math.hypot(g.vx, g.vy, g.vz) * dt / .25)); /* passos curtos: o tiro rápido não pula ninguém */ for (let i = 0; i < np && !fim; i++) { const b = passo(this.mundo, g, dt / np); if (g.a !== 6) { fim = b; for (const v of this.h ? this.h.m.values() : this.j.values()) if (v !== g.q && v.vivo && Math.hypot(v.x - g.x, v.z - g.z) < (v.T ? v.T.raio + .25 : .5) && g.y > v.y && g.y < v.y + (v.T ? Math.max(2.3 * v.T.esc, v.T.alto || 0) : 1.85)) { fim = true; g.alvo = v; } } } if ((g.t -= dt) <= 0 || g.y < -5) fim = true; if (fim) { this.gr.splice(this.gr.indexOf(g), 1); this.explode(g); if (this.fase !== 'jogo') return; } }
  }
  // bola da Víscera: dano em quem levou, respingo em quem está perto, e todos ficam infectados
  estoura(g) {
    const p = [g.x, g.y, g.z], v = g.alvo && g.alvo.vivo ? g.alvo : null, A = ARMAS[7]; this.todos({ t: 'visc', g: g.id, p: p.map(r2), q: v ? 1 : 0 }); const cab = v && g.y > v.y + (v.T ? v.T.partes[0][0] - v.T.partes[0][1] : 1.5);
    for (const o of this.h ? [...this.h.m.values()] : [...this.j.values()]) { if (!o.vivo || o === g.q) continue; const alt = o.T ? 1.2 * o.T.esc : 1, d = Math.max(0, Math.hypot(o.x - p[0], o.y + alt - p[1], o.z - p[2]) - (o.T ? o.T.raio : .3)); if (o !== v && (d > VISCERA.raio || !this.mundo.ve(p[0] - g.vx * .004, p[1] + .1, p[2] - g.vz * .004, o.x, o.y + alt, o.z))) continue; o.praga = { q: g.q, t: VISCERA.dura, s: VISCERA.cada, n: o.n }; this.fere(g.q, o, o === v ? Math.round(A.dano * (cab ? A.cab : 1)) : Math.round(VISCERA.dano * (1 - d / VISCERA.raio * .6)), 7, o === v && cab); if (this.fase !== 'jogo') return; }
  }
  // arpão: dano alto em um só, e o cabo arrasta quem não for pesado demais
  crava(g) {
    const v = g.alvo && g.alvo.vivo ? g.alvo : null, cab = !!v && g.y > v.y + (v.T ? v.T.partes[0][0] - v.T.partes[0][1] : 1.5) && (!v.T || !v.T.nada); this.todos({ t: 'arp', g: g.id, p: [g.x, g.y, g.z].map(r2), q: v ? v.id : -1, m: v && v.T ? 1 : 0 }); if (!v) return;
    this.fere(g.q, v, Math.round(ARMAS[8].dano * (cab ? ARMAS[8].cab : 1)), 8, cab); if (!v.vivo || !v.T || v.T.ninho) return; if (v.T.pesado) v.trava = Math.max(v.trava || 0, .7); else v.puxa = { q: g.q, t: ARPAO.puxa };
  }
  infecta(dt) { for (const o of this.h ? [...this.h.m.values()] : [...this.j.values()]) { const P = o.praga; if (!P) continue; if (!o.vivo || o.n !== P.n || !this.j.has(P.q.id) || (P.t -= dt) < -.05) { o.praga = null; continue; } if ((P.s -= dt) <= 0) { P.s += VISCERA.cada; this.fere(P.q, o, VISCERA.praga, 7, false); if (this.fase !== 'jogo') return; } } }
  explode(g) {
    if (g.a === 7) { this.estoura(g); return; } if (g.a === 8) { this.crava(g); return; }
    const E = g.a === 5 ? LANCADA : GRANADA, p = [g.x, g.y + .15, g.z]; this.todos({ t: 'bum', g: g.id, p: p.map(r2), r: E.raio }); const alvos = this.h ? [...this.h.m.values()] : [...this.j.values()]; if (this.h && g.q.vivo) alvos.push(g.q);
    for (const v of alvos) { if (!v.vivo) continue; const alt = v.T ? 1.2 * v.T.esc : 1, d = Math.max(0, Math.hypot(v.x - p[0], v.y + alt - p[1], v.z - p[2]) - (v.T ? v.T.raio : .3)); if (d > E.raio || !this.mundo.ve(...p, v.x, v.y + alt, v.z) && !this.mundo.ve(p[0], p[1] + .5, p[2], v.x, v.y + alt + .5, v.z)) continue; const dano = Math.round(E.dano * (1 - d / E.raio) ** .75 * (v === g.q ? this.h ? .3 : .6 : 1)); if (this.h && !v.T) this.h.morde({ id: v.id, tipo: 'propria' }, v, dano); else this.fere(g.q, v, dano, g.a, false); if (this.fase !== 'jogo') return; }
  }
  danoDe(a, corpo, cab, d) { const A = ARMAS[a], k = a === 1 ? limita(1 - (d - 7) / 16, .2, 1) : a === 2 ? limita(1.1 - d / 90, .7, 1) : a === 3 ? limita(1.15 - d / 45, .45, 1) : 1; return Math.round((corpo + cab * A.cab) * A.dano * k); }
  fere(q, v, dano, a, cab) {
    if (this.h) { if (v.T && this.fase === 'jogo') this.h.fere(q, v, dano, a, cab); return; }
    if (!v.vivo || this.t < v.prot || dano <= 0 || this.fase !== 'jogo') return; v.hp -= dano; this.todos({ t: 'dano', v: v.id, de: q.id, hp: Math.max(0, v.hp), d: dano, c: cab ? 1 : 0 });
    if (v.bot) { v.bot.alvo = q.id; v.bot.viu = this.t; }
    if (v.hp > 0) return; v.vivo = false; v.volta = this.t + RENASCE; v.m++; if (q !== v) { q.k++; q.seq = (q.seq || 0) + 1; } v.seq = 0;
    this.todos({ t: 'morte', v: v.id, k: q.id, a, c: cab ? 1 : 0, vk: v.k, vm: v.m, kk: q.k, km: q.m, s: q.seq }); if (q.k >= this.sala.abates) this.fim();
  }
  pega(q, i) {
    const it = this.itens[i]; if (!it || it.volta > 0 || !q.vivo || Math.hypot(it.x - q.x, it.z - q.z) > 3 || Math.abs(it.y - q.y) > 2) return; const I = ITENS[it.tipo];
    if (it.tipo === 'vida') { if (q.hp >= vidaMax(q.up)) return; q.hp = Math.min(vidaMax(q.up), q.hp + 50); } else if (it.tipo === 'granada') { if (q.gran >= maxGran(q.up)) return; q.gran = Math.min(maxGran(q.up), q.gran + 2); } else if (I.arma) q.esp = I.arma;
    it.volta = I.volta; if (q.bot && I.arma) { q.arma = I.arma; q.bot.mun = ARMAS[I.arma].pente; q.bot.res = ARMAS[I.arma].reserva; } this.todos({ t: 'item', i, on: 0, id: q.id, hp: q.hp, g: q.gran });
  }
  fim() { this.volta(); this.fase = 'fim'; this.todos({ t: 'fim', ...(this.h ? { modo: this.sala.modo, onda: this.h.onda, cap: this.sala.cap, ...(this.h.exped ? { n: this.h.mortos, s: Math.round(this.t) } : {}), venceu: this.h.venceu ? 1 : 0 } : {}) }); this.avisa(); }
  tick(dt) {
    if (this.fase !== 'jogo') return; this.t += dt; if (this.pas && this.t >= this.pas.t) { const p = this.pas; this.pas = null; this.leva(p.id, p.d, 1, p.v); return; } if (this.voo && this.voo.geral) { if ((this.tv = (this.tv || 0) + 1) % 10 === 0) this.todos({ t: 's', T: Math.round(this.t * 1000), r: Math.ceil(this.resta), j: [], ...(this.h ? { h: this.h.resumo() } : {}) }, true); return; } // todos a bordo: o resto do mundo espera
    this.moveGranadas(dt); if (this.fase !== 'jogo') return; if (this.h) { if (!this.voo || this.h.gente().length) this.h.tick(dt); if (this.fase !== 'jogo') return; if (this.mi) this.mi.tick(dt); } else if (!this.voo) this.resta -= dt; // sozinho no comando, o perigo espera if (!this.h && this.resta <= 0) { this.resta = 0; this.fim(); return; }
    this.itens.forEach((it, i) => { if (it.volta > 0 && (it.volta -= dt) <= 0) this.todos({ t: 'item', i, on: 1 }); });
    for (const q of [...this.j.values()]) { if (!q.vivo) { if (!this.h && this.t >= q.volta) this.nasce(q); } else if (q.bot) pensa(this, q, dt); if (this.fase !== 'jogo') return; }
    this.trilho.tick(dt); if (this.fase !== 'jogo') return; this.vacuo.tick(dt); if (this.fase !== 'jogo') return; this.queda.tick(dt);
    // quem chega primeiro a um lugar do mundo aberto descobre para todos
    if (this.mapa.lugares && (this.tLu = (this.tLu || 0) - dt) <= 0) { this.tLu = .5; for (const q of this.j.values()) if (q.vivo && !q.bot) this.mapa.lugares.forEach((l, i) => { if (!i || this.achados.has(i) || Math.hypot(q.x - l.x, q.z - l.z) > l.r) return; this.achados.add(i); if (this.h) for (const o of this.j.values()) this.paga(o, PREMIO_LUGAR); this.todos({ t: 'lugar', i, id: q.id, d: this.h ? PREMIO_LUGAR : 0 }); }); }
    this.todos({ t: 's', T: Math.round(this.t * 1000), r: Math.ceil(this.resta), ...(this.trilho.t >= 0 ? { tr: [r2(this.trilho.t), this.trilho.d, this.trilho.k] } : {}), j: [...this.j.values()].filter(q => q.vivo).map(q => [q.id, r2(q.x), r2(q.y), r2(q.z), r2(q.yaw), r2(q.pitch), q.fl, q.arma]), ...(this.h ? { h: this.h.resumo(), mo: [...this.h.m.values()].map(m => [m.id, m.tipo, r2(m.x), r2(m.y), r2(m.z), r2(m.yaw)]) } : {}) }, true);
  }
}
