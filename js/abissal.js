// O corpo do Abissal, moldado em cima das fotos de lado, de frente e de cima. Medidas em pontos da foto de lado: X do focinho (155) ao rabo (1024), Y para baixo.
import { V, limita } from './config.js';
let K = .0029, X0 = 400, Y0 = 215, E = 1; // E = tamanho de um ponto da foto do Abissal, medido em pontos da foto atual
const PI = Math.PI, Z = X => (X0 - X) * K, Yc = Y => (Y0 - Y) * K, AW = 2048, AH = 1408;
const H1 = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// onde cada foto mora na imagem abissal.webp
let uvL = (X, Y) => [(X - 120) * 2 / AW, 1 - (Y - 80) * 2 / AH], uvN = (X, Y) => [((X - 215) * 1.55) / AW, 1 - ((Y - 35) * 1.55 + 545) / AH], uvF = (X, Y) => [((X - 115) * 1.5 + 1270) / AW, 1 - ((Y - 400) * 1.5 + 545) / AH];
let uvD = (X, x) => [((Math.min(436, 86 + (X - 155) * .6) - 85) * 2.6 + 900) / AW, 1 - ((69 + limita(x * .6, -64, 64)) * 2.6 + 1024) / AH], uvP = (X, Y) => [((X - 334) * 2.6) / AW, 1 - ((Y - 138) * 2.6 + 1024) / AH], uvV = (X, Y) => [((X - 550) * 2.6 + 380) / AW, 1 - ((Y - 200) * 2.6 + 1024) / AH], uvB = (X, Y) => [((X - 155) * 2.6 + 700) / AW, 1 - ((Y - 306) * 2.6 + 1024) / AH];
// cortes: [X, meia largura, alto, baixo, (corte da boca)]
const CORPO = [[262, 84, 115, 312], [280, 91, 111, 315], [300, 97, 108, 319], [326, 101, 105, 326], [345, 92, 103, 331], [375, 88, 102, 336], [420, 86, 103, 335], [450, 83, 108, 329], [500, 74, 124, 304], [560, 60, 140, 265], [610, 48, 150, 249], [700, 34, 164, 238], [780, 24, 175, 225], [840, 15, 176, 224], [870, 10, 172, 230], [892, 5, 176, 226]];
const CABECA = [[153, 6, 164, 178, 171], [155, 30, 160, 184, 173], [160, 46, 152, 194, 177], [170, 58, 146, 208, 186.5], [185, 66, 139, 226, 200.5], [200, 71, 135, 244, 214.5], [225, 78, 125, 274, 238], [250, 82, 118, 301, 260], [262, 84, 115, 312, 268]];
const PAPO = [[268, 80, 262, 313], [245, 72, 270, 307], [225, 60, 276, 300], [205, 45, 281, 293], [190, 24, 284, 289], [184, 3, 286, 287]];
const QUEIXO = [[130, 5, 295, 299], [132, 28, 294, 304], [138, 44, 292, 311], [150, 56, 289, 316], [170, 64, 281, 318], [200, 70, 269, 317], [230, 76, 260, 315], [262, 80, 257, 311], [284, 78, 262, 304]];
const curva = (S, M) => { const L = []; for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < M; k++) { const t = k / M, a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)]; L.push(b.map((_, j) => j && i ? .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t) : b[j] + (c[j] - b[j]) * t)); } L.push(S[S.length - 1]); return L; };
const novo = () => ({ p: [], u: [], t: [], f: [], w: [], i: [] });
const vert = (G, x, X, Y, u, t = [0, 0], f = [0, 0], w = [0, 0, 0, 0]) => { G.p.push(x * K, Yc(Y), Z(X)); G.u.push(...u); G.t.push(...t); G.f.push(...f); G.w.push(...w); };
const malha = (G, b0, n, m, vira) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b0 + i * (m + 1) + j, b = a + m + 1; vira ? G.i.push(a, b, a + 1, a + 1, b, b + 1) : G.i.push(a, a + 1, b, a + 1, b + 1, b); } };
let frente = (x, Y) => uvF(229 + x, 503 + (Y - 163) * 1.31), carne = (x, k) => uvF(229 + x * .30, 594 + k * 25), LIM = { t0: 172, t1: 22, t2: 790, t3: 90, f0: 240, f1: 34, b0: 150, b1: 110 }; // LIM: onde entram as fotos de cima (t) e de frente (f), e onde começa a boca (b)
// pele de fora: volta inteira (corpo) ou de um canto da boca ao outro (cabeça por cima, queixo por baixo)
function casca(G, S, M, N, tipo) {
  const L = curva(S, M), b0 = G.p.length / 3; for (const [X, w, T, B, C] of L) for (let j = 0; j <= N; j++) {
    let cy = (T + B) / 2, hh = (B - T) / 2, a; if (tipo === 'queixo') { cy = T; hh = B - T; a = -PI * j / N; } else if (tipo === 'cabeca') { const a0 = Math.asin(limita((cy - C) / hh, -1, 1)); a = a0 + (PI - 2 * a0) * j / N; } else a = -PI / 2 + 2 * PI * j / N;
    const s = Math.sin(a), c = Math.cos(a), x = Math.sign(c) * Math.abs(c) ** .84 * w, Y = cy - hh * s, li = Math.asin(s) / (PI / 2), reta = tipo === 'cabeca' && s < 0 || tipo === 'queixo' && s > -.5, q = reta ? s : s * .62 + li * .38 + (tipo === 'queixo' ? (s - li) * 0 : 0), Ys = cy - hh * (reta ? s : q) * .955;
    const top = s > 0 && tipo !== 'queixo' ? limita((s - .72) / .2, 0, 1) * limita((LIM.t2 - X) / LIM.t3, 0, 1) * limita((X - LIM.t0) / LIM.t1, 0, 1) : 0; vert(G, x, X, Y, uvL(X, Ys), uvD(X, x), tipo === 'papo' ? carne(x, .5) : frente(x, Y, tipo), [top, tipo !== 'papo' ? limita((LIM.f0 - X) / LIM.f1, 0, 1) : 0, tipo === 'papo' && s > (LIM.pp || .05) ? .3 : 0, 0]);
  } malha(G, b0, L.length - 1, N, true);
}
// boca por dentro: céu da boca (d = -1) ou língua e chão (d = 1)
function dentro(G, S, M, d) { const L = curva(S, M), n = 14, b0 = G.p.length / 3; for (const [X, w, T, B, C] of L) { const cy = (T + B) / 2, hh = (B - T) / 2, Yb = d < 0 ? C : T, lg = d < 0 ? Math.abs(Math.cos(Math.asin(limita((cy - C) / hh, -1, 1)))) ** .84 * w : w, fd = d < 0 ? Math.min(22 * E, (C - T) * .4) : Math.min(13 * E, (B - T) * .4); for (let j = 0; j <= n; j++) { const u = j / n * 2 - 1, lin = d > 0 ? Math.exp(-u * u * 7) * 9 * E * limita((X - LIM.b0) / LIM.b1 * 2.7, 0, 1) : 0; vert(G, u * lg * .985, X, Yb + d * fd * (1 - u ** 4) - lin, uvL(X, Yb), [0, 0], carne(u * lg, limita((X - LIM.b0) / LIM.b1, 0, 1) * .9), [0, 0, limita(1.15 - (X - LIM.b0) / (LIM.b1 * 1.18), .12, 1) * (LIM.cz || 1) + .001, 0]); } } malha(G, b0, L.length - 1, n, d > 0); }
// dente: garra de marfim curvada para dentro da boca
function dente(G, x, X, Y, h, r, dir, para) { const n = 6, m = 5, b0 = G.p.length / 3; for (let i = 0; i <= m; i++) { const t = i / m, R = r * (1 - t) ** .7 + .15 * E, cx = x - Math.sign(x) * t * t * h * .16 * para, cX = X + (t * t * h * .34 - t * h * .16) * 1; for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI; vert(G, cx + Math.cos(a) * R, cX + Math.sin(a) * R, Y + dir * (t * h - 3 * E), [0, 0], [0, 0], [0, 0], [0, 0, 0, .35 + t * .65]); } } malha(G, b0, m, n, dir > 0); }
function dentes(G, S, d, n, h, C0 = 1) { const P = []; for (const s of [1, -1]) { const L = S.slice(C0, -1).map(([X, w, T, B, C]) => { const cy = (T + B) / 2, hh = (B - T) / 2; return d < 0 ? [s * w, X, T] : [s * w * Math.abs(Math.cos(Math.asin(limita((cy - C) / hh, -1, 1)))) ** .84, X, C]; }); P.push(...(s > 0 ? L.reverse() : L)); } const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1, q = Math.sign(t) * Math.abs(t) ** 1.0, l = (q * .94 + 1) / 2 * c[c.length - 1]; let k = 1; while (c[k] < l) k++; const u = (l - c[k - 1]) / (c[k] - c[k - 1]), [x, X, Y] = [0, 1, 2].map(e => P[k - 1][e] + (P[k][e] - P[k - 1][e]) * u), f = Math.abs(t), g = (f < .5 ? 1 - f * .5 : .75 - (f - .5) * 1.05) * (.68 + H1(i, d + 3) * .5) * (i % 2 ? 1 : .8); dente(G, x * .955, X + 2.5 * E, Y, h * g * E, (1.5 + 2.6 * g) * E * (S.gr || 1), d, 1); } }
// nadadeira recortada da foto: cartão com dobras; onde(X, Y) diz o lugar no espaço
// fundo da garganta: disco escuro atrás da boca
function garganta(G, X, w, Y, h) { const b0 = G.p.length / 3; for (let i = 0; i <= 1; i++) for (let j = 0; j <= 20; j++) { const a = j / 20 * 2 * PI; vert(G, Math.cos(a) * w * i, X, Y - Math.sin(a) * h * i, [0, 0], [0, 0], carne(0, .2), [0, 0, .06, 0]); } malha(G, b0, 1, 20); }
function cartao(G, x0, y0, x1, y1, uv, onde, n = 12, m = 4) { const b0 = G.p.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const X = x0 + (x1 - x0) * i / n, Y = y0 + (y1 - y0) * j / m, [x, A, B] = onde(X, Y); vert(G, x, A, B, uv(X, Y), [0, 0], [0, 0], [0, 0, 0, -.5]); /* -.5 = nadadeira: plana, sem brilho de espelho */ } malha(G, b0, n, m); }
function fecha(G) {
  const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', G.p, 3); F('uv', G.u, 2); F('uvT', G.t, 2); F('uvR', G.f, 2); F('pe', G.w, 4); g.setIndex(G.i); g.computeVertexNormals();
  // solda a emenda da volta: os pontos no mesmo lugar dividem a mesma direção (menos boca com pele de fora)
  const N = g.attributes.normal, M = new Map(), v = V(); for (let i = 0; i < N.count; i++) { const k = [0, 1, 2].map(q => Math.round(G.p[i * 3 + q] * 4e3)).join() + (G.w[i * 4 + 2] > 0); (M.get(k) || M.set(k, []).get(k)).push(i); } for (const L of M.values()) if (L.length > 1) { v.set(0, 0, 0); for (const i of L) v.add(V(N.getX(i), N.getY(i), N.getZ(i))); v.normalize(); for (const i of L) N.setXYZ(i, v.x, v.y, v.z); } return g;
}
export function moldaAbissal() {
  const A = novo(), B = novo(); casca(A, CORPO, 4, 36, 'corpo'); casca(A, CABECA, 4, 36, 'cabeca'); casca(A, PAPO, 3, 28, 'papo'); const nv = A.p.length / 3;
  dentro(A, CABECA, 3, -1); casca(B, QUEIXO, 4, 28, 'queixo'); dentro(B, QUEIXO, 3, 1);
  garganta(A, 261.5, 83, 204, 72);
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

/* ---------- tubarão e moreia: mesmo molde, com as fotos de assets/texturas/feras.webp (2048 x 1024) ---------- */
const uvE = (a, b, x0, y0, s) => (X, Y) => [((X - x0) * s + a) / 2048, 1 - ((Y - y0) * s + b) / 1024];
function medidas(k, x0, y0, L) { K = k; X0 = x0; Y0 = y0; E = .0029 / k; LIM = L; }
function monta(A, B, f, hx, hy, nv, olho, pos) { const piv = [Z(hx), 0, 0, 0, Yc(hy)], a = fecha(A), b = fecha(B); b.translate(0, -piv[4], -piv[0]); return { a, b, f, piv, nv, foto: true, tex: 'feras', isca: null, olho: new THREE.SphereGeometry(olho, 14, 10), pos: [pos[0] * K, Yc(pos[2]), Z(pos[1])] }; }
export function moldaTubarao() {
  medidas(.0077, 258, 213, { t0: 100, t1: 60, t2: 440, t3: 50, f0: 112, f1: 40, b0: 84, b1: 42, pp: .8, cz: .55 }); uvL = uvE(0, 0, 40, 145, 2.5); const fr = uvE(1440, 380, 900, 145, 2.4), fi = uvE(1160, 0, 225, 95, 2), pt = uvE(1530, 770, 195, 240, 2.5);
  uvD = (X, x) => [((52 + (X - 49) * .56 - 52) * 2.5 + 990) / 2048, 1 - ((33.5 + limita(x * .56, -26, 26)) * 2.5 + 700) / 1024]; frente = (x, Y, q) => fr(970 + x * 1.12, q === 'queixo' ? 268 + (Y - 249) : Y - 20); carne = (x, k) => fr(970 + x * .5, 241 + k * 12);
  const CB = [[49, .8, 202, 203.5, 203.5], [51, 6, 199, 208, 208], [55, 10, 198, 213, 213], [62, 15, 195, 219.5, 219.5], [72, 22, 190, 226, 226], [81, 27.5, 186.5, 230, 229.5], [86, 30, 185, 235, 227.5], [95, 34, 181.5, 245, 226.5], [105, 38, 178.5, 254, 227], [114, 40, 176, 260, 229.5], [122, 42, 174, 263, 235], [131, 43.5, 172, 265, 240]];
  const CP = [[130, 43.5, 172, 265], [150, 46, 166, 268], [170, 48, 162, 270], [190, 49.5, 159, 272], [210, 50, 157, 273], [230, 50, 155.5, 272.5], [250, 50, 155.5, 271], [270, 49, 157, 270], [290, 45, 160, 267], [310, 41, 164, 262], [330, 37, 168, 255], [350, 33, 173, 249], [370, 27, 178, 240], [390, 21, 183, 235], [410, 17, 189, 229], [430, 14, 193, 222], [450, 11, 197, 220], [470, 8, 200, 217], [492, 3, 205, 212]];
  const PP = [[134, 41, 243, 264], [124, 37, 247, 262], [114, 31, 250, 258], [105, 23, 251.5, 255], [98, 12, 252, 253.5], [94, 2, 252.4, 253]], QX = [[86, 3, 249, 251], [87, 12, 248.5, 252], [90, 19, 248, 254], [96, 25, 247, 256.5], [104, 30, 244.5, 259], [113, 35, 240.5, 261], [122, 39, 236.5, 263], [130, 42, 235, 264], [140, 42, 239, 262]];
  const A = novo(), B = novo(); casca(A, CP, 3, 36, 'corpo'); casca(A, CB, 3, 36, 'cabeca'); casca(A, PP, 2, 28, 'papo'); const nv = A.p.length / 3; dentro(A, CB.slice(5), 3, -1); casca(B, QX, 3, 28, 'queixo'); dentro(B, QX, 3, 1); garganta(A, 130.5, 41, 219, 41);
  CB.gr = QX.gr = 1.25; dentes(A, CB, 1, 23, 27, 5); dentes(B, QX, -1, 21, 27); { const c2 = CB.slice(5).map(([X, w, t, b, c]) => [X + 4, w * .9, t, b, c - .6]), q2 = QX.map(([X, w, t, b]) => [X + 4, w * .88, t - .4, b]); c2.gr = q2.gr = 1.1; dentes(A, [c2[0], ...c2], 1, 20, 20, 1); dentes(B, q2, -1, 18, 20); }
  cartao(A, 233, 99, 314, 171, fi, (X, Y) => [0, X, Y], 6, 4); cartao(A, 388, 175, 424, 201, fi, (X, Y) => [0, X, Y + 1], 4, 2); cartao(A, 405, 216, 432, 241, fi, (X, Y) => [0, X, Y], 3, 2); cartao(A, 439, 121, 549, 277, fi, (X, Y) => [0, X, Y], 10, 6);
  for (const s of [-1, 1]) { cartao(A, 196, 241, 294, 321, pt, (X, Y) => { const d = Y - 246; return [s * (41 + d * .95 - d * d * .0012), X, 247 + d * .5]; }, 6, 6); cartao(A, 336, 228, 381, 260, fi, (X, Y) => { const d = Y - 236; return [s * (22 + d * .75), X, 240 + d * .55]; }, 4, 3); }
  return monta(A, B, { ponto: [0, 0, 0], dobra: .5, aberta: .47 }, 126, 238, nv, .024, [33, 95, 202]);
}
export function moldaMoreia() { // a foto dela foi desentortada: X corre ao longo do corpo
  medidas(.005, 240, 563, { t0: 1e4, t1: 1, t2: 0, t3: 1, f0: 98, f1: 40, b0: 57, b1: 72, pp: .8, cz: .6 }); uvL = uvE(0, 345, 50, 493, 2.5); const fr = uvE(1780, 380, 895, 470, 1.75), fi = uvE(0, 700, 50, 493, 1.7), pt = uvE(1800, 800, 176, 566, 4);
  uvD = () => [0, 0]; frente = (x, Y, q) => fr(970 + x * 2.2, q === 'queixo' ? 665 + (Y - 598) * 1.9 : 535 + (Y - 546) * 2.2); carne = (x, k) => fr(970 + x * .8, 610 + k * 26);
  const CB = [[49, .6, 554, 556, 555.4], [51, 7, 547, 561, 556], [56, 10.5, 544.5, 567, 556.5], [62, 12.5, 542, 570, 557], [70, 14.5, 539.5, 575, 558.5], [80, 17, 536.5, 581, 561], [90, 20, 533.5, 586, 562.5], [100, 23, 530, 591, 564.5], [112, 26, 525, 596, 570], [122, 28.5, 522.5, 599, 575], [135, 30, 520.7, 604, 579.5]];
  const CP = [[134, 30, 520.8, 604], [150, 32, 519.3, 604], [170, 33, 519.5, 602.3], [195, 32, 522.7, 601.6], [225, 31, 525.9, 600.3], [260, 30, 528.4, 600], [300, 28, 530.2, 598], [340, 25, 534, 593], [380, 22, 537, 586], [420, 18, 541, 580.5], [460, 14, 547, 577], [500, 10, 554.7, 573.6], [540, 6, 559.4, 570], [566, 2, 562, 566]];
  const PP = [[138, 29, 584, 603], [126, 26, 588, 601], [114, 22, 591, 599.5], [102, 16, 594, 598.6], [92, 8, 596, 598], [88, 1, 596.8, 597.4]], QX = [[55, 2, 599, 602], [56.5, 7, 598, 604], [60, 10, 597.5, 605.5], [68, 12.5, 597, 607], [80, 15, 595.5, 605], [92, 18, 591.5, 602.5], [104, 21.5, 585.5, 601], [116, 25, 581, 600.5], [127, 28, 579.5, 601], [136, 29, 580, 602], [144, 29, 584, 600]];
  const A = novo(), B = novo(); casca(A, CP, 4, 28, 'corpo'); casca(A, CB, 3, 30, 'cabeca'); casca(A, PP, 2, 24, 'papo'); const nv = A.p.length / 3; dentro(A, CB.slice(2), 3, -1); casca(B, QX, 3, 26, 'queixo'); dentro(B, QX, 3, 1); garganta(A, 134.5, 29, 562, 34);
  CB.gr = QX.gr = .62; dentes(A, CB, 1, 27, 30); dentes(B, QX, -1, 25, 30); cartao(A, 150, 497, 577, 610, fi, (X, Y) => [0, X, Y], 40, 4);
  for (const s of [-1, 1]) cartao(A, 177, 567, 223, 589, pt, (X, Y) => { const d = X - 180; return [s * (30.5 + d * .62), 180 + d * .78, Y + d * .2]; }, 4, 3);
  return monta(A, B, { ponto: [0, 0, 0], dobra: .34, onda: 1.7, aberta: .45 }, 134, 578, nv, .021, [17.6, 88, 546.5]);
}
