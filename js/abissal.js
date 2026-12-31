// O corpo do Abissal, moldado em cima das fotos de lado, de frente e de cima. Medidas em pontos da foto de lado: X do focinho (155) ao rabo (1024), Y para baixo.
import { V, limita } from './config.js';
const K = .0029, PI = Math.PI, Z = X => (400 - X) * K, Yc = Y => (215 - Y) * K, AW = 2048, AH = 1408;
const H1 = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// onde cada foto mora na imagem abissal.webp
const uvL = (X, Y) => [(X - 120) * 2 / AW, 1 - (Y - 80) * 2 / AH], uvN = (X, Y) => [((X - 215) * 1.55) / AW, 1 - ((Y - 35) * 1.55 + 545) / AH], uvF = (X, Y) => [((X - 115) * 1.5 + 1270) / AW, 1 - ((Y - 400) * 1.5 + 545) / AH];
const uvD = (X, x) => [((Math.min(436, 86 + (X - 155) * .6) - 85) * 2.6 + 900) / AW, 1 - ((69 + limita(x * .6, -64, 64)) * 2.6 + 1024) / AH], uvP = (X, Y) => [((X - 334) * 2.6) / AW, 1 - ((Y - 138) * 2.6 + 1024) / AH], uvV = (X, Y) => [((X - 550) * 2.6 + 380) / AW, 1 - ((Y - 200) * 2.6 + 1024) / AH], uvB = (X, Y) => [((X - 155) * 2.6 + 700) / AW, 1 - ((Y - 306) * 2.6 + 1024) / AH];
// cortes: [X, meia largura, alto, baixo, (corte da boca)]
const CORPO = [[262, 84, 115, 312], [280, 91, 111, 315], [300, 97, 108, 319], [326, 101, 105, 326], [345, 92, 103, 331], [375, 88, 102, 336], [420, 86, 103, 335], [450, 83, 108, 329], [500, 74, 124, 304], [560, 60, 140, 265], [610, 48, 150, 249], [700, 34, 164, 238], [780, 24, 175, 225], [840, 15, 176, 224], [870, 10, 172, 230], [892, 5, 176, 226]];
const CABECA = [[153, 6, 164, 178, 171], [155, 30, 160, 184, 173], [160, 46, 152, 194, 177], [170, 58, 146, 208, 186.5], [185, 66, 139, 226, 200.5], [200, 71, 135, 244, 214.5], [225, 78, 125, 274, 238], [250, 82, 118, 301, 260], [262, 84, 115, 312, 268]];
const PAPO = [[268, 80, 262, 313], [245, 72, 270, 307], [225, 60, 276, 300], [205, 45, 281, 293], [190, 24, 284, 289], [184, 3, 286, 287]];
const QUEIXO = [[130, 5, 295, 299], [132, 28, 294, 304], [138, 44, 292, 311], [150, 56, 289, 316], [170, 64, 281, 318], [200, 70, 269, 317], [230, 76, 260, 315], [262, 80, 257, 311], [284, 78, 262, 304]];
const curva = (S, M) => { const L = []; for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < M; k++) { const t = k / M, a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)]; L.push(b.map((_, j) => j && i ? .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t) : b[j] + (c[j] - b[j]) * t)); } L.push(S[S.length - 1]); return L; };
const novo = () => ({ p: [], u: [], t: [], f: [], w: [], i: [] });
const vert = (G, x, X, Y, u, t = [0, 0], f = [0, 0], w = [0, 0, 0, 0]) => { G.p.push(x * K, Yc(Y), Z(X)); G.u.push(...u); G.t.push(...t); G.f.push(...f); G.w.push(...w); };
const malha = (G, b0, n, m, vira) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b0 + i * (m + 1) + j, b = a + m + 1; vira ? G.i.push(a, b, a + 1, a + 1, b, b + 1) : G.i.push(a, a + 1, b, a + 1, b + 1, b); } };
const frente = (x, Y) => uvF(229 + x, 503 + (Y - 163) * 1.31), carne = (x, k) => uvF(229 + x * .30, 594 + k * 25);
// pele de fora: volta inteira (corpo) ou de um canto da boca ao outro (cabeça por cima, queixo por baixo)
function casca(G, S, M, N, tipo) {
  const L = curva(S, M), b0 = G.p.length / 3; for (const [X, w, T, B, C] of L) for (let j = 0; j <= N; j++) {
    let cy = (T + B) / 2, hh = (B - T) / 2, a; if (tipo === 'queixo') { cy = T; hh = B - T; a = -PI * j / N; } else if (tipo === 'cabeca') { const a0 = Math.asin(limita((cy - C) / hh, -1, 1)); a = a0 + (PI - 2 * a0) * j / N; } else a = -PI / 2 + 2 * PI * j / N;
    const s = Math.sin(a), c = Math.cos(a), x = Math.sign(c) * Math.abs(c) ** .84 * w, Y = cy - hh * s, li = Math.asin(s) / (PI / 2), reta = tipo === 'cabeca' && s < 0 || tipo === 'queixo' && s > -.5, q = reta ? s : s * .62 + li * .38 + (tipo === 'queixo' ? (s - li) * 0 : 0), Ys = cy - hh * (reta ? s : q) * .955;
    const top = s > 0 && tipo !== 'queixo' ? limita((s - .72) / .2, 0, 1) * limita((790 - X) / 90, 0, 1) * limita((X - 172) / 22, 0, 1) : 0; vert(G, x, X, Y, uvL(X, Ys), uvD(X, x), tipo === 'papo' ? carne(x, .5) : frente(x, Y), [top, X < 236 && tipo !== 'papo' ? limita((240 - X) / 34, 0, 1) : 0, tipo === 'papo' && s > .05 ? .3 : 0, 0]);
  } malha(G, b0, L.length - 1, N, true);
}
// boca por dentro: céu da boca (d = -1) ou língua e chão (d = 1)
function dentro(G, S, M, d) { const L = curva(S, M), n = 14, b0 = G.p.length / 3; for (const [X, w, T, B, C] of L) { const cy = (T + B) / 2, hh = (B - T) / 2, Yb = d < 0 ? C : T, lg = d < 0 ? Math.abs(Math.cos(Math.asin(limita((cy - C) / hh, -1, 1)))) ** .84 * w : w, fd = d < 0 ? Math.min(22, (C - T) * .4) : Math.min(13, (B - T) * .4); for (let j = 0; j <= n; j++) { const u = j / n * 2 - 1, lin = d > 0 ? Math.exp(-u * u * 7) * 9 * limita((X - 150) / 40, 0, 1) : 0; vert(G, u * lg * .985, X, Yb + d * fd * (1 - u ** 4) - lin, uvL(X, Yb), [0, 0], carne(u * lg, limita((X - 150) / 110, 0, 1) * .9), [0, 0, limita(1.15 - (X - 150) / 130, .12, 1) + .001, 0]); } } malha(G, b0, L.length - 1, n, d > 0); }
// dente: garra de marfim curvada para dentro da boca
function dente(G, x, X, Y, h, r, dir, para) { const n = 6, m = 5, b0 = G.p.length / 3; for (let i = 0; i <= m; i++) { const t = i / m, R = r * (1 - t) ** .7 + .15, cx = x - Math.sign(x) * t * t * h * .16 * para, cX = X + (t * t * h * .34 - t * h * .16) * 1; for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI; vert(G, cx + Math.cos(a) * R, cX + Math.sin(a) * R, Y + dir * (t * h - 3), [0, 0], [0, 0], [0, 0], [0, 0, 0, .35 + t * .65]); } } malha(G, b0, m, n, dir > 0); }
function dentes(G, S, d, n, h) { const P = []; for (const s of [1, -1]) { const L = S.slice(1, -1).map(([X, w, T, B, C]) => { const cy = (T + B) / 2, hh = (B - T) / 2; return d < 0 ? [s * w, X, T] : [s * w * Math.abs(Math.cos(Math.asin(limita((cy - C) / hh, -1, 1)))) ** .84, X, C]; }); P.push(...(s > 0 ? L.reverse() : L)); } const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1, q = Math.sign(t) * Math.abs(t) ** 1.0, l = (q * .94 + 1) / 2 * c[c.length - 1]; let k = 1; while (c[k] < l) k++; const u = (l - c[k - 1]) / (c[k] - c[k - 1]), [x, X, Y] = [0, 1, 2].map(e => P[k - 1][e] + (P[k][e] - P[k - 1][e]) * u), f = Math.abs(t), g = (f < .5 ? 1 - f * .5 : .75 - (f - .5) * 1.05) * (.68 + H1(i, d + 3) * .5) * (i % 2 ? 1 : .8); dente(G, x * .955, X + 2.5, Y, h * g, 1.5 + 2.6 * g, d, 1); } }
// nadadeira recortada da foto: cartão com dobras; onde(X, Y) diz o lugar no espaço
function cartao(G, x0, y0, x1, y1, uv, onde, n = 12, m = 4) { const b0 = G.p.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const X = x0 + (x1 - x0) * i / n, Y = y0 + (y1 - y0) * j / m, [x, A, B] = onde(X, Y); vert(G, x, A, B, uv(X, Y)); } malha(G, b0, n, m); }
function fecha(G) {
  const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', G.p, 3); F('uv', G.u, 2); F('uvT', G.t, 2); F('uvR', G.f, 2); F('pe', G.w, 4); g.setIndex(G.i); g.computeVertexNormals();
  // solda a emenda da volta: os pontos no mesmo lugar dividem a mesma direção (menos boca com pele de fora)
  const N = g.attributes.normal, M = new Map(), v = V(); for (let i = 0; i < N.count; i++) { const k = [0, 1, 2].map(q => Math.round(G.p[i * 3 + q] * 4e3)).join() + (G.w[i * 4 + 2] > 0); (M.get(k) || M.set(k, []).get(k)).push(i); } for (const L of M.values()) if (L.length > 1) { v.set(0, 0, 0); for (const i of L) v.add(V(N.getX(i), N.getY(i), N.getZ(i))); v.normalize(); for (const i of L) N.setXYZ(i, v.x, v.y, v.z); } return g;
}
export function moldaAbissal() {
  const A = novo(), B = novo(); casca(A, CORPO, 4, 36, 'corpo'); casca(A, CABECA, 4, 36, 'cabeca'); casca(A, PAPO, 3, 28, 'papo'); const nv = A.p.length / 3;
  dentro(A, CABECA, 3, -1); casca(B, QUEIXO, 4, 28, 'queixo'); dentro(B, QUEIXO, 3, 1);
  { const b0 = A.p.length / 3; for (let i = 0; i <= 1; i++) for (let j = 0; j <= 20; j++) { const a = j / 20 * 2 * PI; vert(A, Math.cos(a) * 83 * i, 261.5, 204 - Math.sin(a) * 72 * i, [0, 0], [0, 0], carne(0, .2), [0, 0, .06, 0]); } malha(A, b0, 1, 20); } // fundo da garganta
  dentes(A, CABECA, 1, 19, 40); dentes(B, QUEIXO, -1, 17, 46);
  cartao(A, 318, 37, 812, 192, uvN, (X, Y) => [0, X, Y], 26, 4); cartao(A, 850, 124, 1026, 268, uvN, (X, Y) => [0, X, Y], 10, 4); cartao(A, 655, 220, 817, 293, uvN, (X, Y) => [0, X, Y - 11], 10, 3);
  for (const s of [-1, 1]) {
    cartao(A, 219, 77, 302, 143, uvN, (X, Y) => [s * (30 + (143 - Y) * .32), X, Y], 4, 4);
    cartao(A, 336, 138, 474, 252, uvP, (X, Y) => { const d = X - 344; return [s * (88 + d * .74 - d * d * .0012), 344 + d * .72, Y + 14 + d * .22]; }, 8, 4);
    cartao(A, 552, 224, 662, 308, uvV, (X, Y) => { const d = Y - 226; return [s * (38 + d * .8), X, Y + 4 - d * .25]; }, 5, 5);
    cartao(B, 157, 310, 225, 357, uvB, (X, Y) => [s * (26 + (Y - 310) * .2), X, Y - 6], 4, 4);
  }
  const piv = [Z(262), 0, 0, 0, Yc(262)], a = fecha(A), b = fecha(B); b.translate(0, -piv[4], -piv[0]); const p = (X, Y) => [0, Yc(Y), Z(X)];
  const f = { ponto: [.35, 1, .95], isca: [p(190, 144), p(176, 114), p(148, 92), p(92, 170)], aberta: .60 }, tubo = [f.isca[0], f.isca[1], p(160, 98), p(135, 91), p(114, 100), p(98, 132), p(92, 168)];
  return { a, b, f, piv, nv, foto: true, isca: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tubo.map(q => V(...q))), 22, .010, 6), olho: new THREE.SphereGeometry(.027, 14, 10), pos: [66 * K, Yc(163), Z(209)] };
}
