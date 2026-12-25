// Móveis e máquinas da nave: peças 3D de verdade cobertas com recortes das fotos (assets/texturas/moveis.jpg).
import { V } from './config.js';
const F = {"rea":[6,6,384,900],"rea_luz":[402,6,384,900],"tvid":[798,6,256,640],"arm":[1066,6,420,512],"armL":[1498,6,96,512],"gab":[1606,6,256,512],"gabL":[1874,6,96,512],"colch":[6,918,256,512],"aco":[274,918,128,256],"tbas":[414,918,384,230],"mesaR":[810,918,224,224],"tcap":[1046,918,384,190],"mesa":[1442,918,512,190],"tubo":[1966,918,24,160],"tubV":[2002,918,24,160],"verde":[6,1442,128,160],"pain":[146,1442,512,128],"trav":[670,1442,128,96],"banco":[810,1442,512,72],"fx":[6,1614,1024,62],"hz":[6,1688,1024,56],"colL":[1042,1688,512,48],"caixaL":[6,1756,512,40],"tub":[530,1756,64,32]}; // recortes na folha 2048 x 2048: [x, y, largura, altura]
const P = {"rea":[[112.0,0.0,0.0],[112.0,78.0,0.0846],[121.0,78.0,0.0944],[148.0,103.0,0.1508],[166.0,124.0,0.1931],[172.0,127.0,0.2028],[238.0,129.0,0.2766],[246.0,121.0,0.2939],[293.0,121.0,0.3449],[303.0,132.0,0.3677],[690.0,132.0,0.7874],[698.0,120.0,0.8091],[748.0,120.0,0.8633],[758.0,131.0,0.8861],[835.0,127.0,0.974],[850.0,118.0,1.0]],"tcap":[[160.0,10.0,0.0],[162.0,34.0,0.132],[166.0,76.0,0.3655],[192.0,77.0,0.5025],[194.0,101.0,0.6345],[228.0,101.0,0.8071],[230.0,88.0,0.8832],[249.0,84.0,1.0]],"tvid":[[249.0,83.0,0.0],[728.0,83.0,1.0]],"tbas":[[720.0,83.0,0.0],[724.0,100.0,0.1045],[758.0,101.0,0.2786],[762.0,98.0,0.3134],[852.0,98.0,0.7612],[858.0,113.0,0.8657],[884.0,114.0,1.0]]}; // perfis medidos nas fotos: [altura em px, raio em px, posição no recorte]
const PI = Math.PI, B = THREE.BoxGeometry;
// leva o uv 0..1 da peça para dentro do recorte n
const veste = (g, n, i0 = 0, i1 = g.attributes.position.count, gira) => { const [x, y, w, h] = F[n], u = g.attributes.uv; for (let i = i0; i < i1; i++) { let a = u.getX(i), b = u.getY(i); if (gira) [a, b] = [b, a]; u.setXY(i, (x + a * w) / 2048, 1 - (y + (1 - b) * h) / 2048); } return g; };
// caixa com um recorte por face: lados x, topo e fundo, frente e costas (z)
function bloco(w, h, d, lx, ty, fz, gira) { const s = v => Math.max(1, Math.ceil(v / .7)), a = s(w), b = s(h), c = s(d), g = new B(w, h, d, a, b, c), n = [(c + 1) * (b + 1), (c + 1) * (b + 1), (a + 1) * (c + 1), (a + 1) * (c + 1), (a + 1) * (b + 1), (a + 1) * (b + 1)]; let i = 0; n.forEach((q, k) => { veste(g, k < 2 ? lx : k < 4 ? ty : fz, i, i + q, gira && k > 1 && k < 4); i += q; }); return g; }
// cano que passa pelos pontos, com as curvas arredondadas
export function cano(pts, r, n = 'tubo', lados = 6, curva = .12) {
  const c = new THREE.CurvePath(), p = pts.map(q => V(...q)); let a = p[0];
  for (let i = 1; i < p.length; i++) { if (i === p.length - 1) { c.add(new THREE.LineCurve3(a, p[i])); break; } const e = p[i].clone().sub(p[i - 1]), s = p[i + 1].clone().sub(p[i]), k = Math.min(curva, e.length() * .49, s.length() * .49), b = p[i].clone().addScaledVector(e.normalize(), -k), d = p[i].clone().addScaledVector(s.normalize(), k); c.add(new THREE.LineCurve3(a, b)); c.add(new THREE.QuadraticBezierCurve3(b, p[i], d)); a = d; }
  const pt = [], up = V(0, 0, 0); for (const q of c.curves) { const m = q.isLineCurve3 ? 1 : 4; for (let i = pt.length ? 1 : 0; i <= m; i++) pt.push(q.getPoint(i / m)); }
  const pos = [], uv = [], nor = [], ix = []; let N = null; pt.forEach((q, i) => { const t = pt[Math.min(i + 1, pt.length - 1)].clone().sub(pt[Math.max(i - 1, 0)]).normalize(); if (!N) { up.set(Math.abs(t.y) > .9 ? 1 : 0, Math.abs(t.y) > .9 ? 0 : 1, 0); N = up.clone().cross(t).normalize(); } else N.addScaledVector(t, -N.dot(t)).normalize(); const M = t.clone().cross(N); for (let j = 0; j <= lados; j++) { const w = j / lados * 2 * PI, o = N.clone().multiplyScalar(Math.cos(w)).addScaledVector(M, Math.sin(w)); nor.push(o.x, o.y, o.z); pos.push(q.x + o.x * r, q.y + o.y * r, q.z + o.z * r); uv.push(1 - Math.abs(j / lados * 2 - 1), i % 2); } });
  for (let i = 0; i < pt.length - 1; i++) for (let j = 0; j < lados; j++) { const v = i * (lados + 1) + j; ix.push(v, v + 1, v + lados + 1, v + 1, v + lados + 2, v + lados + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return veste(g, n);
}
// peça redonda girada em torno do eixo y; a foto cobre a frente (+z) e se repete espelhada atrás (-z)
function torno(n, y0, esc, inc = 0, lados = 28, rec = n) {
  const p = [], q = P[n]; q.forEach((a, i) => { if (i) { const b = q[i - 1], m = Math.ceil(Math.abs(a[0] - b[0]) * esc / .5); for (let k = 1; k < m; k++) p.push([0, 1, 2].map(j => b[j] + (a[j] - b[j]) * k / m)); } p.push(a); });
  const pos = [], uv = [], ix = [], L = lados; p.forEach(([y, r, v]) => { for (let j = 0; j <= L; j++) { const w = j / L * 2 * PI; pos.push(-Math.cos(w) * (r * esc + inc), (y0 - y) * esc, Math.sin(w) * (r * esc + inc)); const f = w <= PI ? w : 2 * PI - w; uv.push((1 - Math.cos(f)) / 2, 1 - v); } });
  for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < L; j++) { const v = i * (L + 1) + j; ix.push(v, v + L + 1, v + 1, v + 1, v + L + 1, v + L + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return veste(g, rec);
}
const faixaV = (n, comp, alt, u1) => { const g = new THREE.PlaneGeometry(comp, alt, Math.max(1, Math.ceil(comp / 1.4)), 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * u1); return veste(g, n); };

export const temMoveis = R => !!(R.tex && R.tex.moveis);
// faixa comprida na parede (glow ou zebrada), repetindo a foto. ry = para onde olha
export function faixa(m, n, x, y, z, comp, alt, ry, op) { const t = alt * F[n][2] / F[n][3], c = Math.cos(ry), s = -Math.sin(ry); for (let a = 0; a < comp - .01; a += t) { const l = Math.min(t, comp - a), o = a + l / 2 - comp / 2; m.peca(faixaV(n, l, alt, l / t), x + o * c, y, z + o * s, ry, op); } }

// mesa de refeitório com dois bancos (comprimento em x)
export function mesa(m, x, z, L = 2.4) {
  const p = g => m.peca(g, x, 0, z, 0, { cor: 0xb8bcbc }), at = (g, a, b, c) => p(g.translate(a, b, c));
  at(bloco(L, .05, .8, 'tubo', 'mesa', 'caixaL'), 0, .77, 0); for (const s of [-1, 1]) { at(bloco(L, .045, .3, 'tubo', 'banco', 'caixaL'), 0, .445, s * .72); for (const a of [-1, 0, 1]) p(cano([[a * L * .4, .745, s * .24], [a * L * .4, .035, s * .24], [a * L * .4, .035, s * .72], [a * L * .4, .42, s * .72]], .03)); }
  p(cano([[-L * .4, .42, 0], [L * .4, .42, 0]], .02)); for (const a of [-1, 0, 1]) at(bloco(.03, .06, .46, 'aco', 'aco', 'aco'), a * L * .4, .42, 0);
  m.mundo.bloco(x, z, L, .8, .72, .08); m.mundo.bloco(x, z, L * .86, .5, 0, .72); for (const s of [-1, 1]) m.mundo.bloco(x, z + s * .72, L, .3, 0, .47);
}
export function mesaRedonda(m, x, z) {
  const disco = (r, h, a, b, c) => { const g = new THREE.CylinderGeometry(r, r, h, 24, 1), n = 25 * 2; veste(g, 'caixaL', 0, n); veste(g, 'mesaR', n); m.peca(g.translate(a, b, c), x, 0, z, 0, { cor: 0xb8bcbc }); }; disco(.58, .045, 0, .77, 0);
  for (let i = 0; i < 4; i++) { const w = i * PI / 2 + PI / 4, c = Math.cos(w), s = Math.sin(w); disco(.18, .04, c * .85, .46, s * .85); m.peca(cano([[c * .09, .745, s * .09], [c * .09, .035, s * .09], [c * .85, .035, s * .85], [c * .85, .44, s * .85]], .03), x, 0, z, 0, { cor: 0xb8bcbc }); m.mundo.bloco(x + c * .85, z + s * .85, .32, .32, 0, .48); }
  m.mundo.bloco(x, z, .9, .9, .72, .08); m.mundo.bloco(x, z, .3, .3, 0, .72);
}
// colchão com lençol, manta e travesseiro; cabeceira em -x
function colchao(p, L, W, y) {
  const g = bloco(W, .14, L, 'colL', 'colch', 'verde'), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const s = 1 - .05 * (a.getY(i) > 0); a.setX(i, a.getX(i) * s); } p(g.rotateY(-PI / 2).scale(-1, 1, 1).translate(0, y + .07, 0), 1);
  const t = new THREE.SphereGeometry(1, 16, 10), q = t.attributes.position, u = t.attributes.uv; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), f = (Math.abs(X) ** .55) * Math.sign(X), h = (Math.abs(Z) ** .55) * Math.sign(Z); q.setXYZ(i, f * .17, Y * .075 + .02, h * W * .36); u.setXY(i, .5 + h * .48, .5 + f * .48); } t.computeVertexNormals(); p(veste(t, 'trav').translate(-L / 2 + .24, y + .17, 0));
}
export function cama(m, x, z, ry = 0, andar = 1) {
  const L = andar > 1 ? 2.2 : 2.1, W = 1, p = (g, vira) => { if (vira) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } } m.peca(g, x, 0, z, ry, { ganho: 1.55 }); }, T = 'tubV', H = andar > 1 ? 2.05 : .95, nivel = andar > 1 ? [.36, 1.42] : [.38];
  for (const s of [-1, 1]) { const X = s * (L / 2 + .03), alto = andar > 1 || s < 0 ? H : .78; p(cano([[X, 0, -W / 2], [X, alto, -W / 2], [X, alto, W / 2], [X, 0, W / 2]], .028, T, 6, .16)); }
  for (const y of nivel) {
    for (const s of [-1, 1]) { p(bloco(L, .07, .03, 'verde', 'verde', 'verde').translate(0, y, s * W / 2)); p(bloco(.03, .07, W, 'verde', 'verde', 'verde').translate(s * (L / 2 + .03), y, 0)); if (andar > 1) { const X = s * (L / 2 + .03); p(cano([[X, y + .36, -W / 2], [X, y + .36, W / 2]], .014, T, 5)); for (const k of [-.25, 0, .25]) p(cano([[X, y, k], [X, y + (y > 1 ? .62 : .36), k]], .01, T, 4)); } }
    p(bloco(L, .02, W, 'verde', 'verde', 'verde').translate(0, y, 0)); colchao(p, L - .04, W - .05, y + .02);
  }
  if (andar > 1) { for (const s of [-1, 1]) { p(cano([[-.35, 1.42, s * W / 2], [-.35, 1.8, s * W / 2], [.6, 1.8, s * W / 2], [.6, 1.42, s * W / 2]], .015, T, 5, .1)); p(cano([[-.35, 1.66, s * W / 2], [.6, 1.66, s * W / 2]], .012, T, 5)); } for (const a of [.6, .95]) p(cano([[a, .36, W / 2 + .02], [a, 1.46, W / 2 + .02]], .017, T, 5)); for (let y = .6; y < 1.4; y += .26) p(cano([[.6, y, W / 2 + .02], [.95, y, W / 2 + .02]], .013, T, 5)); }
  const v = Math.abs(Math.sin(ry)) > .5, b = (y, h) => m.mundo.bloco(x, z, v ? W + .06 : L + .1, v ? L + .1 : W + .06, y, h); b(0, .56); if (andar > 1) b(1.38, .22);
}
// armário: tipo 'arm' (três portas verdes) ou 'gab' (duas portas cinza). A frente olha para +z antes do giro
export function armario(m, x, z, w, h, d, ry, tipo) { const pe = .14, g = bloco(w, h - pe, d, tipo + 'L', tipo === 'arm' ? 'verde' : 'aco', tipo).translate(0, pe + (h - pe) / 2, 0); m.peca(g, x, 0, z, ry, { ganho: 1.45 }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.peca(bloco(.07, pe, .07, tipo + 'L', tipo + 'L', tipo + 'L').translate(a * (w / 2 - .05), pe / 2, b * (d / 2 - .05)), x, 0, z, ry, { ganho: 1.45 }); }

// tubo de vidro com líquido verde; h = altura total. Devolve o raio do vidro
export function tubo(m, x, z, y, h, ry, canos = true) {
  const e = h / 760, y0 = 884, p = (g, op) => m.peca(g, x, y, z, ry, op); p(torno('tcap', y0, e), { neutro: .5, ganho: 1.35 }); p(torno('tvid', y0, e), { brilha: 1 }); p(torno('tbas', y0, e), { neutro: .5, ganho: 1.35 });
  if (canos) { const k = v => v * e; p(cano([[0, k(720), 0], [0, k(790), 0]], k(26), 'tubo', 8)); for (const s of [-1, 1]) p(cano([[s * k(80), k(214), 0], [s * k(132), k(214), 0], [s * k(132), k(52), 0], [s * k(90), k(52), 0]], k(11), 'tubo', 7, k(30))); p(cano([[k(60), k(700), k(10)], [k(120), k(740), k(10)], [k(128), k(600), k(8)], [k(82), k(570), 0]], k(4), 'tubV', 5, k(40))); for (let i = 0; i < 6; i++) { const w = i * PI / 3 + PI / 6, g = bloco(k(24), k(74), k(44), 'aco', 'aco', 'aco'), a = g.attributes.position; for (let j = 0; j < a.count; j++) if (a.getY(j) > 0 && a.getZ(j) > 0) a.setZ(j, a.getZ(j) * -.6); g.computeVertexNormals(); p(g.translate(0, k(37), k(112)).rotateY(w), { cor: 0x8a8a8a }); } }
  (m.bolhas = m.bolhas || []).push([x, y + (y0 - 712) * e, z, 84.5 * e, (712 - 330) * e]); return 83 * e;
}
// bolhas subindo em todos os tubos (uma malha só)
export function bolhas(m) {
  if (!m.bolhas) return; const c = document.createElement('canvas'); c.width = 256; c.height = 512; const q = c.getContext('2d'); for (let i = 0; i < 70; i++) { const x = Math.random() * 256, y = Math.random() * 512, r = 1 + Math.random() ** 3 * 8; for (const d of [-512, 0, 512]) { q.strokeStyle = 'rgba(200,255,190,.75)'; q.lineWidth = 1.2; q.beginPath(); q.arc(x, y + d, r, 0, 7); q.stroke(); q.fillStyle = 'rgba(170,255,150,.16)'; q.fill(); q.fillStyle = 'rgba(245,255,240,.9)'; q.fillRect(x - r * .5, y + d - r * .5, Math.max(1, r * .3), Math.max(1, r * .3)); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; const mt = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setX(i, g.attributes.uv.getX(i) * 3);
  for (const [x, y, z, r, h] of m.bolhas) { const o = new THREE.Mesh(g, mt); o.position.set(x, y + h / 2, z); o.scale.set(r, h, r); o.updateMatrix(); o.matrixAutoUpdate = false; m.cena.add(o); } m.anima.push(dt => { t.offset.y = (t.offset.y - dt * .11) % 1; });
}
// reator central, do chão ao teto (h), com o núcleo piscando
export function reator(m, x, z, h, folha) {
  const e = h / 752, y0 = 860, k = v => v * e, p = g => m.peca(g, x, 0, z, 0, { neutro: .72, ganho: 1.25 }), pe = g => m.peca(g, x, 0, z, 0, { neutro: .72, cor: 0x8a8d90 }); p(torno('rea', y0, e, 0, 40)); const lz = new THREE.MeshBasicMaterial({ map: folha, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), o = new THREE.Mesh(torno('rea', y0, e, .006, 40, 'rea_luz'), lz); o.position.set(x, 0, z); m.cena.add(o); m.anima.push((dt, t) => { lz.opacity = .5 + .3 * Math.sin(t * 2.3) + (Math.sin(t * 37) * Math.sin(t * 13.7) > .55 ? .35 : 0); });
  const an = new THREE.RingGeometry(k(135), k(192), 36, 1), a = an.attributes.position, u = an.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .2 + .6 * ((i * 7 % 10) / 10), i < u.count / 2 ? .1 : .9); pe(veste(an, 'aco').rotateX(-PI / 2).translate(0, .07, 0)); const bd = new THREE.CylinderGeometry(k(192), k(192), .07, 36, 1, true); pe(veste(bd, 'caixaL').translate(0, .035, 0));
  for (let i = 0; i < 8; i++) { const w = i * PI / 4 + PI / 8, g = bloco(k(26), k(20), k(112), 'aco', 'aco', 'aco').rotateX(.62).translate(0, k(46), k(150)); pe(g.rotateY(w)); }
  for (const s of [-1, 1]) for (const [a_, b, z_] of [[635, 482, .12], [635, 482, -.12], [212, 65, .12], [212, 65, -.12]]) { p(cano([[s * k(118), k(a_), z_], [s * k(168), k(a_), z_], [s * k(168), k(b), z_], [s * k(118), k(b), z_]], k(12), 'tubo', 7, k(34))); }
}
// luminária de teto com grade: calha, duas lâmpadas e arames (comprimento em x)
export function luminaria(m, x, y, z, L = 2.2) {
  const p = (g, op) => m.peca(g, x, y, z, 0, op); p(bloco(L, .1, .34, 'aco', 'aco', 'caixaL').translate(0, -.05, 0), { cor: 0xb0b0b0 }); for (const s of [-1, 1]) { p(cano([[-L / 2 + .1, -.14, s * .075], [L / 2 - .1, -.14, s * .075]], .035, 'tub', 8), { brilha: 1 }); p(bloco(.1, .13, .3, 'aco', 'aco', 'aco').translate(s * (L / 2 - .05), -.15, 0)); }
  const A = 'tubV', cz = { cor: 0x9a9a9a }; for (let i = 0; i <= 8; i++) { const a = -L / 2 + .06 + (L - .12) * i / 8; p(cano([[a, -.09, -.18], [a, -.24, -.13], [a, -.24, .13], [a, -.09, .18]], .008, A, 3, .05), cz); } for (const s of [-1, 1]) p(cano([[-L / 2 + .06, -.24, s * .13], [L / 2 - .06, -.24, s * .13]], .008, A, 3), cz);
}
export function painelLuz(m, x, y, z, L = 2.4, W = .6) { m.peca(bloco(L, .08, W, 'aco', 'aco', 'caixaL').translate(0, -.04, 0), x, y, z, 0, { cor: 0xb0b0b0 }); m.peca(veste(new THREE.PlaneGeometry(L, W), 'pain').rotateX(PI / 2).translate(0, -.082, 0), x, y, z, 0, { brilha: 1 }); }
