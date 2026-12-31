// Destinos da nave: o que existe em cada planeta, onde se embarca em cada fase e as fotos dos planetas.
export const PLANETAS = {
  terra: { nome: 'TERRA', dia: 'terra_dia.jpg', noite: 'terra_noite.jpg', chao: ['cidade.jpg', 'fachadas.jpg'], ar: [.38, .62, 1], sol: [.86, .30, -.12], gira: [-.82, .24], pedras: 3, brilho: [1.5, 1.1, .7], ceu: [.055, .068, .09] },
  marte: { nome: 'MARTE', ar: [1, .55, .32], sol: [.72, .42, .55], pedras: 1 },
  ventre: { nome: 'O VENTRE', disco: 'ventre_disco.jpg', anel: 'ventre_anel.webp', chao: ['carne_alto.jpg', 'carne_chao.jpg'], ar: [.55, .42, .36], sol: [-.35, .6, .62], pedras: 1 },
  oceano: { nome: 'ABISSAL', dia: 'oceano.jpg', noite: 'oceano_luz.jpg', ar: [.35, .8, 1], sol: [.55, .5, .6], gira: [-1.6, -.25], pedras: 2, limpo: 1, brilho: [.5, 1.3, 1.5] },
  orbita: { nome: 'ESTAÇÃO', chao: ['estacao.webp'], ar: [.6, .8, 1], sol: [.72, .42, .55], pedras: 3 } };
export const DESTINOS = {
  posto: { p: 'terra', nome: 'O posto', desc: 'chuva na estrada', alvo: 'POSTO', chega: 'O POSTO', po: 0x6a7078 }, hospital: { p: 'terra', nome: 'Hospital', desc: 'heliponto da cidade', alvo: 'HELIPONTO', chega: 'HOSPITAL', po: 0x6a7078 }, metro: { p: 'terra', nome: 'Metrô', desc: 'debaixo da cidade', alvo: 'METRÔ', chega: 'METRÔ', po: 0x6a7078 }, floresta: { p: 'terra', nome: 'Floresta', desc: 'mata fechada, sem sinal', alvo: 'CLAREIRA', chega: 'FLORESTA', po: 0x7a7464 },
  marte: { p: 'marte', nome: 'Base em Marte', desc: 'deserto e tempestade', alvo: 'BASE', chega: 'MARTE', po: 0xc48c62 }, ventre: { p: 'ventre', nome: 'O Ventre', desc: 'o planeta está vivo', alvo: 'POUSO', chega: 'O VENTRE', po: 0x74584c }, abismo: { p: 'oceano', nome: 'O Abismo', desc: 'fundo do mar escuro', alvo: 'MERGULHO', chega: 'O ABISMO', po: 0x3f6e74 }, nave: { p: 'orbita', nome: 'A nave', desc: 'estação na órbita de Marte', alvo: 'HANGAR', chega: 'A NAVE', po: 0x888888 } };
// t: navio = nave pousada (r = giro do bico, que nasce em +x); porta = escotilha na parede (n = para onde ela olha); console = painel de comando
export const EMBARQUE = { posto: { t: 'navio', x: 10, z: 15, r: Math.PI }, floresta: { t: 'navio', x: 0, z: -23.75, r: 0 }, marte: { t: 'navio', x: -14.2, z: -3, r: 0 }, ventre: { t: 'navio', x: 34, z: -32, r: -Math.PI / 2 }, hospital: { t: 'porta', x: -20.84, z: -.5, n: [1, 0] }, metro: { t: 'porta', x: -28.84, z: 5.45, n: [1, 0] }, abismo: { t: 'navio', x: 15.5, z: 10.5, r: 0 }, nave: { t: 'console', x: 0, z: -22.5 } };
export const comNave = s => s.modo !== 'campanha' && s.modo !== 'exped'; // nesses dois a história manda na viagem
const MX = 6.75, MZ = 2.95; // metade do comprimento e da largura da nave
export const lados = E => Math.abs(Math.sin(E.r)) > .5 ? [MZ, MX] : [MX, MZ];
// distância até a nave (ou até a porta, ou o painel) e se dá para embarcar dali
export function longe(E, x, z) { if (E.t !== 'navio') return Math.hypot(x - E.x, z - E.z); const [a, b] = lados(E); return Math.hypot(Math.max(0, Math.abs(x - E.x) - a), Math.max(0, Math.abs(z - E.z) - b)); }
export const ALCANCE = { navio: 1.9, porta: 2.3, console: 2 };
const TX = {}; export function foto(k) { // só baixa quando o mapa de destinos abre
  if (TX[k]) return TX[k]; const t = TX[k] = new THREE.Texture(), i = new Image(); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = 'assets/planetas/' + k + '?v=3'; return t;
}
export const adianta = p => { const P = PLANETAS[p]; for (const k of [P.dia, P.noite, P.disco, P.anel, ...(P.chao || [])]) if (k) foto(k); };
