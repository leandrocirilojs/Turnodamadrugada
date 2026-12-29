// Modelos das armas, itens no chão e efeitos (balas, faíscas, sangue).
import { flash } from './luz.js';
import { Respingos } from './sangue.js';
import { V, ITENS } from './config.js';
import { R } from './recursos.js';
import { tom, ruido } from './som.js';
import { passo } from './explosivo.js';
const mat = c => new THREE.MeshLambertMaterial({ color: c }), ESC = mat(0x25272b), MAD = mat(0x6b4425), VER = mat(0x3f4a35);
// recorta a silhueta da arma e dá espessura; a foto cobre os dois lados
function perfil(d) {
  const s = new THREE.Shape(d.pontos.map(([x, y]) => new THREE.Vector2(x, y))); for (const f of d.furos || []) s.holes.push(new THREE.Path(f.map(([x, y]) => new THREE.Vector2(x, y)))); const g = new THREE.ExtrudeGeometry(s, { depth: d.grosso, bevelEnabled: false, steps: 1 }), p = g.attributes.position, uv = g.attributes.uv, [x0, y0, w, h] = d.caixa; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h);
  g.translate(0, 0, -d.grosso / 2); g.rotateY(-Math.PI / 2); const t = new THREE.Texture(d.foto); t.anisotropy = 4; t.needsUpdate = true; return new THREE.Mesh(g, [new THREE.MeshLambertMaterial({ map: t, emissive: 0x0a0a0b }), new THREE.MeshLambertMaterial({ color: 0x2b2d30 })]); // [lados com foto, borda lisa]
}
const bx = (g, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); };
const prontos = {};
export function modeloArma(i) { // cano apontando para +z
  if (!prontos[i] && R.perfil && R.perfil[i]) { prontos[i] = new THREE.Group(); prontos[i].add(perfil(R.perfil[i])); }
  if (!prontos[i]) { // sem a foto: modelo simples de blocos
    const g = prontos[i] = new THREE.Group();
    if (i === 1) { bx(g, ESC, 0, .03, .22, .04, .04, .62); bx(g, MAD, 0, -.02, .2, .06, .05, .2); bx(g, ESC, 0, .01, -.12, .055, .09, .24); bx(g, MAD, 0, -.04, -.32, .05, .1, .24); }
    else { bx(g, ESC, 0, .03, .34, .03, .03, .34); bx(g, VER, 0, .02, .1, .06, .08, .3); bx(g, ESC, 0, .02, -.12, .06, .1, .22); bx(g, ESC, 0, -.12, -.02, .04, .2, .08); bx(g, VER, 0, -.01, -.32, .05, .1, .22); bx(g, ESC, 0, .1, -.08, .03, .04, .16); }
  }
  return prontos[i].clone();
}
// maleta de primeiros socorros: casco arredondado, borda no meio e alça. Cada face usa o recorte da sua vista na foto
let kit = null;
function maleta() {
  if (kit) return kit.clone(); const f = R.tex && R.tex.kit; if (!f) return null; const E = .54 / 348, W = 348, H = 272, D = 125, t = new THREE.Texture(f); t.anisotropy = 4; t.needsUpdate = true; kit = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ map: t, vertexColors: true }), foto = (g, i, k, X, Y, Z) => { const u = (X + W / 2) / W, v = (H / 2 - Y) / H, z = (Z + D / 2) / D, [a, b] = [[93 + (1 - z) * 126, 627 + v * 271], [832 + z * 125, 164 + v * 272], [303 + u * 341, 698 + z * 110], [670 + u * 329, 808 - z * 110], [34 + u * 348, 163 + v * 273], [769 - u * 348, 163 + v * 273]][k]; g.attributes.uv.setXY(i, a / 1024, 1 - b / 1024); };
  const casco = (w, h, d, r, zc) => { // caixa com quinas arredondadas; faces na ordem +x -x +y -y +z -z
    const N = 8, g = new THREE.BoxGeometry(w, h, d, N, N, N), p = g.attributes.position, c = [], n = (N + 1) ** 2, S = q => Math.sign(q) * (1 - (1 - Math.abs(q)) ** 2.2); for (let i = 0; i < p.count; i++) { let x = S(p.getX(i) / w * 2) * w / 2, y = S(p.getY(i) / h * 2) * h / 2, z = S(p.getZ(i) / d * 2) * d / 2; const rz = Math.min(r, d / 2 - 1), a = Math.max(-w / 2 + r, Math.min(w / 2 - r, x)), b = Math.max(-h / 2 + r, Math.min(h / 2 - r, y)), e = Math.max(-d / 2 + rz, Math.min(d / 2 - rz, z)), v = V((x - a) / r, (y - b) / r, (z - e) / rz).normalize(); x = a + v.x * r; y = b + v.y * r; z = e + v.z * rz; const k = i / n | 0; foto(g, i, k, x, y, z + zc); p.setXYZ(i, x * E, y * E, (z + zc) * E); const s = .86 + v.y * .16 + (k > 3 ? .06 : 0); c.push(s, s, s); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); kit.add(new THREE.Mesh(g, m));
  };
  casco(W - 12, H - 36, D, 17, 0); casco(W, H - 24, 24, 20, -D / 2 + 42); for (const s of [-1, 1]) for (const y of [-1, 1]) { const w = 84; casco(w, 14, 74, 6, 0); const o = kit.children[kit.children.length - 1], q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) / E + s * (y < 0 ? W / 2 - 68 : W / 2 - 66), Y = q.getY(i) / E + y * (H / 2 - 9), Z = q.getZ(i) / E - 8; foto(o.geometry, i, i / 81 | 0, x, Y, Z); q.setXYZ(i, x * E, Y * E, Z * E); } }
  const al = new THREE.Shape([[144, 180], [144, 148], [168, 123], [247, 123], [271, 148], [271, 180], [257, 180], [257, 153], [240, 139], [176, 139], [159, 153], [159, 180]].map(([x, y]) => new THREE.Vector2(x - 208, 299.5 - y))), g = new THREE.ExtrudeGeometry(al, { depth: 14, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 1 }), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); g.attributes.uv.setXY(i, Math.max(148, Math.min(267, x + 208)) / 1024, 1 - Math.max(127, 299.5 - y) / 1024); const s = z > 13 || z < 1 ? 1.1 : .75; c.push(s, s, s); p.setXYZ(i, x * E, y * E, (z - D / 2 + 34) * E); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); kit.add(new THREE.Mesh(g, m)); return kit.clone();
}
let luzItem = null; // brilho que sobe do chão e some
function brilho() { if (luzItem) return luzItem; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), d = g.createLinearGradient(0, 128, 0, 0); d.addColorStop(0, '#fff'); d.addColorStop(.25, '#777'); d.addColorStop(.6, '#222'); d.addColorStop(1, '#000'); g.fillStyle = d; g.fillRect(0, 0, 4, 128); return luzItem = new THREE.CanvasTexture(c); }
// granada de mão: corpo gomado, alavanca e pino
let gGr = null; export function modeloGranada() {
  if (!gGr) { gGr = new THREE.Group(); const c = document.createElement('canvas'); c.width = 128; c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#56603a'; q.fillRect(0, 0, 128, 64); for (let i = 0; i < 700; i++) { q.fillStyle = Math.random() < .5 ? '#0002' : '#fff1'; q.fillRect(Math.random() * 128, Math.random() * 64, 2, 2); } for (let x = 0; x < 8; x++) for (let y = 0; y < 5; y++) { q.fillStyle = '#14180cd0'; q.fillRect(x * 16, y * 13, 16, 3); q.fillRect(x * 16, y * 13, 3, 13); q.fillStyle = '#c8d0a040'; q.fillRect(x * 16 + 3, y * 13 + 3, 13, 1.5); } q.fillStyle = '#c8a830'; q.fillRect(0, 5, 128, 3);
    const M = k => new THREE.MeshLambertMaterial(k), p = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); gGr.add(o); return o; }, co = new THREE.SphereGeometry(.05, 14, 10); co.scale(1, 1.25, 1); p(co, M({ map: new THREE.CanvasTexture(c) }), 0, 0, 0); const mt = M({ color: 0x8a8f94 }), es = M({ color: 0x3a3e42 }); p(new THREE.CylinderGeometry(.018, .022, .035, 10), es, 0, .072, 0); p(new THREE.CylinderGeometry(.02, .02, .012, 10), mt, 0, .094, 0); p(new THREE.BoxGeometry(.016, .012, .05), mt, 0, .098, .02); p(new THREE.BoxGeometry(.016, .1, .007), mt, 0, .052, .05).rotation.x = -.18; p(new THREE.TorusGeometry(.02, .0035, 5, 14), mt, -.034, .085, 0); } return gGr.clone();
}
// marcador de objetivo da campanha: círculo no chão, coluna de luz e, se for o caso, o objeto girando
export function marco(cor, raio, obj) {
  const g = new THREE.Group(), l = (h, r, op) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32, 1, true), new THREE.MeshBasicMaterial({ map: brilho(), color: cor, transparent: true, opacity: op, side: 2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); c.position.y = h / 2; g.add(c); return c; };
  l(obj ? 1.4 : 1.1, raio, .5); l(7, .07, .7); const a = new THREE.Mesh(new THREE.TorusGeometry(raio, .03, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .9 })); a.position.y = .06; g.add(a);
  if (obj) { const n = new THREE.Group(), M = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e }), p = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); n.add(o); return o; }, cil = (r, h) => new THREE.CylinderGeometry(r, r, h, 14);
    if (obj === 'fusivel') { p(cil(.075, .3), new THREE.MeshLambertMaterial({ color: 0xfff0c0, emissive: 0x806020, transparent: true, opacity: .75 })); for (const s of [-1, 1]) { p(cil(.09, .1), M(0xc8a040, 0x302000), 0, s * .18); p(cil(.03, .1), M(0xb8b8b8), 0, s * .27); } p(cil(.012, .3), M(0xffa030, 0xff7a10)); n.rotation.z = .5; }
    else if (obj === 'amostra') { p(cil(.07, .34), new THREE.MeshLambertMaterial({ color: 0xd0ffe0, transparent: true, opacity: .4 })); p(cil(.058, .22), M(0x60ff30, 0x3fbf18), 0, -.05); p(cil(.08, .08), M(0x30343a), 0, .19); n.rotation.z = .35; }
    else if (obj === 'celula') { p(cil(.1, .34), M(0x50e0ff, 0x1890c0)); for (const s of [-1, 1]) p(cil(.13, .08), M(0x4a5058), 0, s * .19); p(cil(.05, .08), M(0xc0c8d0), 0, .26); for (const s of [-1, 1]) p(new THREE.BoxGeometry(.03, .36, .03), M(0x4a5058), s * .11); }
    else if (obj === 'cartao') { p(new THREE.BoxGeometry(.4, .26, .015), M(0xf0f4f4, 0x303438)); p(new THREE.BoxGeometry(.4, .06, .02), M(0xe04030, 0x401008), 0, .07); p(new THREE.BoxGeometry(.09, .1, .02), M(0x3a6a9a, 0x0c1c2c), -.12, -.04); for (const y of [-.01, -.05, -.09]) p(new THREE.BoxGeometry(.18, .015, .02), M(0x50585c), .07, y); }
    else { const c = document.createElement('canvas'); c.width = 64; c.height = 84; const q = c.getContext('2d'); q.fillStyle = '#e8dcb8'; q.fillRect(0, 0, 64, 84); q.fillStyle = '#5a4630'; for (let i = 0; i < 9; i++) q.fillRect(7, 10 + i * 8, 34 + (i * 17) % 16, 2); q.fillStyle = '#7a1410aa'; q.beginPath(); q.arc(46, 66, 9, 0, 7); q.fill(); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: 2 }); p(new THREE.PlaneGeometry(.34, .45), m); }
    n.position.y = .95; n.scale.setScalar(1.25); g.add(n); g.userData.n = n; }
  return g;
}
export function modeloItem(tipo) {
  const g = new THREE.Group(), it = ITENS[tipo], n = new THREE.Group();
  const ml = tipo === 'vida' && maleta(); if (ml) n.add(ml); else if (tipo === 'vida') { const b = new THREE.MeshBasicMaterial({ color: 0xe8ece8 }), v = new THREE.MeshBasicMaterial({ color: 0xe03020 }); bx(n, b, 0, 0, 0, .46, .34, .2); bx(n, v, 0, 0, .105, .24, .08, .01); bx(n, v, 0, 0, .105, .08, .24, .011); bx(n, v, 0, 0, -.105, .24, .08, .01); bx(n, v, 0, 0, -.105, .08, .24, .011); }
  else if (tipo === 'granada') { for (const [x, r] of [[-.1, .25], [.1, -.35]]) { const g_ = modeloGranada(); g_.scale.setScalar(2.1); g_.position.x = x; g_.rotation.z = r; n.add(g_); } }
  else { const a = modeloArma(it.arma); a.scale.setScalar(1.15); a.position.z = -.12; n.add(a); }
  // largado no chão: arma deitada, maleta e granadas em pé. Só um brilho baixo marca o lugar
  const gira = Math.random() * 6.28; if (it.arma) { n.rotation.set(0, gira, Math.PI / 2, 'YXZ'); n.position.y = .05; } else { n.rotation.y = gira; n.position.y = tipo === 'vida' ? (ml ? .215 : .17) : .13; } g.add(n); g.userData.n = n;
  const m = new THREE.MeshBasicMaterial({ color: it.cor, transparent: true, opacity: .4, side: 2, depthWrite: false }), c = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .42, 28, 1, true), new THREE.MeshBasicMaterial({ map: brilho(), color: it.cor, transparent: true, opacity: .3, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })), a = new THREE.Mesh(new THREE.TorusGeometry(.5, .009, 5, 40), m); c.position.y = .22; a.rotation.x = Math.PI / 2; a.position.y = .02; g.userData.luz = [m, c.material]; g.add(c, a); return g;
}
// cápsulas: 0 pistola, 1 cartucho da escopeta, 2 fuzil. c = comprimento (m), p = [posição, raio] medidos na foto
const CAPS = [{"c":0.034,"p":[[0.0,0.00921],[0.023,0.00921],[0.046,0.00917],[0.069,0.00889],[0.091,0.00848],[0.114,0.00889],[0.137,0.00914],[0.16,0.00921],[0.34,0.00925],[0.52,0.00935],[0.7,0.00935],[0.743,0.00928],[0.786,0.00928],[0.829,0.00928],[0.871,0.00935],[0.914,0.0094],[0.957,0.00942],[1.0,0.00939]]},{"c":0.084,"p":[[0.0,0.01975],[0.023,0.01935],[0.046,0.01832],[0.069,0.01795],[0.091,0.0179],[0.114,0.01788],[0.137,0.01788],[0.16,0.01786],[0.34,0.01734],[0.52,0.01718],[0.7,0.01694],[0.743,0.01694],[0.786,0.01683],[0.829,0.01682],[0.871,0.01638],[0.914,0.01659],[0.957,0.01656],[1.0,0.0161]]},{"c":0.064,"p":[[0.0,0.00863],[0.023,0.00784],[0.046,0.00776],[0.069,0.00845],[0.091,0.00857],[0.114,0.00852],[0.137,0.00849],[0.16,0.00849],[0.34,0.00826],[0.52,0.00814],[0.7,0.00802],[0.743,0.00797],[0.786,0.00793],[0.829,0.00704],[0.871,0.00585],[0.914,0.00566],[0.957,0.00559],[1.0,0.00558]]}], MAXCAP = [40, 24, 70];
function modeloCapsula(k) { // eixo em y: fundo embaixo, boca aberta em cima. A foto cobre meia volta e se repete espelhada na outra
  const { c, p } = CAPS[k], N = 14, pos = [], uv = [], ix = [], y0 = k * 136, U = (x, y) => uv.push(x / 512, 1 - (y0 + y) / 512);
  const anel = (y, r, f) => { for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; pos.push(Math.cos(a) * r, y - c / 2, Math.sin(a) * r); f(i / N, a); } }, liga = (a, b) => { for (let i = 0; i < N; i++) ix.push(a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1); }, n = () => pos.length / 3;
  const meio = p[p.length - 1][1], lado = z => t => U(1 + z * 189, 2 + (1 - Math.abs(t * 2 - 1)) * 124), escuro = () => U(368, 64); let v = -1;
  for (const [z, r] of p) { const b = n(); anel(z * c, r, lado(z)); if (v >= 0) liga(v, b); v = b; }
  let b = n(); anel(c, meio * .86, lado(.99)); liga(v, b); v = n(); anel(c, meio * .86, escuro); b = n(); anel(c * .45, meio * .8, escuro); liga(v, b); v = n(); anel(c * .45, 0, escuro); liga(b, v);
  b = n(); anel(0, 0, () => U(264, 64)); v = n(); anel(0, p[0][1], (t, a) => U(264 + Math.cos(a) * 62, 64 + Math.sin(a) * 62)); liga(b, v);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
const Q = new THREE.Quaternion(), QA = new THREE.Quaternion(), EIXO = V(0, 1, 0), VA = V(0, 0, 0), VB = V(0, 0, 0), UM = V(1, 1, 1), MT = new THREE.Matrix4(), NADA = new THREE.Matrix4().makeScale(0, 0, 0), al = (a, b) => a + Math.random() * (b - a);
export class Efeitos {
  constructor(cena) {
    this.cena = cena; this.sg = new Respingos(cena); this.v = []; this.fila = []; this.voo = []; this.gran = new Map(); this.mapa = null; this.gB = new THREE.BoxGeometry(.025, .025, 1).translate(0, 0, .5); this.gC = new THREE.BoxGeometry(.07, .07, .07);
    this.mB = new THREE.MeshBasicMaterial({ color: 0xffc890, transparent: true, opacity: .34, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }); this.mF = new THREE.MeshBasicMaterial({ color: 0xffd860, fog: false }); this.mS = new THREE.MeshBasicMaterial({ color: 0xa80c08 }); this.mP = new THREE.MeshLambertMaterial({ color: 0x9a9488 });
    this.clarao = new THREE.OctahedronGeometry(.13);
  }
  // marca de bala na parede (até 48; as mais velhas somem)
  marca(p, n) {
    const f = R.tex && R.tex.buraco; if (!f || !n) return; if (!this.mM) { const t = new THREE.Texture(f); t.needsUpdate = true; this.mM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); this.gM = new THREE.PlaneGeometry(1, 1); this.ms = []; this.im = 0; }
    let o = this.ms[this.im]; if (!o) { o = this.ms[this.im] = new THREE.Mesh(this.gM, this.mM); this.cena.add(o); } this.im = (this.im + 1) % 48; o.visible = true; o.position.set(p.x + n[0] * .012, p.y + n[1] * .012, p.z + n[2] * .012); o.lookAt(o.position.x + n[0], o.position.y + n[1], o.position.z + n[2]); o.rotateZ(Math.random() * 6.28); o.scale.setScalar(.2 + Math.random() * .08);
  }
  // cápsula ejetada. porta() devolve { p, d, l, c } = posição, frente, lado direito e cima da arma naquele instante
  capsula(k, porta, espera = 0) {
    const f = R.tex && R.tex.capsulas; if (!f) return; if (espera) { this.fila.push({ k, porta, t: espera }); return; } const o = porta(); if (!o || !this.mapa) return;
    if (!this.caps) { const t = new THREE.Texture(f); t.anisotropy = 4; t.needsUpdate = true; const m = new THREE.MeshBasicMaterial({ map: t, side: 2 }); this.caps = CAPS.map((_, i) => { const im = new THREE.InstancedMesh(modeloCapsula(i), m, MAXCAP[i]); im.frustumCulled = false; for (let j = 0; j < MAXCAP[i]; j++) { im.setMatrixAt(j, NADA); im.setColorAt(j, new THREE.Color(1, 1, 1)); } this.cena.add(im); return { im, l: [], i: 0 }; }); }
    const G = this.caps[k], v = VA.set(0, 0, 0).addScaledVector(o.l, al(1.3, 2)).addScaledVector(o.c, al(1.3, 2)).addScaledVector(o.d, al(-.1, .5)).clone(), q = new THREE.Quaternion().setFromUnitVectors(EIXO, o.d);
    G.l[G.i] = { p: o.p.clone(), v, q, e: V(al(-1, 1), al(-1, 1), al(-1, 1)).normalize(), w: al(14, 26), i: G.i, n: 0, t: 0, k }; this.corCap(G, G.l[G.i]); G.i = (G.i + 1) % MAXCAP[k];
  }
  corCap(G, c) { const l = this.mapa.amostra(c.p.x, c.p.y + .3, c.p.z), m = Math.min(1.1, (l.r + l.g + l.b) / 3 * 1.2 + .12); G.im.setColorAt(c.i, new THREE.Color(m * 1.04, m * .97, m * .86).lerp(l, .2)); G.im.instanceColor.needsUpdate = true; }
  moveCapsulas(dt) {
    for (let i = this.fila.length - 1; i >= 0; i--) if ((this.fila[i].t -= dt) <= 0) { const f = this.fila.splice(i, 1)[0]; this.capsula(f.k, f.porta); }
    if (!this.caps) return; const M = this.mapa.mundo;
    for (const G of this.caps) for (const c of G.l) {
      if (c.fim) continue; c.t += dt; const e = 1 + .6 * Math.min(1, c.t * 2.2), h = Math.hypot(c.v.x, c.v.z), passo = h * dt, r = CAPS[c.k].p[9][1] * e, meio = CAPS[c.k].c / 2 * e; /* cresce um pouco ao se afastar, pra dar pra ver no chão */ c.v.y -= 9.8 * dt;
      if (h > .05) { const d = M.raio(c.p.x, c.p.y, c.p.z, c.v.x / h, 0, c.v.z / h, passo + r); if (d > 0 && d < passo + r) { const n = M.normal(c.p.x + c.v.x / h * d, Math.max(.05, c.p.y), c.p.z + c.v.z / h * d); if (n && n[0]) c.v.x *= -.4; else if (n && n[2]) c.v.z *= -.4; else { c.v.x *= -.4; c.v.z *= -.4; } } }
      c.p.addScaledVector(c.v, dt); c.q.premultiply(QA.setFromAxisAngle(c.e, c.w * dt));
      const y = VB.copy(EIXO).applyQuaternion(c.q).y, chao = M.chao(c.p.x, c.p.y - .28, c.p.z, .01), base = chao + Math.abs(y) * meio + r * Math.sqrt(Math.max(0, 1 - y * y));
      if (c.p.y < base) {
        if (c.v.y < -.6) { // quica e muda de giro
          if (c.n++ < 2) { const s = c.n === 1 ? .16 : .07; if (c.k === 1) { ruido(.05, s * 1.6, 900, 'bandpass', c.p); } else { const f = c.k ? al(4300, 4900) : al(5200, 6000); tom(f, .09, s, 'sine', c.p, f * .93); tom(f * 1.52, .05, s * .5, 'sine', c.p, f * 1.45); } }
          c.p.y = base; c.v.y *= -al(.28, .45); c.v.x = c.v.x * .65 + al(-.25, .25); c.v.z = c.v.z * .65 + al(-.25, .25); c.e.set(al(-1, 1), al(-1, 1), al(-1, 1)).normalize(); c.w *= .6;
        } else { // deita e rola até parar
          c.v.y = 0; c.deita = 1; const at = Math.exp(-dt * 3.2); c.v.x *= at; c.v.z *= at; VB.y = 0; if (VB.lengthSq() < 1e-4) VB.set(1, 0, 0); VB.normalize();
          VA.copy(EIXO).applyQuaternion(c.q); Q.setFromUnitVectors(VA, VB); QA.identity().slerp(Q, Math.min(1, dt * 14)); c.q.premultiply(QA); c.e.copy(VB); c.w = (c.v.x * -VB.z + c.v.z * VB.x) / r * .8; c.p.y += (chao + Math.abs(y) * meio + r - c.p.y) * Math.min(1, dt * 20);
          if (Math.abs(y) < .02 && Math.hypot(c.v.x, c.v.z) < .04) { c.p.y = chao + r; c.fim = 1; this.corCap(G, c); }
        }
      }
      G.im.setMatrixAt(c.i, MT.compose(c.p, c.q, UM.setScalar(e))); G.im.instanceMatrix.needsUpdate = true;
    }
  }
  // nuvem de fumaça que cresce e some
  fumo(p, tam = .5, dur = .7, op = .4) {
    const f = R.tex && R.tex.fumaca; if (!f || this.v.filter(q => q.cresce).length > 26) return; if (!this.tF) { this.tF = new THREE.Texture(f); this.tF.needsUpdate = true; }
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tF, transparent: true, depthWrite: false, opacity: op, rotation: Math.random() * 6.28 })); o.position.copy(p); o.scale.setScalar(tam); this.add(o, dur); Object.assign(this.v[this.v.length - 1], { cresce: tam, op });
  }
  // poça onde alguém caiu
  // d = direção do tiro. tipo: 'sangue' ou 'acido'
  ferida(p, d, n, tipo = 'sangue', forte) { const k = tipo === 'acido' ? 2 : 1, S = this.sg; S.jorro(p, tipo, n, forte ? 5.5 : 3.8, d, .6); S.jorro(p, tipo, n >> 1, 2.2, d.clone().multiplyScalar(-1), .9); this.nevoa(p, k, forte ? .55 : .36); if (forte || Math.random() < .55) S.atras(p, d, k, forte ? 1.35 : 1); }
  nevoa(p, tipo, tam) { this.fumo(p, tam, .38, .7); const m = this.v[this.v.length - 1]; if (!m || !m.cresce) return; const l = this.sg.luz(p); tipo === 3 ? m.o.material.color.setRGB(.07 * l, .05 * l, .045 * l) : tipo === 2 ? m.o.material.color.setRGB(.25 * l, .5 * l, .05 * l) : m.o.material.color.setRGB(.42 * l, .02 * l, .015 * l); }
  poca(p, tam = 1.5, tipo = 1, espera = .1) { this.sg.empoca(p.x, p.y, p.z, tam, tipo, espera); }
  add(o, dur, v) { if (this.v.length > 160) this.tira(0); this.cena.add(o); this.v.push({ o, t: 0, dur, v }); }
  tira(i) { this.cena.remove(this.v[i].o); if (this.v[i].cresce) this.v[i].o.material.dispose(); this.v.splice(i, 1); }
  traco(a, b) { const d = a.distanceTo(b); if (d < 1) return; const m = new THREE.Mesh(this.gB, this.mB); m.position.copy(a); m.lookAt(b); m.scale.z = d; this.add(m, .06); }
  fogo(p) { // clarão em estrela, sempre diferente
    flash(p, 1.5); if (!this.tC) { this.tC = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); const d = g.createRadialGradient(0, 0, 0, 0, 0, 40); d.addColorStop(0, '#fffbe8'); d.addColorStop(.3, '#ffcf70c0'); d.addColorStop(1, '#ff7a1800'); g.fillStyle = d; g.fillRect(-64, -64, 128, 128); for (let i = 0; i < 9; i++) { g.rotate(.5 + Math.random() * .5); const l = 26 + Math.random() * 36, w = 3 + Math.random() * 6, e = g.createLinearGradient(0, 0, l, 0); e.addColorStop(0, '#fff4c8'); e.addColorStop(.5, '#ffab40a0'); e.addColorStop(1, '#ff600000'); g.fillStyle = e; g.beginPath(); g.moveTo(0, -w); g.lineTo(l, 0); g.lineTo(0, w); g.fill(); } return new THREE.CanvasTexture(c); }); }
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tC[Math.random() * 3 | 0], transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, rotation: Math.random() * 6.28 })); o.position.copy(p); this.add(o, .055); Object.assign(this.v[this.v.length - 1], { cresce: .42 + Math.random() * .2, op: 1 }); o.scale.setScalar(.4); this.sg.jorro(p, 'faisca', 3, 4);
  }
  lava(p, n = 6, f = 4) { this.sg.jorro(p, 'brasa', n * 2, f * 1.2); this.sg.jorro(p, 'pedra', n, f); }
  gosma(p, n = 8, f = 4) { this.sg.jorro(p, 'acido', n * 2, f); }
  // granada voando (mesma conta do servidor) e explosão
  granada(id, o, v, a) { const m = a === 7 ? this.bola() : modeloGranada(); if (a !== 7) m.scale.setScalar(1.35); m.position.set(...o); this.cena.add(m); this.gran.set(id, { m, g: { x: o[0], y: o[1], z: o[2], vx: v[0], vy: v[1], vz: v[2], a }, t: 0, s: 0 }); }
  moveGranadas(dt) { for (const [id, q] of this.gran) { q.t += dt; q.s -= dt; for (let i = 0; i < 3; i++) if (this.mapa && passo(this.mapa.mundo, q.g, dt / 3) && q.s <= 0) { q.s = .12; tom(1500, .05, .22, 'triangle', q.g, 700); ruido(.04, .25, 2200, 'bandpass', q.g); } const v = Math.hypot(q.g.vx, q.g.vy, q.g.vz); q.m.position.set(q.g.x, q.g.y, q.g.z); q.m.rotation.x += dt * v * 1.6; q.m.rotation.z += dt * v * .9; if (q.g.a === 5 && Math.random() < dt * 30) this.fumo(q.m.position, .14, .5, .35); if (q.g.a === 7) { q.m.lookAt(q.g.x + q.g.vx, q.g.y + q.g.vy, q.g.z + q.g.vz); const k = 1 + Math.sin(q.t * 46) * .16; q.m.scale.set(1 / k, k, 1.5); if (Math.random() < dt * 60) this.sg.jorro(q.m.position, 'sangue', 1, .8); } if (q.t > 5) { this.cena.remove(q.m); this.gran.delete(id); } } }
  // bola de carne da Víscera
  bola() { if (!this.gBo) { const g = this.gBo = new THREE.IcosahedronGeometry(.1, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + .22 * Math.sin(x * 61 + y * 37) * Math.sin(z * 53 + x * 29); a.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); this.mBo = new THREE.MeshLambertMaterial({ color: 0x8a1c22, emissive: 0x5a0c10 }); } const o = new THREE.Mesh(this.gBo, this.mBo); if (this.tC) { const h = new THREE.Sprite(this.mHa || (this.mHa = new THREE.SpriteMaterial({ map: this.tC[0], color: 0xff3a48, transparent: true, opacity: .5, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))); h.scale.setScalar(.42); o.add(h); } return o; }
  visco(id, p, pegou) { const q = this.gran.get(id), P = V(...p), v = q ? V(q.g.vx, q.g.vy, q.g.vz).normalize() : V(0, -1, 0); if (q) { this.cena.remove(q.m); this.gran.delete(id); } const S = this.sg; S.jorro(P, 'sangue', 34, 5.5); S.jorro(P, 'sangue', 14, 4, v.clone().multiplyScalar(-1), .8); this.nevoa(P, 1, .95); this.nevoa(P, 1, .6); flash(P, .8, .12); if (!this.mapa) return; if (pegou) { S.atras(P, v, 1, 1.5); return; } const W = this.mapa.mundo, t = W.raio(P.x - v.x * .2, P.y - v.y * .2, P.z - v.z * .2, v.x, v.y, v.z, .8), h = P.clone().addScaledVector(v, t - .2), n = t < .8 ? W.normal(h.x, h.y, h.z) : null; if (n) for (let i = 0; i < 3; i++) S.mancha({ x: h.x + (n[0] ? 0 : (Math.random() - .5) * .5), y: h.y + (n[1] ? 0 : (Math.random() - .5) * .5), z: h.z + (n[2] ? 0 : (Math.random() - .5) * .5) }, n, .7 + Math.random() * .7); }
  cuspe(p, d) { flash(p, .9); this.sg.jorro(p, 'sangue', 12, 6, d, .35); this.nevoa(p, 1, .4); } // boca da Víscera ao atirar
  explode(id, p, raio) {
    flash(V(p[0], p[1] + .8, p[2]), 3.2, .5);
    const q = this.gran.get(id); if (q) { this.cena.remove(q.m); this.gran.delete(id); }
    if (!this.tE) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = Math.random() * 30, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, k = 14 + Math.random() * 20, d = g.createRadialGradient(x, y, 0, x, y, k); d.addColorStop(0, '#fff3b0'); d.addColorStop(.35, '#ffb02ac0'); d.addColorStop(.7, '#e0480870'); d.addColorStop(1, '#40080000'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); } this.tE = new THREE.CanvasTexture(c); }
    const P = V(...p), bola = (x, y, z, tam, dur, op) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tE, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, rotation: Math.random() * 6.28, fog: false })); o.position.set(x, y, z); o.scale.setScalar(tam); this.add(o, dur); Object.assign(this.v[this.v.length - 1], { cresce: tam, op }); };
    bola(p[0], p[1] + .5, p[2], raio * .8, .45, 1); for (let i = 0; i < 6; i++) { const a = i * 1.05; bola(p[0] + Math.cos(a) * raio * .22, p[1] + .35 + Math.random() * .8, p[2] + Math.sin(a) * raio * .22, raio * .46, .4 + Math.random() * .3, .95); } for (let i = 0; i < 6; i++) this.fumo(V(p[0] + (Math.random() - .5) * 1.6, p[1] + .5 + Math.random(), p[2] + (Math.random() - .5) * 1.6), 1.5, 1.6 + Math.random() * .8, .6);
    this.lava(P.clone().setY(p[1] + .2), 20, 11); this.sg.jorro(P, 'pedra', 40, 9); this.sg.jorro(P, 'faisca', 40, 12); if (this.mapa) { const y = this.mapa.mundo.chao(p[0], p[1], p[2], .1); if (p[1] - y < 1.2) { this.marca({ x: p[0], y, z: p[2] }, [0, 1, 0]); if (this.ms) { const o = this.ms[(this.im + 47) % 48]; if (o) o.scale.setScalar(1.9); } } }
  }
  // aviso no chão antes da explosão de ácido
  aviso(p, raio, dur, fim) { if (!this.gR) this.arremessa(0, V(0, -99, 0), V(0, -99, 0), .01, 0, () => {}); const an = new THREE.Mesh(this.gAn, new THREE.MeshBasicMaterial({ color: 0x9be03a, transparent: true, opacity: 0, depthWrite: false })), o = new THREE.Object3D(); an.position.set(p.x, p.y + .05, p.z); an.scale.setScalar(raio); this.cena.add(o, an); this.voo.push({ o, an, de: p, ate: p, dur, t: 0, fim }); }
  // projétil em arco: pedra de lava (golem) ou ácido (zumbi)
  arremessa(tipo, de, ate, dur, espera, fim) {
    if (!this.gR) { this.gR = new THREE.IcosahedronGeometry(.24, 0); this.gA = new THREE.IcosahedronGeometry(.12, 1); this.mLa = new THREE.MeshLambertMaterial({ color: 0x6a4030, emissive: 0xc84a10, flatShading: true }); this.mAc = new THREE.MeshBasicMaterial({ color: 0x9be03a }); this.gAn = new THREE.RingGeometry(.86, 1, 32).rotateX(-Math.PI / 2); }
    const o = new THREE.Mesh(tipo === 1 ? this.gR : this.gA, tipo === 1 ? this.mLa : this.mAc), raio = tipo === 1 ? 2.1 : tipo === 2 ? 1.8 : 1.25; if (tipo === 2) o.scale.setScalar(2); const an = new THREE.Mesh(this.gAn, new THREE.MeshBasicMaterial({ color: tipo === 1 ? 0xff5a20 : 0x9be03a, transparent: true, opacity: 0, depthWrite: false })); an.position.set(ate.x, ate.y + .05, ate.z); an.scale.setScalar(raio); o.visible = false; this.cena.add(o, an); this.voo.push({ o, an, de, ate, dur, t: -espera, fim, tipo });
  }
  moveVoo(dt) { for (let i = this.voo.length - 1; i >= 0; i--) { const v = this.voo[i]; v.t += dt; const k = v.t / v.dur; v.an.material.opacity = Math.min(.75, Math.max(0, k + .4) * .7) * (.7 + .3 * Math.sin(v.t * 22)); if (k < 0) continue; v.o.visible = true; v.o.position.lerpVectors(v.de, v.ate, Math.min(1, k)); v.o.position.y += Math.sin(Math.min(1, k) * Math.PI) * (.8 + v.dur * 1.1); v.o.rotation.x += dt * 9; v.o.rotation.z += dt * 5; if (k >= 1) { this.cena.remove(v.o, v.an); v.an.material.dispose(); this.voo.splice(i, 1); v.fim(v.ate); } } }
  // carregador vazio caindo na recarga
  pente(p, a, chao) { if (!this.gP) { this.gP = [new THREE.BoxGeometry(.035, .13, .055), new THREE.BoxGeometry(.04, .24, .075), new THREE.BoxGeometry(.035, .26, .045)]; this.mPe = new THREE.MeshLambertMaterial({ color: 0x3a3d42 }); } const o = new THREE.Mesh(this.gP[a === 0 ? 0 : a === 3 ? 2 : 1], this.mPe); o.position.copy(p); o.rotation.set(Math.random(), Math.random() * 6, Math.random()); this.add(o, 7); Object.assign(this.v[this.v.length - 1], { v: V((Math.random() - .5) * .8, -.4, (Math.random() - .5) * .8), chao: chao + .02, gira: 1 }); }
  faisca(p, n) { const d = n ? V(...n) : null; this.sg.jorro(p, 'faisca', 7, 5, d, .9); this.sg.jorro(p, 'pedra', 4, 2.6, d, .8); }
  sangue(p, n = 7) { this.sg.jorro(p, 'sangue', n * 2, 3.4); this.nevoa(p, 1, .34); }
  atualiza(dt, mapa) { this.mapa = mapa; this.sg.atualiza(dt, mapa); this.moveVoo(dt); this.moveGranadas(dt); if (mapa) this.moveCapsulas(dt); for (let i = this.v.length - 1; i >= 0; i--) { const q = this.v[i]; q.t += dt; if (q.cresce) { const k = Math.min(1, q.t / q.dur); q.o.scale.setScalar(q.cresce * (1 + k * 1.6)); q.o.position.y += dt * .35; q.o.material.opacity = q.op * (1 - k) ** 1.4; } if (q.v) { q.v.y -= 14 * dt; q.o.position.addScaledVector(q.v, dt); const pc = q.chao === undefined ? .03 : q.chao; if (q.gira) { q.o.rotation.x += dt * 7 * q.gira; q.o.rotation.z += dt * 4 * q.gira; } if (q.o.position.y < pc) { q.o.position.y = pc; if (q.gira) { ruido(.05, .22, 2600, 'bandpass', q.o.position); tom(1900, .05, .1, 'triangle', q.o.position, 900); q.o.rotation.x = Math.PI / 2; q.o.rotation.z = 0; q.gira = 0; } q.v.set(0, 0, 0); } } if (q.t > q.dur) this.tira(i); } }
  limpa() { this.sg.limpa(); while (this.v.length) this.tira(0); for (const v of this.voo) this.cena.remove(v.o, v.an); this.voo.length = 0; for (const q of this.gran.values()) this.cena.remove(q.m); this.gran.clear(); this.fila.length = 0; for (const G of this.caps || []) { G.l.length = G.i = 0; for (let j = 0; j < G.im.count; j++) G.im.setMatrixAt(j, NADA); G.im.instanceMatrix.needsUpdate = true; } for (const o of this.ms || []) o.visible = false; }
}
