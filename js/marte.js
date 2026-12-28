// Marte feito a partir de fotos: chão rachado, penhascos, rochas, caverna, torre e acabamento da base.
import { V, limita } from './config.js';
import { cx, cil, chapa } from './cenario.js';
const PI = Math.PI, H1 = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, sv = k => k * k * (3 - 2 * k);
const rui = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = sv(x - i), b = sv(y - j); return (H1(i, j) * (1 - a) + H1(i + 1, j) * a) * (1 - b) + (H1(i, j + 1) * (1 - a) + H1(i + 1, j + 1) * a) * b; };
const fbm = (x, y) => rui(x, y) * .55 + rui(x * 2.1 + 9, y * 2.1) * .29 + rui(x * 4.3, y * 4.3 + 5) * .16;
export const SOL = V(-.76, .5, -.42).normalize(); // de onde vem o sol (igual ao do céu)
// luz num ponto; sombra = olha se o sol chega
function luz(m, x, y, z, nx, ny, nz, sombra) {
  const f = .84 + ny * .16, c = [m.amb.r * f, m.amb.g * f, m.amb.b * f];
  for (const l of m.luzes) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz); if (d > l.alc) continue; const nl = (dx * nx + dy * ny + dz * nz) / d; if (nl <= 0) continue; if ((sombra || l.alc < 60) && m.mundo.raio(x + nx * .05, y + ny * .05, z + nz * .05, dx / d, dy / d, dz / d, d) < Math.min(d, 99) - .3) continue; const k = (1 - d / l.alc) ** 1.3 * (nl * .8 + .2); c[0] += l.c.r * k; c[1] += l.c.g * k; c[2] += l.c.b * k; } return c;
}
function malha(m, tex, L, op = {}) { // junta geometrias já com cor e põe na cena com o material do mapa
  const P = [], N = [], T = [], C = [], O = [], I = []; for (const g of L) { const b = P.length / 3, a = g.attributes, n = a.position.count; for (let i = 0; i < n; i++) { P.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); T.push(a.uv.getX(i), a.uv.getY(i)); for (let k = 0; k < g.cor.length / n; k++) C.push(g.cor[i * g.cor.length / n + k]); O.push(1, 1, 1, op.sujo || 0); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < n; i++) I.push(b + i); g.dispose(); }
  const g = new THREE.BufferGeometry(), n = P.length / 3, F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('uv', F(T, 2)); g.setAttribute('color', F(C, C.length / n)); g.setAttribute('tom', F(O, 4)); g.setAttribute('pisca', F(new Float32Array(n * 3), 3)); g.setIndex(I);
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: m.foto(tex), vertexColors: true, side: op.lados || 0, transparent: !!op.alfa, depthWrite: !op.alfa, ...(op.alfa ? { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } : {}) })); o.material.userData = { mapa: 1 }; if (op.alfa) o.renderOrder = 1; o.matrixAutoUpdate = false; m.cena.add(o); return o;
}
// contorno do vale: quadrado de cantos redondos. a = ângulo
const raioV = a => 32.4 / (Math.abs(Math.cos(a)) ** 6 + Math.abs(Math.sin(a)) ** 6) ** (1 / 6), CAV = -PI / 4; // ângulo da caverna (x = cos, z = sen)
const perto = (a, b, l) => { const d = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); return sv(limita(1 - d / l, 0, 1)); };
export function chao(m) {
  const S = 74, n = 118, g = new THREE.PlaneGeometry(S, S, n, n).rotateX(-PI / 2), p = g.attributes.position, u = g.attributes.uv, B = m.mundo.blocos.filter(b => b[2] < .3 && b[3] > .35), cor = [], mis = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), c = luz(m, x, 0, z, 0, 1, 0, 1); let d = 9; for (const b of B) { const q = Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[4] - z, 0, z - b[5])); if (q < d) d = q; } const k = (1 - .42 * Math.exp(-d / .45)) * (.84 + fbm(x * .11, z * .11) * .34); p.setY(i, -.02); u.setXY(i, x / 5.2, z / 5.2); cor.push(c[0] * k, c[1] * k, c[2] * k);
    const v = limita((fbm(x * .13 + 40, z * .13 + 7) - .44) * 5 + (Math.max(Math.abs(x), Math.abs(z)) > 27 ? .35 : 0) + Math.exp(-d / .7) * .5, 0, 1); mis.push(sv(v));
  }
  g.cor = cor; const o = malha(m, 'solo_marte', [g], { sujo: .35 }), M = o.material, P0 = THREE.MeshBasicMaterial.prototype; o.geometry.setAttribute('mis', new THREE.Float32BufferAttribute(mis, 1));
  M.onBeforeCompile = function (s) { P0.onBeforeCompile.call(this, s); s.uniforms.map2 = { value: m.foto('areia') }; s.vertexShader = 'attribute float mis;varying float vMis;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMis=mis;'); s.fragmentShader = 'uniform sampler2D map2;varying float vMis;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 texelColor=texture2D(map,vUv);{vec3 a2=texture2D(map2,vUv.yx*.8).rgb*vec3(.92,.94,.98);float h=dot(texelColor.rgb,vec3(.33));texelColor.rgb=mix(texelColor.rgb,a2,smoothstep(h*.55,h*.55+.38,vMis));}diffuseColor*=texelColor;'); }; // areia por cima do chão rachado, entrando primeiro nas rachaduras
  M.customProgramCacheKey = function () { return P0.customProgramCacheKey.call(this) + 'areia'; }; m.chaos.push([-S / 2, S / 2, -S / 2, S / 2, 0, 'areia']);
}
export function penhascos(m) {
  const N = 300, K = 19, P = [], T = [], I = [], alt = [], per = []; let s = 0, ax, az; const REP = 6;
  for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, r = raioV(a), x = Math.cos(a) * r, z = Math.sin(a) * r; if (i) s += Math.hypot(x - ax, z - az); ax = x; az = z; per.push(s); }
  for (let i = 0; i <= N; i++) {
    const a = (i % N) / N * PI * 2, q = i % N, c = Math.cos(a), se = Math.sin(a), n = (f, y) => { const w = q / N * f, k = sv(limita((w - f + 6) / 6, 0, 1)); return fbm(w, y) * (1 - k) + fbm(w - f, y) * k; }, cv = perto(a, CAV, .34), H = (3.2 + n(26, 3) ** 1.5 * 13) * (1 - cv) + 15 * cv - perto(a, 2.75, .38) * 3 - perto(a, 1.05, .3) * 2.4, U_ = per[i] / s * REP;
    for (let j = 0; j <= K; j++) {
      let y, o; const cima = j > K - 4; if (!cima) { const t = j / (K - 4); y = t * H - .3; const est = Math.floor(y / 2.1 + n(40, 9) * 1.4), fr = y / 2.1 + n(40, 9) * 1.4 - est; o = (est * .55 + sv(limita((fr - .72) / .28, 0, 1)) * .55) * (1 - cv * .7) + y * .12 + (n(38, 1) - .5) * 4.6 * (1 - cv) + (n(120, 20 + y * .5) - .5) * 1.5 * (1 - cv * .6) + cv * 1.6 + Math.max(0, 1 - y / 1.4) * -.8; if (t === 1) alt[i] = o; }
      else { const t = j - K + 4; y = H - .3 + (n(60, 30 + j) - .4) * .9 * (t < 3 ? 1 : 0) + (t === 1 ? .12 : 0) - (t === 4 ? 3 : 0); o = alt[i] + [0, .35, 1.6, 5, 15][t]; }
      const r = raioV(a) + o; P.push(c * r, y, se * r); T.push(U_, cima ? .97 - (j - K + 4) * .16 : limita(y / Math.max(11.5, H) * .92 + .04, .01, .99));
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, b = a + K + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); const nm = g.attributes.normal, cor = []; for (let j = 0; j <= K; j++) { const a = j, b = N * (K + 1) + j; for (const f of ['X', 'Y', 'Z']) { const v = (nm['get' + f](a) + nm['get' + f](b)) / 2; nm['set' + f](a, v); nm['set' + f](b, v); } }
  for (let i = 0; i < nm.count; i++) { const y = P[i * 3 + 1], c = luz(m, P[i * 3], y, P[i * 3 + 2], nm.getX(i), nm.getY(i), nm.getZ(i)), k = (.62 + .38 * limita(y / 3, 0, 1)) * 1.12; cor.push(c[0] * k, c[1] * k, c[2] * k); } g.cor = cor; malha(m, 'penhasco', [g], { sujo: .25 });
  // areia acumulada no pé do paredão
  const R = [], Q = [], J = [], D = []; for (let i = 0; i <= N; i++) { const a = (i % N) / N * PI * 2, r = raioV(a); for (const [j, [o, y, al]] of [[-4.6, .01, 0], [-2.6, .16, .8], [-.6, .75 + H1(i % N, 3) * .3, 1], [2.6, 1.9, 1]].entries()) { const x = Math.cos(a) * (r + o), z = Math.sin(a) * (r + o); R.push(x, y, z); Q.push(per[i] / 6.5, o / 6.5); const c = luz(m, x, y + .1, z, -Math.cos(a) * .3, .95, -Math.sin(a) * .3); D.push(c[0] * .92, c[1] * .92, c[2] * .95, al); if (i < N && j < 3) { const b = i * 4 + j; J.push(b, b + 4, b + 1, b + 1, b + 4, b + 5); } } }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(R, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); t.setIndex(J); t.computeVertexNormals(); t.cor = D; malha(m, 'areia', [t], { alfa: 1, sujo: .3 });
}
// rocha: bola cortada por planos ao acaso, com a foto projetada pelos lados
function pedra(m, x, z, r, y, sx, sy, sz, s, det) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, u = g.attributes.uv, v = V(), cortes = Array.from({ length: 11 }, (_, i) => [V(H1(s, i) - .5, (H1(s, i + 20) - .42) * .9, H1(s, i + 40) - .5).normalize(), .52 + H1(s, i + 60) * .34]), cor = [], gi = H1(s, 99) * 6.28, cg = Math.cos(gi), sg = Math.sin(gi);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of cortes) { const k = v.dot(n) - d; if (k > 0) v.addScaledVector(n, -k); } v.multiplyScalar(1 + (fbm(v.x * 2.6 + s, v.y * 2.6 + v.z * 2.1) - .5) * .2); const X = (v.x * cg + v.z * sg) * r * sx, Z = (v.z * cg - v.x * sg) * r * sz; p.setXYZ(i, x + X, Math.max(-.15, y + v.y * r * sy), z + Z); }
  g.computeVertexNormals(); const n = g.attributes.normal, sol = m.mundo.raio(x, y + r * sy * 1.25, z, SOL.x, SOL.y, SOL.z, 40) > 39; for (let i = 0; i < p.count; i += 3) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); for (let j = i; j < i + 3; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j), um = 2.6; b > a && b > c ? u.setXY(j, X / um, Z / um * 2) : a > c ? u.setXY(j, Z / um, Y / um * 2) : u.setXY(j, X / um, Y / um * 2); const q = sol ? luz(m, X, Y, Z, n.getX(j), n.getY(j), n.getZ(j)) : [m.amb.r, m.amb.g, m.amb.b], k = (.5 + .5 * limita(Y / (r * .7), 0, 1)) * 1.12; cor.push(q[0] * k, q[1] * k, q[2] * k); } } g.cor = cor; return g;
}
export function rochas(m, lista) {
  const L = lista.map(([x, z, r], i) => pedra(m, x, z, r, r * .42, 1.12, 1.05, 1.12, i * 3.7 + 1, 4)); for (const [i, [x, z, r]] of lista.entries()) for (let k = 0; k < 4; k++) { const a = H1(i, k) * 6.28, d = r * (1.05 + H1(k, i) * .7), t = .08 + H1(i + 9, k) * .2; L.push(pedra(m, x + Math.cos(a) * d, z + Math.sin(a) * d, t, t * .3, 1, .8, 1, i * 9 + k, 1)); }
  for (let i = 0; i < 150; i++) { const a = H1(i, 1) * 6.28, r = raioV(a) - .4 - H1(i, 2) ** 2 * 5, t = .15 + H1(i, 5) ** 3 * 1.15; L.push(pedra(m, Math.cos(a) * r, Math.sin(a) * r, t, t * .3 + (H1(i, 2) < .2 ? .4 : 0), 1.2, .85, 1, i * 1.3 + 70, t > .5 ? 3 : 1)); }
  for (let i = 0; i < 170; i++) { const x = H1(i, 11) * 56 - 28, z = H1(i, 12) * 56 - 28, t = .035 + H1(i, 13) ** 3 * .13; if (m.mundo.livre(x, 0, z, .25)) L.push(pedra(m, x, z, t, t * .3, 1.2, .8, 1, i + 300, 0)); }
  malha(m, 'rocha_marte', L, { sujo: .2 });
}
export function caverna(m) { // foto em relevo encaixada no paredão: o meio escuro afunda
  const W = 18, H = 12.4, g = new THREE.PlaneGeometry(W, H, 26, 18), p = g.attributes.position, r = raioV(CAV) - .9, cor = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / W, y = p.getY(i) / H, e = Math.hypot((x - .07) / .3, (y + .1) / .3); p.setZ(i, -Math.max(0, 1 - e) * 3 + Math.exp(-((e - 1.15) ** 2) * 9) * .7 + Math.abs(x) * 1.6); cor.push(1.05, 1, .97, 1); }
  g.computeVertexNormals(); g.rotateY(PI * 1.25).translate(0, 0, 0); const o = malha(m, 'caverna', [Object.assign(g, { cor })], { alfa: 1, lados: 2 }); o.material.polygonOffset = false; o.position.set(Math.cos(CAV) * r, H / 2 - 1.25, Math.sin(CAV) * r); o.rotation.y = Math.atan2(-Math.cos(CAV), -Math.sin(CAV)) - PI * 1.25; o.updateMatrix(); o.renderOrder = 2;
}
export function torre(m, x, z, h) { const l = h * 512 / 906, o = new THREE.Mesh(new THREE.PlaneGeometry(l, h).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ map: m.foto('torre'), transparent: true, depthWrite: false, color: 0xe0d0c4 })); o.position.set(x, 1, z); o.rotation.y = Math.atan2(-x, -z); m.cena.add(o); const b = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a10, fog: false })); b.position.set(-.06 * l, h * .995, .1); o.add(b); m.anima.push((dt, t) => { b.visible = t % 1.6 < .8; }); }
export function placa(m, x, z, w, d, h) { // muro de sucata: chapa ondulada com moldura
  const L = Math.max(w, d), v = d > w, ry = v ? PI / 2 : 0, o = { tex: 'casco', cor: 0xc87a56, ganho: 1.05 }, e = { tex: 'casco', cor: 0x8a5a44, ganho: 1 }, p = (g, q = o) => m.peca(g, x, 0, z, ry, q), E = Math.min(w, d) / 2; for (const s of [-1, 1]) for (const g of chapa(L - .16, h - .2, .05, .3)) p(g.translate(0, h / 2, s * (E - .08))); for (const y of [.08, h - .07]) p(cx(L, .15, E * 2, 0, y, 0), e); for (const s of [-1, 0, 1]) p(cx(.14, h, E * 2 + .03, s * (L / 2 - .07), h / 2, 0), e); m.mundo.bloco(x, z, w, d, 0, h);
}
export function base(m, x, z, s, h, H) { // escotilha em foto, colarinho das entradas, costelas e lâmpadas
  const A = { tex: 'casco', cor: 0xb8b0a8, ganho: 1.1 }, E = { tex: 'casco', cor: 0x8c8078, ganho: 1.05 }, LZ = { tex: 'liso', cor: 0xffa24a, brilha: 1 }, q = [[s > 0 ? PI : 0, 0, -s * h], [s > 0 ? -PI / 2 : PI / 2, -s * h, 0]]; // as duas faces viradas para o meio do mapa
  for (const [ry, dx, dz] of q) { const p = (g, o) => m.peca(g.translate(0, 0, .15), x + dx, 0, z + dz, ry, o); const f = new THREE.PlaneGeometry(2.1, 2.62, 3, 4).translate(-3.25, 1.36, .035); p(f, { tex: 'escotilha', ganho: 1.05, neutro: .4 }); for (const a of [-1, 1]) { p(cx(.09, 2.76, .16, -3.25 + a * 1.09, 1.38, .06), E); p(cx(.26, 2.72, .5, a * 1.44, 1.36, .08), A); p(cx(.7, .2, .5, 0, 0, 0).rotateZ(-a * PI / 4).translate(a * 1.16, 2.38, .08), A); p(cx(.12, .26, .1, a * 1.44, 1.75, .36), LZ); } p(cx(3.14, .3, .5, 0, 2.76, .08), A); p(cx(.8, .09, .06, 0, 2.76, .36), LZ); p(cx(2.6, .06, 1.1, 0, .02, .5), { ...E, cor: 0x6e6660 }); for (const a of [2.1, 3.6, 4.75]) p(cx(.16, H - .1, .13, a, H / 2, .05), E); p(cx(h * 2, .12, .12, 0, .32, .05), E); m.luz(x + dx - Math.sin(ry) * -1.1, 2.3, z + dz + Math.cos(ry) * 1.1, 0xff8a3a, .55, 6.5); }
}
export function poeira(m) { // rajadas baixas de pó atravessando o vale
  if (!m.foto('fumaca')) return; const L = []; for (let i = 0; i < 6; i++) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: m.foto('fumaca'), color: 0xc08a64, transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.7 })); o.scale.set(13 + i % 3 * 4, 5 + i % 4, 1); m.cena.add(o); L.push(o); } m.anima.push((dt, t) => L.forEach((o, i) => { const k = (t * (.035 + i % 3 * .008) + H1(i, 2)) % 1; o.position.set(-34 + k * 68, 1.5 + i % 3 * .5, (H1(i, 4) - .5) * 52 + Math.sin(t * .2 + i) * 2); o.material.opacity = Math.sin(k * PI) * .2; }));
}
