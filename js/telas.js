// Menu, sala de espera, opções e resultado.
import { cfg, salvaCfg, CORES, MAPAS, LIMITES, MAX_JOGADORES } from './config.js';
import { limpaCodigo } from './rede.js'; import { tabela, ordem, toast } from './hud.js';
const T = document.getElementById('tela'), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
const topo = () => { const d = el('div', 'rec', 'CAM 02 · 03:12 '); d.append(el('i', '', '●')); return d; };
function botoes(lista) { const d = el('div', 'op'); for (const [txt, f, sub, pri] of lista) { const b = el('button', pri ? 'p' : '', txt); if (sub) b.append(el('small', '', sub)); b.onclick = f; d.append(b); } return d; }
export const some = () => { T.classList.add('some'); }; const abre = (c, ...n) => { T.className = 'tela ' + (c || ''); T.replaceChildren(...n); T.scrollTop = 0; };
export const aberta = () => !T.classList.contains('some');
function identidade() {
  const d = el('div', 'quem'), n = el('input'); n.maxLength = 12; n.placeholder = 'Seu nome'; n.value = cfg.nome; n.autocomplete = 'off'; n.setAttribute('aria-label', 'Seu nome'); n.oninput = () => { cfg.nome = n.value.trim(); salvaCfg(); };
  const c = el('div', 'cores'); CORES.forEach((x, i) => { const b = el('button', i === cfg.cor ? 'on' : ''); b.style.setProperty('--c', x); b.setAttribute('aria-label', 'Cor ' + (i + 1)); b.onclick = () => { cfg.cor = i; salvaCfg(); [...c.children].forEach((q, j) => q.className = j === i ? 'on' : ''); }; c.append(b); }); d.append(n, c); return d;
}
let A; export const acoes = a => { A = a; };
export function menu(erro) {
  const h = el('h1'); h.append('TURNO DA', el('br'), 'MADRUGADA'); const n = [topo(), h, el('div', 'sub', 'MATA-MATA ONLINE')]; if (erro) n.push(el('p', 'erro', erro));
  abre('', ...n, identidade(), botoes([['Criar sala', A.criar, 'Gera um código para os amigos', 1], ['Entrar com código', () => entrar()], ['Treinar com bots', A.treinar, 'Sem internet'], ['Opções', () => opcoes(() => menu())], ['Créditos', creditos]]));
}
export function entrar(codigo = '', erro) {
  const i = el('input', 'cod'); i.maxLength = 5; i.value = codigo; i.placeholder = '·····'; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.spellcheck = false; i.setAttribute('aria-label', 'Código da sala'); const vai = () => { const c = limpaCodigo(i.value); if (c.length < 5) { toast('O código tem 5 letras ou números.'); i.focus(); return; } A.entrar(c); }; i.oninput = () => { i.value = limpaCodigo(i.value); }; i.onkeydown = e => { if (e.key === 'Enter') vai(); };
  abre('', el('h2', '', 'ENTRAR NA SALA'), ...(erro ? [el('p', 'erro', erro)] : []), i, identidade(), botoes([['Entrar', vai, '', 1], ['Voltar', () => menu()]])); if (!codigo) i.focus();
}
export function espera(txt, cancela) { const c = el('div', 'carga'), b = el('i'); b.style.width = '35%'; b.animate([{ marginLeft: '-35%' }, { marginLeft: '100%' }], { duration: 1100, iterations: Infinity }); c.style.overflow = 'hidden'; c.append(b); abre('', el('h2', '', txt), c, ...(cancela ? [botoes([['Cancelar', cancela]])] : [])); }
const NOMES = { tempo: ['Tempo', v => v + ' min'], abates: ['Vence com', v => v + ' abates'], bots: ['Bots', v => v || 'Nenhum'] };
let sala = null;
export function lobby(e, eu, anf, codigo) { // atualiza sem fechar o seletor que a pessoa está usando
  if (!sala || !sala.raiz.isConnected || sala.anf !== anf) {
    const raiz = el('div', 'sala'), esq = el('div'), dir = el('div'), lista = el('ul', 'lista'), aj = el('div', 'aj'), tit = el('div'); sala = { raiz, lista, tit, aj, sel: {}, anf };
    if (codigo) { const link = location.href.split('#')[0] + '#sala=' + codigo; esq.append(el('div', 'rec', 'CÓDIGO DA SALA'), el('div', 'codigo', codigo), botoes([[navigator.share ? 'Enviar convite' : 'Copiar convite', async () => { const txt = 'Bora jogar Turno da Madrugada! Código da sala: ' + codigo; try { if (navigator.share) await navigator.share({ title: 'Turno da Madrugada', text: txt, url: link }); else { await navigator.clipboard.writeText(txt + '\n' + link); toast('Convite copiado'); } } catch (x) { if (x.name !== 'AbortError') toast('Mande o código: ' + codigo); } }, 'O link já abre com o código']])); } else esq.append(el('h2', '', 'TREINO'));
    if (anf) { const s = (k, ops, nome) => { const l = el('label', '', nome), q = el('select'); for (const [v, t] of ops) { const o = el('option', '', t); o.value = v; q.append(o); } q.onchange = () => A.mudar({ [k]: q.value }); l.append(q); aj.append(l); sala.sel[k] = q; }; s('mapa', Object.entries(MAPAS), 'Mapa'); for (const k in LIMITES) s(k, LIMITES[k].map(v => [v, NOMES[k][1](v)]), NOMES[k][0]); }
    dir.append(tit, lista); raiz.append(esq, dir); abre('densa', raiz, aj, anf ? botoes([['Começar partida', A.comecar, '', 1], ['Sair', A.sair]]) : botoes([['Sair da sala', A.sair]]));
  }
  sala.tit.textContent = `JOGADORES ${e.j.length}/${MAX_JOGADORES}`; sala.tit.className = 'rec'; sala.lista.replaceChildren(...e.j.map(q => { const l = el('li', '', q.nome); l.style.setProperty('--c', CORES[q.cor]); l.append(el('small', '', [q.id === eu && 'você', q.id === 0 && codigo && 'anfitrião', q.bot && 'bot'].filter(Boolean).join(' · '))); return l; }));
  if (anf) for (const k in sala.sel) sala.sel[k].value = e.sala[k]; else sala.aj.replaceChildren(el('p', '', `${MAPAS[e.sala.mapa]} · ${e.sala.tempo} min · vence com ${e.sala.abates} abates. Esperando o anfitrião começar.`));
}
export function fecharLobby() { sala = null; }
export function pausa(jogo) { abre('cheia', el('h2', '', 'MENU'), el('p', '', 'A partida continua rolando.'), botoes([['Voltar ao jogo', jogo, '', 1], ['Opções', () => opcoes(() => pausa(jogo))], ['Controles', () => controles(() => pausa(jogo))], ['Sair da partida', A.sair]])); }
function controles(volta) { abre('cheia', el('h2', '', 'CONTROLES'), el('p', '', 'No celular: arraste no lado esquerdo para andar e no direito para olhar. Dá para mirar arrastando o dedo no próprio botão ATIRAR.'), el('p', '', 'No PC: WASD anda, Shift corre, Espaço pula, mouse mira e atira, R recarrega, Q troca de arma, V muda a câmera, Tab mostra o placar.'), botoes([['Voltar', volta, '', 1]])); }
export function opcoes(volta) {
  const d = el('div', 'aj'), poe = () => { salvaCfg(); A.aplicar(); };
  const L = (n, i) => { const l = el('label', '', n); l.append(i); d.append(l); }; { const s = el('select'); for (const [v, t] of [[220, 'PS1 (mais leve)'], [360, 'PS2'], [540, 'Nítida'], [720, 'Alta']]) { const o = el('option', '', t); o.value = v; s.append(o); } s.value = cfg.res; s.onchange = () => { cfg.res = +s.value; poe(); }; L('Imagem', s); }
  for (const [k, n, a, b, s] of [['sens', 'Sensibilidade', .3, 2.5, .1], ['vol', 'Volume', 0, 1, .05], ['luz', 'Brilho', .7, 1.8, .1], ['botoes', 'Tamanho dos botões', .8, 1.35, .05]]) { const i = el('input'); Object.assign(i, { type: 'range', min: a, max: b, step: s }); i.value = cfg[k]; i.oninput = () => { cfg[k] = +i.value; poe(); }; L(n, i); }
  for (const [k, n] of [['ajuda', 'Ajuda de mira no toque'], ['vib', 'Vibração'], ['canhoto', 'Modo canhoto']]) { const i = el('input'); i.type = 'checkbox'; i.checked = !!cfg[k]; i.onchange = () => { cfg[k] = +i.checked; poe(); }; L(n, i); } abre('cheia', el('h2', '', 'OPÇÕES'), d, botoes([['Voltar', volta, '', 1]]));
}
function creditos() { abre('cheia', el('h2', '', 'CRÉDITOS'), el('p', '', 'Modelos (CC BY 4.0): DAELHERI, mikhailgolubkov09, Hikimore, McPato, iagoDev, Adler3d, Carlos Reis, mrsalomao, Dmitry Hlebov, Moustache_Cat, Wersaus33, crimsongcat, PolyGoreStudio, ChocoChip67, GranDussek, joann5632, Jellypack, thaisyumiko e pacotes do Sketchfab.'), el('p', '', 'Three.js e PeerJS (licença MIT). Fonte VT323 (SIL Open Font License 1.1).'), botoes([['Voltar', () => menu(), '', 1]])); }
export function resultado(js, eu, anf) { const o = ordem(js), g = o[0], eu_ = o.findIndex(q => q.id === eu) + 1; const empate = o[1] && o[1].k === g.k; abre('cheia densa', el('div', 'rec', 'FIM DA PARTIDA'), el('h2', '', empate ? 'EMPATE!' : g.id === eu ? 'VOCÊ VENCEU!' : g.nome.toUpperCase() + ' VENCEU'), el('p', '', empate || g.id === eu ? '' : `Você ficou em ${eu_}º.`), (() => { const d = el('div'); d.style.cssText = 'width:100%;max-width:520px'; d.append(tabela(js, eu)); return d; })(), anf ? botoes([['Jogar de novo', A.comecar, '', 1], ['Voltar para a sala', A.voltarSala], ['Sair', A.sair]]) : botoes([['Sair', A.sair, 'Ou espere o anfitrião recomeçar']])); }
