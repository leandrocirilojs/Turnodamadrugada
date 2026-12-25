// Oficina do posto: bancada, painel de ferramentas, gaveteiro e pneus (fotos em assets/texturas/oficina.jpg, folha 2048 x 2048).
import { bloco, redondo, LATA } from './loja.js';
import { cano } from './moveis.js';
const PI = Math.PI, op = { tex: 'oficina', ganho: 1.3 }, G = (a, b, c, d) => [a, b + 760, c, d + 760];
export const temOficina = R => !!(R.tex && R.tex.oficina && R.tex.loja && R.tex.moveis);

export function bancada(m, x, z, ry) {
  const e = 5 / 942, f = 1 / 237, X = v => (v - 546) * e, Y = v => (378 - v) * f, p = (g, o) => m.peca(g, x, 0, z, ry, o || op), ferro = [101, 172, 119, 370], escuro = [131, 245, 145, 300], chapa = [560, 159, 960, 170];
  const q = (a, t, b, c, z0, z1, s = ferro) => p(bloco((b - a) * e, Y(t) - Y(c), z1 - z0, { frente: [a, t, b, c], lado: s, topo: s }, (X(a) + X(b)) / 2, (Y(t) + Y(c)) / 2, (z0 + z1) / 2));
  p(bloco(5, .068, .7, { frente: [76, 141, 1016, 157], lado: [1082, 141, 1268, 157], topo: [76, 462, 1016, 642] }, 0, .966, 0));
  for (const a of [110, 545, 981]) for (const s of [-1, 1]) { p(bloco(.1, .93, .08, { frente: ferro, lado: [1099, 172, 1111, 370] }, X(a), .465, s * .27)); p(bloco(.15, .015, .13, { frente: chapa }, X(a), .0075, s * .27)); }
  for (const s of [.27, -.27]) q(120, 158, 972, 171, s - .02, s + .02, chapa); for (const a of [110, 981]) { for (const y of [Y(164), Y(336)]) p(bloco(.05, .05, .5, { frente: chapa }, X(a), y, 0)); p(bloco(.02, .045, .78, { frente: chapa }).rotateX(.86).translate(X(a) + Math.sign(a - 500) * .055, .52, 0)); }
  q(124, 171, 267, 242, -.18, .285); q(267, 171, 390, 210, -.18, .285); q(390, 171, 532, 242, -.18, .285);
  for (const [a, y] of [[195, 188], [195, 221], [326, 188], [460, 188], [460, 221]]) q(a - 22, y - 4, a + 22, y + 4, .305, .325); q(321, 165, 332, 182, .285, .305); q(496, 166, 510, 192, .285, .305);
  p(bloco(4.6, (342 - 331) * f, .6, { frente: [122, 331, 534, 342], lado: [1114, 341, 1238, 352], topo: [675, 312, 790, 329] }, X(545), Y(336.5), 0), { tex: 'oficina', cor: 0xa0a0a0 });
  for (const [a, b] of [[120, 535], [555, 972]]) { const w = (b - a) * e, h = Y(190) - Y(300), L = Math.hypot(w, h), t = Math.atan2(h, w); for (const s of [-1, 1]) p(bloco(L, .05, .01, { frente: escuro }).rotateZ(s * t).translate((X(a) + X(b)) / 2, (Y(190) + Y(300)) / 2, -.31 + s * .006)); }
  // caixas de ferramentas e latas
  const maleta = (a, y, c, w, h, d, r, g) => { p(bloco(w, h, d, { frente: r, lado: [168, 298, 205, 326], topo: [168, 284, 250, 293] }).rotateY(g).translate(a, y + h / 2, c)); p(cano([[-w * .17, 0, 0], [-w * .14, .05, 0], [w * .14, .05, 0], [w * .17, 0, 0]], .008, 'tubV', 5, .03).rotateY(g).translate(a, y + h, c), { ganho: 1.2 }); };
  const lata = (a, y, c, r, k = 1) => p(redondo(LATA, ...r, e * k).translate(a, y, c)), galao = (a, y, c, r, g) => { p(bloco((r[1] - r[0]) * e, (r[3] - r[2]) * e, .12, { frente: [r[0], r[2], r[1], r[3]] }).rotateY(g).translate(a, y + (r[3] - r[2]) * e / 2, c)); p(redondo(LATA, 580, 588, 262, 269, e).translate(a + .05, y + (r[3] - r[2]) * e, c)); };
  const s = Y(331), T = 1, G1 = [862, 284, 952, 325], M = [411, 301, 497, 326], L1 = [281, 312, 274, 321], L2 = [246, 271, 296, 326], L3 = [830, 857, 297, 327], J1 = [578, 613, 270, 322], J2 = [793, 830, 269, 322];
  maleta(X(205), s, .02, .5, .2, .24, G1, .08); lata(X(262), s, .17, L2); lata(X(300), s, .02, L1); maleta(X(460), s, .05, .5, .13, .28, M, -.05); galao(X(596), s, 0, J1, .1); lata(X(640), s, .12, L2); galao(X(812), s, -.02, J2, -.12); lata(X(842), s, .18, L3); maleta(X(902), s, 0, .52, .22, .26, G1, -.06);
  maleta(X(200), T, -.08, .46, .19, .22, G1, .2); lata(X(290), T, -.16, L1); lata(X(312), T, .02, L2); galao(X(860), T, -.14, J2, .15); lata(X(905), T, -.1, L3); m.mundo.bloco(x, z, 5, .7, 0, 1);
}

// painel perfurado na parede (frente para +z)
export function painel(m, x, y, z, L = 4) {
  const e = L / 1084, h = 342 * e, p = g => m.peca(g, x, y, z, 0, op), R = (a, b, c, d) => [a, b + 1700, c, d + 1700]; p(bloco(L, h, .03, { frente: R(2, 2, 1086, 343), lado: R(4, 40, 16, 300) }));
  for (const s of [-1, 1]) { p(bloco(L, .06, .06, { frente: s > 0 ? R(4, 3, 1084, 18) : R(4, 328, 1084, 342) }, 0, s * (h / 2 - .03), .01)); p(bloco(.06, h - .12, .06, { frente: s < 0 ? R(4, 20, 18, 324) : R(1071, 20, 1084, 324) }, s * (L / 2 - .03), 0, .01)); }
}

export function gaveteiro(m, x, z, ry) {
  const e = 2.4 / 435, f = 1.3 / 266, X = v => (v - 256.5) * e, Y = v => (428 - v) * f, p = (g, o) => m.peca(g, x, 0, z, ry, o || op), azul = G(205, 690, 305, 840), pr = G(42, 371, 72, 382), D = .94;
  const q = (a, t, b, c, z0, z1, s = azul) => p(bloco((b - a) * e, Y(t) - Y(c), z1 - z0, { frente: G(a, t, b, c), lado: s, topo: s }, (X(a) + X(b)) / 2, (Y(t) + Y(c)) / 2, (z0 + z1) / 2));
  p(bloco(2.4, .05, 1, { frente: G(40, 162, 473, 172), verso: G(554, 162, 985, 172), lado: G(163, 642, 349, 652), topo: G(557, 666, 981, 847) }, 0, 1.275, 0));
  p(bloco(2.35, Y(172) - Y(385), D, { frente: G(43, 172, 469, 385), verso: G(557, 172, 980, 384), lado: G(166, 653, 346, 866), topo: pr }, 0, (Y(172) + Y(385)) / 2, 0));
  const al = G(170, 239, 340, 243), pux = (a, b, y) => q(a, y, b, y + 7, D / 2, D / 2 + .03, al); pux(59, 345, 191); pux(357, 453, 191); pux(167, 345, 325); for (const y of [237, 254, 272, 290]) { pux(59, 155, y); pux(167, 345, y); pux(357, 453, y); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    p(bloco(.2, .065, .16, { frente: pr }, s * 1.1, Y(376), t * .41)); const w = redondo(LATA, 57, 96, 1149, 1188, .2 / 39), n = new THREE.CylinderGeometry(.1, .1, .06, 14), u = n.attributes.uv, a = n.attributes.position; w.dispose(); // rodízio: a foto da roda nas duas faces
    n.rotateX(PI / 2); for (let i = 0; i < u.count; i++) { const k = i < 30 ? .93 : .97; u.setXY(i, (76.5 + a.getX(i) / .1 * 19 * k) / 2048, 1 - (760 + 408.5 - a.getY(i) / .1 * 19 * k) / 2048); } p(n.translate(s * .98, .1, t * .34)); p(bloco(.09, .16, .08, { frente: G(436, 388, 448, 400) }, s * .98, .15, t * .34));
    if (t > 0) p(cano([[s * 1.17, 1.14, -.36], [s * 1.28, 1.14, -.36], [s * 1.28, 1.14, .36], [s * 1.17, 1.14, .36]], .02, 'tubo', 7, .06), {});
  }
  const v = Math.abs(Math.sin(ry)) > .5; m.mundo.bloco(x, z, v ? 1 : 2.4, v ? 2.4 : 1, 0, 1.3);
}

const borr = { tex: 'oficina', ganho: .8 };
// pneu deitado (eixo em y), centro na origem
function pneu() {
  const N = 24, R = .33, W = .21, pos = [], uv = [], ix = [], q = [[-.32, .57], [-.42, .62], [-.5, .74], [-.49, .9], [-.4, .985], [-.4, .985, 1], [-.2, 1, 1], [.2, 1, 1], [.4, .985, 1], [.4, .985], [.49, .9], [.5, .74], [.42, .62], [.32, .57], [-.32, .57, 2]];
  q.forEach(([y, r, tipo]) => { for (let j = 0; j <= N; j++) { const a = j / N * 2 * PI, c = Math.cos(a), s = Math.sin(a); pos.push(c * r * R, y * W, s * r * R); if (tipo === 1) { const t = j / 3 % 2, w = t > 1 ? 2 - t : t; uv.push((1722 + (y / .8 + .5) * 120) / 2048, 1 - (4 + w * 110) / 2048); } else { const k = tipo ? 100 : r * 160; uv.push((1527 + c * k) / 2048, 1 - (167 + s * k) / 2048); } } });
  for (let i = 0; i < q.length - 1; i++) { if (q[i][2] !== q[i + 1][2] && q[i][0] === q[i + 1][0]) continue; for (let j = 0; j < N; j++) { const v = i * (N + 1) + j; ix.push(v, v + N + 1, v + 1, v + 1, v + N + 1, v + N + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function pneus(m, x, z, n) { for (let i = 0; i < n; i++) m.peca(pneu().rotateY(i * 1.3).translate(Math.sin(i * 5) * .025, .105 + i * .212, Math.cos(i * 7) * .025), x, 0, z, 0, borr); m.mundo.bloco(x, z, .62, .62, 0, n * .212); }
export function pneuEmPe(m, x, z, ry, inclina = .16) { m.peca(pneu().rotateX(PI / 2).translate(0, .33, 0).rotateX(-inclina), x, 0, z, ry, borr); }
