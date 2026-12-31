// O trem da madrugada: chega pela via sul do metrô atropelando tudo o que estiver nos trilhos, para, abre as portas e leva a equipe. São três, que se revezam.
// A conta da posição é a mesma no anfitrião e nos outros aparelhos: só depende de quanto tempo faz desde o aviso.
import { V, MONSTROS } from './config.js'; import { R as REC } from './recursos.js'; import { placaDestino, LUZ } from './passagens.js';
export const VIA = 9.02, MEIA = 1.45, ALT = 3.5, AVISO = 5, VEL = 21, BORDA = 29; // via = centro dos trilhos · aviso = segundos até ele sair do túnel
const L0 = 18.48, L1 = 18.24, VAO = .87, PASSO1 = L0 + VAO, PASSO2 = L1 + VAO, PARADA = 28.2, FREIO = 2 * (PARADA + BORDA) / VEL, FICA = 17, ARRANCA = 3.4; // comprimento dos vagões, onde o nariz para e quantos segundos ele espera
export const COMP = L0 + L1 * 2 + VAO * 2, CHEGA = AVISO + FREIO, ABRE = CHEGA + .7, FECHA = CHEGA + FICA - 1.8, SAI = CHEGA + FICA, DURA = SAI + 7.5;
export const VAGAO = ['posto', 'hospital', 'floresta']; // para onde vai cada vagão, da frente para trás
// posição do nariz e velocidade: entra a toda, freia, espera e arranca
const nariz = t => { if (t < AVISO) return -BORDA + (t - AVISO) * VEL; const u = t - AVISO; if (t < CHEGA) return -BORDA + VEL * u - VEL / FREIO * u * u / 2; return t < SAI ? PARADA : PARADA + ARRANCA * (t - SAI) ** 2 / 2; };
export const ritmo = t => t < AVISO ? VEL : t < CHEGA ? VEL * (1 - (t - AVISO) / FREIO) : t < SAI ? 0 : ARRANCA * (t - SAI);
const caixa = (n, d) => { const a = Math.min(n, n - COMP), b = Math.max(n, n - COMP); return d > 0 ? [a, b, .2, ALT, VIA - MEIA, VIA + MEIA] : [-b, -a, .2, ALT, VIA - MEIA, VIA + MEIA]; };
const poeCaixa = (W, t, d) => { const n = nariz(t); W.movel = n > -BORDA - 4 && n - COMP < BORDA + 4 ? caixa(n, d) : null; };
/* Os modelos de trem. Medidas em pixels da folha: w/h = recorte, chao = linha do trilho, nar/fim/ini = pontas dos vagões, perfil = [linha, meia largura], nariz = [linha, coluna], portas e vidro = [começo, fim] */
const MODELOS = [
  { foto: 'trem', luz: 'trem_luz', w: 1192, h: 222, chao: 220, KY: .01606, KZ: .01606, nar: 14, fim: [1165, 1165], ini: 29, base: 164, perfil: [[4, 0], [5, 30], [9, 52], [14, 66], [19, 77], [27, 84], [36, 87], [48, 87], [82, 87], [110, 88], [154, 88], [166, 88]], nariz: [[0, 36], [45, 36], [166, 14]], frente: [1, 224], portas: [[[140, 211], [421, 492], [703, 774], [984, 1055]], [[140, 211], [421, 492], [703, 774], [984, 1055]]], vao: [48, 154], vidro: [36, 110], cab: 0, topo: 0, farol: [[1.32, .92]], lant: [3.02, 1.05], pisca: [1, 1.1, .83] },
  { foto: 'trem2', luz: 'trem2_luz', w: 1224, h: 238, chao: 236, KY: .01582, KZ: .0181, nar: 22, fim: [1189, 1185], ini: 39, base: 182, perfil: [[14, 0], [15, 34], [20, 56], [28, 66], [36, 72], [48, 75], [69, 76], [98, 76], [128, 77], [169, 78], [184, 78]], nariz: [[14, 146], [20, 123], [32, 105], [50, 90], [74, 73], [98, 55], [122, 33], [140, 27], [158, 22], [184, 23]], frente: [-3, 236], portas: [[[199, 282], [461, 544], [722, 804], [980, 1064]], [[170, 253], [436, 519], [703, 787], [969, 1053]]], vao: [69, 169], vidro: [69, 128], cab: 152, topo: 22, farol: [[1.42, .8], [3.02, .12]], lant: [2.56, 1.13], pisca: [1, 1.1, .83] },
];
MODELOS.push({ ...MODELOS[1], foto: 'trem3', pisca: [1.25, .34, .24] }); // o ensanguentado: luz vermelha por dentro
export const MODELOS_N = MODELOS.length;
const passoX = i => i ? -PASSO1 - PASSO2 * (i - 1) : 0, escX = (M, i) => (i ? L1 : L0) / (M.fim[i ? 1 : 0] - (i ? M.ini : M.nar)), noX = (M, i, px) => -(px - (i ? M.ini : M.nar)) * escX(M, i);
// portas do lado da plataforma com o trem parado: { x, i = vagão, d = destino }
export function embarques(k, d) { const M = MODELOS[k], r = []; for (let i = 0; i < 3; i++) for (const [a, b] of M.portas[i ? 1 : 0]) r.push({ x: d * (PARADA + passoX(i) + noX(M, i, (a + b) / 2)), i, d: VAGAO[i] }); return r; }
export const portaPerto = (P, x, y, z, f = 0) => { if (y > 1.2 || z < VIA - MEIA - 1.9 - f || z > VIA) return null; let m = null, l = 1.35 + f; for (const p of P) { const e = Math.abs(p.x - x); if (e < l) { l = e; m = p; } } return m; };
export const naVia = (x, y, z, f = 0) => Math.abs(z - VIA) < MEIA + f && y < 3 && Math.abs(x) < BORDA;

/* ---------- anfitrião: quando passa e quem ele pega ---------- */
export class Trilho {
  constructor(S) { this.S = S; this.mapa = null; this.t = -1; this.falta = 30; this.d = 1; this.k = Math.random() * MODELOS_N | 0; this.pegos = new Set(); }
  // vagão aberto perto deste jogador
  porta(q) { return this.t > ABRE && this.t < FECHA + .8 ? portaPerto(embarques(this.k, this.d), q.x, q.y, q.z, .8) : null; }
  tick(dt) {
    const S = this.S, W = S.mundo; if (this.mapa !== S.mapa) { this.mapa = S.mapa; this.t = -1; this.falta = 18 + Math.random() * 12; } if (S.mapa.id !== 'metro') return;
    if (this.t < 0) { if ((this.falta -= dt) > 0) return; this.t = 0; this.d = Math.random() < .5 ? 1 : -1; this.k = (this.k + 1) % MODELOS_N; this.pegos.clear(); S.todos({ t: 'trem', d: this.d, k: this.k }); // os três se revezam
      return; }
    this.t += dt; const n = nariz(this.t), d = this.d; poeCaixa(W, this.t, d); if (this.t > DURA) { this.t = -1; this.falta = 28 + Math.random() * 20; W.movel = null; return; }
    // os bots saem de cima dos trilhos quando ouvem a buzina
    if (this.t > 1.4) for (const q of S.j.values()) if (q.bot && q.vivo && Math.abs(q.z - VIA) < MEIA + 1) W.anda(q, 0, (q.z > VIA + .4 ? 1 : -1) * 6.5 * dt);
    if (!W.movel) return; const mata = ritmo(this.t) > 2.5, frente = p => mata && p < n + .5 && p > n - 4.2, meio = p => p <= (mata ? n - 4.2 : n + .4) && p > n - COMP; // devagar ou parado, ele só empurra
    for (const q of [...S.j.values()]) {
      if (!q.vivo || !naVia(q.x, q.y, q.z, .2)) continue; const p = q.x * d, centro = mata && !q.bot && meio(p) && Math.abs(q.z - VIA) < MEIA - .3; if ((frente(p) || centro) && S.t >= q.prot) { if (S.h) S.h.morde({ id: -9, tipo: 'trem' }, q, 99999); else S.fere(q, q, 99999, 9, false); if (S.fase !== 'jogo') return; } else if (q.bot && meio(p)) q.z = VIA + (q.z > VIA ? 1 : -1) * (MEIA + .36);
    }
    if (S.h) for (const m of [...S.h.m.values()]) {
      if (!m.vivo || !naVia(m.x, m.y, m.z, m.T.raio * .7)) continue; const p = m.x * d; if (!frente(p) && !meio(p)) continue;
      if (frente(p) && !this.pegos.has(m.id)) { // o prêmio vai para a isca: quem o monstro estava perseguindo
        this.pegos.add(m.id); const g = [...S.j.values()].filter(q => !q.bot), q = g.find(q => q.id === m.alvo) || g.sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]; if (q) S.h.fere(q, m, m.T.chefe ? m.max * .5 : 99999, 9, false); if (S.fase !== 'jogo') return; if (!m.vivo) continue; m.trava = 1.6; m.at = 0; }
      m.z = VIA + (m.z > VIA && m.T.raio < .6 ? 1 : -1) * (MEIA + m.T.raio + .3); m.cam = null;
    }
  }
}

/* ---------- o trem na tela ---------- */
const guardadas = {}; let brilho = null;
function malha(faz) { const p = [], u = [], i = [], g = new THREE.BufferGeometry(); faz((a, b, c, d) => { const n = p.length / 3; for (const q of [a, b, c, d]) { p.push(q[0], q[1], q[2]); u.push(q[3], q[4]); } i.push(n, n + 1, n + 2, n, n + 2, n + 3); }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals(); return g; }
const entre = (T, y) => { for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * Math.max(0, (y - a) / (b - a)); } return T[T.length - 1][1]; };
// ld = lado da plataforma (-1 ou 1), onde as portas são furos com folhas que correm
function pecas(M, ld) {
  const AT = 1264, canto = 15, R = M.perfil, Y = y => (M.chao - y) * M.KY, X = (i, px) => noX(M, i, px), bico = y => entre(M.nariz, y), uv = (px, y, i, H) => [px / M.w, 1 - (i * 376 + y / M.h * 376) / H], [v0, v1] = M.vao; // canto = quina arredondada da frente
  const lado = (i, H, so) => malha(q => { for (const s of [-1, 1]) for (let r = 0; r < R.length - 1; r++) {
    const [y0, w0] = R[r], [y1, w1] = R[r + 1]; if (so && (y0 < M.vidro[0] || y1 > M.vidro[1])) continue; const a0 = i ? M.ini : bico(y0) + canto, a1 = i ? M.ini : bico(y1) + canto, F = M.fim[i], cortes = s === ld && y0 >= v0 && y1 <= v1 ? M.portas[i] : [], z0 = s * w0 * M.KZ, z1 = s * w1 * M.KZ; let e0 = a0, e1 = a1;
    for (const [c, d] of [...cortes, [F, F]]) { q([X(i, e0), Y(y0), z0, ...uv(e0, y0, i, H)], [X(i, c), Y(y0), z0, ...uv(c, y0, i, H)], [X(i, c), Y(y1), z1, ...uv(c, y1, i, H)], [X(i, e1), Y(y1), z1, ...uv(e1, y1, i, H)]); e0 = e1 = d; }
  } });
  const folha = (i, qual, H, so) => malha(q => { for (const [a, b] of M.portas[i]) { const m = (a + b) / 2, [c, d] = qual ? [m, b] : [a, m], y0 = so ? Math.max(v0, M.vidro[0]) : v0, y1 = so ? M.vidro[1] : v1, z = ld * (entre(R, v1) * M.KZ + .022); q([X(i, c), Y(y0), z, ...uv(c, y0, i, H)], [X(i, d), Y(y0), z, ...uv(d, y0, i, H)], [X(i, d), Y(y1), z, ...uv(d, y1, i, H)], [X(i, c), Y(y1), z, ...uv(c, y1, i, H)]); } });
  const tira = (q, i, a, b, y0, y1, z) => q([X(i, a), Y(y0), z, ...uv(a, y0, i, AT)], [X(i, b), Y(y0), z, ...uv(b, y0, i, AT)], [X(i, b), Y(y1), z, ...uv(b, y1, i, AT)], [X(i, a), Y(y1), z, ...uv(a, y1, i, AT)]);
  const baixo = i => malha(q => { for (const s of [-1, 1]) { tira(q, i, !i && M.cab ? M.cab : 0, M.w, M.base, M.h - 1, s * 1.2); if (!i && M.cab) tira(q, i, 0, M.cab, M.base, M.h - 1, s * 78 * M.KZ); if (M.topo) tira(q, i, i ? 0 : 152, M.w, 1, M.topo, s * .62); } });
  const ponta = (ox, dir) => malha(q => { // frente (dir 1) e traseira (dir -1)
    const x0 = X(1, M.fim[1]), [fo, fh] = M.frente, U = (l, y) => [(ox + (93 + l) / 186 * 425) / 2048, 1 - (752 + Math.max(1, y + fo) / fh * 512) / AT], P = (r, k) => { const [y, w] = R[r], l = k * w, c = dir > 0 ? canto * Math.max(0, (Math.abs(k) - .55) / .45) ** 2 : 0; return [dir > 0 ? X(0, bico(y) + c) : x0, Y(y), -dir * l * M.KZ, ...U(l * .965, y)]; };
    for (let r = 0; r < R.length - 1; r++) for (let k = -5; k < 5; k++) q(P(r, k / 5), P(r, (k + 1) / 5), P(r + 1, (k + 1) / 5), P(r + 1, k / 5));
    const b = dir > 0 ? X(0, bico(M.base)) - .06 : x0 + .04, h = 93 * M.KZ; q([b, Y(M.base), dir * h, ...U(-93, M.base)], [b, Y(M.base), -dir * h, ...U(93, M.base)], [b, Y(M.h - 1), -dir * h, ...U(93, M.h - 1)], [b, Y(M.h - 1), dir * h, ...U(-93, M.h - 1)]);
  });
  // por dentro: chão, teto, bancos, barras e janelas do outro lado. Visto pelas portas abertas
  const dentro = i => { const p = [], c = [], n = [], uvs = [], cor = new THREE.Color(), L = i ? L1 : L0, ini = i ? -.12 : X(0, M.portas[0][0][0]) + .5, fim = -L + .12, fd = -ld, y0 = Y(v1) - .03, y1 = Math.min(3.02, Y(R[4][0]));
    const cx = (x, y, z, w, h, d, k, sangue) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), a = g.attributes.position, m = g.attributes.normal; for (let j = 0; j < a.count; j++) { p.push(a.getX(j) + x, a.getY(j) + y, a.getZ(j) + z); n.push(m.getX(j), m.getY(j), m.getZ(j)); const X_ = a.getX(j) + x, Y_ = a.getY(j) + y, Z_ = a.getZ(j) + z; if (Math.abs(m.getY(j)) > .5) uvs.push(X_ * .4, Z_ * .4); else if (Math.abs(m.getZ(j)) > .5) uvs.push(X_ * .4, Y_ * .4); else uvs.push(Z_ * .4, Y_ * .4); const f = sangue ? 1 : .5 + m.getY(j) * .2 + m.getZ(j) * ld * .12; cor.set(k).multiplyScalar(f); c.push(cor.r, cor.g, cor.b); } }, me = (ini + fim) / 2, cp = ini - fim;
    cx(me, y0 - .03, 0, cp, .06, 2.5, 0x4c4a46); cx(me, y1, 0, cp, .06, 2.4, 0xa09c8c); cx(me, (y0 + y1) / 2, fd * 1.26, cp, y1 - y0, .04, 0xb4ac94); for (const x of [ini, fim]) cx(x, (y0 + y1) / 2, 0, .05, y1 - y0, 2.4, 0x8a8470); cx(me, y1 - .05, 0, cp - .6, .04, .22, 0xffffff, 1);
    const ps = M.portas[i]; for (let j = 0; j < ps.length; j++) { const x = X(i, (ps[j][0] + ps[j][1]) / 2), w = 1.3; cx(x, y0 + .95, fd * 1.225, w, 1.9, .03, 0x77756c); for (const s of [-1, 1]) cx(x + s * .32, y0 + 1.3, fd * 1.2, .4, .72, .02, 0x080a0c); cx(x - .5, (y0 + y1) / 2, fd * .25, .045, y1 - y0, .045, 0xd8b030);
      const x2 = j + 1 < ps.length ? X(i, (ps[j + 1][0] + ps[j + 1][1]) / 2) : fim - .2, l = x - x2 - 1.7; if (l > .5) { const m = (x + x2) / 2; cx(m, y0 + .42, fd * .98, l, .08, .5, 0x8c2420); cx(m, y0 + .76, fd * 1.2, l, .56, .07, 0x7c201c); cx(m, y0 + .2, fd * 1, l * .94, .36, .36, 0x2a2a2a); cx(m, y0 + 1.5, fd * 1.225, l * .8, .72, .03, 0x090c0e); cx(m, y0 + 1.95, fd * .72, l, .035, .035, 0xc8c4b8); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  // degraus de ferro que descem quando as portas abrem
  const degraus = i => { const p = [], ix = []; for (const [a, b] of M.portas[i]) for (const [y, z] of [[.3, .56], [.58, .38], [.86, .2]]) { const g = new THREE.BoxGeometry(1.06, .05, .24).translate(X(i, (a + b) / 2), y, ld * (78 * M.KZ + z - .12)), o = p.length / 3; p.push(...g.attributes.position.array); ix.push(...[...g.index.array].map(v => v + o)); if (y < .4) for (const s of [-1, 1]) { const h = new THREE.BoxGeometry(.05, .74, .05).rotateX(-ld * .52).translate(X(i, (a + b) / 2) + s * .53, .62, ld * (78 * M.KZ + .27)), o2 = p.length / 3; p.push(...h.attributes.position.array); ix.push(...[...h.index.array].map(v => v + o2)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const dois = f => [f(0), f(1)]; return { lado: dois(i => lado(i, AT)), luz: dois(i => lado(i, 752, 1)), baixo: dois(baixo), folha: dois(i => [0, 1].map(k => [folha(i, k, AT), folha(i, k, 752, 1)])), dentro: dois(dentro), degraus: dois(degraus), frente: ponta(0, 1), tras: ponta(440, -1) };
}
let mancha = null;
function halo(chao) { if (chao) { if (mancha) return mancha; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(.6, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return mancha = new THREE.CanvasTexture(c); } if (brilho) return brilho; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.09, '#fffbe8'); r.addColorStop(.2, 'rgba(255,240,200,.42)'); r.addColorStop(.5, 'rgba(255,225,170,.1)'); r.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return brilho = new THREE.CanvasTexture(c); }
const foto = k => { const t = new THREE.Texture(REC.tex[k]); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
export class Trem {
  constructor(mapa, cena, d, k = 0, abre = true) {
    this.mapa = mapa; this.cena = cena; this.d = d; this.k = k; this.abre = abre; this.t = 0; this.g = new THREE.Group(); this.carros = []; this.luzes = []; this.buz = 0; this.roda = 0; this.ab = 0; this.folhas = []; this.soAberto = []; this.salao = []; this.pocas = []; const M = MODELOS[k], ld = -d, geo = guardadas[M.luz + ld] = guardadas[M.luz + ld] || pecas(M, ld); this.g.position.z = VIA; this.g.rotation.y = d > 0 ? 0 : Math.PI; this.portas = embarques(k, d);
    const F = REC.tex || {}, t = F[M.foto] ? foto(M.foto) : null, tl = F[M.luz] ? foto(M.luz) : null, sinal = abre && F.passagens ? foto('passagens') : null, sujo = F.concreto ? foto('concreto') : null; if (sujo) sujo.wrapS = sujo.wrapT = THREE.RepeatWrapping; this.fotos = [t, tl, sinal, sujo]; const escuro = new THREE.MeshBasicMaterial({ color: 0x050607 }), ferro = new THREE.MeshBasicMaterial({ color: 0x3a3d40 }), placaM = new THREE.MeshBasicMaterial({ map: sinal, fog: false }); this.mats = [escuro, ferro, placaM]; this.placaM = placaM;
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group(), j = i ? 1 : 0, L = i ? L1 : L0, N = (o = {}) => { const m = new THREE.MeshBasicMaterial({ map: t, color: 0x888888, side: 2, ...o }); m.userData = { liso: 1, escuro: 1 }; this.mats.push(m); return m; }, corpo = N(), chassi = N({ alphaTest: .45 }), P = (g, m, pai = c) => { const o = new THREE.Mesh(g, m); pai.add(o); return o; };
      P(geo.lado[j], corpo); P(geo.baixo[j], chassi); if (!i) P(geo.frente, chassi); { const a = P(geo.tras, chassi); if (!i) a.position.x = L1 - L0; else { const b = P(geo.tras, chassi); b.rotation.y = Math.PI; b.position.x = -L1; } } const b = P(new THREE.BoxGeometry(L - (i ? .7 : 2.6), .5, 1.9), escuro); b.position.set(-L / 2 - (i ? .15 : 1.1), .74, 0); if (i < 2) { const s = P(new THREE.BoxGeometry(VAO + .3, 2.1, 1.7), escuro); s.position.set(-L - VAO / 2, 1.95, 0); }
      const luz = tl && new THREE.MeshBasicMaterial({ map: tl, side: 2, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); if (luz) { this.mats.push(luz); P(geo.luz[j], luz).renderOrder = 2; this.luzes.push(luz); }
      geo.folha[j].forEach(([a, b], q) => { const g = new THREE.Group(); P(a, corpo, g); if (luz) P(b, luz, g).renderOrder = 2; c.add(g); this.folhas.push([g, (q ? -1 : 1) * (M.portas[j][0][1] - M.portas[j][0][0]) / 2 * escX(M, i) * .93]); });
      const sala = new THREE.MeshBasicMaterial({ vertexColors: true, side: 2, map: sujo }); sala.userData = { liso: 1, escuro: 1 }; this.mats.push(sala); const D = P(geo.dentro[j], sala), G = P(geo.degraus[j], ferro); this.salao.push(sala); this.soAberto.push(D, G); D.visible = G.visible = false;
      if (abre) for (const [a, b] of M.portas[j]) { // placa do destino em cima de cada porta e a mancha de luz no chão
        const x = noX(M, i, (a + b) / 2), y = (M.chao - M.vao[0]) * M.KY + .2, z = ld * 78 * M.KZ; if (sinal) { P(new THREE.BoxGeometry(1.3, .35, .08), ferro).position.set(x, y, z + ld * .02); const s = P(placaDestino(VAGAO[i], 1.22, .305), placaM); s.position.set(x, y, z + ld * .065); s.rotation.y = ld > 0 ? 0 : Math.PI; }
        const m = new THREE.MeshBasicMaterial({ map: halo(1), color: LUZ[VAGAO[i]], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), p = P(new THREE.PlaneGeometry(2.5, 3.2).rotateX(-Math.PI / 2), m); this.mats.push(m); p.position.set(x, .03, z + ld * 1.2); p.visible = false; this.pocas.push(p); this.soAberto.push(p); }
      c.position.x = passoX(i); this.g.add(c); this.carros.push({ c, L, m: [corpo, chassi] });
    }
    const S = (cor, tam, x, y, z) => { const m = new THREE.SpriteMaterial({ map: halo(), color: cor, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.set(tam, tam, 1); this.mats.push(m); this.g.add(s); return s; };
    this.farois = M.farol.flatMap(([y, z]) => [-1, 1].map(s => S(0xfff2d0, 1, noX(M, 0, entre(M.nariz, M.chao - y / M.KY)) + .22, y, s * z))); this.lanternas = [-1, 1].map(s => S(0xff1c10, .9, -COMP - .12, M.lant[0], s * M.lant[1]));
    this.sinais = [-1, 1].map(s => { const q = S(0xff2a14, 1.5, 0, 0, 0); this.g.remove(q); q.position.set(s * 28.4, 4.45, VIA); cena.add(q); return q; }); cena.add(this.g); this.farol = { x: 0, y: 0, z: VIA, yaw: d > 0 ? Math.PI / 2 : -Math.PI / 2, pitch: -.03, alc: 34, forca: 1.5 }; this.atualiza(0);
  }
  get v() { return ritmo(this.t); }
  get aberto() { return this.abre && this.t > ABRE && this.t < FECHA; }
  get n() { return nariz(this.t); }
  // ponto do trem mais perto de quem ouve: o som acompanha o trem inteiro
  perto(x) { const n = this.n, p = Math.max(n - COMP, Math.min(n, x * this.d)); return { x: p * this.d, z: VIA }; }
  dist(x, z) { return Math.hypot(this.perto(x).x - x, VIA - z); }
  atualiza(dt) {
    this.t += dt; const n = this.n, d = this.d, W = this.mapa.mundo; poeCaixa(W, this.t, d); this.g.position.x = n * d; this.g.position.y = n > -40 && this.v > .2 ? Math.sin(this.t * 31) * .006 : 0; this.farol.x = (n + .4) * d;
    for (const c of this.carros) { const x = Math.max(-24, Math.min(24, (this.g.position.x + d * (c.c.position.x - c.L / 2)))), l = this.mapa.amostra(x, 2.6, VIA - 2.4); for (const m of c.m) m.color.setRGB(Math.min(1, l.r * .8 + .1), Math.min(1, l.g * .8 + .1), Math.min(1, l.b * .8 + .1)); }
    const P = MODELOS[this.k].pisca; this.luzes.forEach((m, i) => { const f = Math.sin(this.t * 23 + i * 5) + Math.sin(this.t * 37 + i * 3); const k = i === 1 ? (f > .2 ? .95 : .12) : f > -1.5 ? .8 : .25; m.color.setRGB(k * P[0], k * P[1], k * P[2]); });
    // portas: correm para os lados, descem os degraus e mostram o vagão vazio
    const quer = this.aberto && !this.lotado ? 1 : 0; this.ab += Math.max(-dt * 1.5, Math.min(dt * 1.5, quer - this.ab)); const ab = this.ab * this.ab * (3 - 2 * this.ab); for (const [g, m] of this.folhas) g.position.x = m * ab; for (const o of this.soAberto) o.visible = ab > .001; for (const p of this.pocas) p.material.opacity = ab * (.85 + Math.sin(this.t * 3) * .15); this.salao.forEach((m, i) => { const k = (Math.sin(this.t * 19 + i * 4) + Math.sin(this.t * 31 + i * 7) > 1.25 ? .3 : 1); m.color.setRGB(Math.min(1.2, k * P[0]), k * Math.max(.5, Math.min(1, P[1])), k * Math.max(.42, P[2])); }); this.placaM.color.setScalar(Math.sin(this.t * 27) > .97 ? .4 : 1.1);
    const longe = Math.min(1, Math.max(0, (-BORDA - n) / 60)); for (const s of this.farois) { const e = 1.7 + longe * 5; s.scale.set(e, e, 1); s.material.opacity = 1 - longe * .25; } const pisca = this.t < AVISO + .5 && this.t % .5 < .27; for (const s of this.sinais) s.visible = pisca;
    return this.t < DURA;
  }
  solta() { this.mapa.mundo.movel = null; this.cena.remove(this.g, ...this.sinais); for (const m of this.mats) m.dispose(); for (const t of this.fotos) if (t) t.dispose(); }
}
