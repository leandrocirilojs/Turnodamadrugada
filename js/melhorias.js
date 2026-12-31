// Dinheiro, loja e melhorias. Para mudar preços ou efeitos, mexa só aqui.
import { ARMAS, VIDA } from './config.js';
export const PREMIO = { zumbi: 10, corredor: 15, golem: 60, exp: 50, chefe: 300, chefeExp: 300, rex: 350, cria: 12, saltadora: 16, cuspe: 50, matriarca: 65, chefeCria: 320, ninho: 40, abissal: 12, moreia: 16, medusa: 50, tubarao: 65, leviata: 350, mae: 500 }, BONUS_CABECA = 1.5, PREMIO_ONDA = n => 30 + n * 10, PREMIO_ETAPA = 60;
// preços por nível: on = loja das ondas (valem só naquela partida), cp = campanha (valem para sempre)
export const MELHORIAS = {
  vida:    { nome: 'Vida extra',      desc: '+25 de vida máxima',        on: [90, 160, 250],  cp: [250, 450, 700] },
  colete:  { nome: 'Colete',          desc: 'recebe 12% menos dano',     on: [90, 160, 250],  cp: [250, 450, 700] },
  forca:   { nome: 'Munição especial', desc: 'causa 12% mais dano',      on: [110, 190, 290], cp: [300, 500, 800] },
  recarga: { nome: 'Mãos rápidas',    desc: 'recarrega 15% mais rápido', on: [60, 110, 170],  cp: [200, 350, 550] },
  corrida: { nome: 'Botas leves',     desc: 'anda 7% mais rápido',       on: [80, 150],       cp: [250, 450] },
  gran:    { nome: 'Cinto de granadas', desc: 'carrega +1 granada e nasce com ela', on: [70, 130], cp: [250, 450] },
};
export const CONSUMO = { cura: { nome: 'Kit de vida', desc: 'enche a vida', on: 40 }, granadas: { nome: '2 granadas', desc: 'até o limite do cinto', on: 45 }, municao: { nome: 'Munição', desc: 'enche a arma especial', on: 40 }, pilha: { nome: 'Pilhas', desc: 'enche a lanterna', on: 15 } };
export const PRECO_ARMA = { 1: { on: 70, cp: 350 }, 3: { on: 90, cp: 400 }, 2: { on: 120, cp: 500 }, 4: { on: 160, cp: 700 }, 5: { on: 260, cp: 1000 }, 7: { on: 210, cp: 850 }, 8: { on: 180, cp: 750 } }, ORDEM_ARMAS = [1, 3, 2, 4, 8, 7, 5];
const nv = (up, k) => (up && up[k]) || 0;
export const vidaMax = up => VIDA + 25 * nv(up, 'vida'), maxGran = up => 4 + nv(up, 'gran'), granInicio = up => 2 + nv(up, 'gran'), forca = up => 1 + .12 * nv(up, 'forca'), protege = up => 1 - .12 * nv(up, 'colete'), tempoRecarga = up => 1 - .15 * nv(up, 'recarga'), passada = up => 1 + .07 * nv(up, 'corrida');
export const preco = (up, k, modo) => { const p = MELHORIAS[k][modo], n = nv(up, k); return n < p.length ? p[n] : null; }; // null = já está no máximo
export const limpaUp = up => { const r = {}; for (const k in MELHORIAS) { const n = Math.floor(+(up && up[k])) || 0; if (n > 0) r[k] = Math.min(n, MELHORIAS[k].cp.length); } return r; };
export const limpaPerm = p => ({ up: limpaUp(p && p.up), arma: p && PRECO_ARMA[p.arma] ? +p.arma : 0 });
// carteira da campanha, guardada no aparelho de cada jogador: { din, up, armas: [compradas], arma: a escolhida }
export const carteira = () => { let c = {}; try { c = JSON.parse(localStorage.getItem('mm_cart')) || {}; } catch (e) {} const armas = (Array.isArray(c.armas) ? c.armas : []).filter(a => PRECO_ARMA[a]); return { din: Math.max(0, Math.floor(+c.din) || 0), up: limpaUp(c.up), armas, arma: armas.includes(c.arma) ? c.arma : 0 }; };
export const guardaCarteira = c => { try { localStorage.setItem('mm_cart', JSON.stringify(c)); } catch (e) {} };
export const nomeArma = a => a ? ARMAS[a].nome : 'COLT';
