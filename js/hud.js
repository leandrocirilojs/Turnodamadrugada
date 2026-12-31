// Tudo que aparece por cima da partida.
import { ARMAS, CORES } from './config.js';
const $ = i => document.getElementById(i), muda = (e, s) => { if (e.textContent !== s) e.textContent = s; };
const pisca = (e, q, ms) => { e.getAnimations().forEach(a => a.cancel()); e.animate(q.map(o => ({ opacity: o })), ms); };
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
export const relogioTxt = s => Math.floor(s / 60) + ':' + String(Math.max(0, s % 60)).padStart(2, '0');
// etapa da missão, embaixo do placar
export function missao(s, sub) { const e = $('missao'); if (e.dataset.s === s + sub) return; e.dataset.s = s + sub; e.replaceChildren(...(s ? [el('b', '', s), el('span', '', sub)] : [])); document.body.classList.toggle('temMis', !!s); }
// carga da lanterna; null = não gasta
export function pilha(v, on) { const e = $('pil'); if (v === null) { if (e.dataset.v) { e.dataset.v = ''; e.className = 'sumiu'; } return; } const n = Math.ceil(v / 20), k = n + (v < 20 ? 'f' : '') + +on; if (e.dataset.v === k) return; e.dataset.v = k; e.className = (v < 20 ? 'fraca' : '') + (on ? '' : ' off'); e.firstChild.textContent = v <= 0 ? 'sem pilha ' : 'lanterna '; [...e.lastChild.children].forEach((q, i) => q.className = i < n ? 'on' : ''); }
export function status(L, resta, js, eu, limite, h) { // h = horda do Modo Monstros
  muda($('hp'), String(Math.ceil(L.hp))); $('hpb').style.width = L.hp / L.max * 100 + '%'; $('vit').classList.toggle('mal', L.hp <= 30); const A = ARMAS[L.arma]; muda($('armaN'), A.nome); muda($('bal'), L.rec > 0 ? '···' : String(L.mun[L.arma])); const r = L.res[L.arma]; muda($('res'), r === Infinity ? ' / ∞' : ' / ' + r); muda($('gr'), L.gran ? 'granadas ' + L.gran : ''); muda($('bG'), 'GRAN. ' + L.gran); $('bG').classList.toggle('vazio', !L.gran); $('bZ').classList.toggle('sumiu', L.arma !== 4); $('bZ').classList.toggle('on', !!L.zoom);
  if (h && h.camp) { muda($('tempo'), h.titulo || ''); $('tempo').classList.remove('fim'); $('bT').classList.toggle('sumiu', !L.esp); const E = h.E, p = h.prog; muda($('lider'), (E ? E.txt + (E.tipo === 'pegar' ? ` · ${p} de ${E.pts.length}` : E.tipo === 'segurar' ? ` · ${p}%` : E.tipo === 'matar' ? ` · ${p} de ${E.n}` : E.tipo === 'chefe' && h.chefe ? ` · ${h.chefe}%` : '') : 'Prepare-se') + ` · vidas ${h.vidas} · $${L.din}`); return; }
  if (h && h.exp) { let n = 0; for (let b = h.bits; b; b >>= 1) n += b & 1; muda($('tempo'), h.passo === 2 ? `A MÃE ${h.chefe}%` : h.passo ? 'PORTAL ABERTO' : `NINHOS ${n}/7`); $('tempo').classList.toggle('fim', h.passo === 2); $('bT').classList.toggle('sumiu', !L.esp); muda($('lider'), `vidas ${h.vidas} · $${L.din}` + (h.passo === 1 ? ' · vá até o Portal' : h.des ? ' · ninho acordado' : h.calma ? ' · tudo calmo' : '')); return; }
  if (h) { muda($('tempo'), 'ONDA ' + h.onda); $('tempo').classList.remove('fim'); $('bT').classList.toggle('sumiu', !L.esp); const m = js.get(eu); muda($('lider'), (h.falta < 0 ? `Próxima onda em ${Math.max(1, Math.ceil(-h.falta))}` : h.chefe ? `CHEFÃO ${h.chefe}% · restam ${h.falta}` : `Restam ${h.falta}`) + ` · matou ${m ? m.k : 0} · $${L.din}`); return; }
  muda($('tempo'), relogioTxt(resta)); $('tempo').classList.toggle('fim', resta <= 30); $('bT').classList.toggle('sumiu', !L.esp);
  const o = ordem(js), m = js.get(eu); if (m && o.length) { const p = o.indexOf(m) + 1, l = o[0]; muda($('lider'), p === 1 ? `1º · ${m.k} de ${limite}` : `${p}º · ${m.k} de ${limite} · líder ${l.nome} ${l.k}`); }
}
// dinheiro subindo na tela
export function ganho(n) { const e = $('ganho'); if (e.getAnimations().length) n += +e.dataset.n || 0; e.dataset.n = n; e.textContent = '+$' + n; pisca(e, [1, 1, 1, 0], 1100); }
export const ordem = js => [...js.values()].sort((a, b) => b.k - a.k || a.m - b.m || a.id - b.id);
export function mira(abre, alvo) { $('mira').style.setProperty('--a', abre + 'px'); $('mira').classList.toggle('alvo', alvo); }
export function acerto(cab) { $('marca').classList.toggle('cab', cab); pisca($('marca'), [1, 1, 0], cab ? 320 : 220); }
export function dor(ang) { pisca($('dor'), [.75, 0], 500); if (ang !== null) { $('dir').style.transform = `rotate(${ang}rad)`; pisca($('dir'), [1, 1, 0], 1100); } }
// respingos nos cantos da tela, mais fortes conforme o dano
let lado = 0; export function sangue(d) { const e = $('sg' + (lado ^= 1)); e.style.transform = `translate(-50%,-50%) rotate(${Math.random() * 360 | 0}deg) scale(${(1 + d / 60).toFixed(2)})`; e.style.left = (lado ? 84 + Math.random() * 14 : 2 + Math.random() * 14) + '%'; e.style.top = 12 + Math.random() * 70 + '%'; const o = Math.min(.95, .5 + d / 70); pisca(e, [o, o, o * .7, 0], 1500 + d * 12); }
export function aviso(s, ms = 1500) { $('aviso').textContent = s; pisca($('aviso'), [0, 1, 1, 1, 0], ms); }
export function toast(s) { $('toast').textContent = s; pisca($('toast'), [0, 1, 1, 1, 0], 2600); }
const arma = a => a === 9 ? 'trem' : a === 10 ? 'vácuo' : ARMAS[a].nome.toLowerCase();
export function feed(k, v, a, cab, meu) { const d = el('div', meu ? 'eu' : ''), n = q => { const s = el('span', '', q ? q.nome : '?'); s.style.color = q ? CORES[q.cor] : '#fff'; return s; }; d.append(n(k), el('em', '', arma(a) + (cab ? ' na cabeça' : '')), n(v)); linha(d); }
export function feedMonstro(k, nome, a, cab, meu) { const d = el('div', meu ? 'eu' : ''), n = el('span', '', k ? k.nome : '?'), z = el('span', '', nome); n.style.color = k ? CORES[k.cor] : '#fff'; z.style.color = '#ff9a5a'; d.append(n, el('em', '', arma(a) + (cab ? ' na cabeça' : '')), z); linha(d); }
export function feedQueda(v, nome, meu) { const d = el('div', meu ? 'eu' : ''), n = el('span', '', v ? v.nome : '?'), z = el('span', '', nome); n.style.color = v ? CORES[v.cor] : '#fff'; z.style.color = '#ff9a5a'; d.append(z, el('em', '', nome === 'trem' ? 'atropelou' : nome === 'vácuo' ? 'sugou' : 'derrubou'), n); linha(d); }
export function recado(s) { linha(el('div', '', s)); }
function linha(d) { const f = $('feed'); f.append(d); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => d.remove(), 5500); }
export function morto(on, quem, cor) { $('morto').classList.toggle('on', on); if (on) { const p = $('quem'); p.textContent = ''; if (quem) { const s = el('span', '', quem); s.style.color = cor; p.append(quem === 'trem' ? 'Atropelado pelo ' : quem === 'vácuo' ? 'Sugado pelo ' : 'Você foi abatido por ', s); } else p.textContent = 'Entrando…'; } }
export const contagem = s => muda($('volta'), s === null ? 'volta na próxima onda' : typeof s === 'string' ? s : String(Math.max(1, Math.ceil(s))));
export function tabela(js, eu, ab = 'Abates', mo = 'Mortes') { const t = el('table', 'pl'), h = el('tr'); for (const s of ['', 'Jogador', ab, mo]) h.append(el('th', '', s)); t.append(h); ordem(js).forEach((q, i) => { const r = el('tr', q.id === eu ? 'eu' : ''), n = el('td'), c = el('span', 'c'); c.style.setProperty('--c', CORES[q.cor]); n.append(c, q.nome + (q.bot ? ' (bot)' : '')); r.append(el('td', '', i + 1 + 'º'), n, el('td', '', q.k), el('td', '', q.m)); t.append(r); }); return t; }
export function placar(on, js, eu, mon) { const e = $('tabela'); e.classList.toggle('on', on); if (on) e.replaceChildren(mon ? tabela(js, eu, 'Monstros', 'Quedas') : tabela(js, eu)); }
export function ping(ms) { muda($('ping'), ms === null ? '' : ms + ' ms'); }
// legenda do rádio, no rodapé
let tLeg = 0; export function legenda(s, ms = 6500) { const e = $('legenda'); clearTimeout(tLeg); e.textContent = s; e.classList.toggle('on', !!s); if (s) tLeg = setTimeout(() => e.classList.remove('on'), ms); }
// losango que aponta o objetivo: x e y de 0 a 1 na tela, d = metros
export function alvo(x, y, d, fora) { const e = $('alvo'); if (x === null) { e.classList.remove('on'); return; } e.classList.add('on'); e.classList.toggle('fora', fora); e.style.left = x * 100 + '%'; e.style.top = y * 100 + '%'; muda($('alvoD'), Math.round(d) + ' m'); }
export function limpa() { legenda(''); alvo(null); $('feed').textContent = ''; morto(false); placar(false); }

// bússola do mundo aberto: os lugares deslizam conforme você vira; o que está no centro mostra a distância
let bT = 0, bE = []; const NORTES = [['N', 0], ['O', Math.PI / 2], ['S', Math.PI], ['L', -Math.PI / 2]];
export function bussola(L, lug, ach, dt, marca) {
  const f = $('bussola'); if (!L) { f.replaceChildren(); bE = []; return; } if ((bT -= dt) > 0) return; bT = .05; if (!bE.length) { bE = [...NORTES.map(([n]) => el('i', 'n', n)), ...lug.map(() => { const e = el('i', 'l'); e.append(el('b'), el('small')); return e; })]; f.append(...bE); }
  const W = f.clientWidth, poe = (e, a, d) => { a = Math.atan2(Math.sin(a - L.yaw), Math.cos(a - L.yaw)); const x = -a / 1.15; e.style.display = Math.abs(x) < 1 ? '' : 'none'; e.style.transform = `translateX(${(x * W / 2).toFixed(1)}px)`; e.style.opacity = (1 - Math.abs(x) ** 3).toFixed(2); return Math.abs(a); };
  NORTES.forEach(([, a], i) => poe(bE[i], a)); let mi = 9, qual = -1; lug.forEach((l, i) => { const e = bE[i + 4], d = Math.hypot(l.x - L.x, l.z - L.z), a = poe(e, Math.atan2(l.x - L.x, l.z - L.z)); e.classList.toggle('visto', !i || ach.has(i)); const q = marca ? marca(i) : 0; e.classList.toggle('ninho', q === 1 || q === 3); e.classList.toggle('feito', q === 2); if (d < l.r) { e.style.display = 'none'; return; } if (a < mi) { mi = a; qual = i; } });
  lug.forEach((l, i) => { const [b, s] = bE[i + 4].children, on = i === qual && mi < .22; bE[i + 4].classList.toggle('foco', on); muda(s, on ? `${marca && marca(i) === 1 ? 'NINHO · ' : marca && marca(i) === 3 ? 'ABERTO · ' : ''}${!i || ach.has(i) ? l.nome : marca && marca(i) ? '' : 'LUGAR DESCONHECIDO'} ${Math.round(Math.hypot(l.x - L.x, l.z - L.z))} m` : ''); });
}
