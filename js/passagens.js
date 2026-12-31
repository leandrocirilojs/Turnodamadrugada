// Portas que ligam os lugares da cidade: posto, floresta, hospital e metrô. Quem abre leva a partida inteira junto.
// Para mudar uma porta de lugar, mexa só em PORTAS: d = destino, t = tipo da porta, x/z = pé da porta, y = altura do piso, n = para onde ela olha, q = casinha de concreto em volta
import { R as REC } from './recursos.js'; import { cx } from './cenario.js';
export const PORTAS = {
  posto: [{ d: 'metro', t: 'ferro', x: -23.85, z: 1.5, n: [1, 0], q: 1 }, { d: 'floresta', t: 'porteira', x: -6, z: 22.72, n: [0, -1] }],
  floresta: [{ d: 'posto', t: 'porteira', x: -26.9, z: -1.5, n: [1, 0] }, { d: 'hospital', t: 'porteira', x: 0, z: 26.9, n: [0, -1] }, { d: 'metro', t: 'ferro', x: 26, z: -6, n: [-1, 0], q: 1 }],
  hospital: [{ d: 'metro', t: 'elevador', x: 0, z: -20.82, n: [0, 1] }, { d: 'floresta', t: 'ferro', x: 0, z: 20.82, n: [0, -1] }],
  metro: [{ d: 'hospital', t: 'elevador', x: 20.2, z: -12.82, n: [0, 1] }, { d: 'posto', t: 'grade', x: 28.6, z: 0, y: 2.24, n: [-1, 0] }, { d: 'floresta', t: 'grade', x: -28.6, z: 0, y: 2.24, n: [1, 0] }] };
export const NOME = { posto: 'POSTO', floresta: 'FLORESTA', hospital: 'HOSPITAL', metro: 'METRÔ' }, PERTO = 2.1;
const CAMINHO = { 'metro-posto': 'Escada da rua', 'hospital-metro': 'Elevador de serviço', 'floresta-metro': 'Túnel de manutenção', 'floresta-posto': 'Estrada de terra', 'floresta-hospital': 'Trilha fechada' };
export const caminho = (a, b) => CAMINHO[[a, b].sort().join('-')] || '';
// primeira porta do caminho mais curto entre dois lugares
export function rumo(de, para) { const v = { [de]: 0 }, f = [de]; while (f.length) { const a = f.shift(); for (const P of PORTAS[a] || []) { if (v[P.d] !== undefined) continue; v[P.d] = v[a] || P.d; if (P.d === para) return v[P.d]; f.push(P.d); } } return null; }
export const naPorta = (P, x, y, z, f = 0) => Math.hypot(P.x - x, P.z - z) < PERTO + f && Math.abs((P.y || 0) - y) < 1.3;
const TIPO = { elevador: 0, ferro: 1, grade: 2, porteira: 3 }, SINAL = { posto: 0, hospital: 1, metro: 2, floresta: 3 }; export const LUZ = { posto: 0xff9a70, hospital: 0xd8ffe8, metro: 0x90b8ff, floresta: 0x9cf0a8 };
const recorta = (g, a, b, w, h) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a + 1 + u.getX(i) * (w - 2)) / 2048, 1 - (b + 1 + (1 - u.getY(i)) * (h - 2)) / 704); return g; };
export const placaDestino = (d, w, h) => recorta(new THREE.PlaneGeometry(w, h), SINAL[d] * 512, 576, 512, 128);
// antes de montar as paredes: a porta, a moldura, a placa acesa e a luz
export function poePortas(m) {
  const L = PORTAS[m.id]; if (!L) return; m.passagens = L.map(P => ({ ...P, y: P.y || 0 })); const LA = 2, AL = 2.25, foto = REC.tex && REC.tex.passagens;
  for (const P of m.passagens) {
    const ry = Math.atan2(P.n[0], P.n[1]), p = (g, o) => m.peca(g, P.x, P.y, P.z, ry, o), mad = P.t === 'porteira', F = mad ? { tex: 'toras', cor: 0x9a8a78 } : { tex: 'metal', cor: 0x4a5056 };
    if (P.q) { const [a, b] = P.n, larg = 2.9, fd = 1.05; m.caixa(P.x - a * fd / 2, P.z - b * fd / 2, a ? fd - .02 : larg, a ? larg : fd - .02, 0, 2.95, 'concreto', { cor: 0x9aa09c }); m.caixa(P.x - a * (fd / 2 - .16), P.z - b * (fd / 2 - .16), a ? fd + .3 : larg + .3, a ? larg + .3 : fd + .3, 2.95, .14, 'concreto', { cor: 0x7c827e }); }
    else if (mad) m.mundo.bloco(P.x - P.n[0] * .1, P.z - P.n[1] * .1, P.n[0] ? .3 : 2.6, P.n[0] ? 2.6 : .3, 0, 2.7);
    const g = new THREE.PlaneGeometry(LA, AL, 4, 4).translate(0, AL / 2, .03); if (foto) recorta(g, TIPO[P.t] * 512, 0, 512, 576); p(g, foto ? { tex: 'passagens', cor: 0xb4b4b4, neutro: .25 } : { tex: 'metal' });
    const e = mad ? .2 : .11, f = mad ? .24 : .16; for (const s of [-1, 1]) p(cx(e, mad ? 2.95 : AL + .06, f, s * (LA / 2 + e / 2 - .01), (mad ? 2.95 : AL + .06) / 2, .06), F); p(cx(LA + e * 2, e, f, 0, AL + e / 2, .06), F); if (!mad) p(cx(LA + .3, .03, .3, 0, .015, .15), F); if (mad) p(cx(LA + .9, .16, .2, 0, 2.93, .06), F);
    const s = new THREE.PlaneGeometry(1.72, .43).translate(0, AL + .36, .17); if (foto) { recorta(s, SINAL[P.d] * 512, 576, 512, 128); p(s, { tex: 'passagens', brilha: 1, ganho: 1.15 }); } p(cx(1.8, .5, .12, 0, AL + .36, .1), { tex: 'metal', cor: 0x23282c });
    m.luz(P.x + P.n[0] * .95, P.y + 2.5, P.z + P.n[1] * .95, LUZ[P.d], .8, 5.5);
  }
}
// depois de montar: onde a equipe aparece quando chega por cada porta
export function chegadas(m) {
  if (!m.passagens) return; const W = m.mundo; for (const P of m.passagens) {
    const [a, b] = P.n, yaw = Math.atan2(a, b), c = [], poe = (f, u, y) => { const x = P.x + a * f - b * u, z = P.z + b * f + a * u; if (Math.abs(x) < W.lx - .5 && Math.abs(z) < W.lz - .5 && W.livre(x, y, z, .38) && Math.abs(W.chao(x, y + .3, z) - y) < .3) c.push([x, z, yaw, y]); };
    if (P.y) { for (const u of [0, 1.1, -1.1, 2, -2]) poe(1.05, u, P.y); for (const f of [7.3, 8.5]) for (const u of [0, 1.2, -1.2]) poe(f, u, 0); } else for (let f = 1.2; f < 7; f += 1.2) for (const u of [0, 1.2, -1.2, 2.4, -2.4]) poe(f, u, 0);
    P.chega = c.length ? c : m.nascer.map(([x, z]) => [x, z, 0]);
  }
}
// tela da travessia: de onde, por onde e para onde
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; }; let tela = null, tt = 0;
export function travessia(de, para, anda, via) {
  if (!tela) { tela = el('div'); tela.id = 'linha3'; document.body.append(tela); } clearTimeout(tt); const l = el('div', 'trilho'), a = el('b', '', NOME[de]), b = el('b', '', NOME[para]); l.append(a, el('i'), b); tela.replaceChildren(el('small', '', (via || caminho(de, para)).toUpperCase()), l); tela.className = 'on' + (anda ? ' anda' : ''); if (anda) tt = setTimeout(fecha, 1900);
}
export function fecha() { clearTimeout(tt); if (tela) tela.className = ''; }
