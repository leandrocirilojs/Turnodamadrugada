// Ajustes gerais do jogo. É o arquivo mais fácil de mexer.
export const VERSAO = 29;                       // mude quando alterar as regras: versões diferentes não se misturam
export const PREFIXO = 'turno-madrugada-mm-';  // identifica as salas deste jogo no servidor público do PeerJS
export const MAX_JOGADORES = 8;

// Servidor que apresenta os jogadores uns aos outros. null = servidor público e gratuito do PeerJS.
// Para usar o seu: { host: 'meuservidor.com', port: 443, path: '/', secure: true }
export const SINAL = null;

// Servidores TURN extras, para redes que bloqueiam conexão direta (alguns 4G e redes de empresa).
// Exemplo: [{ urls: 'turn:exemplo.com:3478', username: 'usuario', credential: 'senha' }]
export const TURN = [];

export const VIDA = 100, RENASCE = 3, PROTECAO = 2;
export const VEL_ANDA = 3.6, VEL_CORRE = 6.4, PULO = 5.3, GRAVIDADE = 13.5;
export const RAIO = .34, ALTURA = 1.8, OLHO = 1.6;

// fogoY = sobe (+) ou desce (-) o clarão nas armas com foto, em % da altura da tela
// int = segundos entre tiros, cab = multiplicador na cabeça, espalha = abertura dos tiros
export const ARMAS = [
  { id: 'pistola',  nome: 'COLT',     dano: 26, cab: 2.1, int: .24, pente: 7,  reserva: Infinity, recarga: 1.55, espalha: .006, balas: 1, auto: false, alc: 70, coice: .012 },
  { id: 'escopeta', nome: 'ESCOPETA', dano: 13, cab: 1.4, int: .85, pente: 6,  reserva: 18,       recarga: 2.2,  espalha: .055, balas: 8, auto: false, alc: 30, coice: .04, fogoY: 0 },
  { id: 'fuzil',    nome: 'FUZIL',    dano: 17, cab: 1.8, int: .11, pente: 30, reserva: 90,       recarga: 1.8,  espalha: .018, balas: 1, auto: true,  alc: 70, coice: .008, fogoY: 0 },
  { id: 'smg',      nome: 'SUBMETRALHADORA', dano: 12, cab: 1.7, int: .072, pente: 35, reserva: 140, recarga: 1.5, espalha: .027, balas: 1, auto: true, alc: 50, coice: .005, fogoY: 0 },
  { id: 'rifle',    nome: 'RIFLE',    dano: 95, cab: 2.3, int: 1.2, pente: 5,  reserva: 20,       recarga: 2.3,  espalha: .0008, semMira: .035, balas: 1, auto: false, alc: 120, coice: .045, fogoY: 0 },
  { id: 'lanca',    nome: 'LANÇA-GRANADAS', dano: 125, cab: 1, int: .85, pente: 6, reserva: 6,    recarga: 3,  espalha: .004, balas: 1, auto: false, alc: 90, coice: .05, fogoY: 0 },
  { id: 'granada',  nome: 'GRANADA',  dano: 170, cab: 1, int: .7, pente: 4,  reserva: 0,         recarga: 1,    espalha: 0, balas: 0, auto: false, alc: 60, coice: 0 }, // só para o placar e o registro de mortes
  // o arpão (índice 8) fica no fim da lista
  { id: 'visceral', nome: 'VÍSCERA',  dano: 48, cab: 1.5, int: .42, pente: 10, reserva: 30,      recarga: 3,    espalha: .004, balas: 1, auto: false, alc: 80, coice: .022, fogoY: 0 }, // arma viva: o resto dela está em explosivo.js
];
ARMAS.push({ id: 'arpao', nome: 'LANÇA-ARPÃO', dano: 145, cab: 1.7, int: .5, pente: 1, reserva: 14, recarga: 2.1, espalha: .001, balas: 1, auto: false, alc: 70, coice: .05, fogoY: 0 }); // pneumático: o cabo puxa a presa
export const ITENS = {
  arpao:    { nome: 'LANÇA-ARPÃO', cor: 0x58ffe0, volta: 40, arma: 8 },
  vida:     { nome: '+50 VIDA', cor: 0x40ff80, volta: 18 },
  escopeta: { nome: 'ESCOPETA', cor: 0xffc23a, volta: 22, arma: 1, bot: 1 },
  fuzil:    { nome: 'FUZIL',    cor: 0x40c0ff, volta: 30, arma: 2, bot: 1 },
  smg:      { nome: 'SUBMETRALHADORA', cor: 0xb070ff, volta: 28, arma: 3, bot: 1 },
  rifle:    { nome: 'RIFLE DE PRECISÃO', cor: 0xff5a90, volta: 40, arma: 4 },
  lanca:    { nome: 'LANÇA-GRANADAS', cor: 0xff6a20, volta: 55, arma: 5 },
  visceral: { nome: 'VÍSCERA',  cor: 0xff4a58, volta: 50, arma: 7 },
  pilha:    { nome: 'PILHAS', cor: 0xffe060, volta: 50 },
  granada:  { nome: '+2 GRANADAS', cor: 0x9ac040, volta: 26 },
};
// Modo Monstros. hp = vida, vel = m/s, dano por golpe, alc = alcance do golpe, golpe = duração (s), raio = largura, esc = tamanho,
// desde = a partir de que onda aparece, peso = quanto vale na conta da onda, partes = [altura, raio, é cabeça?, quanto fica à frente]
export const MONSTROS = {
  zumbi:    { nome: 'Zumbi',    modelo: 'zumbi', hp: 70,   vel: 1.9, dano: 12, alc: 1.45, golpe: .8,  raio: .34, esc: 1,    desde: 1, peso: 1, partes: [[1.68, .19, 1, .1], [1.36, .3, 0, 0], [1.05, .28, 0, 0], [.7, .26, 0, 0], [.3, .25, 0, 0]] },
  corredor: { nome: 'Corredor', modelo: 'zumbi', hp: 45,   vel: 4.7, dano: 9,  alc: 1.4,  golpe: .6,  raio: .32, esc: .94,  desde: 2, peso: 1, tinta: 0xffd0c0, partes: [[1.55, .19, 1, .28], [1.28, .3, 0, .12], [1, .28, 0, 0], [.65, .26, 0, 0], [.3, .25, 0, 0]] },
  golem:    { nome: 'Golem',    modelo: 'golem', hp: 420,  vel: 1.55, dano: 28, alc: 2.1, golpe: 1.15, raio: .4, esc: 1,   desde: 3, peso: 4, joga: 7, pesado: 1, partes: [[2.12, .27, 1, .3], [1.75, .5, 0, 0], [1.3, .46, 0, 0], [.85, .4, 0, 0], [.35, .38, 0, 0]] },
  chefe:    { nome: 'Chefão',   modelo: 'golem', hp: 1350, vel: 1.75, dano: 40, alc: 2.4, golpe: 1.2,  raio: .42, esc: 1.18, desde: 99, peso: 9, joga: 4.5, pesado: 1, chefe: 1, tinta: 0xffbcae, partes: [[2.5, .32, 1, .36], [2.05, .58, 0, 0], [1.5, .54, 0, 0], [1, .47, 0, 0], [.42, .44, 0, 0]] },
};
Object.assign(MONSTROS, { // joga = segundos entre arremessos, tiro = 1 pedra de lava ou 2 bola de ácido, estoura = raio da explosão de ácido ao morrer
  exp:      { nome: 'Experimento', modelo: 'exp', hp: 260, vel: 2.05, dano: 24, alc: 1.95, golpe: 1, raio: .4, esc: 1, desde: 3, peso: 3, joga: 5.5, tiro: 2, pesado: 1, estoura: 2.3, partes: [[1.95, .24, 1, .3], [1.6, .46, 0, 0], [1.2, .46, 0, .08], [.8, .4, 0, 0], [.35, .34, 0, 0]] },
  // ruge = segundos entre rugidos: ele para, ruge e depois corre
  rex:      { nome: 'T-Rex', modelo: 'rex', hp: 1250, vel: 2.05, dano: 34, alc: 3.5, golpe: 1.15, raio: .55, esc: 1, desde: 99, peso: 9, ruge: 11, alto: 3, pesado: 1, chefe: 1, partes: [[2.62, .44, 1, 2.45], [2.35, .45, 0, 1.6], [2.05, .64, 0, .95], [1.95, .62, 0, .1], [2, .36, 0, -1.3], [.9, .42, 0, 0]] },
  chefeExp: { nome: 'Experimento Zero', modelo: 'exp', hp: 1050, vel: 1.9, dano: 32, alc: 2.3, golpe: 1.05, raio: .42, esc: 1.2, desde: 99, peso: 9, joga: 4.4, tiro: 2, pesado: 1, chefe: 1, estoura: 3.4, tinta: 0xd8ffc8, partes: [[2.34, .29, 1, .36], [1.92, .55, 0, 0], [1.44, .55, 0, .1], [.96, .48, 0, 0], [.42, .41, 0, 0]] },
});
// Criaturas do Ventre: saem dos casulos (casca), andam de quatro. salta = segundos entre botes, boca = altura de onde sai o cuspe
const quatro = (e, L) => L.map(([h, r, c, f]) => [h * e, r * e, c, f * e]), corpoCria = e => quatro(e, [[.92, .24, 1, .72], [.84, .27, 0, .34], [.74, .27, 0, .05], [.7, .27, 0, -.22], [.35, .3, 0, .1]]);
Object.assign(MONSTROS, {
  cria:      { nome: 'Cria', modelo: 'cria', casca: 1, hp: 72, vel: 2.75, dano: 12, alc: 1.8, golpe: .72, raio: .36, esc: 1, desde: 99, peso: 1, salta: 6.5, boca: 1, partes: corpoCria(1) },
  saltadora: { nome: 'Saltadora', modelo: 'cria', casca: 1, hp: 46, vel: 4.4, dano: 10, alc: 1.65, golpe: .58, raio: .32, esc: .84, desde: 99, peso: 1, salta: 3.2, boca: .9, tinta: 0xffc4b4, partes: corpoCria(.84) },
  cuspe:     { nome: 'Cuspideira', modelo: 'cria', casca: 1, hp: 210, vel: 2.1, dano: 22, alc: 1.95, golpe: .85, raio: .4, esc: 1.12, desde: 99, peso: 3, joga: 4.6, tiro: 2, boca: 1.15, estoura: 2.2, tinta: 0xc3d49a, partes: corpoCria(1.12) },
  matriarca: { nome: 'Matriarca', modelo: 'cria', casca: 1, hp: 400, vel: 2.3, dano: 28, alc: 2.4, golpe: 1, raio: .46, esc: 1.5, desde: 99, peso: 4, salta: 8, boca: 1.5, pesado: 1, tinta: 0xc9b6a6, partes: corpoCria(1.5) },
  ninho:     { nome: 'Ninho', modelo: 'ninho', ninho: 1, hp: 700, vel: 0, dano: 0, alc: 0, golpe: 1, raio: 1.35, esc: 1.2, desde: 99, peso: 9, pesado: 1, partes: [[2.45, .62, 0], [1.75, 1.05, 0], [1.05, 1.3, 0], [.5, 1.35, 0], [.2, 1.2, 0]] },
  mae:       { nome: 'A Mãe', modelo: 'cria', corpo: 'mae', casca: 1, hp: 3500, vel: 2.9, dano: 32, alc: 4.1, golpe: 1.15, raio: 1.1, esc: 3.2, desde: 99, peso: 9, salta: 6, saltaMax: 13, joga: 4.6, tiro: 2, boca: 3.1, pesado: 1, chefe: 1, alto: 4.4, partes: [...corpoCria(3.2), [1.45, .74, 1, 1], [3.2, .8, 1, .5]] },
  chefeCria: { nome: 'A Primogênita', modelo: 'cria', hp: 1250, vel: 2.35, dano: 36, alc: 2.7, golpe: 1.05, raio: .5, esc: 2, desde: 99, peso: 9, salta: 7, joga: 6, tiro: 2, boca: 2, pesado: 1, chefe: 1, tinta: 0xd8b0a0, partes: corpoCria(2) },
});
// Bichos do Abissal: nada = sobem e descem na água atrás de você, meio = altura do corpo acima do ponto em que estão
const nada = (h, L) => L.map(([y, r, c, f]) => [h + y, r, c, f]);
Object.assign(MONSTROS, {
  abissal:  { nome: 'Abissal', modelo: 'peixe', forma: 'abissal', nada: 2.3, meio: 1.15, hp: 66, vel: 2.7, dano: 12, alc: 1.75, golpe: .75, raio: .36, esc: 1, desde: 99, peso: 1, partes: nada(1.15, [[.04, .33, 1, .45], [0, .36, 0, .05], [.02, .27, 0, -.4], [.04, .17, 0, -.85], [.05, .16, 0, -1.3]]) },
  moreia:   { nome: 'Moreia', modelo: 'peixe', forma: 'moreia', nada: 3.2, meio: 1.1, hp: 42, vel: 4.6, dano: 9, alc: 1.7, golpe: .55, raio: .3, esc: 1, desde: 99, peso: 1, olho: 0xe4f2dc, partes: nada(1.1, [[.02, .2, 1, .62], [0, .2, 0, .2], [0, .2, 0, -.25], [0, .19, 0, -.7], [0, .16, 0, -1.2]]) },
  medusa:   { nome: 'Água-viva', modelo: 'peixe', forma: 'medusa', nada: 1.4, meio: 1.7, hp: 190, vel: 1.7, dano: 22, alc: 1.7, golpe: 1, raio: .5, esc: 1.25, desde: 99, peso: 3, joga: 4.6, tiro: 2, boca: 1.5, estoura: 2.4, partes: nada(1.7, [[.18, .3, 1, 0], [.12, .55, 0, 0], [-.5, .32, 0, 0], [-1, .26, 0, 0]]) },
  tubarao:  { nome: 'Tubarão cego', modelo: 'peixe', forma: 'tubarao', nada: 1.9, meio: 1.2, hp: 430, vel: 2.5, dano: 30, alc: 2.5, golpe: 1, raio: .55, esc: 1, desde: 99, peso: 4, pesado: 1, olho: 0xffffff, partes: nada(1.2, [[.1, .44, 1, 1.05], [0, .5, 0, .4], [0, .46, 0, -.2], [0, .32, 0, -.8], [0, .18, 0, -1.4]]) },
  leviata:  { nome: 'O Leviatã', modelo: 'peixe', forma: 'abissal', nada: 1.7, meio: 2, hp: 1500, vel: 2.4, dano: 38, alc: 3.7, golpe: 1.2, raio: .95, esc: 3.1, desde: 99, peso: 9, pesado: 1, chefe: 1, joga: 6, tiro: 2, boca: 2, alto: 3.6, olho: 0xff6048, isca: 0xff5038, partes: nada(2, [[.6, .55, 1, 1.5], [0, 1, 0, 1], [0, 1.08, 0, .2], [0, .8, 0, -1], [0, .42, 0, -2.2]]) },
});
// quem é o monstro grande e o chefão de cada mapa: [chance do golem, chance do experimento, chefão]
export const HORDAS = { posto: [.12, .12, 'chefe'], nave: [.05, .24, 'chefeExp'], marte: [.24, .05, 'chefe'], hospital: [.04, .24, 'chefeExp'], floresta: [.2, .08, 'rex'], metro: [.1, .18, 'chefeExp'], ventre: [.1, .24, 'chefeCria', { zumbi: 'cria', corredor: 'saltadora', golem: 'matriarca', exp: 'cuspe', chefe: 'matriarca' }], abismo: [.12, .2, 'leviata', { zumbi: 'abissal', corredor: 'moreia', golem: 'tubarao', exp: 'medusa', chefe: 'tubarao' }] }; // o último item troca os monstros comuns pelos do lugar
export const MODOS = { mata: 'Mata-mata', monstros: 'Monstros (ondas)', exped: 'Expedição (mundo aberto)', campanha: 'Campanha' };
export const CORES = ['#e2402c', '#3f8cff', '#4fd06a', '#ffc23a', '#c06cff', '#ff8a30', '#35d6d0', '#f27ab0'];
export const MAPAS = { posto: 'O posto', nave: 'A nave', marte: 'Marte', hospital: 'Hospital', floresta: 'Floresta', metro: 'Metrô', ventre: 'O Ventre', abismo: 'O Abismo' };
export const LIMITES = { tempo: [3, 5, 10, 15], abates: [10, 20, 30, 50], ondas: [5, 10, 20], bots: [0, 1, 2, 3, 4, 5, 6, 7] };

export const cfg = { sens: 1, vol: .9, luz: 1.1, res: 0, botoes: 1, vib: 1, ajuda: 1, canhoto: 0, sombra: -1, nome: '', cor: 0, corpo: 0, terceira: 1 };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('mm_cfg'))); if (!cfg.v2) { if (cfg.res === 360) cfg.res = 0; cfg.v2 = 1; } } catch (e) {}
export function salvaCfg() { try { localStorage.setItem('mm_cfg', JSON.stringify(cfg)); } catch (e) {} }

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const limita = (v, a, b) => Math.max(a, Math.min(b, v));
export const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
export const direcao = (yaw, pitch) => V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
