// Ajustes gerais do jogo. É o arquivo mais fácil de mexer.
export const VERSAO = 2;                       // mude quando alterar as regras: versões diferentes não se misturam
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
  { id: 'pistola',  nome: 'COLT',     dano: 26, cab: 2.1, int: .24, pente: 7,  reserva: Infinity, recarga: 1.25, espalha: .006, balas: 1, auto: false, alc: 70, coice: .012 },
  { id: 'escopeta', nome: 'ESCOPETA', dano: 13, cab: 1.4, int: .85, pente: 6,  reserva: 18,       recarga: 1.9,  espalha: .055, balas: 8, auto: false, alc: 30, coice: .04, fogoY: 0 },
  { id: 'fuzil',    nome: 'FUZIL',    dano: 17, cab: 1.8, int: .11, pente: 30, reserva: 90,       recarga: 1.8,  espalha: .018, balas: 1, auto: true,  alc: 70, coice: .008, fogoY: 0 },
];
export const ITENS = {
  vida:     { nome: '+50 VIDA', cor: 0x40ff80, volta: 18 },
  escopeta: { nome: 'ESCOPETA', cor: 0xffc23a, volta: 22, arma: 1 },
  fuzil:    { nome: 'FUZIL',    cor: 0x40c0ff, volta: 30, arma: 2 },
};
export const CORES = ['#e2402c', '#3f8cff', '#4fd06a', '#ffc23a', '#c06cff', '#ff8a30', '#35d6d0', '#f27ab0'];
export const MAPAS = { posto: 'O posto', nave: 'A nave', marte: 'Marte' };
export const LIMITES = { tempo: [3, 5, 10, 15], abates: [10, 20, 30, 50], bots: [0, 1, 2, 3, 4, 5, 6, 7] };

export const cfg = { sens: 1, vol: .9, luz: 1.1, res: 360, botoes: 1, vib: 1, ajuda: 1, canhoto: 0, nome: '', cor: 0, terceira: 1 };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('mm_cfg'))); } catch (e) {}
export function salvaCfg() { try { localStorage.setItem('mm_cfg', JSON.stringify(cfg)); } catch (e) {} }

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const limita = (v, a, b) => Math.max(a, Math.min(b, v));
export const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
export const direcao = (yaw, pitch) => V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
