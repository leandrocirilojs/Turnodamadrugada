// Fases novas: hospital abandonado, floresta com cabanas e estação de metrô. Usam o mesmo construtor do mapas.js.
import { V } from './config.js';
import { R as REC } from './recursos.js';
import { Mapa, textura } from './mapas.js';
import * as MV from './moveis.js';
import * as LJ from './loja.js';
const QP = Math.PI / 2, PI = Math.PI, tem = (...n) => n.every(k => REC.tex && REC.tex[k]);

/* ---------- peças em comum ---------- */
const PLACAS = { estacao: [0, 0, 1024, 150], saida: [0, 160, 500, 120], linha: [516, 160, 500, 120], hospital: [0, 290, 1024, 150], emergencia: [0, 450, 500, 120], necro: [516, 450, 500, 120], cirurgia: [0, 580, 500, 120], isolada: [516, 580, 500, 120], trilha: [0, 710, 1024, 150], trem: [0, 870, 1024, 150] };
function placa(m, n, x, y, z, larg, ry, acesa) { // ry = para onde ela olha (0 = +z)
  if (!tem('placas')) return; const [a, b, w, h] = PLACAS[n], g = new THREE.PlaneGeometry(larg, larg * h / w, 2, 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a + 2 + u.getX(i) * (w - 4)) / 1024, 1 - (b + 2 + (1 - u.getY(i)) * (h - 4)) / 1024); m.peca(g, x, y, z, ry, { tex: 'placas', brilha: acesa ? 1 : 0, ganho: 1.3 });
}
function sangue(m, lista) { if (!tem('sangue')) return; const mt = new THREE.MeshBasicMaterial({ map: textura('sangue'), color: 0x8a7070, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), g = new THREE.PlaneGeometry(1, 1).rotateX(-QP); lista.forEach(([x, z, s], i) => { const o = new THREE.Mesh(g, mt); o.position.set(x, .012 + i * .0007, z); o.rotation.y = i * 2.3; o.scale.setScalar(s); m.cena.add(o); }); }
// pinheiros dentro do mapa: dois planos cruzados e um tronco que segura bala
function arvores(m, lista) {
  const f = REC.tex && REC.tex.arvore; if (!f) return; const L = f.naturalWidth / f.naturalHeight, a = new THREE.PlaneGeometry(L, 1).translate(0, .5, 0), p = [], uv = [], ix = []; for (const r of [0, PI / 3, PI / 3]) { a.rotateY(r); const n = p.length / 3; p.push(...a.attributes.position.array); uv.push(...a.attributes.uv.array); ix.push(...[...a.index.array].map(i => i + n)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const mt = new THREE.MeshBasicMaterial({ map: textura('arvore'), alphaTest: .42, side: 2 }), I = new THREE.InstancedMesh(g, mt, lista.length), d = new THREE.Object3D();
  mt.userData = { galho: 1 }; // galho colado na câmera some
  lista.forEach(([x, z, h_], i) => { const h = h_ * 1.32, l = m.amostra(x, 3, z); d.position.set(x, -.25, z); d.rotation.y = i * 1.7; d.scale.set(h, h, h); d.updateMatrix(); I.setMatrixAt(i, d.matrix); I.setColorAt(i, l.multiplyScalar(1.15)); m.mundo.bloco(x, z, .5, .5, 0, 4, false); }); I.frustumCulled = false; m.cena.add(I);
}
// telhado de duas águas sobre uma cabana (cumeeira ao longo de x)
function telhado(m, x, z, w, d, y, h) {
  const L = Math.hypot(d / 2 + .5, h), a = Math.atan2(h, d / 2 + .5); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(w + .9, .1, L, 5, 1, 3), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * L / 2, u.getX(i) * w / 2); g.rotateX(s * a).translate(0, y + h / 2 + .02, s * (d / 4 + .25)); m.peca(g, x, 0, z, 0, { tex: 'madeira', cor: 0x6a5a4c }); }
  for (const s of [-1, 1]) { const X = s * w / 2, g = new THREE.BufferGeometry(), v = [[X, y, -d / 2 - .1], [X, y, d / 2 + .1], [X, y + h, 0]]; v.push(v[0], v[2], v[1]); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap(q => [q[2] / 3, q[1] / 3]), 2)); g.computeVertexNormals(); m.peca(g, x, 0, z, 0, { tex: 'toras', cor: 0xb0a898 }); }
}
const janelaCom = (c, l = 1.8) => [c, l, 1.05, 2.1];

/* ---------- hospital ---------- */
export function hospital() {
  const m = new Mapa('hospital', 21, 21, 0x23292b); m.poeira = 520; m.ceuB = .6; m.mataK = .4; m.ceu = 0x0b0f12; m.nevoa = [14, 52]; m.som = 'zumbido'; m.longe = 90; const H = 3.4, W = tem('hospital') ? 'hospital' : 'parede', F3 = MV.temMoveis(REC), L3 = LJ.temLoja(REC);
  for (const [x, z, c, f] of [[0, 0, 0xd8ffe8, .9], [0, -13, 0xd8ffe8, .55], [0, 13, 0xff6040, .7], [-13, 0, 0xd8ffe8, .5], [13, 0, 0xd8ffe8, .5], [-16, -14, 0xe8fff0, .85], [-7, -10, 0xe8fff0, .8], [8, -16.5, 0xffffff, 1.05], [16, -16, 0xffffff, .7], [9, -7, 0x90ff90, .8], [17, -7, 0x90ff90, .7], [-14, 7, 0xffe0b0, .9], [-7, 15, 0xffe0b0, .75], [-16, 16, 0xffe0b0, .5], [7, 8, 0x9cc4ff, .8], [7, 16, 0x9cc4ff, .8], [17, 11, 0xffd090, .75]]) m.luz(x, 3, z, c, f, 11);
  m.caixa(0, 0, 42, 42, -.2, .2, 'piso', { solido: false, cor: 0xc8d2cc }); m.caixa(0, 0, 90, 90, -.32, .1, 'asfalto', { solido: false }); m.caixa(0, 0, 42.6, 42.6, H, .25, 'concreto', { cor: 0xb4bcb8 });
  for (const s of [-1, 1]) {
    m.parede('x', s * 21, -21, 21, H, W, [janelaCom(-15, 3), janelaCom(-6, 3), janelaCom(6, 3), janelaCom(15, 3)]); m.parede('z', s * 21, -21, 21, H, W, [janelaCom(-14, 3), janelaCom(14, 3)]);
    for (const [a, b, v] of [[-21, -2.2, [[-17, 1.9], [-7, 1.9]]], [2.2, 21, [[7, 1.9], [17, 1.9]]]]) { m.parede('z', s * 2.2, a, b, H, W, v, .25); m.parede('x', s * 2.2, a, b, H, W, v, .25); }
  }
  m.parede('x', -11.8, 2.2, 21, H, W, [[12, 1.9]], .25); m.parede('z', 12, 2.2, 21, H, W, [[12, 1.9]], .25);
  // enfermaria
  if (F3) { for (const x of [-19.4, -16.1, -12.8, -9.5, -6.2]) MV.cama(m, x, -19.7, -QP); for (const x of [-20, -13.4, -10.8, -4.3]) MV.cama(m, x, -3.65, QP); MV.armario(m, -20.55, -11.3, 2.1, 2, .5, QP, 'gab'); m.mundo.bloco(-20.55, -11.3, .5, 2.1, 0, 2); }
  for (const x of [-17.75, -14.45, -11.15, -7.85, -4.5]) { m.caixa(x, -19.6, .05, 2.3, .25, 1.75, 'liso', { cor: 0x6f9a8c, solido: false }); m.caixa(x, -19.6, .06, 2.4, 2, .04, 'liso', { cor: 0x9aa4a8, solido: false }); m.mundo.bloco(x, -19.6, .06, 2.3, 0, 2, false); }
  if (F3) { MV.cama(m, -14.6, -11.4, 0); MV.cama(m, -11.2, -11.4, PI); m.caixa(-12.9, -11.4, .05, 2, .25, 1.75, 'liso', { cor: 0x6f9a8c, solido: false }); m.mundo.bloco(-12.9, -11.4, .06, 2, 0, 2, false); } m.caixa(-6.5, -11.5, .9, .6, 0, .95, 'metal', { cor: 0xd0dce0 }); m.caixa(-9.2, -11.4, .7, .5, 0, .9, 'metal', { cor: 0xd0dce0 });
  // cirurgia e laboratório
  for (const x of [7.5, 15.5]) { m.caixa(x, -16.5, 2.1, .8, .78, .14, 'metal', { cor: 0xe0ecf0 }); m.caixa(x, -16.5, .5, .5, 0, .78, 'metal'); m.caixa(x, -16.5, 1.2, 1.2, 2.55, .1, 'metal', { solido: false }); m.caixa(x, -16.5, 1, 1, 2.5, .05, 'liso', { cor: 0xf4ffff, brilha: 1, solido: false }); m.caixa(x, -16.5, .08, .08, 2.6, .8, 'metal', { solido: false }); m.caixa(x + 1.7, -17.4, .7, .5, 0, .9, 'metal', { cor: 0xd0dce0 }); }
  if (F3) { for (const x of [4.6, 11.4, 18.6]) MV.armario(m, x, -20.55, 1.2, 2.1, .5, 0, 'gab'); for (const x of [4.6, 11.4, 18.6]) m.mundo.bloco(x, -20.55, 1.2, .5, 0, 2.1); for (const z of [-9.6, -4.2]) { MV.tubo(m, 20, z, 0, H, -QP); m.mundo.bloco(20, z, 1.1, 1.1, 0, H); } }
  for (const [x, z] of [[7, -7.2], [13.5, -7.2]]) { m.caixa(x, z, 2.8, 1.2, 0, 1, 'metal', { cor: 0xc8d4e0 }); if (F3) for (const d of [-.7, .5]) MV.tubo(m, x + d, z, 1, .8, 0); }
  // recepção
  if (L3) { LJ.balcao(m, -13.5, 7.2, 0); LJ.balcao(m, -10.5, 7.2, 0); m.mundo.bloco(-12, 7.2, 6, .9, 0, 1.1); LJ.caixa(m, -13.8, 1.1, 7.25, PI); LJ.geladeira(m, -20.35, 6.4, QP); m.mundo.bloco(-20.35, 6.4, .84, 1.6, 0, 2); } else m.caixa(-12, 7.2, 6, .9, 0, 1.1, 'madeira');
  for (const z of [12, 14.6, 17.2]) for (const x of [-16.5, -8.5]) { m.caixa(x, z, 4.4, .5, .36, .08, 'madeira'); m.caixa(x, z + .27, 4.4, .06, .5, .42, 'madeira', { solido: false }); for (const d of [-1.9, 0, 1.9]) m.caixa(x + d, z, .08, .44, 0, .36, 'metal', { solido: false }); m.mundo.bloco(x, z + .05, 4.4, .55, 0, .85, false); }
  m.caixa(-12, 20.75, 3, .2, 0, 2.6, 'grade'); m.caixa(-4.2, 19.6, 1.2, 1.2, 0, 1.2, 'caixote'); m.caixa(-19.8, 19.6, 1.2, 1.2, 0, 1.2, 'caixote');
  // necrotério: gavetas de aço
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { m.caixa(11.35, 13.6 + i * 1.12, 1, 1.06, .1 + j * .78, .72, 'metal', { cor: 0xd4e2ea, solido: false }); m.caixa(10.83, 13.6 + i * 1.12, .05, .3, .5 + j * .78, .05, 'liso', { cor: 0x20262a, solido: false }); } m.mundo.bloco(11.35, 16.4, 1, 6.8, 0, 2.45); m.caixa(9.4, 14.72, 2.9, .9, .88, .1, 'metal', { cor: 0xd4e2ea }); m.caixa(8.6, 14.72, .4, .4, 0, .88, 'metal');
  for (const z of [7, 18.6]) { m.caixa(6.2, z, 2.1, .85, .8, .1, 'metal', { cor: 0xd4e2ea }); m.caixa(6.2, z, .5, .5, 0, .8, 'metal'); }
  // depósito
  for (const [x, z, y] of [[13.6, 19.8, 0], [14.9, 19.8, 0], [14.2, 19.8, 1.25], [19.8, 19.8, 0], [19.8, 18.5, 0], [16.5, 7, 0], [19.8, 9, 0], [19.8, 9, 1.25], [13.2, 3.6, 0]]) m.caixa(x, z, 1.25, 1.25, y, 1.25, 'caixote'); if (F3) { MV.armario(m, 12.45, 7, 3, 2, .5, QP, 'arm'); m.mundo.bloco(12.45, 7, .5, 3, 0, 2); }
  // corredores
  if (F3) { MV.cama(m, -.9, -10.5, QP); MV.cama(m, 10.8, 1.25, 0); MV.cama(m, 1.05, 12.4, QP + .0); } m.caixa(-10.5, 1.4, 1, 1, 0, 1, 'caixote'); m.caixa(-1.4, 6.5, .8, .5, 0, .95, 'metal', { cor: 0xd0dce0 });
  if (F3) for (const [x, z] of [[0, 0], [0, -13], [0, 13], [-13, 0], [13, 0], [-16, -14], [-7, -10], [8, -13.5], [16, -13.5], [9, -7], [17, -7], [-14, 7], [-7, 15], [-16, 16], [7, 8], [7, 16], [17, 11]]) MV.painelLuz(m, x, H, z, 1.9, .5);
  for (const s of [-1, 1]) { placa(m, 'necro', 7, 2.95, 2.2 - .14, 1.5, PI); placa(m, 'cirurgia', 2.2 - .14, 2.95, -17, 1.4, -QP); placa(m, 'isolada', 2.2 - .14, 2.95, -7, 1.4, -QP); placa(m, 'emergencia', -2.2 + .14, 2.95, 7, 1.5, QP, 1); } placa(m, 'hospital', -12, 2.7, 2.2 + .14, 5.2, 0);
  m.pisca([0, 3, 0, 'falha'], [-14, 3, 7, 'falha'], [8, 3, -16.5, 'falha']); m.monta(); if (F3) MV.bolhas(m); m.mata(); m.ceuFoto('ceu_posto', 2);
  sangue(m, [[0, -4, 1.5], [.6, 8, 1.8], [7.5, -15.2, 1.6], [15, -15.3, 1.2], [6.2, 8.2, 1.4], [-9.6, -17, 1.3], [-12, 10, 1.5], [9, 12, 1.7], [-1, -16, 1.2], [15, -.6, 1.4], [6.4, 17, 1.2]]);
  m.nascer = [[-14.5, -8], [-4, -15], [4.2, -14], [17.5, -9.6], [-18, 10], [-5, 10.5], [4, 4.5], [4, 19.5], [17, 16], [-18.5, 0], [18.8, 0], [0, 19], [0, -19]];
  m.itens = [['fuzil', 12, 0, -14.2], ['escopeta', 17.5, 0, 13.5], ['escopeta', -18.2, 0, -7.2], ['vida', -8.6, 0, -14.5], ['vida', 0, 0, 0], ['vida', -15.5, 0, 4.4], ['vida', 5, 0, 12], ['fuzil', -12.5, 0, 19.2]];
  m.camera = t => [V(Math.sin(t * .12) * 1.2, 2.2, 17), V(Math.sin(t * .09) * 2.5, 1.5, 0)]; return m;
}

/* ---------- floresta ---------- */
// bolinha de luz macia (vaga-lume)
function luzinha() { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(.22, '#ffffffd0'); d.addColorStop(.45, '#ffffff38'); d.addColorStop(1, '#ffffff00'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }
export function floresta() {
  const m = new Mapa('floresta', 27, 27, 0x2a3444); m.baixa = [.17, .62, 0x24313a]; m.ceuB = .7; m.mataK = .5; m.poeira = 120; m.ceu = 0x0e151b; m.nevoa = [9, 52]; m.som = 'floresta'; m.longe = 90; const T = tem('toras') ? 'toras' : 'madeira', F3 = MV.temMoveis(REC), fg = [0, 1.1, 0];
  m.luz(-22, 26, 18, 0xa4c4ff, .8, 110); m.luz(...fg, 0xff8a38, 1.5, 13); m.luz(-14, 2.3, -12, 0xffb060, 1, 9); m.luz(15, 2.3, 12, 0xffb060, 1, 9); m.luz(14, 3.9, -14, 0xffe0a0, .9, 11); m.luz(-14, 1.6, 14, 0x70ffb0, .45, 9);
  m.caixa(0, 0, 110, 110, -.2, .2, tem('terra') ? 'terra' : 'areia', { solido: false });
  for (const s of [-1, 1]) for (const y of [.35, .85]) { m.caixa(0, s * 27.2, 54.6, .12, y, .2, 'madeira', { solido: false, cor: 0x8a7c6c }); m.caixa(s * 27.2, 0, .12, 54.6, y, .2, 'madeira', { solido: false, cor: 0x8a7c6c }); } for (let i = -27; i <= 27; i += 3) for (const s of [-1, 1]) { m.caixa(i, s * 27.2, .18, .18, 0, 1.3, 'madeira', { solido: false }); m.caixa(s * 27.2, i, .18, .18, 0, 1.3, 'madeira', { solido: false }); } for (const s of [-1, 1]) { m.mundo.bloco(0, s * 27.3, 55, .3, 0, 1.25); m.mundo.bloco(s * 27.3, 0, .3, 55, 0, 1.25); }
  // cabanas
  const cabana = (x, z, w, d, vx0, vx1, vz0, vz1) => { m.caixa(x, z, w, d, 0, .04, 'madeira', { solido: false, cor: 0xb0a090 }); m.parede('x', z - d / 2, x - w / 2, x + w / 2, 2.7, T, vx0, .28); m.parede('x', z + d / 2, x - w / 2, x + w / 2, 2.7, T, vx1, .28); m.parede('z', x - w / 2, z - d / 2, z + d / 2, 2.7, T, vz0, .28); m.parede('z', x + w / 2, z - d / 2, z + d / 2, 2.7, T, vz1, .28); m.caixa(x, z, w + .3, d + .3, 2.7, .12, 'madeira', { cor: 0x7a6a5c }); telhado(m, x, z, w, d, 2.82, 1.7); };
  cabana(-14, -12, 9, 7, [janelaCom(-16), janelaCom(-12)], [[-14, 1.9, 0, 2.3], janelaCom(-17, 1.2)], [janelaCom(-12)], [[-13.4, 1.7, 0, 2.3]]); cabana(15, 12, 8, 7, [[15, 1.9, 0, 2.3], janelaCom(18, 1.2)], [janelaCom(13.5), janelaCom(17)], [[13, 1.7, 0, 2.3]], [janelaCom(12)]);
  if (F3) { MV.cama(m, -17.1, -14.6, 0); MV.cama(m, -17.1, -9.6, 0, 2); MV.mesa(m, -12.6, -13.6, 2); MV.cama(m, 17.6, 14.6, PI); MV.armario(m, 12.6, 15.05, 1.5, 2, .5, PI, 'arm'); m.mundo.bloco(12.6, 15.05, 1.5, .5, 0, 2); MV.luminaria(m, -14, 2.7, -12, 1.6); MV.luminaria(m, 15, 2.7, 12, 1.6); } m.caixa(-10.4, -9.4, .9, .9, 0, .9, 'caixote'); m.caixa(17.9, 9.5, 1.1, 1.1, 0, 1.1, 'caixote');
  // torre de vigia
  for (const s of [-1, 1]) for (const q of [-1, 1]) m.caixa(14 + s * 1.6, -14 + q * 1.6, .25, .25, 0, 5, 'madeira', { cor: 0x9a8a78 }); m.caixa(14, -14, 3.7, 3.7, 2.7, .15, 'madeira', { cor: 0x9a8a78 }); m.caixa(14, -14, 4, 4, 5, .15, 'madeira', { cor: 0x7a6a5c }); for (const [x, z, w, d] of [[14, -15.75, 3.4, .1], [15.75, -14, .1, 3.4], [14, -12.25, 3.4, .1]]) m.caixa(x, z, w, d, 3.35, .25, 'madeira', { cor: 0x9a8a78 }); m.caixa(11.1, -17, 1.6, 1.7, 0, .95, 'caixote'); m.caixa(11.1, -15.3, 1.6, 1.7, 0, 1.9, 'caixote'); m.caixa(14, -14, .5, .5, 4.75, .12, 'liso', { cor: 0xffe8b0, brilha: 1, solido: false });
  // cemitério
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const x = -18.5 + j * 3, z = 11 + i * 3.2, c = (i + j) % 3; if (c) { m.caixa(x, z, .85, .22, 0, .95 + c * .1, 'concreto', { cor: 0xa8b0a8 }); m.caixa(x, z + .9, .9, 1.5, 0, .1, 'terra', { solido: false, cor: 0x8a7a6c }); } else { m.caixa(x, z, .16, .16, 0, 1.5, 'madeira'); m.caixa(x, z, .8, .14, .95, .16, 'madeira', { solido: false }); } }
  // fogueira, troncos caídos e proteção
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; m.caixa(Math.cos(a) * .85, Math.sin(a) * .85, .34, .34, 0, .24, 'concreto', { cor: 0x8a8a88, solido: false }); } m.mundo.bloco(0, 0, 1.5, 1.5, 0, .3); for (const r of [.3, 1.35, 2.4]) { const g = new THREE.CylinderGeometry(.08, .1, 1.1, 7).rotateZ(1.25).rotateY(r); m.peca(g, 0, .2, 0, 0, { tex: 'madeira', cor: 0x4a3a30 }); }
  const tora = (x, z, L, r, eixo) => { const g = new THREE.CylinderGeometry(r, r * 1.08, L, 12, 3).rotateZ(QP), u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const q = u.getX(i), v = u.getY(i); u.setXY(i, v * L / 3, q * 1.1); } m.peca(g, x, r * .92, z, eixo ? QP : 0, { tex: T, cor: 0xa09080 }); m.mundo.bloco(x, z, eixo ? r * 1.7 : L, eixo ? L : r * 1.7, 0, r * 1.75, false); };
  tora(0, 3, 3, .28, 0); tora(0, -3, 3, .28, 0); tora(-3.1, 0, 2.6, .28, 1); tora(8, 3.4, 5, .55, 1); tora(-7, -3, 5, .55, 1); tora(3, 12, 5.5, .6, 0); tora(-4, -20, 5, .55, 0); tora(21.5, -3, 5, .6, 1); tora(-22, 2, 5, .55, 1);
  for (const [x, z] of [[4, -13], [5.3, -13], [22.5, 21], [-23.5, -22], [-3, 20.5], [23.5, -22.5]]) m.caixa(x, z, 1.25, 1.25, 0, 1.25, 'caixote');
  const pedras = [[6, 8, 1.2], [-8, 6, 1.3], [-5, 14, 1], [20, 3, 1.3], [-20, -4, 1.4], [3, -18, 1.3], [24, 24, 1.6], [-24, 23, 1.6], [22, -18, 1.2], [8, 21, 1.2]]; for (const [x, z, r] of pedras) m.mundo.bloco(x, z, r * 1.6, r * 1.6, 0, r * 1.1, false);
  placa(m, 'trilha', -3.6, 1.75, 24.55, 3, PI); placa(m, 'trilha', -3.6, 1.75, 24.66, 3, 0); for (const s of [-1, 1]) m.caixa(-3.6 + s * 1.3, 24.6, .14, .08, 0, 2, 'madeira'); m.caixa(-3.6, 24.6, 3, .06, 1.53, .44, 'madeira', { solido: false });
  m.pisca([...fg, 'fogo'], [-14, 2.3, -12, 'fogo'], [15, 2.3, 12, 'fogo']); m.monta();
  for (const [x, z, r] of pedras) { const l = m.amostra(x, 2, z), o = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), new THREE.MeshLambertMaterial({ map: textura('concreto'), color: l.multiplyScalar(.62).multiply(new THREE.Color(.9, .95, .88)), flatShading: true })); o.material.userData.escuro = 1; o.position.set(x, r * .35, z); o.scale.y = .8; o.rotation.set(x, z, r); m.cena.add(o); }
  m.auto('jipe', 9.5, -5.5, 1); m.auto('van', -9, 21.5, 1);
  arvores(m, [[-6, -8, 11], [6, -9, 12], [-3, 8, 10], [10, 7, 12], [-10, 2, 12.5], [-23, -9, 12], [-8.5, -19, 11], [0, -11.5, 12], [8, -21, 12.5], [19, -8, 11], [23.5, 5, 13], [6, 16, 12], [21, 18.5, 11.5], [12, 23.5, 12.5], [-1, 17, 11], [-23.5, 8.5, 12.5], [-7, 11, 11.5], [-17, 4.5, 11], [-21, 20.5, 12], [18, -21, 12], [4, 4.5, 9.5], [-17, -20, 12], [24, -13, 12.5], [13, 1.5, 11], [-12.5, -4, 11.5], [-24, -16, 12]]); m.mata(); m.ceuFoto('ceu_posto', .4);
  // fogo e vaga-lumes
  const c = document.createElement('canvas'); c.width = c.height = 64; { const g = c.getContext('2d'), q = g.createRadialGradient(32, 42, 2, 32, 36, 30); q.addColorStop(0, '#fff6c0'); q.addColorStop(.3, '#ffb03a'); q.addColorStop(.65, '#e0480a88'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } const tf = new THREE.CanvasTexture(c), ch = []; for (let i = 0; i < 9; i++) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: tf, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.cena.add(o); ch.push(o); }
  m.anima.push((dt, t) => ch.forEach((o, i) => { const k = (t * 1.25 + i / 9) % 1; o.position.set(Math.sin(i * 2.4 + t) * .22 * (1 - k), .2 + k * 1.35, Math.cos(i * 1.7 + t * 1.3) * .22 * (1 - k)); o.scale.set((1 - k) * .95 + .1, (1 - k) * 1.35 + .15, 1); o.material.opacity = Math.min(1, (1 - k) * 1.3); }));
  const N = 46, pv = new Float32Array(N * 3), gv = new THREE.BufferGeometry(); gv.setAttribute('position', new THREE.BufferAttribute(pv, 3)); const vg = new THREE.Points(gv, new THREE.PointsMaterial({ map: luzinha(), color: 0xc8ff70, size: .15, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); vg.frustumCulled = false; m.cena.add(vg); m.anima.push((dt, t) => { for (let i = 0; i < N; i++) { const a = i * 2.399, r = 5 + i * 13 % 21; pv[i * 3] = Math.cos(a) * r + Math.sin(t * .4 + i) * 1.4; pv[i * 3 + 1] = 1 + Math.sin(t * .7 + i * 1.7) * .6; pv[i * 3 + 2] = Math.sin(a) * r + Math.cos(t * .33 + i * 2) * 1.4; } gv.attributes.position.needsUpdate = true; vg.material.opacity = .6 + .35 * Math.sin(t * 2.1); });
  m.nascer = [[-24, -24], [25, -25], [25, 10], [-25, 14], [0, 22.5], [2, -24], [-14, -10.5], [15, 10.5], [-24, -1], [23, -6], [-6, 16.2], [7, -16]];
  m.itens = [['fuzil', 14, 2.85, -14], ['escopeta', -14, 0, -11], ['escopeta', 14, 0, 12.6], ['vida', 2.6, 0, 1.2], ['vida', -21.5, 0, 15.5], ['vida', 21, 0, -14.5], ['vida', -18, 0, -6.4], ['fuzil', -14, 0, 19.8]];
  m.camera = t => [V(Math.sin(t * .07) * 11, 3.2, Math.cos(t * .07) * 11), V(0, 1.6, 0)]; return m;
}

/* ---------- metrô ---------- */
// túnel da via sul, dos dois lados: dá para ver o farol vindo lá do fundo
function tunel(m, s) {
  const F = { solido: false }, c = z => m.caixa(s * 50, 9.02 + z * 2.35, 41.6, .3, 0, 3.9, 'concreto', { ...F, cor: 0x7c8084 }); c(-1); c(1); m.caixa(s * 50, 9.02, 41.6, 5, 3.9, .3, 'concreto', { ...F, cor: 0x6c7074 }); m.caixa(s * 50, 9.02, 41.6, 4.6, -.2, .2, 'concreto', { ...F, cor: 0x4c5054 });
  for (const d of [8.3, 9.75]) m.caixa(s * 50, d, 41.6, .09, .012, .1, 'metal', F); for (let x = 30; x < 58; x += 1) m.caixa(s * x, 9.02, .22, 2.3, .012, .03, 'madeira', { ...F, cor: 0x4a4038 });
  for (const x of [35, 47]) { m.luz(s * x, 3.1, 10.9, 0xff5030, .8, 8); m.caixa(s * x, 11.12, .4, .1, 3, .14, 'liso', { ...F, cor: 0xff5a38, brilha: 1 }); } for (const z of [-1, 1]) m.caixa(s * 28.8, 9.02 + z * 2.3, .5, .3, 0, 4.1, 'concreto', { ...F, cor: 0xa0a6aa }); m.caixa(s * 28.8, 9.02, .5, 4.9, 3.88, .28, 'concreto', { ...F, cor: 0xa0a6aa });
}
export function metro() {
  const m = new Mapa('metro', 29, 13, 0x20252a); m.poeira = 560; m.ceu = 0x05070a; m.nevoa = [16, 60]; m.som = 'zumbido'; const H = 5, W = tem('azulejo') ? 'azulejo' : 'parede', F3 = MV.temMoveis(REC), L3 = LJ.temLoja(REC);
  for (const x of [-20, -7, 7, 20]) { m.luz(x, 4.4, 0, 0xe8f6ff, 1, 11); m.luz(x + 3, 4.2, -5.4, 0xd0e8ff, .5, 9); m.luz(x - 3, 4.2, 5.4, 0xd0e8ff, .5, 9); } for (const x of [-20, -13, -6, 1]) m.luz(x, 2.3, -9, 0xfff0c8, .62, 6.5); for (const x of [-20, -7, 7, 20]) { m.luz(x, 3.45, 12.2, 0xffb060, .85, 8); m.caixa(x, 12.8, .7, .12, 3.5, .16, 'liso', { cor: 0xffc070, brilha: 1, solido: false }); } m.luz(17, 3, -9.5, 0xff4a30, 1, 11); m.luz(-17, 3, 9.5, 0xff4a30, 1, 11);
  m.caixa(0, 0, 58, 26, -.2, .2, 'piso', { solido: false, cor: 0xa8b0b4 }); m.caixa(0, 0, 58.6, 26.6, H, .25, 'concreto', { cor: 0x9aa2a8 });
  for (const s of [-1, 1]) {
    m.parede('x', s * 13, -29, 29, H, W); m.parede('z', s * 29, -13, 13, H, W, [[9.02, 4.4, 0, 3.9]]); m.caixa(0, s * 9.7, 58, 6.6, 0, .012, 'concreto', { solido: false, cor: 0x5c6064 }); for (const d of [8.3, 9.75]) m.caixa(0, s * d, 58, .09, .012, .1, 'metal', { solido: false }); for (let x = -28; x <= 28; x += 1) m.caixa(x, s * 9.02, .22, 2.3, .012, .03, 'madeira', { solido: false, cor: 0x4a4038 });
    m.caixa(0, s * 6.15, 58, .3, 0, .016, 'liso', { solido: false, cor: 0xd8a820 }); if (s > 0) m.caixa(28.7, -9.2, .3, 4.4, 0, 3.9, 'liso', { cor: 0x030405 }); // boca do túnel da linha parada
    tunel(m, s);
    if (F3) { if (s > 0) MV.faixa(m, 'hz', 28.53, 4.02, -9.2, 4.4, .18, -QP); MV.faixa(m, 'hz', s * 28.53, 4.02, 9.02, 4.4, .18, -s * QP); }
    // escadas até o portão fechado
    for (let i = 0; i < 8; i++) m.caixa(s * (22.4 + i * .6), 0, .6, 5, 0, (i + 1) * .28, 'concreto', { cor: 0xb0b8bc }); m.caixa(s * 27.9, 0, 1.95, 5, 0, 2.24, 'concreto', { cor: 0xb0b8bc }); m.caixa(s * 28.75, 0, .12, 5, 2.24, 2.5, 'grade'); for (const q of [-1, 1]) m.caixa(s * 25.6, q * 2.62, 6.4, .14, 0, 3.1, W);
    for (let z = -4.6; z <= 4.7; z += 1.533) { m.caixa(s * 18, z, 1.1, .28, 0, 1, 'metal', { cor: 0xc8d2d8 }); m.caixa(s * 18, z, .5, .06, 1, .03, 'liso', { cor: 0x40ff70, brilha: 1, solido: false }); }
  }
  for (let x = -24; x <= 24; x += 8) for (const s of [-1, 1]) { m.caixa(x, s * 4.4, .8, .8, 0, H, W); m.caixa(x, s * 4.4, .96, .96, 0, .3, 'concreto'); m.caixa(x, s * 4.4, 1, 1, H - .3, .3, 'concreto', { solido: false }); if (F3) for (const [dx, dz, r] of [[0, .41, 0], [0, -.41, PI], [.41, 0, QP], [-.41, 0, -QP]]) MV.faixa(m, 'hz', x + dx, .42, s * 4.4 + dz, .8, .2, r); }
  // trens parados: dá para atravessar por dentro
  const trem = (x0, x1, zc, s) => { // s = lado da plataforma
    const C = { cor: 0xc4ccd2 }, a = zc - 1.6, b = zc + 1.6, meio = (x0 + x1) / 2, porta = [], jan = [], cheio = []; for (let x = x0 + 2.4; x < x1 - 1; x += 4.6) { porta.push([x, 1.7, 0, 2.15]); if (x + 2.3 < x1 - 1) jan.push([x + 2.3, 1.9, 1.05, 1.95]); } for (let x = x0 + 2.4; x < x1 - 1; x += 2.3) cheio.push([x, 1.5, 1.05, 1.95]);
    m.caixa(meio, zc, x1 - x0, 3.2, 0, .05, 'chao', { solido: false }); m.parede('x', s > 0 ? b : a, x0, x1, 2.6, 'grade', [...porta, ...jan], .12, C); m.parede('x', s > 0 ? a : b, x0, x1, 2.6, 'grade', cheio, .12, C); for (const x of [x0, x1]) m.parede('z', x, a, b, 2.6, 'grade', [[zc, 1.3, 0, 2.1]], .12, C); m.caixa(meio, zc, x1 - x0 + .15, 3.35, 2.6, .3, 'metal', C); m.parede('z', meio, a, b, 2.6, 'grade', [[zc, 1.5, 0, 2.2]], .12, C);
    for (const [x, w] of (() => { const r = []; let p = x0; for (const q of porta) { r.push([(p + q[0] - .85) / 2, q[0] - .85 - p]); p = q[0] + .85; } r.push([(p + x1) / 2, x1 - p]); return r; })()) if (w > .1) { m.caixa(x, zc + s * 1.67, w, .02, .55, .22, 'liso', { cor: 0xb02c22, solido: false }); m.caixa(x, zc + s * 1.67, w, .02, .4, .07, 'liso', { cor: 0xe8e4da, solido: false }); }
    for (let x = x0 + 1.5; x < x1 - 2; x += 4.6) { m.caixa(x + .9, zc - s * 1.27, 2.6, .5, .36, .1, 'liso', { cor: 0x2c5a8c }); m.caixa(x + .9, zc - s * 1.5, 2.6, .06, .46, .5, 'liso', { cor: 0x2c5a8c, solido: false }); m.caixa(x + .9, zc - s * 1.27, 2.4, .4, 0, .36, 'metal', { solido: false }); m.caixa(x + 2.6, zc, .05, .05, 0, 2.6, 'liso', { cor: 0xd8c040, solido: false }); }
    for (let x = x0 + 3; x < x1; x += 5.5) m.caixa(x, zc, 1.8, .16, 2.55, .05, 'liso', { cor: 0xfff4d8, brilha: 1, solido: false }); placa(m, 'trem', (x0 + x1) / 2 + 3, 2.38, zc + s * 1.685, 2.6, s > 0 ? 0 : PI, 1);
  };
  trem(-26, 4, -9, 1); // a via sul fica livre: por ela passa o trem do trem.js
  // banca no meio da plataforma
  if (L3) { LJ.gondola(m, -3.2, 0, 0); m.mundo.bloco(-3.2, 0, 2.8, .9, 0, 1.5); LJ.balcao(m, 2.6, 0, 0); LJ.caixa(m, 3.3, 1.1, 0, PI); m.mundo.bloco(2.6, 0, 3, .9, 0, 1.1); LJ.geladeira(m, -11.5, -.42, PI); LJ.geladeira(m, -11.5, .42, 0); m.mundo.bloco(-11.5, 0, 1.6, 1.7, 0, 2); }
  for (const x of [-15, 9.5, 14.5]) for (const s of [-1, 1]) { m.caixa(x, s * .3, 2.6, .5, .38, .08, 'madeira'); m.caixa(x, 0, 2.6, .06, .5, .5, 'madeira', { solido: false }); for (const d of [-1.1, 1.1]) m.caixa(x + d, s * .3, .08, .44, 0, .38, 'metal', { solido: false }); if (s > 0) m.mundo.bloco(x, 0, 2.6, .7, 0, .95, false); }
  for (const [x, z, y] of [[8, -10, 0], [9.3, -10, 0], [8.6, -10, 1.25], [22, -11.5, 0], [-8, 12.2, 0], [-9.3, 12.2, 0], [-22, 12.2, 0], [13.5, -7.6, 0], [3.5, 12.2, 0]]) m.caixa(x, z, 1.25, 1.25, y, 1.25, 'caixote'); if (F3) { for (const [x, r] of [[-26.2, 0], [26.2, PI]]) { MV.armario(m, x, r ? 12.55 : -12.55, 1.5, 2, .5, r, 'arm'); m.mundo.bloco(x, r ? 12.55 : -12.55, 1.5, .5, 0, 2); } }
  if (F3) for (const x of [-20, -7, 7, 20]) { MV.luminaria(m, x, H - .1, 0, 2.6); MV.luminaria(m, x + 3, H - .1, -5.6, 2.2); MV.luminaria(m, x - 3, H - .1, 5.6, 2.2); }
  for (const x of [-13, 13]) for (const r of [0, PI]) placa(m, 'estacao', x, 3.75, r ? -.035 : .035, 5.2, r, 1); for (const x of [-13, 13]) for (const d of [-2, 2]) m.caixa(x + d, 0, .06, .05, 4.1, .9, 'metal', { solido: false }); for (const x of [-10, 10]) for (const s of [-1, 1]) placa(m, 'estacao', x + s * 6, 2.9, s * 12.83, 6, s > 0 ? PI : 0); for (const [x, s] of [[13, -1], [-13, 1]]) placa(m, 'linha', x, 2.2, s * 12.83, 2.2, s > 0 ? PI : 0);
  m.pisca([-7, 4.4, 0, 'falha'], [20, 4.4, 0, 'falha'], [-20, 2.3, -9, 'falha']); m.monta(); sangue(m, [[-10, -4.8, 1.6], [6, 2.4, 1.4], [-14, -9, 1.5], [12, 9, 2.1], [-3, 9.2, 1.9], [17, -9, 1.8], [-18, 5.6, 1.3], [20, 1.6, 1.4], [0, -5.6, 1.2]]);
  m.nascer = [[-26, -5.5], [26, 5.5], [-26, 6], [26, -6], [-22, -9], [22, 11.7], [18, -11], [-18, 11.7], [0, 5.4], [0, -5.4], [-15, -2.6], [15, 2.6], [27, -10.5], [-27, 10.5]];
  m.itens = [['fuzil', 0, 0, -9], ['escopeta', 0, 0, 9], ['vida', -11.5, 0, 3], ['vida', 11.8, 0, -3], ['escopeta', 27.8, 2.24, 0], ['vida', -27.8, 2.24, 0], ['vida', 16, 0, -11], ['vida', -16, 0, 11.6]];
  m.camera = t => [V(Math.sin(t * .06) * 16, 2.8, 2.6 + Math.sin(t * .11)), V(Math.sin(t * .06 + .5) * 24, 1.8, -1)]; return m;
}
