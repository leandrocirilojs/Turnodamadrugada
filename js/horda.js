// Modo Monstros: ondas, cérebro dos monstros e dano neles. Roda só no aparelho do anfitrião, junto com o servidor.js.
import { PREMIO, BONUS_CABECA, PREMIO_ONDA, vidaMax, forca, protege } from './melhorias.js';
import { ARPAO } from './explosivo.js'; import { MONSTROS, HORDAS, OLHO, angulo, limita } from './config.js';
const r2 = v => Math.round(v * 100) / 100, MAX_VIVOS = 14, PAUSA = 30;

export class Horda {
  constructor(S) { this.S = S; this.m = new Map(); this.id = 1000; this.onda = 0; this.fila = []; this.pausa = 4; this.venceu = false; this.tNasce = 0; this.pedras = []; this.prontos = new Set(); }
  get falta() { return this.pausa > 0 ? -this.pausa : this.fila.length + this.m.size; }
  resumo() { const c = [...this.m.values()].find(q => q.T.chefe); return [this.onda, Math.ceil(this.falta), c ? Math.max(1, Math.ceil(c.hp / c.max * 100)) : 0]; }
  gente() { const p = this.S.voo && this.S.voo.id; return [...this.S.j.values()].filter(q => q.vivo && q.id !== p); } // quem pilota está trancado na cabine: os monstros não o veem
  mudaMapa(de, para) { // cada lugar tem os seus bichos: traduz os da onda para os de lá
    const A = HORDAS[de] || HORDAS.posto, B = HORDAS[para] || HORDAS.posto, tr = t => { if (t === A[2]) return B[2]; const base = A[3] ? Object.keys(A[3]).find(k => A[3][k] === t) || t : t; return B[3] && B[3][base] || base; }; this.fila = [...[...this.m.values()].map(m => m.tipo), ...this.fila].map(tr); this.m.clear(); this.pedras = []; this.usados = null; this.tNasce = 4; } // quem sobrou da onda reaparece no mapa novo

  // monta a fila de uma onda: cresce com o número da onda e com quantos estão jogando
  comeca() {
    const S = this.S, n = ++this.onda, jog = S.j.size, forca = .75 + jog * .25; let verba = Math.round((5 + n * 2.6) * forca); this.fila = []; this.vida = 1 + (n - 1) * .07 + (jog - 1) * .06;
    const HM = HORDAS[S.sala.mapa] || HORDAS.posto; if (n % 5 === 0) { this.fila.push(HM[2]); if (n >= 15) this.fila.push(HM[2] === 'chefe' ? 'chefeExp' : 'chefe'); verba = Math.round(verba * .7); }
    let grandes = 0; while (verba > 0) { const op = ['zumbi', 'corredor', 'golem', 'exp'].filter(t => MONSTROS[t].desde <= n && MONSTROS[t].peso <= verba && (!MONSTROS[t].pesado || grandes < 1 + (n - 2) / 2)), x = Math.random(), t = op.includes('golem') && x < HM[0] ? 'golem' : op.includes('exp') && x > 1 - HM[1] ? 'exp' : op.includes('corredor') && x < .52 ? 'corredor' : 'zumbi'; if (MONSTROS[t].pesado) grandes++; this.fila.push(t); verba -= MONSTROS[t].peso; }
    for (let i = this.fila.length - 1; i > (n % 5 ? 0 : 1); i--) { const j = (n % 5 ? 0 : 1) + Math.random() * (i + (n % 5 ? 1 : 0)) | 0; [this.fila[i], this.fila[j]] = [this.fila[j], this.fila[i]]; }
    if (HM[3]) this.fila = this.fila.map(t => HM[3][t] || t); this.tNasce = .5; for (const q of S.j.values()) if (!q.vivo) S.nasce(q); S.todos({ t: 'onda', n, c: n % 5 === 0 ? 1 : 0 });
  }
  nasce(tipo, onde) { // onde = boca da ventilação por onde ele cai
    const S = this.S, W = S.mundo, T = MONSTROS[tipo], g = this.gente(), cabe = ([x, z]) => !T.alto || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => W.raio(x + a, .8, z + b, 0, 1, 0, 5) > T.alto), pts = S.mapa.nascer.filter(cabe).map(([x, z]) => { const d = g.length ? Math.min(...g.map(q => Math.hypot(q.x - x, q.z - z))) : 20; return { x, z, n: S.mapa.vasto ? -d : d < 8 ? -50 + d : Math.min(d, 24) * .4 + Math.random() * 14 + (g.some(q => W.ve(q.x, q.y + OLHO, q.z, x, 1.2, z)) ? -5 : 0) }; }).sort((a, b) => b.n - a.n), ca = T.casca && !onde ? this.casulo(g) : -1, C = onde || (ca < 0 ? null : S.mapa.casulos[ca]), al = g[Math.random() * g.length | 0], sol = !C && S.mapa.vasto && al && W.perto(al.x, al.z, 13, 24, Math.max(2.4, T.alto || 1.2 * T.esc + 1)), p = C || (sol ? { x: sol[0], z: sol[1] } : pts[0]), y0 = W.terra(p.x, p.z), id = this.id++, a = Math.random() * 6.28;
    const m = { id, tipo, T, x: p.x, y: y0, z: p.z, yaw: C ? C.ry : Math.random() * 6, hp: T.hp * this.vida, vivo: true, st: 0, vx: 0, vz: 0, dorme: C ? 2.1 : .9, cam: null, tc: Math.random(), at: 0, espera: 0, tj: 3 + Math.random() * 3, preso: 0, longe: 0, vel: T.vel * (.9 + Math.random() * .2) * (1 + Math.min(.25, (this.onda - 1) * .02)) }; m.max = m.hp; if (!C && !sol) W.anda(m, Math.cos(a) * .7, Math.sin(a) * .7); this.m.set(id, m);
    S.todos({ t: 'nm', id, k: tipo, x: r2(m.x), y: r2(m.y), z: r2(m.z), yaw: r2(m.yaw), ...(onde ? { v: 1 } : C ? { c: ca } : {}) });
  }
  // escolhe um casulo fechado, nem colado em alguém nem do outro lado do mapa; de preferência um que dê para ver abrir
  casulo(g) {
    const S = this.S, L = S.mapa.casulos; if (!L) return -1; const u = this.usados = this.usados || new Map(); let melhor = -1, nota = -1e9;
    L.forEach((c, i) => { if ((u.get(i) || -99) > S.t - 16) return; const d = g.length ? Math.min(...g.map(q => Math.hypot(q.x - c.x, q.z - c.z))) : 12; if (c.ruim || d < 4 || d > 42 || [...this.m.values()].some(m => Math.hypot(m.x - c.x, m.z - c.z) < 1.2)) return; const n = -Math.abs(d - 11) * .7 + Math.random() * 9 + (g.some(q => S.mundo.ve(q.x, q.y + OLHO, q.z, c.x, (c.y || 0) + 1.2, c.z)) ? 4 : 0); if (n > nota) { nota = n; melhor = i; } }); if (melhor >= 0) u.set(melhor, S.t); return melhor;
  }
  fere(q, m, dano, a, cab) {
    if (!m.vivo || dano <= 0) return; dano = Math.round(dano * forca(q.up)); m.hp -= dano; m.alvo = q.id; m.tAlvo = 2.5; const S = this.S; S.todos({ t: 'dm', v: m.id, de: q.id, d: dano, c: cab ? 1 : 0, p: Math.max(0, Math.round(m.hp / m.max * 100)) });
    if ((m.T.modelo === 'zumbi' || m.T.casca && !m.T.pesado && !(m.sal > 0)) && dano > 18 && Math.random() < .6) m.trava = .28; // o tiro segura o zumbi por um instante
    if (m.hp > 0) return; m.vivo = false; this.m.delete(m.id); q.k++; q.seq = (q.seq || 0) + 1; S.paga(q, (PREMIO[m.tipo] || 10) * (cab ? BONUS_CABECA : 1)); S.todos({ t: 'mm', v: m.id, k: q.id, a, c: cab ? 1 : 0, kk: q.k, s: q.seq }); this.morreu(m);
    if (m.T.estoura) { this.pedras.push({ x: m.x, y: m.y, z: m.z, t: 1.15, r: m.T.estoura, d: m.T.dano, m }); S.todos({ t: 'estoura', x: r2(m.x), y: r2(m.y), z: r2(m.z), r: m.T.estoura, v: 1.15 }); }
  }
  // golpe ou pedra acertando um jogador
  morde(m, q, dano) {
    const S = this.S; if (!q.vivo || S.t < q.prot || S.fase !== 'jogo') return; dano = Math.max(1, Math.round(dano * protege(q.up))); q.hp -= dano; S.todos({ t: 'dano', v: q.id, de: m.id, hp: Math.max(0, q.hp), d: dano, c: 0 }); if (q.bot) { q.bot.alvo = m.id; q.bot.viu = S.t; }
    if (q.hp > 0) return; q.vivo = false; q.m++; q.seq = 0; const volta = this.caiu(q); S.todos({ t: 'caiu', v: q.id, k: m.id, tipo: m.tipo, vm: q.m, volta }); if (!this.camp && !this.exped && !this.gente().length) S.fim();
  }
  // no intervalo: quando todos apertam PRONTO, a próxima onda começa logo
  pronto(q) { if (this.camp || this.exped || !(this.pausa > 1.5) || !this.onda) return; this.prontos.add(q.id); const g = [...this.S.j.values()].filter(o => !o.bot && o.vivo), n = g.filter(o => this.prontos.has(o.id)).length; this.S.todos({ t: 'prontos', n, de: g.length }); if (n >= g.length) this.pausa = 1.5; }
  morreu() {} caiu() { return null; } // a campanha troca estes dois
  tick(dt) {
    const S = this.S; if (this.onda && !(this.pausa > 0) && !this.gente().length) { S.fim(); return; } if (this.pausa > 0) { if ((this.pausa -= dt) <= 0) { this.pausa = 0; this.comeca(); } } else if (!this.fila.length && !this.m.size) {
      if (this.onda >= S.sala.ondas) { this.venceu = true; S.fim(); return; } this.pausa = PAUSA; this.prontos.clear(); for (const q of S.j.values()) if (!q.vivo) S.nasce(q); for (const q of S.j.values()) S.paga(q, PREMIO_ONDA(this.onda)); if (![...S.j.values()].some(q => !q.bot)) this.pausa = 3; for (const q of this.gente()) q.hp = Math.min(vidaMax(q.up), q.hp + 40); S.todos({ t: 'limpa', n: this.onda, hp: this.gente().map(q => [q.id, q.hp]) });
    }
    if (this.fila.length && this.m.size < Math.min(MAX_VIVOS, 5 + S.j.size * 2.5) && (this.tNasce -= dt) <= 0) { this.tNasce = Math.max(.45, 1.5 - this.onda * .08); this.nasce(this.fila.shift()); }
    this.avanca(dt);
  }
  // pedras no ar e cérebro de cada monstro
  avanca(dt) {
    const S = this.S;
    for (let i = this.pedras.length - 1; i >= 0; i--) { const p = this.pedras[i]; if ((p.t -= dt) > 0) continue; this.pedras.splice(i, 1); for (const q of this.gente()) { const d = Math.hypot(q.x - p.x, q.z - p.z), al = Math.abs(q.y + .8 - p.y); if (d < p.r && al < 1.7 && S.mundo.ve(p.x, p.y + .25, p.z, q.x, q.y + 1, q.z)) this.morde(p.m, q, Math.round(p.d * (1 - d / p.r * .5))); if (S.fase !== 'jogo') return; } }
    for (const m of [...this.m.values()]) { if (m.vac > S.t || m.puxa && this.puxado(m, dt)) continue; this.pensa(m, dt); if (S.fase !== 'jogo') return; }
  }
  // preso no arpão: vem arrastado pelo cabo até quem atirou
  puxado(m, dt) { const P = m.puxa, q = P.q, W = this.S.mundo, dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz) || .01; if ((P.t -= dt) <= 0 || !q.vivo || d < 1.9) { m.puxa = null; m.trava = .55; m.cam = null; return false; } const x = m.x, z = m.z, k = Math.min(ARPAO.forca * dt, d - 1.7); W.anda(m, dx / d * k, dz / d * k); if (m.T.nada) m.y += limita(q.y - m.y, -6 * dt, 6 * dt); m.y = Math.max(m.y, W.chao(m.x, m.y + .2, m.z)); if (!m.T.nada) m.y = W.chao(m.x, m.y, m.z); m.vx = (m.x - x) / dt; m.vz = (m.z - z) / dt; m.at = 0; m.sal = 0; m.yaw = Math.atan2(dx, dz); return true; }
  // peixe: sobe e desce atrás da presa. Se o caminho está travado, tenta passar por cima
  nada(m, q, dt) { const W = this.S.mundo, T = m.T, c = W.chao(m.x, m.y + .2, m.z), sobe = m.preso > .25 ? 2.6 : 0, alvo = limita(q.y + sobe + (T.chefe ? -.4 : 0), c, (this.S.mapa.agua || 12) - 1.5), dy = limita(alvo - m.y, -T.nada * dt, T.nada * dt), ny = Math.max(c, m.y + dy); if (dy <= 0 || W.raio(m.x, m.y + 1.6 * Math.min(1.6, T.esc), m.z, 0, 1, 0, 2) > dy + .15) m.y = ny; }
  pensa(m, dt) {
    const S = this.S, W = S.mundo, T = m.T, g = this.gente(); m.vx = m.vz = 0; if ((m.dorme -= dt) > 0 || !g.length) return; m.trava = Math.max(0, (m.trava || 0) - dt); m.espera -= dt; m.tj -= dt; m.tAlvo = (m.tAlvo || 0) - dt;
    let q = S.j.get(m.alvo); if (!q || !q.vivo || m.tAlvo <= 0) { m.tAlvo = 1.2 + Math.random(); q = g.reduce((a, b) => Math.hypot(b.x - m.x, b.z - m.z) + Math.abs(b.y - m.y) * 3 < Math.hypot(a.x - m.x, a.z - m.z) + Math.abs(a.y - m.y) * 3 ? b : a); m.alvo = q.id; }
    const dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz) || .01, dy = q.y - m.y, ve = W.ve(m.x, m.y + 1.3, m.z, q.x, q.y + 1.2, q.z), yaw = Math.atan2(dx, dz);
    // mundo aberto: quem ficou para trás some na terra e surge mais perto
    if (S.mapa.vasto && d > 42 && !(m.at > 0) && !(m.sal > 0) && (m.lo = (m.lo || 0) + dt) > 2.5) { m.lo = 0; const w = W.perto(q.x, q.z, 15, 25, Math.max(2.4, T.alto || 1.2 * T.esc + 1)); if (w) { Object.assign(m, { x: w[0], y: W.terra(w[0], w[1]), z: w[1], dorme: .9, cam: null, yaw: Math.atan2(q.x - w[0], q.z - w[1]) }); S.todos({ t: 'surge', id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z) }); return; } }
    // bote: abaixa por um instante, voa na direção de onde você vai estar e morde na queda
    if (m.sal > 0) { const no = m.sal <= m.salT; m.sal -= dt; if (!no) { m.yaw += angulo(yaw - m.yaw) * Math.min(1, dt * 9); if (m.sal <= m.salT) { const px = q.x + (q.vx || 0) * m.salT * .6 - m.x, pz = q.z + (q.vz || 0) * m.salT * .6 - m.z, l = Math.hypot(px, pz) || 1, f = Math.min(9.5, Math.max(0, l - (T.saltaMax ? T.alc * .8 : .7)) / m.salT); m.dx = px / l * f; m.dz = pz / l * f; m.yaw = Math.atan2(px, pz); } return; } const x = m.x, z = m.z; W.anda(m, m.dx * dt, m.dz * dt); m.y = W.chao(m.x, m.y, m.z); m.vx = (m.x - x) / dt; m.vz = (m.z - z) / dt; if (m.sal <= 0) { m.trava = .4; m.espera = .5; for (const o of g) if (Math.hypot(o.x - m.x, o.z - m.z) < T.alc + .15 && Math.abs(o.y - m.y) < 1.2 * T.esc && W.ve(m.x, m.y + .9, m.z, o.x, o.y + 1, o.z)) { this.morde(m, o, Math.round(T.dano * 1.2 * (1 + (this.onda - 1) * .03))); if (S.fase !== 'jogo') return; } } return; }
    if (T.salta && !(m.at > 0) && !m.trava && (m.ts = (m.ts === undefined ? 1 + Math.random() * 3 : m.ts) - dt) <= 0 && ve && d > 2.8 && d < (T.saltaMax || 7.5) && Math.abs(dy) < .9 && W.ve(m.x, m.y + .4, m.z, q.x, q.y + .4, q.z)) { m.ts = T.salta * (.7 + Math.random() * .6); m.salT = r2(.3 + d / 14); m.sal = m.salT + .38; S.todos({ t: 'salta', id: m.id, v: m.salT }); return; }
    // golpe em andamento: acerta quem ainda estiver na frente e perto
    if (m.at > 0) { if (T.nada) this.nada(m, q, dt * .6); m.yaw += angulo(yaw - m.yaw) * Math.min(1, dt * 4); const antes = m.at; m.at -= dt; const hora = T.golpe * .4; if (antes > hora && m.at <= hora) for (const o of g) { const ox = o.x - m.x, oz = o.z - m.z, od = Math.hypot(ox, oz); if (od < T.alc + .35 && Math.abs(o.y - m.y) < 1.5 * T.esc && Math.abs(angulo(Math.atan2(ox, oz) - m.yaw)) < 1.05 && W.ve(m.x, m.y + 1.2, m.z, o.x, o.y + 1.1, o.z) && (o === q || T.pesado)) this.morde(m, o, Math.round(T.dano * (1 + (this.onda - 1) * .03))); if (S.fase !== 'jogo') return; } return; }
    if (d < T.alc * .92 && Math.abs(dy) < 1.2 * T.esc && ve && m.espera <= 0 && !m.trava) { m.at = T.golpe; m.espera = T.golpe + .35; m.st++; m.yaw = yaw; S.todos({ t: 'gm', id: m.id }); return; }
    // de longe, ou se você subiu em algo: o golem joga pedra de lava e o zumbi cospe ácido
    const alto = !T.nada && dy > 1 && d < 13, joga = T.joga ? d > 4.5 && d < 19 : alto; if (joga && ve && m.tj <= 0) {
      m.tj = (T.joga || 3.4) * (.8 + Math.random() * .4) * (alto ? .6 : 1); const v = T.joga ? 11 : 10, tv = .45 + d / v, px = q.x + (q.vx || 0) * tv * .5, pz = q.z + (q.vz || 0) * tv * .5, p = { x: r2(px), y: r2(W.chao(px, q.y + .2, pz)), z: r2(pz), t: tv + .42, r: T.tiro === 2 ? 1.8 : T.joga ? 2.1 : 1.25, d: T.tiro === 2 ? T.dano * .7 : T.joga ? T.dano * .8 : 11, m }; this.pedras.push(p); m.yaw = yaw; m.at = 0; m.trava = .75; S.todos({ t: 'pedra', id: m.id, a: T.tiro || (T.joga ? 1 : 0), o: [r2(m.x + Math.sin(yaw) * .5), r2(m.y + (T.boca || (T.joga ? 2.3 * T.esc : 1.6))), r2(m.z + Math.cos(yaw) * .5)], p: [p.x, p.y, p.z], v: r2(tv) }); return;
    }
    // T-Rex: para, ruge e sai correndo atrás de você
    if (T.ruge && ((m.tb = (m.tb === undefined ? 3 : m.tb) - dt * (d < 6.5 && !m.trava && (dy > 1.2 || W.raio(q.x, q.y + 1.7, q.z, 0, 1, 0, 3) < 2.2) ? 1 : 0)) <= 0)) { m.tb = 4.2; m.trava = 1.5; m.yaw = yaw; S.todos({ t: 'gm', id: m.id }); this.pedras.push({ x: q.x, y: q.y, z: q.z, t: .75, r: 2.3, d: 18, m }); return; } // você se escondeu: cabeçada na casa
    if (T.ruge) { m.fu = Math.max(0, (m.fu || 0) - dt); m.tr = (m.tr === undefined ? 3 : m.tr) - dt; if (m.tr <= 0 && d > 4 && d < 30) { m.tr = T.ruge * (.8 + Math.random() * .4); m.trava = 1.7; m.fu = 5.5; m.yaw = yaw; S.todos({ t: 'ruge', id: m.id }); return; } }
    if (m.trava > 0) return;
    // você se escondeu num lugar alto: depois de um tempo ele surge do seu lado
    if (!T.alto && (Math.abs(dy) > 1 || d < 4) && !ve) { if ((m.alto = (m.alto || 0) + dt) > 5 + (m.id % 5) * 1.6) { m.alto = 0; for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, l = 1.8 + Math.random() * 3.5, x = q.x + Math.cos(a) * l, z = q.z + Math.sin(a) * l; if (Math.abs(W.chao(x, q.y, z) - q.y) < .3 && W.livre(x, q.y, z, .4) && W.ve(q.x, q.y + .5, q.z, x, q.y + .5, z)) { Object.assign(m, { x, y: q.y, z, dorme: .9, cam: null, yaw: Math.atan2(q.x - x, q.z - z) }); S.todos({ t: 'surge', id: m.id, x: r2(x), y: r2(m.y), z: r2(z) }); return; } } } } else m.alto = 0;
    // andar: em linha reta quando enxerga, senão pelo caminho do mapa
    let mx = dx / d, mz = dz / d; if (!(ve && d < 9 && Math.abs(dy) < .7 && W.ve(m.x, m.y + .45, m.z, q.x, q.y + .45, q.z)) || m.desvia > 0) { m.desvia = (m.desvia || 0) - dt; if (!m.cam || !m.cam.length || (m.tc -= dt) <= 0) { m.tc = 1.1 + Math.random() * .8; m.cam = W.caminho(m.x, m.z, q.x, q.z); } while (m.cam.length && Math.hypot(m.cam[0][0] - m.x, m.cam[0][1] - m.z) < .5) m.cam.shift(); if (m.cam.length) { const cx = m.cam[0][0] - m.x, cz = m.cam[0][1] - m.z, l = Math.hypot(cx, cz) || 1; mx = cx / l; mz = cz / l; } } else m.cam = null;
    const recua = T.saltaMax && d < T.alc * .6 && ve; if (recua) { mx = -dx / d; mz = -dz / d; } // a Mãe se afasta para poder golpear
    for (const o of this.m.values()) if (o !== m) { const ox = m.x - o.x, oz = m.z - o.z, l = Math.hypot(ox, oz), min = T.raio + o.T.raio + .25; if (l < min && l > .001) { mx += ox / l * (1 - l / min) * 1.6; mz += oz / l * (1 - l / min) * 1.6; } }
    const L = Math.hypot(mx, mz) || 1, vel = m.vel * (m.fu > 0 ? 2.05 : 1) * (m.hp < m.max * .35 && !T.chefe ? .7 : 1), para = d < T.alc * (T.casca || T.nada ? .88 : .7) && ve && Math.abs(dy) < 1 && !recua ? 0 : 1, x = m.x, z = m.z; m.yaw += angulo((recua ? yaw : Math.atan2(mx, mz)) - m.yaw) * Math.min(1, dt * (T.pesado ? 4 : 7));
    const baixo = (a, b) => W.raio(a, m.y + 1, b, 0, 1, 0, 4) < T.alto - 1, coberto = T.alto && W.raio(q.x, q.y + 1.7, q.z, 0, 1, 0, 3) < 2.2; // ele não cabe dentro das casas
    if (para) { W.anda(m, mx / L * vel * dt, mz / L * vel * dt); if (T.alto && baixo(m.x, m.z) && !baixo(x, z)) { m.x = x; m.z = z; if (!(m.desvia > 0) && !coberto) { m.desvia = 1; m.cam = null; } } } if (T.nada) this.nada(m, q, dt); else m.y = W.chao(m.x, m.y, m.z); m.vx = (m.x - x) / dt; m.vz = (m.z - z) / dt;
    const andou = Math.hypot(m.vx, m.vz); if (para && andou < vel * .3) { if ((m.preso += dt) > .6) { m.preso = 0; m.cam = null; m.desvia = 1.2; m.tc = 0; const a = Math.random() * 6.28; W.anda(m, Math.cos(a) * .25, Math.sin(a) * .25); if (T.alto && baixo(m.x, m.z) && !baixo(x, z)) { m.x = x; m.z = z; } } if (d > 3 && !coberto && (m.longe += dt) > 7) { m.longe = 0; if (S.mapa.vasto) { m.lo = 9; const w = W.perto(q.x, q.z, 12, 20); if (w) { Object.assign(m, { x: w[0], y: W.terra(w[0], w[1]), z: w[1], dorme: .9, cam: null }); S.todos({ t: 'surge', id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z) }); } return; } const N = T.alto ? S.mapa.nascer.filter(([x, z]) => W.raio(x, .8, z, 0, 1, 0, 5) > T.alto) : S.mapa.nascer, p = N[Math.random() * N.length | 0]; if (g.every(o => Math.hypot(o.x - p[0], o.z - p[1]) > 7)) { m.x = p[0]; m.z = p[1]; m.y = 0; m.cam = null; } } } else { m.preso = 0; m.longe = Math.max(0, m.longe - dt); }
  }
}
