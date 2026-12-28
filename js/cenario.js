// Peças de cenário feitas em 3D: contêiner, banheiro, grades de cela, base de Marte e acabamento de muro.
import { cano as canoF } from './moveis.js';
const PI = Math.PI;
// uv em metros, projetado pelo lado para onde cada ponto olha (as fotos repetem sem esticar)
function mm(g, um = 2) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); b > a && b > c ? u.setXY(i, p.getX(i) / um, p.getZ(i) / um) : a > c ? u.setXY(i, p.getZ(i) / um, p.getY(i) / um) : u.setXY(i, p.getX(i) / um, p.getY(i) / um); } return g; }
export const cx = (w, h, d, x = 0, y = 0, z = 0, um = 2) => mm(new THREE.BoxGeometry(w, h, d, Math.max(1, Math.ceil(w / 1.6)), Math.max(1, Math.ceil(h / 1.6)), Math.max(1, Math.ceil(d / 1.6))).translate(x, y, z), um);
export const cil = (r, h, x = 0, y = 0, z = 0, n = 8, r2 = r) => mm(new THREE.CylinderGeometry(r2, r, h, n, Math.max(1, Math.ceil(h / 1.8))).translate(x, y, z));
const giro = (pts, n = 18) => mm(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), n));
const cano = (pts, r, n = 6) => mm(canoF(pts, r, 'tubo', n, .1));
// chapa ondulada de pé (comprimento em x), com frente e verso
function chapa(L, H, amp = .045, passo = .28) {
  const n = Math.round(L / passo) * 4, gs = [1, -1].map(s => { const g = new THREE.PlaneGeometry(L, H, n, 3), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = i % (n + 1) % 4; p.setZ(i, (k === 1 || k === 2 ? amp : -amp) * .9 + s * .006); u.setXY(i, p.getX(i) / 2.2, .03 + (p.getY(i) + H / 2) / (H * 1.08)); } if (s < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } } g.computeVertexNormals(); return g; }); return gs;
}
// contêiner aberto nas duas pontas, comprido em x, com as portas dobradas para fora
export function container(m, X, Z, L, W, H, cor) {
  const o = { tex: 'metal', cor, ganho: 1.25 }, e = { tex: 'metal', cor: new THREE.Color(cor).multiplyScalar(.72).getHex(), ganho: 1.25 }, p = (g, q = o) => m.peca(g, X, 0, Z, 0, q), h = W / 2;
  for (const s of [-1, 1]) {
    for (const g of chapa(L - .2, H - .3)) p(g.translate(0, H / 2, s * h)); for (const y of [.09, H - .08]) p(cx(L, .18, .16, 0, y, s * h), e);
    for (const a of [-1, 1]) { p(cx(.17, H, .17, a * (L / 2 - .06), H / 2, s * h), e); for (const y of [.09, H - .08]) p(cx(.22, .2, .22, a * (L / 2 - .06), y, s * h), { ...e, cor: 0x50565c }); }
    // folha da porta aberta, encostada por fora, com as barras de trava
    const G = [...chapa(1.45, H - .34, .02, .36).map(g => g.translate(0, H / 2, 0)), cx(1.5, .07, .07, 0, .2, 0), cx(1.5, .07, .07, 0, H - .16, 0), cx(.07, H - .3, .07, -.72, H / 2, 0), cx(.07, H - .3, .07, .72, H / 2, 0)], B = [-.35, .2].flatMap(x => [cil(.022, H - .3, x, H / 2, .07, 6), cx(.34, .035, .03, x + .12, 1.05, .09), cx(.12, .1, .06, x, .32, .06), cx(.12, .1, .06, x, H - .3, .06)]);
    for (const g of G) p(g.rotateY(s > 0 ? .1 : PI - .1).translate(-L / 2 + .72, 0, s * (h + .19)), o); for (const g of B) p(g.rotateY(s > 0 ? .1 : PI - .1).translate(-L / 2 + .72, 0, s * (h + .19)), { ...e, cor: 0xa8adb0 });
    m.mundo.bloco(X, Z + s * h, L, .15, 0, H);
  }
  for (const g of chapa(L - .1, W - .1, .03)) p(g.rotateX(-PI / 2).translate(0, H - .03, 0)); p(cx(L, .03, W - .1, 0, .015, 0, 2), { tex: 'madeira', cor: 0x8a7a68 }); m.mundo.bloco(X, Z, L, W + .15, H, .1);
}
/* ---------- banheiro ---------- */
const LOUCA = { tex: 'liso', cor: 0xd4d6cf, ganho: 1.05 }, CROMO = { tex: 'metal', cor: 0xe4eaee, ganho: 1.5 };
// vaso com caixa; a frente olha para +x
export function vaso(m, x, z, quebrado) {
  const p = (g, o = LOUCA) => m.peca(g, x, 0, z, 0, o), S = g => g.scale(1.28, 1, 1);
  p(S(giro([[.11, 0], [.135, .02], [.12, .12], [.1, .2], [.15, .3], [.19, .37], [.2, .4], [.175, .405], [.15, .37], [.1, .27], [.03, .22], [0, .22]]))); if (!quebrado) { const t = new THREE.TorusGeometry(.17, .028, 6, 20).rotateX(PI / 2).scale(1.28, .7, 1).translate(0, .42, 0); p(mm(t), { ...LOUCA, cor: 0xb9bdb4 }); p(mm(new THREE.CylinderGeometry(.19, .19, .025, 20).scale(1.25, 1, 1).rotateZ(1.42).translate(-.27, .64, 0)), { ...LOUCA, cor: 0xb9bdb4 }); }
  p(cx(.2, .36, .4, -.38, .62, 0)); p(cx(.23, .04, .43, -.38, .82, 0)); p(cil(.018, .05, -.38, .86, .08, 8), CROMO); p(cano([[-.42, .5, .24], [-.42, .16, .24], [-.52, .16, .24]], .012, 5), CROMO); p(cx(.2, .3, .16, -.27, .15, 0)); m.mundo.bloco(x - .12, z, .82, .46, 0, .46); m.mundo.bloco(x - .38, z, .24, .44, 0, .84);
}
// bancada com cubas dos dois lados e espelho no meio; comprida em z
export function lavatorio(m, x, z, L, n = 3) {
  const p = (g, o) => m.peca(g, x, 0, z, 0, o); p(cx(.96, .07, L, 0, .87, 0), { tex: 'concreto', cor: 0xa9aeb0, ganho: 1.1 }); p(cx(.1, .84, L - .3, 0, .42, 0), { tex: 'azulejo', cor: 0xb8c0c0 }); for (const s of [-1, 1]) p(cx(.8, .8, .08, 0, .43, s * (L / 2 - .12)), { tex: 'azulejo', cor: 0xb8c0c0 });
  p(cx(.07, 1.05, L - .1, 0, 1.55, 0), { tex: 'metal', cor: 0x707a80 }); for (const s of [-1, 1]) p(cx(.012, .9, L - .24, s * .042, 1.55, 0), { tex: 'liso', cor: 0x4c5c64, ganho: .9 }); p(cx(.13, .05, L, 0, 2.1, 0), { tex: 'metal', cor: 0x606a70 });
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const w = (i - (n - 1) / 2) * (L / n), a = s * .27; p(giro([[.2, .035], [.19, .05], [.165, .045], [.14, -.03], [.07, -.09], [.02, -.095], [0, -.095]], 16).scale(.85, 1, 1.15).translate(a, 1.01, w), LOUCA); p(giro([[.05, -.105], [.13, -.09], [.185, -.02], [.2, .036]], 14).scale(.85, 1, 1.15).translate(a, 1.01, w), LOUCA); p(cano([[s * .075, .9, w], [s * .075, 1.24, w], [s * .24, 1.24, w], [s * .24, 1.18, w]], .014, 6), CROMO); for (const b of [-.08, .08]) p(cil(.02, .06, s * .09, .94, w + b, 6), CROMO); p(cano([[a, .75, w], [a, .5, w], [s * .08, .5, w]], .022, 6), CROMO); }
  m.mundo.bloco(x, z, .96, L, 0, .92); m.mundo.bloco(x, z, .12, L, .92, 1.2);
}
// mictório na parede, olhando para +z
export function mictorio(m, x, z) { const p = (g, o = LOUCA) => m.peca(g, x, 0, z, 0, o); p(cx(.36, .66, .1, 0, .9, .05)); p(giro([[.02, 0], [.13, .03], [.18, .14], [.18, .5], [.165, .5], [.15, .16], [.08, .1], [0, .09]], 16).translate(0, .52, .16)); p(cano([[0, 1.24, .05], [0, 1.5, .05]], .016, 6), CROMO); p(cil(.03, .07, 0, 1.36, .05, 8), CROMO); m.mundo.bloco(x, z + .16, .4, .4, .5, .7); }
// divisória de cabine, comprida em x a partir da parede, com porta entreaberta
export function divisoria(m, x0, x1, z, abre) {
  const L = x1 - x0, c = (x0 + x1) / 2, o = { tex: 'liso', cor: 0x34503f, ganho: 1 }, p = (g, q = o) => m.peca(g, c, 0, z, 0, q); p(cx(L, 1.85, .045, 0, 1.13, 0)); p(cx(L, .05, .07, 0, 2.07, 0), CROMO); for (const x of [-L / 2 + .3, 0, L / 2 - .06]) p(cil(.025, .22, x, .11, 0, 6), CROMO); p(cx(.09, 2.1, .09, L / 2, 1.05, 0));
  for (const g of [cx(.95, 1.75, .035, .475, 1.1, 0), cx(.12, .04, .06, .82, 1.05, .03), cil(.02, .12, 0, .5, 0, 6), cil(.02, .12, 0, 1.7, 0, 6)]) p(g.rotateY(PI + abre).translate(L / 2, 0, .06), o); m.mundo.bloco(c, z, L, .1, 0, 2.1);
}
/* ---------- cela ---------- */
export function grades(m, x, a, b, H, vao) { // parede de barras ao longo de z, com porta de correr aberta no vão [centro, largura]
  const F = { tex: 'metal', cor: 0x8d969c, ganho: 1.2 }, E = { tex: 'metal', cor: 0x5d666c, ganho: 1.2 }, p = (g, o = F) => m.peca(g, x, 0, 0, 0, o), [c, w] = vao, livre = z => Math.abs(z - c) > w / 2;
  for (let z = a; z <= b + .01; z += .2) if (livre(z)) p(cil(.024, H, 0, H / 2, z, 6)); for (let z = a; z <= b + .01; z += .4) if (livre(z)) m.mundo.bloco(x, z, .06, .06, 0, H, false);
  for (const [i, f] of [[a, c - w / 2], [c + w / 2, b]]) { for (const y of [.1, 1.25, 2.5]) p(cx(.055, .09, f - i, 0, y, (i + f) / 2), E); for (const z of [i, f]) p(cx(.11, H, .11, 0, H / 2, z), E); } p(cx(.13, .16, b - a, 0, H - .1, (a + b) / 2), E); p(cx(.1, .12, w, 0, 2.62, c), E); for (let z = c - w / 2 + .1; z < c + w / 2; z += .2) p(cil(.02, H - 2.7, 0, (H + 2.65) / 2, z, 5));
  // porta aberta, corrida por cima da grade fixa
  const d = c + w; for (let z = d - w / 2 + .05; z < d + w / 2; z += .2) p(cil(.022, 2.35, -.12, 1.27, z, 6)); for (const y of [.12, 1.25, 2.45]) p(cx(.05, .08, w, -.12, y, d), E); for (const s of [-1, 1]) p(cx(.07, 2.42, .07, -.12, 1.27, d + s * w / 2), E); p(cx(.1, .24, .2, -.15, 1.25, d - w / 2 + .12), { ...E, cor: 0xb08a40 }); p(cx(.06, .05, w * 2, -.12, 2.62, c + w / 2), E);
}
/* ---------- muro ---------- */
export function acabaMuro(m, lx, lz, h) { for (const s of [-1, 1]) { m.caixa(0, s * lz, lx * 2 + .6, .56, h, .12, 'concreto', { solido: false, cor: 0xb8b4aa }); m.caixa(s * lx, 0, .56, lz * 2, h, .12, 'concreto', { solido: false, cor: 0xb8b4aa }); m.caixa(0, s * lz - s * .06, lx * 2, .42, 0, .38, 'concreto', { solido: false, cor: 0x9a968c }); m.caixa(s * lx - s * .06, 0, .42, lz * 2, 0, .38, 'concreto', { solido: false, cor: 0x9a968c }); for (let i = -3; i <= 3; i++) { m.caixa(i * lx / 3.5, s * lz - s * .1, .5, .5, 0, h + .02, 'tijolo', { solido: false, cor: 0xd8c8c0 }); m.caixa(s * lx - s * .1, i * lz / 3.5, .5, .5, 0, h + .02, 'tijolo', { solido: false, cor: 0xd8c8c0 }); } } }
/* ---------- Marte ---------- */
export function tanque(m, x, z, ry) { // tanque deitado em berço, comprido em x antes do giro
  const p = (g, o) => m.peca(g, x, 0, z, ry, o), B = { tex: 'metal', cor: 0xe8e2d8, ganho: 1.05 }, E = { tex: 'metal', cor: 0x6a6460 }, c = new THREE.CylinderGeometry(.72, .72, 1.7, 20, 3).rotateZ(PI / 2).translate(0, .85, 0); p(mm(c), B); for (const s of [-1, 1]) { p(mm(new THREE.SphereGeometry(.72, 20, 8, 0, PI * 2, 0, PI / 2).scale(1, .5, 1).rotateZ(-s * PI / 2).translate(s * .85, .85, 0)), { ...B, tex: 'liso', cor: 0xc4beb4 }); p(mm(new THREE.CylinderGeometry(.745, .745, .1, 20, 1).rotateZ(PI / 2).translate(s * .55, .85, 0)), { ...B, cor: 0xc85a28 }); p(cx(.16, .5, 1.3, s * .55, .2, 0), E); } p(cano([[0, 1.55, 0], [0, 1.75, 0], [0, 1.75, .9], [0, .06, .9], [.9, .06, .9]], .045, 7), E); p(cil(.1, .14, 0, 1.6, 0, 10), E); m.mundo.bloco(x, z, 2.4, 2.4, 0, 1.4);
}
export function antena(m, x, y, z) { const p = (g, o) => m.peca(g, x, y, z, 0, o), E = { tex: 'metal', cor: 0xb8b4ae }; p(cil(.07, 5, 0, 2.5, 0, 6, .04), E); for (let i = 0; i < 4; i++) p(cx(.5 - i * .08, .03, .03, 0, 1.6 + i * .95, 0), E); for (const a of [0, 2.1, 4.2]) p(cano([[0, 3.6, 0], [Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7]], .012, 4), E); const d = giro([[0, 0], [.35, .06], [.62, .2], [.8, .42], [.79, .44], [.6, .23], [.34, .09], [0, .03]], 20).rotateX(1.05).translate(0, 3.1, .3); p(d, { tex: 'metal', cor: 0xf0ece4, ganho: 1.1 }); p(cano([[0, 3.2, .4], [0, 3.55, 1]], .02, 5), E); p(cx(.14, .14, .14, 0, 5.05, 0), { tex: 'liso', cor: 0xff3a20, brilha: 1 }); }
export function solar(m, x, y, z, ry, n = 3) { const E = { tex: 'metal', cor: 0xa8a4a0 }; for (let i = 0; i < n; i++) { const p = (g, o) => m.peca(g.translate((i - (n - 1) / 2) * 2.1, 0, 0), x, y, z, ry, o), t = g => g.rotateX(.62).translate(0, .95, 0); p(t(cx(1.95, .05, 1.25, 0, 0, 0)), E); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) p(t(cx(.44, .012, .37, (a - 1.5) * .475, .034, (b - 1) * .4)), { tex: 'liso', cor: (a + b) % 2 ? 0x1c2c58 : 0x223468, ganho: 1.1 }); p(cil(.05, .95, 0, .47, 0, 6), E); p(cx(.9, .06, .5, 0, .03, 0), E); } }
export function rover(m, x, z, ry) {
  const p = (g, o) => m.peca(g, x, 0, z, ry, o), B = { tex: 'metal', cor: 0xe8e4dc, ganho: 1.05 }, E = { tex: 'metal', cor: 0x55504e }, R = { tex: 'liso', cor: 0x2c2826 }; for (const s of [-1, 1]) { for (const a of [-1.15, 0, 1.15]) { p(mm(new THREE.CylinderGeometry(.38, .38, .3, 14, 1).rotateX(PI / 2).translate(a, .38, s * .86)), R); p(mm(new THREE.CylinderGeometry(.17, .17, .33, 10, 1).rotateX(PI / 2).translate(a, .38, s * .86)), B); p(cx(.1, .1, .3, a, .5, s * .6), E); } p(cano([[-1.15, .5, s * .62], [-.4, .75, s * .62], [1.15, .5, s * .62]], .05, 6), E); }
  p(cx(2.7, .2, 1.05, 0, .82, 0), E); p(cx(1.15, .85, 1.1, .7, 1.33, 0), B); p(cx(.04, .5, .9, 1.29, 1.42, 0), { tex: 'liso', cor: 0x1c2a34, ganho: 1.4 }); for (const s of [-1, 1]) p(cx(.7, .42, .03, .75, 1.45, s * .56), { tex: 'liso', cor: 0x1c2a34, ganho: 1.4 }); p(cx(1.3, .32, 1, -.65, 1.06, 0), { tex: 'metal', cor: 0xc86a38 }); for (const w of [-.25, .25]) p(cil(.16, .8, -.7, 1.4, w, 10), B); p(cano([[.3, 1.75, .4], [.3, 2.5, .4]], .02, 5), E); p(cx(.2, .12, .12, .3, 2.5, .4), E); for (const s of [-1, 1]) p(cx(.05, .12, .2, 1.36, .85, s * .38), { tex: 'liso', cor: 0xfff0c8, brilha: 1 });
  const v = Math.abs(Math.sin(ry)) > .7; m.mundo.bloco(x, z, v ? 2 : 3, v ? 3 : 2, 0, 1.1, false); const d = [Math.cos(ry) * .7, -Math.sin(ry) * .7]; m.mundo.bloco(x + d[0], z + d[1], 1.2, 1.2, 1.1, .7, false);
}
export function modulo(m, x, z, s, h, H) { // acabamento da base: quinas redondas, costelas e canos no teto
  const E = { tex: 'metal', cor: 0xc86a38 }, B = { tex: 'metal', cor: 0xd8d4cc }, p = (g, o = B) => m.peca(g, x, 0, z, 0, o); for (const a of [-1, 1]) for (const b of [-1, 1]) { p(cil(.24, H + .3, a * h, (H + .3) / 2, b * h, 10)); p(cil(.27, .12, a * h, H + .3, b * h, 10), E); p(cil(.3, .16, a * h, .08, b * h, 10), E); }
  for (const a of [-1, 1]) { p(cx(h * 2 + .5, .16, .2, 0, H + .2, a * (h + .22)), E); p(cx(.2, .16, h * 2 + .5, a * (h + .22), H + .2, 0), E); } p(cano([[-h + 1, H + .4, -h + .6], [h - 1, H + .4, -h + .6], [h - 1, H + .4, h - .8]], .08, 7)); p(cano([[-h + 1, H + .36, -h + .9], [h - 1.3, H + .36, -h + .9], [h - 1.3, H + .36, h - .8]], .05, 7), E);
  p(cx(1.7, .7, 1.2, -s * 2.4, H + .6, 2.2), { tex: 'metal', cor: 0xb0aca4 }); for (const a of [-.4, .4]) p(cil(.28, .1, -s * 2.4 + a, H + 1, 2.2, 14), { tex: 'metal', cor: 0x5a5652 }); m.mundo.bloco(x - s * 2.4, z + 2.2, 1.7, 1.2, H + .25, .75);
}
export function manchas(m, lista) { // crateras e marcas de roda no chão: [x, z, raio, tipo]
  const f = (n, d) => { const c = document.createElement('canvas'); c.width = c.height = 128; d(c.getContext('2d')); return new THREE.CanvasTexture(c); }, cr = f(0, g => { const q = g.createRadialGradient(64, 60, 8, 64, 64, 62); q.addColorStop(0, 'rgba(60,22,10,.75)'); q.addColorStop(.62, 'rgba(70,28,14,.5)'); q.addColorStop(.72, 'rgba(255,190,140,.35)'); q.addColorStop(.86, 'rgba(255,190,140,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), rd = f(1, g => { g.fillStyle = 'rgba(60,24,12,.5)'; for (const x of [34, 82]) for (let y = 0; y < 128; y += 8) g.fillRect(x + y % 16 / 8, y, 12, 5); });
  const G = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), M = [cr, rd].map(t => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); lista.forEach(([x, z, r, k = 0, ry = 0], i) => { const o = new THREE.Mesh(G, M[k]); o.position.set(x, .012 + i * .0008, z); o.rotation.y = ry; o.scale.set(k ? 2.2 : r * 2, 1, r * 2); m.cena.add(o); });
}
