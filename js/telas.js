// Menu, sala de espera, opções, loja, pausa e resultado. A aparência fica em css/telas.css.
import { cfg, salvaCfg, CORES, MAPAS, MODOS, LIMITES, MAX_JOGADORES } from './config.js';
import { CAPS, liberados, terminou } from './historia.js'; import { limpaCodigo } from './rede.js'; import { MELHORIAS, CONSUMO, PRECO_ARMA, ORDEM_ARMAS, preco, vidaMax, maxGran, carteira, nomeArma } from './melhorias.js'; import { tabela, ordem, toast } from './hud.js';
export const EDICAO = 'v1.5.1', AUTOR = 'LEANDRO CIRILO';
const T = document.getElementById('tela'), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
/* ---------- ícones (traço de 24 x 24) ---------- */
const IC = {
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', engrenagem: '<path d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM10.5 2h3l.6 2.7 1.9.8 2.4-1.5 2.1 2.1L19 8.500l.8 1.900 2.700.600v3l-2.700.600-.8 1.900 1.500 2.400-2.100 2.100-2.400-1.500-1.900.8-.6 2.700h-3l-.6-2.700-1.900-.8-2.400 1.500-2.100-2.100L5 16.500l-.8-1.900L1.500 14v-3l2.700-.6.8-1.900L3.500 6.100 5.600 4 8 5.500l1.900-.8z" fill="currentColor" fill-rule="evenodd"/>',
  teclado: '<path d="M2 6h20v12H2zM5 9h2M9 9h2M13 9h2M17 9h2M5 12h2M9 12h2M13 12h2M17 12h2M8 15h8"/>', voltas: '<path d="M4 10a8.500 8.500 0 0115-3.500L21 9M21 4v5h-5M20 14a8.500 8.500 0 01-15 3.500L3 15M3 20v-5h5"/>', sair: '<path d="M10 4H4v16h6M9 12h12M17 7.500l4.500 4.500-4.500 4.500"/>', volta: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  sala: '<path d="M8.500 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2 20c0-4 2.500-6 6.500-6s6.500 2 6.500 6M16 4.500a3.300 3.300 0 010 6.200M18 14.500c2.500.6 4 2.500 4 5.500"/>', chave: '<path d="M8 15a4 4 0 100-8 4 4 0 000 8zM12 11h10M18 11v4M21.500 11v3"/>', livro: '<path d="M12 6c-2-1.700-5-2-9-2v14c4 0 7 .3 9 2 2-1.700 5-2 9-2V4c-4 0-7 .3-9 2zM12 6v14"/>',
  caveira: '<path d="M12 3a8 8 0 00-8 8c0 3 1.500 5 3.500 6v3h9v-3c2-1 3.500-3 3.500-6a8 8 0 00-8-8zM9 12.500a1.300 1.300 0 100-2.600 1.300 1.300 0 000 2.600zM15 12.500a1.300 1.300 0 100-2.600 1.300 1.300 0 000 2.600zM10.500 20v-2.500M13.500 20v-2.500"/>', alvo: '<path d="M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v6M12 16v6M2 12h6M16 12h6"/>', info: '<path d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.200v.5"/>', envia: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>', loja: '<path d="M3 4h3l2.500 11h10L21 7H7M10 20.500a1.200 1.200 0 100-2.400 1.200 1.200 0 000 2.400zM17 20.500a1.200 1.200 0 100-2.400 1.200 1.200 0 000 2.400z"/>', ok: '<path d="M4 12.500l5.500 5.500L20 6.500"/>', cadeado: '<path d="M5 11h14v10H5zM8 11V8a4 4 0 018 0v3"/>',
};
const DO_TEXTO = [[/^(Voltar ao jogo|Começar|Próximo|Pronto|Entrar$|Jogar de novo)/, 'play'], [/^Tentar|^Reiniciar/, 'voltas'], [/^Criar|^Voltar para a sala/, 'sala'], [/código/, 'chave'], [/^Campanha/, 'livro'], [/Monstros/, 'caveira'], [/^Treinar/, 'alvo'], [/^Opções/, 'engrenagem'], [/^Controles/, 'teclado'], [/^Créditos/, 'info'], [/convite/, 'envia'], [/^Melhorias/, 'loja'], [/^Sair/, 'sair'], [/^Voltar|^Cancelar/, 'volta']];
const icone = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = IC[n] || ''; return s; };
/* ---------- desgaste do título e granulado, desenhados na hora ---------- */
{
  const faz = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return `url(${c.toDataURL()})`; }, r = document.documentElement.style; let s = 7; const al = () => (s = s * 16807 % 2147483647) / 2147483647;
  r.setProperty('--gasto', faz(360, 180, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 360, 180); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 760; i++) { g.globalAlpha = .2 + al() * .6; const x = al() * 360, y = al() * 180, t = al() ** 7 * 2.6 + .35; g.beginPath(); g.ellipse(x, y, t * (1 + al()), t, al() * 3, 0, 7); g.fill(); } g.globalAlpha = .5; for (let i = 0; i < 16; i++) { g.lineWidth = .4 + al() * .9; g.beginPath(); const x = al() * 360, y = al() * 180; g.moveTo(x, y); g.lineTo(x + al() * 40 - 20, y + al() * 26 - 13); g.stroke(); } }));
  r.setProperty('--grao', faz(128, 128, g => { const d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = al() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } g.putImageData(d, 0, 0); }));
}
/* ---------- peças ---------- */
function botoes(lista, cls = '') { // [texto, ação, legenda, principal, { perigo, certeza, volta }]
  const d = el('div', 'op ' + cls); for (const [txt, f, sub, pri, op = {}] of lista) {
    const b = el('button', (pri ? 'p sel' : '') + (op.perigo || /^Sair/.test(txt) ? ' perigo' : '')), t = el('span', 't', txt), ic = (DO_TEXTO.find(q => q[0].test(txt)) || [])[1]; if (ic) b.append(icone(ic)); b.append(t); if (sub) t.append(el('small', '', sub)); if (op.volta || /^(Voltar|Cancelar)$/.test(txt)) b.dataset.volta = 1;
    let tm = 0; b.onclick = e => { if (op.certeza && !tm) { t.textContent = 'Toque de novo para confirmar'; b.classList.add('certeza'); tm = setTimeout(() => { tm = 0; t.textContent = txt; b.classList.remove('certeza'); }, 2600); return; } clearTimeout(tm); f(e); }; d.append(b);
  } return d;
}
const painel = (titulo, ...n) => { const p = el('section', 'painel'); if (titulo) p.append(el('h3', '', titulo)); p.append(...n); return p; };
const dado = (nome, valor, cls) => { const d = el('p', 'dado ' + (cls || '')); d.append(el('span', 'n', nome + ': '), typeof valor === 'object' ? valor : el('span', 'v', valor)); return d; };
const marca = grande => { const d = el('header', grande ? 'marca grande' : 'marca'), h = el('h1'); h.append('TURNO DA', el('br'), ' MADRUGADA'); d.append(h, el('div', 'sub', 'CAMPANHA, MONSTROS E MATA-MATA')); return d; };
const cabeca = (secao, titulo, linha, vivo) => { const d = el('div', 'cabeca'), h = el('h2', '', secao ? secao + ' // ' + titulo : titulo); d.append(h); if (linha) d.append(el('div', 'linha' + (vivo ? ' vivo' : ''), linha)); return d; };
const rodape = (esc = 'VOLTAR') => { const f = el('footer', 'pe'), d = el('div'); for (const [k, t] of [['W / S', 'NAVEGAR'], ['ENTER / CLIQUE', 'CONFIRMAR'], ...(esc ? [['ESC', esc]] : [])]) { const s = el('span'); s.append(el('b', '', `[${k}]`), ' ' + t); d.append(s); } f.append(d, el('div', 'ed', `TURNO DA MADRUGADA ${EDICAO} // ${AUTOR}`)); return f; };
let vivoT = 0;
const abre = (c, ...n) => { clearInterval(vivoT); T.className = 'tela ' + (c || ''); T.replaceChildren(...n); T.scrollTop = 0; document.body.classList.add('emtela'); };
export const some = () => { clearInterval(vivoT); T.classList.add('some'); document.body.classList.remove('emtela'); };
export const aberta = () => !T.classList.contains('some');
const duas = (esq, dir) => { const d = el('main', 'duas' + (dir ? '' : ' uma')), e = el('div', 'esq'); e.append(...esq); d.append(e); if (dir) { const q = el('div', 'dir'); q.append(...[].concat(dir)); d.append(q); } return d; };
/* teclado: W/S ou setas trocam o botão, Enter confirma, Esc volta */
const alvos = () => [...T.querySelectorAll('button:not(:disabled),select,input[type=checkbox],input[type=range]')].filter(b => b.offsetParent), marcaSel = b => { for (const q of T.querySelectorAll('.sel')) if (q !== b) q.classList.remove('sel'); b.classList.add('sel'); };
T.addEventListener('focusin', e => { const b = e.target.closest('.op button'); if (b) marcaSel(b); }); T.addEventListener('pointerover', e => { const b = e.target.closest('.op button'); if (b && e.pointerType === 'mouse') marcaSel(b); });
addEventListener('keydown', e => {
  if (!aberta() || e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement, tag = a && T.contains(a) ? a.tagName : '', texto = tag === 'INPUT' && !/checkbox|range/.test(a.type), sobe = e.code === 'ArrowUp' || e.code === 'KeyW' && !texto, desce = e.code === 'ArrowDown' || e.code === 'KeyS' && !texto;
  if (e.code === 'Escape' && !e.repeat) { const v = T.querySelector('[data-volta]'); if (v && document.body.classList.contains('fora')) v.click(); return; } if (!sobe && !desce || tag === 'SELECT') return;
  e.preventDefault(); const l = alvos(), i = l.indexOf(a), s = l.findIndex(b => b.classList.contains('sel')), de = i >= 0 ? i : s, q = l[(de + (desce ? 1 : -1) + l.length) % l.length]; if (q) { q.focus(); q.scrollIntoView({ block: 'nearest' }); }
});
function identidade() {
  const d = el('div', 'quem'), n = el('input'); n.maxLength = 12; n.placeholder = 'Seu nome'; n.value = cfg.nome; n.autocomplete = 'off'; n.setAttribute('aria-label', 'Seu nome'); n.oninput = () => { cfg.nome = n.value.trim(); salvaCfg(); };
  const c = el('div', 'cores'); CORES.forEach((x, i) => { const b = el('button', i === cfg.cor ? 'on' : ''); b.style.setProperty('--c', x); b.setAttribute('aria-label', 'Cor ' + (i + 1)); b.onclick = () => { cfg.cor = i; salvaCfg(); [...c.children].forEach((q, j) => q.className = j === i ? 'on' : ''); }; c.append(b); }); d.append(n, c); return d;
}
let A; export const acoes = a => { A = a; };
/* ---------- telas ---------- */
export function menu(erro) {
  const c = carteira(), prog = terminou() ? 'História completa' : `Capítulo ${liberados()} de ${CAPS.length}`, prox = CAPS[Math.min(liberados(), CAPS.length) - 1];
  abre('inicio', duas([marca(true), ...(erro ? [el('p', 'erro', erro)] : []), botoes([['Criar sala', A.criar, 'Código para os amigos', 1], ['Entrar com código', () => entrar()], ['Campanha', () => campanha(), prog], ['Modo Monstros', A.monstros, 'Ondas, sem internet'], ['Treinar com bots', A.treinar, 'Mata-mata sem internet'], ['Opções', () => opcoes(() => menu())], ['Controles', () => controles(() => menu())], ['Créditos', creditos]], 'grade')],
    painel('FICHA DO JOGADOR', identidade(), dado('Campanha', prog), dado('Próxima missão', prox ? prox.nome : 'Livre'), dado('Dinheiro guardado', '$' + c.din), dado('Arma inicial', nomeArma(c.arma)))), rodape(''));
}
export function campanha() { // escolha do capítulo
  const n = liberados(), g = el('div', 'caps'), fim = terminou(); CAPS.forEach((c, i) => { const ok = i < n - 1 || fim, b = el('button', ok ? 'ok' : i < n ? 'novo' : ''), t = el('span', 't', `${i + 1}. ${i < n ? c.nome : '???'}`); t.append(el('small', '', i < n ? `${MAPAS[c.mapa]} · ${ok ? 'concluído' : 'jogar agora'}` : 'Termine o capítulo anterior')); b.append(icone(i >= n ? 'cadeado' : ok ? 'ok' : 'play'), t); b.disabled = i >= n; b.onclick = () => A.campanha(i); g.append(b); });
  abre('cheia densa', marca(), cabeca('CAMPANHA', 'ESCOLHA O CAPÍTULO', 'Para jogar com amigos, crie uma sala e mude o Modo para Campanha.'), g, botoes([['Melhorias', () => arsenal(campanha), `Você tem $${carteira().din}`, 1], ['Voltar', () => menu()]], 'lado'), rodape());
}
const cartao = (nome, desc, preco_, pode, f, extra, cls) => { const b = el('button', cls || '', nome); if (extra) b.append(el('i', '', extra)); b.append(el('small', '', desc), el('b', '', preco_)); b.disabled = !pode; b.onclick = f; return b; };
const niveis = (up, k, modo) => { const n = up[k] || 0, t = MELHORIAS[k][modo].length; return '■'.repeat(n) + '□'.repeat(t - n); };
const melhorias = (up, din, modo, compra) => { const g = el('div', 'lojag'); for (const k in MELHORIAS) { const M = MELHORIAS[k], p = preco(up, k, modo); g.append(cartao(M.nome, M.desc, p === null ? 'no máximo' : '$' + p, p !== null && p <= din, () => compra(k), niveis(up, k, modo), p === null ? 'tem' : '')); } return g; };
const comSaldo = (cab, din) => { const d = el('div', 'topoLoja'), s = el('div', 'saldo'); s.append(el('small', '', 'SALDO'), '$' + din); d.append(cab, s); return d; };
// loja do intervalo entre as ondas. e = { din, up, hp, gran, esp }
export function loja(e, compra, fecha, pronto) {
  const y = T.classList.contains('loja') ? T.scrollTop : 0, a = el('div', 'lojag'), c = (k, desc, pode) => a.append(cartao(CONSUMO[k].nome, desc, '$' + CONSUMO[k].on, pode && CONSUMO[k].on <= e.din, () => compra(k)));
  c('cura', `vida ${Math.ceil(e.hp)} de ${vidaMax(e.up)}`, e.hp < vidaMax(e.up)); c('granadas', `você tem ${e.gran} de ${maxGran(e.up)}`, e.gran < maxGran(e.up)); c('municao', e.esp ? 'enche: ' + nomeArma(e.esp).toLowerCase() : 'sem arma especial', !!e.esp);
  for (const n of ORDEM_ARMAS) { const p = PRECO_ARMA[n].on; a.append(cartao(nomeArma(n), e.esp === n ? 'na sua mão' : 'troca a arma especial', '$' + p, e.esp !== n && p <= e.din, () => compra('arma' + n), '', e.esp === n ? 'uso' : '')); }
  abre('cheia densa loja', comSaldo(cabeca('LOJA', 'INTERVALO', 'As melhorias valem até o fim da partida.'), e.din), botoes([['Pronto para a próxima onda', pronto, '', 1], ['Voltar ao jogo', fecha]], 'lado'), el('div', 'lojat', 'MELHORIAS'), melhorias(e.up, e.din, 'on', compra), el('div', 'lojat', 'ARMAS E SUPRIMENTOS'), a, rodape('VOLTAR AO JOGO')); T.scrollTop = y;
}
// oficina da campanha: compras permanentes
export function arsenal(volta) {
  const y = T.classList.contains('loja') ? T.scrollTop : 0, c = carteira(), a = el('div', 'lojag'), f = k => { A.compraPerm(k); arsenal(volta); }; a.append(cartao('Só a COLT', 'começa sem arma especial', c.arma ? 'escolher' : 'em uso', !!c.arma, () => f('usa0'), '', c.arma ? 'tem' : 'uso'));
  for (const n of ORDEM_ARMAS) { const p = PRECO_ARMA[n].cp, tem = c.armas.includes(n), uso = c.arma === n; a.append(cartao(nomeArma(n), 'você nasce com ela', uso ? 'em uso' : tem ? 'escolher' : '$' + p, !uso && (tem || p <= c.din), () => f((tem ? 'usa' : 'arma') + n), '', uso ? 'uso' : tem ? 'tem' : '')); }
  abre('cheia densa loja', comSaldo(cabeca('CAMPANHA', 'MELHORIAS', 'Compras para sempre, só na campanha.'), c.din), botoes([['Voltar', volta, '', 1]], 'lado'), el('div', 'lojat', 'MELHORIAS'), melhorias(c.up, c.din, 'cp', f), el('div', 'lojat', 'ARMA INICIAL'), a, rodape()); T.scrollTop = y;
}
export function entrar(codigo = '', erro) {
  const i = el('input', 'cod'); i.maxLength = 5; i.value = codigo; i.placeholder = '·····'; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.spellcheck = false; i.setAttribute('aria-label', 'Código da sala'); const vai = () => { const c = limpaCodigo(i.value); if (c.length < 5) { toast('O código tem 5 letras ou números.'); i.focus(); return; } A.entrar(c); }; i.oninput = () => { i.value = limpaCodigo(i.value); }; i.onkeydown = e => { if (e.key === 'Enter') vai(); };
  abre('', marca(), duas([cabeca('SALA', 'ENTRAR COM CÓDIGO', 'Peça o código para quem criou a sala.'), ...(erro ? [el('p', 'erro', erro)] : []), i, botoes([['Entrar', vai, '', 1], ['Voltar', () => menu()]])], painel('FICHA DO JOGADOR', identidade())), rodape()); if (!codigo) i.focus();
}
export function espera(txt, cancela) { const c = el('div', 'carga'), b = el('i'); b.style.width = '35%'; b.animate([{ marginLeft: '-35%' }, { marginLeft: '100%' }], { duration: 1100, iterations: Infinity }); c.append(b); abre('', marca(), duas([cabeca('', txt), c, ...(cancela ? [botoes([['Cancelar', cancela]])] : [])]), rodape(cancela ? 'CANCELAR' : '')); }
const NOMES = { tempo: ['Tempo', v => v + ' min'], abates: ['Vence com', v => v + ' abates'], ondas: ['Sobreviver a', v => v + ' ondas'], bots: ['Bots', v => v || 'Nenhum'] };
const SO = { tempo: ['mata'], abates: ['mata'], ondas: ['monstros'], cap: ['campanha'], mapa: ['mata', 'monstros'] }; // ajustes que só valem num dos modos
let sala = null;
export function lobby(e, eu, anf, codigo) { // atualiza sem fechar o seletor que a pessoa está usando
  if (!sala || !sala.raiz.isConnected || sala.anf !== anf) {
    const lista = el('ul', 'lista'), aj = el('div', 'aj'), hist = el('p', 'hist'), pj = painel(' ', lista), cab = cabeca('SALA', 'TREINO', ' '); sala = { lista, tit: pj.querySelector('h3'), hist, aj, sel: {}, anf, cab: cab.querySelector('h2'), linha: cab.querySelector('.linha') };
    const esq = [cab]; if (codigo) { const link = location.href.split('#')[0] + '#sala=' + codigo, cd = el('div', 'cartaoCod'), q = el('div'); q.append(el('small', '', 'CÓDIGO DA SALA'), el('div', 'codigo', codigo)); cd.append(q, botoes([[navigator.share ? 'Enviar convite' : 'Copiar convite', async () => { const txt = 'Bora jogar Turno da Madrugada! Código da sala: ' + codigo; try { if (navigator.share) await navigator.share({ title: 'Turno da Madrugada', text: txt, url: link }); else { await navigator.clipboard.writeText(txt + '\n' + link); toast('Convite copiado'); } } catch (x) { if (x.name !== 'AbortError') toast('Mande o código: ' + codigo); } }]])); esq.push(cd); }
    if (anf) { const s = (k, ops, nome) => { const l = el('label', '', nome), q = el('select'); for (const [v, t] of ops) { const o = el('option', '', t); o.value = v; q.append(o); } q.onchange = () => A.mudar({ [k]: q.value }); l.append(q); aj.append(l); sala.sel[k] = q; }; s('modo', Object.entries(MODOS), 'Modo'); s('cap', CAPS.slice(0, liberados()).map((c, i) => [i, `${i + 1}. ${c.nome}`]), 'Capítulo'); s('mapa', Object.entries(MAPAS), 'Mapa'); for (const k in LIMITES) s(k, LIMITES[k].map(v => [v, NOMES[k][1](v)]), NOMES[k][0]); }
    esq.push(hist, aj, anf ? botoes([['Começar partida', A.comecar, '', 1], ['Sair', A.sair, '', 0, { volta: 1 }]], 'lado') : botoes([['Sair da sala', A.sair, '', 0, { volta: 1 }]])); sala.raiz = duas(esq, pj); abre('densa salao', marca(), sala.raiz, rodape('SAIR DA SALA'));
  }
  const C = e.sala.modo === 'campanha' && CAPS[e.sala.cap]; sala.tit.textContent = `JOGADORES ${e.j.length}/${MAX_JOGADORES}`; sala.hist.textContent = C ? `${C.hora} · ${C.intro}` : ''; sala.cab.textContent = 'SALA // ' + (C ? `${e.sala.cap + 1}. ${C.nome.toUpperCase()}` : e.sala.modo === 'monstros' ? 'MODO MONSTROS' : codigo ? 'MATA-MATA' : 'TREINO'); sala.linha.textContent = anf ? 'Escolha as regras e comece quando todos chegarem.' : 'Esperando o anfitrião começar...'; if (anf && !codigo) sala.linha.textContent = 'Partida neste aparelho, sem internet.'; sala.linha.classList.toggle('vivo', !anf);
  sala.lista.replaceChildren(...e.j.map(q => { const l = el('li', '', q.nome); l.style.setProperty('--c', CORES[q.cor]); l.append(el('small', '', [q.id === eu && 'você', q.id === 0 && codigo && 'anfitrião', q.bot && 'bot'].filter(Boolean).join(' · '))); return l; }));
  if (anf) for (const k in sala.sel) { sala.sel[k].value = e.sala[k]; sala.sel[k].parentNode.style.display = SO[k] && !SO[k].includes(e.sala.modo) ? 'none' : ''; } else sala.aj.replaceChildren(el('p', '', C ? `Campanha · Capítulo ${e.sala.cap + 1}: ${C.nome} · ${MAPAS[C.mapa]}` : e.sala.modo === 'monstros' ? `Modo Monstros · ${MAPAS[e.sala.mapa]} · ${e.sala.ondas} ondas, todos juntos` : `Mata-mata · ${MAPAS[e.sala.mapa]} · ${e.sala.tempo} min · vence com ${e.sala.abates} abates`));
}
export function fecharLobby() { sala = null; }
// pausa: info() devolve os números da partida e mapa(canvas) desenha o minimapa
export function pausa(jogo) {
  const de = () => pausa(jogo), I = A.info(), cv = el('canvas', 'mini'); cv.width = cv.height = 288; const lin = el('div', 'dados'), corpo = el('div', 'status'); corpo.append(lin, cv);
  const poe = () => { const i = A.info(); if (!i) return; const v = el('p', 'dado'); v.append(el('span', 'n', 'SAÚDE: '), el('span', i.vida <= 30 ? 'v mal' : 'v', i.vida + '%'), el('span', 'sep', '|'), el('span', 'n', 'MUNIÇÃO: '), el('span', 'v', i.mun)); lin.replaceChildren(dado('MAPA', i.mapa), dado('OBJETIVO', i.objetivo), dado('TEMPO CORRIDO', i.tempo), v, dado(i.nomeK, i.k)); A.minimapa(cv); };
  abre('jogo', marca(true), duas([cabeca('MENU', I.solo ? 'JOGO PAUSADO' : 'PARTIDA ONLINE', I.solo ? 'Tudo parado. Volte quando quiser.' : 'A partida continua rolando...', !I.solo), botoes([['Voltar ao jogo', jogo, '', 1], ['Opções', () => opcoes(de)], ['Controles', () => controles(de)], ...(I.anf ? [['Reiniciar partida', A.reiniciar, '', 0, { certeza: 1 }]] : []), ['Sair da partida', A.sair, '', 0, { certeza: 1 }]])], painel('STATUS DA PARTIDA', corpo)), rodape('VOLTAR AO JOGO')); poe(); vivoT = setInterval(poe, 400);
}
export function controles(volta) {
  const t = l => { const d = el('dl', 'teclas'); for (const [k, v] of l) d.append(el('dt', '', k), el('dd', '', v)); return d; };
  const cel = painel('NO CELULAR', t([['Lado esquerdo', 'arraste para andar'], ['Lado direito', 'arraste para olhar'], ['ATIRAR', 'segure e arraste para mirar'], ['GRAN.', 'joga granada na mira'], ['MIRA', 'luneta do rifle'], ['LUZ', 'liga a lanterna'], ['CÂMERA', 'primeira ou terceira pessoa']])), pc = painel('NO COMPUTADOR', t([['W A S D', 'andar'], ['SHIFT', 'correr'], ['ESPAÇO', 'pular'], ['MOUSE', 'mirar e atirar'], ['BOTÃO DIR. / F', 'luneta do rifle'], ['R', 'recarregar'], ['Q', 'trocar de arma'], ['G', 'granada'], ['L', 'lanterna'], ['V', 'câmera'], ['TAB', 'placar'], ['B / ENTER', 'loja e pronto, entre as ondas']])); // no toque mostra só o celular
  abre('cheia densa cv', marca(), cabeca('MENU', 'CONTROLES'), document.body.classList.contains('toque') ? cel : duas([cel], pc), botoes([['Voltar', volta, '', 1]], 'lado'), rodape());
}
export function opcoes(volta) {
  const poe = () => { salvaCfg(); A.aplicar(); }, grupo = () => el('div', 'aj'), im = grupo(), jg = grupo(), linha = (d, n, i) => { const l = el('label', '', n); l.append(i); d.append(l); };
  const lista = (d, n, k, ops) => { const s = el('select'); for (const [v, t] of ops) { const o = el('option', '', t); o.value = v; s.append(o); } s.value = cfg[k]; s.onchange = () => { cfg[k] = +s.value; poe(); }; linha(d, n, s); }, faixa = (d, k, n, a, b, s) => { const i = el('input'); Object.assign(i, { type: 'range', min: a, max: b, step: s }); i.value = cfg[k]; i.oninput = () => { cfg[k] = +i.value; poe(); }; linha(d, n, i); }, liga = (d, k, n) => { const i = el('input'); i.type = 'checkbox'; i.checked = !!cfg[k]; i.onchange = () => { cfg[k] = +i.checked; poe(); }; linha(d, n, i); };
  lista(im, 'Imagem', 'res', [[0, 'Automática'], [220, 'PS1 (mais leve)'], [360, 'PS2'], [540, 'Nítida'], [720, 'Alta']]); lista(im, 'Sombras e reflexos', 'sombra', [[-1, 'Automático'], [0, 'Desligadas'], [1, 'Leves'], [2, 'Altas']]); faixa(im, 'luz', 'Brilho', .7, 1.8, .1); faixa(im, 'vol', 'Volume', 0, 1, .05);
  faixa(jg, 'sens', 'Sensibilidade', .3, 2.5, .1); faixa(jg, 'botoes', 'Tamanho dos botões', .8, 1.35, .05); liga(jg, 'ajuda', 'Ajuda de mira no toque'); liga(jg, 'vib', 'Vibração'); liga(jg, 'canhoto', 'Modo canhoto');
  abre('cheia densa cv', marca(), cabeca('MENU', 'OPÇÕES'), duas([painel('IMAGEM E SOM', im)], painel('JOGO', jg)), botoes([['Voltar', volta, '', 1]], 'lado'), rodape());
}
function creditos() { abre('cheia densa cv', marca(), cabeca('MENU', 'CRÉDITOS'), painel('QUEM FEZ', dado('Jogo', 'Leandro Cirilo'), dado('Modelos (CC BY 4.0)', 'DAELHERI, mikhailgolubkov09, Hikimore, McPato, iagoDev, Adler3d, Carlos Reis, mrsalomao, Dmitry Hlebov, Moustache_Cat, Wersaus33, crimsongcat, PolyGoreStudio, ChocoChip67, GranDussek, joann5632, Jellypack, thaisyumiko e pacotes do Sketchfab'), dado('Bibliotecas (MIT)', 'Three.js e PeerJS'), dado('Fontes (SIL OFL 1.1)', 'Barlow Condensed, Share Tech Mono e VT323')), botoes([['Voltar', () => menu(), '', 1]], 'lado'), rodape()); }
export function resultado(js, eu, anf, m) {
  const monta = (secao, titulo, texto, op, tab) => abre('cheia fim', marca(), duas([cabeca(secao, titulo, ''), ...(texto ? [el('p', 'texto', texto)] : []), botoes(op)], painel('PLACAR', tab)), rodape('')), fora_ = t => [['Sair', A.sair, t]];
  if (m && m.modo === 'campanha') {
    const C = CAPS[m.cap], ult = m.cap === CAPS.length - 1, mel = ['Melhorias', () => arsenal(() => { if (A.noFim()) resultado(js, eu, anf, m); }), `Você tem $${carteira().din}`], op = m.venceu ? [...(ult ? [] : [['Próximo capítulo', A.proximo, CAPS[m.cap + 1].nome, 1]]), mel, ['Jogar de novo', A.comecar], ['Voltar para a sala', A.voltarSala], ['Sair', A.sair]] : [['Tentar de novo', A.comecar, '', 1], mel, ['Voltar para a sala', A.voltarSala], ['Sair', A.sair]];
    monta('CAPÍTULO ' + (m.cap + 1), m.venceu ? ult ? 'FIM DO TURNO' : 'CONCLUÍDO!' : 'VOCÊ NÃO PASSOU DA NOITE', m.venceu ? C.fim : 'Os monstros venceram desta vez.', anf ? op : [mel, ...fora_('Ou espere o anfitrião continuar')], tabela(js, eu, 'Monstros', 'Quedas')); return;
  }
  const denovo = anf ? [['Jogar de novo', A.comecar, '', 1], ['Voltar para a sala', A.voltarSala], ['Sair', A.sair]] : fora_('Ou espere o anfitrião recomeçar');
  if (m && m.modo === 'monstros') { const total = [...js.values()].reduce((s, q) => s + q.k, 0); monta('MONSTROS', m.venceu ? 'VOCÊS SOBREVIVERAM!' : 'OS MONSTROS VENCERAM', m.venceu ? `As ${m.onda} ondas acabaram. Monstros mortos: ${total}.` : `Vocês caíram na onda ${m.onda}. Monstros mortos: ${total}.`, denovo, tabela(js, eu, 'Monstros', 'Quedas')); return; }
  const o = ordem(js), g = o[0], eu_ = o.findIndex(q => q.id === eu) + 1, empate = o[1] && o[1].k === g.k; monta('FIM DA PARTIDA', empate ? 'EMPATE!' : g.id === eu ? 'VOCÊ VENCEU!' : g.nome.toUpperCase() + ' VENCEU', empate || g.id === eu ? '' : `Você ficou em ${eu_}º.`, denovo, tabela(js, eu));
}
