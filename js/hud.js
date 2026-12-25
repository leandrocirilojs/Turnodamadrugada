// Tudo que aparece por cima da partida.
import { ARMAS, CORES, VIDA } from './config.js';
const $ = i => document.getElementById(i), muda = (e, s) => { if (e.textContent !== s) e.textContent = s; };
const pisca = (e, q, ms) => { e.getAnimations().forEach(a => a.cancel()); e.animate(q.map(o => ({ opacity: o })), ms); };
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
export const relogioTxt = s => Math.floor(s / 60) + ':' + String(Math.max(0, s % 60)).padStart(2, '0');
export function status(L, resta, js, eu, limite) {
  muda($('hp'), String(Math.ceil(L.hp))); $('hpb').style.width = L.hp / VIDA * 100 + '%'; $('vit').classList.toggle('mal', L.hp <= 30); const A = ARMAS[L.arma]; muda($('armaN'), A.nome); muda($('bal'), L.rec > 0 ? '···' : String(L.mun[L.arma])); const r = L.res[L.arma]; muda($('res'), r === Infinity ? ' / ∞' : ' / ' + r);
  muda($('tempo'), relogioTxt(resta)); $('tempo').classList.toggle('fim', resta <= 30); $('bT').classList.toggle('sumiu', !L.esp);
  const o = ordem(js), m = js.get(eu); if (m && o.length) { const p = o.indexOf(m) + 1, l = o[0]; muda($('lider'), p === 1 ? `1º · ${m.k} de ${limite}` : `${p}º · ${m.k} de ${limite} · líder ${l.nome} ${l.k}`); }
}
export const ordem = js => [...js.values()].sort((a, b) => b.k - a.k || a.m - b.m || a.id - b.id);
export function mira(abre, alvo) { $('mira').style.setProperty('--a', abre + 'px'); $('mira').classList.toggle('alvo', alvo); }
export function acerto(cab) { $('marca').classList.toggle('cab', cab); pisca($('marca'), [1, 1, 0], cab ? 320 : 220); }
export function dor(ang) { pisca($('dor'), [.75, 0], 500); if (ang !== null) { $('dir').style.transform = `rotate(${ang}rad)`; pisca($('dir'), [1, 1, 0], 1100); } }
// respingos nos cantos da tela, mais fortes conforme o dano
let lado = 0; export function sangue(d) { const e = $('sg' + (lado ^= 1)); e.style.transform = `translate(-50%,-50%) rotate(${Math.random() * 360 | 0}deg) scale(${(1 + d / 60).toFixed(2)})`; e.style.left = (lado ? 84 + Math.random() * 14 : 2 + Math.random() * 14) + '%'; e.style.top = 12 + Math.random() * 70 + '%'; const o = Math.min(.95, .5 + d / 70); pisca(e, [o, o, o * .7, 0], 1500 + d * 12); }
export function aviso(s, ms = 1500) { $('aviso').textContent = s; pisca($('aviso'), [0, 1, 1, 1, 0], ms); }
export function toast(s) { $('toast').textContent = s; pisca($('toast'), [0, 1, 1, 1, 0], 2600); }
export function feed(k, v, a, cab, meu) { const d = el('div', meu ? 'eu' : ''), n = q => { const s = el('span', '', q ? q.nome : '?'); s.style.color = q ? CORES[q.cor] : '#fff'; return s; }; d.append(n(k), el('em', '', ARMAS[a].nome.toLowerCase() + (cab ? ' na cabeça' : '')), n(v)); linha(d); }
export function recado(s) { linha(el('div', '', s)); }
function linha(d) { const f = $('feed'); f.append(d); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => d.remove(), 5500); }
export function morto(on, quem, cor) { $('morto').classList.toggle('on', on); if (on) { const p = $('quem'); p.textContent = ''; if (quem) { const s = el('span', '', quem); s.style.color = cor; p.append('Você foi abatido por ', s); } else p.textContent = 'Entrando…'; } }
export const contagem = s => muda($('volta'), String(Math.max(1, Math.ceil(s))));
export function tabela(js, eu) { const t = el('table', 'pl'), h = el('tr'); for (const s of ['', 'Jogador', 'Abates', 'Mortes']) h.append(el('th', '', s)); t.append(h); ordem(js).forEach((q, i) => { const r = el('tr', q.id === eu ? 'eu' : ''), n = el('td'), c = el('span', 'c'); c.style.setProperty('--c', CORES[q.cor]); n.append(c, q.nome + (q.bot ? ' (bot)' : '')); r.append(el('td', '', i + 1 + 'º'), n, el('td', '', q.k), el('td', '', q.m)); t.append(r); }); return t; }
export function placar(on, js, eu) { const e = $('tabela'); e.classList.toggle('on', on); if (on) e.replaceChildren(tabela(js, eu)); }
export function ping(ms) { muda($('ping'), ms === null ? '' : ms + ' ms'); }
export function limpa() { $('feed').textContent = ''; morto(false); placar(false); }
