// Loja do posto: gôndola, balcão, geladeira, caixa registradora e letreiro, montados com as fotos (assets/texturas/loja.jpg).
// Todos os recortes estão em pixels da folha 2048 x 2048: [esquerda, topo, direita, base].
import { cano } from './moveis.js';
const PI = Math.PI, T = { tex: 'loja' };
const desl = (dx, dy) => (a, b, c, d) => [a + dx, b + dy, c + dx, d + dy], P = desl(0, 0), B = desl(1024, 0), G = desl(0, 1024), C = desl(1024, 1024);
export const temLoja = R => !!(R.tex && R.tex.loja && R.tex.moveis);

// caixa com um recorte por face. f = { frente, verso, lado, topo, dir, esq, baixo }; o que faltar usa o lado
export function bloco(w, h, d, f, x = 0, y = 0, z = 0) {
  const s = v => Math.max(1, Math.ceil(v / .7)), a = s(w), b = s(h), c = s(d), g = new THREE.BoxGeometry(w, h, d, a, b, c), u = g.attributes.uv, L = f.lado || f.frente, r = [f.dir || L, f.esq || L, f.topo || L, f.baixo || f.topo || L, f.frente || L, f.verso || f.frente || L], n = [(c + 1) * (b + 1), (c + 1) * (b + 1), (a + 1) * (c + 1), (a + 1) * (c + 1), (a + 1) * (b + 1), (a + 1) * (b + 1)]; let i = 0;
  n.forEach((q, k) => { for (let j = 0; j < q; j++, i++) { const [x0, y0, x1, y1] = r[k]; u.setXY(i, (x0 + u.getX(i) * (x1 - x0)) / 2048, 1 - (y1 + u.getY(i) * (y0 - y1)) / 2048); } }); return g.translate(x, y, z);
}
// malha a partir de anéis; o recorte é projetado de frente, então o verso repete a frente
function malha(pos, ix, X0, X1, Y0, Y1, w, h) {
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push((X0 + Math.max(.04, Math.min(.96, pos[i] / w + .5)) * (X1 - X0)) / 2048, 1 - (Y1 - Math.max(.01, Math.min(.985, pos[i + 1] / h)) * (Y1 - Y0)) / 2048);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const LATA = [[0, .93], [.05, 1], [.9, 1], [1, .8], [1, 0]], GARRAFA = [[0, .95], [.04, 1], [.56, 1], [.68, .78], [.8, .36], [.88, .28], [.89, .42], [1, .42], [1, 0]];
export function redondo(perfil, x0, x1, y0, y1, e) { const N = 8, w = (x1 - x0) * e, h = (y1 - y0) * e, p = [], ix = []; perfil.forEach(([v, r], k) => { for (let j = 0; j <= N; j++) { const a = j / N * 2 * PI; p.push(Math.sin(a) * r * w / 2, v * h, Math.cos(a) * r * w / 2); if (k && j < N) { const q = (k - 1) * (N + 1) + j; ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } } }); return malha(p, ix, x0, x1, y0, y1, w, h); }
function pacote(x0, x1, y0, y1, e) { // almofada: fina em cima, estufada no meio
  const w = (x1 - x0) * e, h = (y1 - y0) * e, p = [], ix = [], N = 4; for (const s of [1, -1]) { const b = p.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const v = i / N, u = j / N * 2 - 1, l = 1 - .1 * Math.sin(PI * Math.min(1, v * 1.15)); p.push(u * w / 2 * l, v * h, s * w * .3 * (1 - Math.abs(u) ** 2.6) * Math.min(1, (1 - v) * 2.4) ** .7 * (.55 + .45 * Math.min(1, v * 4))); } for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = b + i * (N + 1) + j; s > 0 ? ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1) : ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } }
  return malha(p, ix, x0, x1, y0, y1, w, h);
}
// produtos lidos da foto: [esquerda, direita, topo, tipo] em cada prateleira; p = pacote, l = lata, g = garrafa
const de = (t, y, ...xs) => xs.map(([a, b]) => [a, b, y, t]);
const PROD = [
  [198, ...de('p', 134, [219, 268], [269, 319], [320, 369]), ...de('p', 146, [370, 411], [412, 454]), ...de('l', 157, [457, 478], [481, 502], [520, 543], [546, 569], [571, 594], [597, 620], [623, 646], [649, 672], [675, 698], [701, 724], [728, 751], [754, 777], [780, 803])],
  [302, ...de('p', 238, [219, 267], [269, 318], [319, 371]), ...de('p', 251, [371, 411], [413, 454]), ...de('l', 261, [457, 479], [482, 503], [520, 542], [546, 568], [571, 593], [597, 620], [623, 645], [648, 671]), ...de('l', 249, [674, 697], [701, 725], [728, 752], [755, 778], [781, 804])],
  [409, ...de('p', 344, [218, 267], [269, 319], [320, 370]), ...de('p', 357, [370, 412], [413, 454]), ...de('l', 366, [456, 479], [481, 502]), ...de('g', 342, [520, 543], [546, 569], [572, 595], [597, 621]), ...de('g', 346, [623, 646], [647, 670]), ...de('l', 361, [674, 698], [701, 725], [728, 752], [755, 779], [782, 805])]];
export function gondola(m, x, z, ry) {
  const e = 2.8 / 660, Y = v => (464 - v) * e + .02, X = v => (v - 512) * e, p = g => m.peca(g, x, 0, z, ry, T), chapa = P(520, 120, 800, 152), tampo = P(412, 668, 655, 732), luz = P(520, 214, 800, 244), lat = P(120, 884, 184, 910);
  for (const [a, b, r] of [[112, 200, chapa], [200, 304, luz], [304, 412, luz]]) p(bloco(2.62, (b - a) * e, .03, { frente: r, lado: chapa, topo: chapa }, 0, (Y(a) + Y(b)) / 2, 0));
  for (const s of [-1, 1]) p(bloco(.1, Y(107), .11, { frente: P(183, 109, 206, 462), lado: P(192, 600, 210, 900), topo: chapa }, s * 1.35, Y(107) / 2, 0));
  p(bloco(2.6, Y(424), .84, { frente: P(213, 426, 811, 462), lado: P(106, 882, 188, 912), topo: tampo }, 0, Y(424) / 2, 0));
  [[201, 212, .4], [304, 315, .4], [411, 423, .44]].forEach(([a, b, d], k) => {
    const y = Y(a), h = (b - a) * e, [base, ...pr] = PROD[k];
    for (const s of [0, PI]) {
      const q = g => p(g.rotateY(s)); q(bloco(2.6, .022, d, { frente: P(210, a, 812, b), lado: lat, topo: tampo, baixo: luz }, 0, y - .011, d / 2)); q(bloco(2.6, h, .012, { frente: P(210, a, 812, b), lado: P(212, a, 222, b) }, 0, y - h / 2, d + .004));
      for (const v of [.028, .058]) q(bloco(2.56, .006, .006, { frente: P(230, a + 3, 330, a + 5) }, 0, y + v, d - .012)); for (let i = 0; i <= 8; i++) q(bloco(.005, .058, .005, { frente: P(230, a + 3, 240, a + 5) }, -1.28 + i * .32, y + .029, d - .012));
      for (let f = 0; f < 2; f++) pr.forEach(([x0, x1, t, tipo], i) => { if (f && (i * 7 + k * 3 + (s ? 2 : 0)) % 5 === 0) return; const g = tipo === 'p' ? pacote(x0, x1, t, base, e) : redondo(tipo === 'l' ? LATA : GARRAFA, x0, x1, t, base, e); q(g.rotateY(((i * 37 + f * 11 + k * 5) % 7 - 3) * .035).translate(X((x0 + x1) / 2), y, d - (tipo === 'p' ? .1 : .075) - f * (tipo === 'p' ? .15 : .12))); });
    }
  });
}

export function balcao(m, x, z, ry) {
  const e = 2.92 / 456, f = 1.045 / 149, X = v => (v - 256) * e, Y = v => 1.045 - (v - 240) * f * .84, p = g => m.peca(g, x, 0, z, ry, { tex: 'loja', ganho: 1.25 }), lado = B(194, 666, 306, 806), mad = B(190, 250, 318, 380);
  const q = (a, t, b, c, z0, z1) => p(bloco((b - a) * e, Y(t) - Y(c), z1 - z0, { frente: B(a, t, b, c), lado: mad, topo: mad }, (X(a) + X(b)) / 2, (Y(t) + Y(c)) / 2, (z0 + z1) / 2));
  p(bloco(3, .055, .9, { frente: B(24, 231, 488, 239), verso: B(536, 231, 1000, 239), lado: B(189, 655, 323, 662), topo: B(541, 675, 995, 802) }, 0, 1.0725, 0));
  p(bloco(2.92, .92, .68, { frente: B(28, 240, 484, 389), verso: B(540, 241, 996, 388), lado, topo: mad }, 0, .585, -.06)); p(bloco(2.84, .13, .7, { frente: B(30, 391, 482, 406), lado: B(196, 814, 300, 830) }, 0, .065, -.03));
  q(181, 240, 326, 389, .28, .41); for (const [a, b] of [[28, 181], [326, 484]]) { q(a, 351, b, 389, .28, .41); q(a, 240, b, 244, .28, .41); for (const [t, c] of [[271, 278], [308, 315], [343, 350]]) q(a + 6, t, b - 4, c, .28, .385); } q(28, 244, 34, 351, .28, .41); q(478, 244, 484, 351, .28, .41);
}

export function geladeira(m, x, z, ry) {
  const e = 1.6 / 305, X = v => (v - 256.5) * e, Y = v => 2 - (v - 70) * 1.93 / 385, p = (g, op) => m.peca(g, x, 0, z, ry, op || { tex: 'loja', ganho: 1.15 }), lado = G(190, 562, 322, 938), verm = G(640, 100, 700, 300), claro = G(113, 150, 119, 360);
  p(bloco(1.6, 1.93, .5, { frente: G(104, 70, 409, 455), verso: G(616, 71, 920, 454), lado, topo: G(620, 680, 916, 822) }, 0, 1.035, -.15)); p(bloco(1.5, .07, .7, { frente: G(110, 454, 400, 457) }, 0, .035, -.05));
  const q = (a, t, b, c, z0, z1, op) => p(bloco((b - a) * e, Y(t) - Y(c), z1 - z0, { frente: G(a, t, b, c), lado: op === 1 ? claro : verm, topo: op === 1 ? claro : verm }, (X(a) + X(b)) / 2, (Y(t) + Y(c)) / 2, (z0 + z1) / 2), op === 1 ? { tex: 'loja', brilha: 1, cor: 0xe8f0f0 } : 0);
  for (const s of [-1, 1]) p(bloco(.045, 1.93, .22, { frente: verm, lado: G(190, 562, 240, 938), topo: verm, esq: s > 0 ? claro : 0, dir: s < 0 ? claro : 0 }, s * .777, 1.035, .2));
  q(104, 70, 409, 116, .1, .42); q(104, 392, 409, 455, .1, .33); q(243, 117, 270, 392, .1, .3);
  for (const [a, b, c, d] of [[104, 114, 243, 253], [259, 269, 398, 409]]) {
    q(a, 117, b, 391, .3, .355); q(c, 117, d, 391, .3, .355); q(b, 117, c, 127, .3, .355); q(b, 381, c, 391, .3, .355);
    p(bloco((c - b) * e, Y(127) - Y(381), .01, { frente: G(b, 127, c, 381) }, (X(b) + X(c)) / 2, (Y(127) + Y(381)) / 2, .106), { tex: 'loja', brilha: 1 }); for (const y of [178, 224, 271, 322]) q(b + 5, y, c - 1, y + 5, .1, .23, 1);
  }
  q(247, 226, 252, 281, .385, .405); q(261, 226, 266, 281, .385, .405); for (const a of [247, 261]) for (const y of [228, 275]) q(a, y, a + 5, y + 4, .35, .39);
  const v = new THREE.Mesh(new THREE.PlaneGeometry(1.5, Y(127) - Y(381)), new THREE.MeshBasicMaterial({ color: 0xcfe4ee, transparent: true, opacity: .07, depthWrite: false })), o = new THREE.Group(); v.position.set(0, (Y(127) + Y(381)) / 2, .325); o.add(v); o.position.set(x, 0, z); o.rotation.y = ry; m.cena.add(o);
}

export function caixa(m, x, y, z, ry) {
  const e = .42 / 149, Y = v => (261 - v) * e + .012, Z = v => (v - 480.5) * e, p = g => m.peca(g, x, y, z, ry, { tex: 'loja', cor: 0xd8d8d4 }), base = C(500, 232, 540, 258);
  p(bloco(149 * e, 35 * e, 151 * e, { frente: C(31, 227, 178, 260), verso: C(219, 227, 365, 260), lado: C(406, 227, 554, 260), topo: base }, 0, Y(243.5), 0));
  const s = new THREE.Shape([[414, 222], [409, 188], [413, 178], [429, 160], [447, 159], [470, 174], [489, 190], [540, 205], [549, 213], [548, 222]].map(([a, b]) => new THREE.Vector2(Z(a), Y(b)))), W = 129 * e, g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }).toNonIndexed ? new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }) : null, h = g.index ? g.toNonIndexed() : g, a = h.attributes.position, u = h.attributes.uv;
  for (let i = 0; i < a.count; i++) { const zz = a.getX(i), yy = a.getY(i), xx = a.getZ(i) - W / 2; a.setXYZ(i, xx, yy, zz); }
  for (const t of [a, u]) for (let i = 0; i < t.count; i += 3) { const n = t.itemSize, r = t.array; for (let k = 0; k < n; k++) { const w = r[(i + 1) * n + k]; r[(i + 1) * n + k] = r[(i + 2) * n + k]; r[(i + 2) * n + k] = w; } } h.computeVertexNormals(); const N = h.attributes.normal;
  for (let i = 0; i < a.count; i++) { const X = a.getX(i), yy = 261 - (a.getY(i) - .012) / e, zz = a.getZ(i) / e; let c; if (Math.abs(N.getX(i)) > .6) c = [480.5 + zz, yy]; else if (N.getY(i) > .5) c = [669 + X / e, 130 + (zz + 71) / 140 * 126]; else c = N.getZ(i) > 0 ? [104.5 + X / e, yy] : [292 - X / e, yy]; u.setXY(i, (c[0] + 1024) / 2048, 1 - (c[1] + 1024) / 2048); } p(h);
  p(bloco(.03, .06, .03, { frente: C(262, 158, 270, 168) }, 28 * e, Y(158), Z(425))); p(bloco(50 * e, 21 * e, 17 * e, { frente: C(108, 129, 156, 150), verso: C(240, 130, 287, 150), lado: C(419, 131, 427, 149), topo: base }, 28 * e, Y(140), Z(426)));
}

// letreiro aceso da fachada (frente para +z)
export function letreiro(m, x, y, z, L = 9) {
  const h = L * 164 / 2048, g = new THREE.PlaneGeometry(L, h); m.peca(g.translate(0, 0, .081), x, y, z, 0, { tex: 'letreiro', brilha: 1 }); m.peca(bloco(L, h, .16, { frente: P(520, 120, 800, 152) }), x, y, z, 0, { tex: 'loja', cor: 0x707070 });
}

// cobertura das bombas (folha 2048 x 1024, por isso as alturas dos recortes são dobradas): faixa acesa em volta, forro de chapa e colunas pintadas
export function cobertura(m, cx, cz, L, W, base, colunas) {
  const K = (a, b, c, d) => [a, b * 2, c, d * 2], op = { tex: 'cobertura' }, x0 = cx - L / 2, z0 = cz - W / 2, y0 = base - .16, h = .75, esc = K(530, 670, 1020, 750), cinza = K(530, 670, 700, 690), acesa = { tex: 'cobertura', brilha: 1, cor: 0xe8e0dc };
  const nx = Math.round(L / 3.1), nz = Math.round(W / 3), a = L / nx, b = W / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const g = new THREE.PlaneGeometry(a, b, 3, 3).rotateX(PI / 2), u = g.attributes.uv; for (let k = 0; k < u.count; k++) { const s = i % 2 ? 1 - u.getX(k) : u.getX(k); u.setXY(k, (2 + s * 507) / 2048, 1 - (344 + (j % 2 ? 1 - u.getY(k) : u.getY(k)) * 504) / 1024); } m.peca(g, x0 + (i + .5) * a, base, z0 + (j + .5) * b, 0, op); }
  m.peca(bloco(L, .02, W, { frente: esc }), cx, base + .46, cz, 0, op);
  for (const s of [-1, 1]) {
    for (const k of [0, 1]) { const dir = s > 0 ? k : 1 - k, g = new THREE.PlaneGeometry(L / 2 + .06, h, 4, 1), u = g.attributes.uv, y = k ? 170 : 0; for (let i = 0; i < u.count; i++) u.setXY(i, (1 + u.getX(i) * 2046) / 2048, 1 - (y + 1 + (1 - u.getY(i)) * 160) / 1024); m.peca(g, cx + (dir - .5) * (L / 2 + .06), y0 + h / 2, cz + s * (W / 2 + .061), s > 0 ? 0 : PI, acesa); }
    m.peca(bloco(W + .12, h, .01, { frente: K(522, 481, 1542, 641) }), cx + s * (L / 2 + .061), y0 + h / 2, cz, s * PI / 2, acesa);
    m.peca(bloco(L + .1, h, .1, { frente: cinza }), cx, y0 + h / 2, cz + s * W / 2, 0, op); m.peca(bloco(.1, h, W, { frente: cinza }), cx + s * L / 2, y0 + h / 2, cz, 0, op);
  }
  for (const [x, z] of colunas) { // o recorte da coluna está deitado na folha
    const g = new THREE.BoxGeometry(.5, base, .5, 1, 7, 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const v = u.getY(i), t = u.getX(i); u.setXY(i, (522 + v * 1020) / 2048, 1 - (342 + t * 124) / 1024); } m.peca(g, x, base / 2, z, 0, op); m.peca(bloco(.64, .1, .64, { frente: cinza }), x, .05, z, 0, op); m.peca(bloco(.62, .12, .62, { frente: cinza }), x, base - .06, z, 0, op); m.mundo.bloco(x, z, .5, .5, 0, base);
    const s = Math.sign(x - cx); m.peca(cano([[s * .31, base, .1], [s * .31, .22, .1], [s * .5, .1, .1]], .045, 'tubo', 7, .1), x, 0, z); for (const y of [1.1, 2.6, 4]) m.peca(bloco(.14, .04, .13, { frente: cinza }), x + s * .3, y, z + .1, 0, op);
  }
}
