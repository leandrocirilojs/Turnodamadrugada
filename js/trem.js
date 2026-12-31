// O trem da madrugada: de tempos em tempos passa pela via sul do metrô e atropela tudo o que estiver nos trilhos.
// A conta da posição é a mesma no anfitrião e nos outros aparelhos: só depende de quanto tempo faz desde o aviso.
import { V, MONSTROS } from './config.js'; import { R as REC } from './recursos.js';
export const VIA = 9.02, MEIA = 1.45, ALT = 3.5, AVISO = 5, VEL = 21, BORDA = 29; // via = centro dos trilhos · aviso = segundos até ele sair do túnel
const K = ALT / 218, NAR = 14, FIMC = 1165, INI2 = 29, VAO = 54, PASSO1 = (FIMC - NAR + VAO) * K, PASSO2 = (FIMC - INI2 + VAO) * K;
export const COMP = PASSO1 + PASSO2 * 2 - VAO * K, DURA = AVISO + (BORDA * 2 + COMP + 45) / VEL;
const nariz = t => -BORDA + (t - AVISO) * VEL; // ao longo do sentido dele
const caixa = (n, d) => { const a = Math.min(n, n - COMP), b = Math.max(n, n - COMP); return d > 0 ? [a, b, .2, ALT, VIA - MEIA, VIA + MEIA] : [-b, -a, .2, ALT, VIA - MEIA, VIA + MEIA]; };
const poeCaixa = (W, t, d) => { const n = nariz(t); W.movel = n > -BORDA - 4 && n - COMP < BORDA + 4 ? caixa(n, d) : null; };
export const naVia = (x, y, z, f = 0) => Math.abs(z - VIA) < MEIA + f && y < 3 && Math.abs(x) < BORDA;

/* ---------- anfitrião: quando passa e quem ele pega ---------- */
export class Trilho {
  constructor(S) { this.S = S; this.mapa = null; this.t = -1; this.falta = 30; this.d = 1; this.pegos = new Set(); }
  tick(dt) {
    const S = this.S, W = S.mundo; if (this.mapa !== S.mapa) { this.mapa = S.mapa; this.t = -1; this.falta = 24 + Math.random() * 14; } if (S.mapa.id !== 'metro') return;
    if (this.t < 0) { if ((this.falta -= dt) > 0) return; this.t = 0; this.d = Math.random() < .5 ? 1 : -1; this.pegos.clear(); S.todos({ t: 'trem', d: this.d }); return; }
    this.t += dt; const n = nariz(this.t), d = this.d; poeCaixa(W, this.t, d); if (this.t > DURA) { this.t = -1; this.falta = 42 + Math.random() * 30; W.movel = null; return; }
    // os bots saem de cima dos trilhos quando ouvem a buzina
    if (this.t > 1.4) for (const q of S.j.values()) if (q.bot && q.vivo && Math.abs(q.z - VIA) < MEIA + 1) W.anda(q, 0, (q.z > VIA + .4 ? 1 : -1) * 6.5 * dt);
    if (!W.movel) return; const frente = p => p < n + .5 && p > n - 4.2, meio = p => p <= n - 4.2 && p > n - COMP;
    for (const q of [...S.j.values()]) {
      if (!q.vivo || !naVia(q.x, q.y, q.z, .2)) continue; const p = q.x * d, centro = !q.bot && meio(p) && Math.abs(q.z - VIA) < MEIA - .3; if ((frente(p) || centro) && S.t >= q.prot) { if (S.h) S.h.morde({ id: -9, tipo: 'trem' }, q, 99999); else S.fere(q, q, 99999, 9, false); if (S.fase !== 'jogo') return; } else if (q.bot && meio(p)) q.z = VIA + (q.z > VIA ? 1 : -1) * (MEIA + .36);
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
// contorno do corte do vagão: [linha da foto, meia largura], em pixels
const PERFIL = [[4, 0], [5, 30], [9, 52], [14, 66], [19, 77], [27, 84], [36, 87], [58, 87], [82, 87], [110, 88], [138, 88], [166, 88]], RECUO = y => Math.max(NAR, 36 - Math.max(0, y - 45) * .2), Y = y => (220 - y) * K;
let geo = null, brilho = null;
function malha(faz) { const p = [], u = [], i = [], g = new THREE.BufferGeometry(); faz((a, b, c, d) => { const n = p.length / 3; for (const q of [a, b, c, d]) { p.push(q[0], q[1], q[2]); u.push(q[3], q[4]); } i.push(n, n + 1, n + 2, n, n + 2, n + 3); }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals(); return g; }
function pecas() {
  const AT = 1264, uv = (px, y, i, H = AT) => [px / 1192, 1 - (i * 376 + y / 222 * 376) / H], canto = 15; // canto = quina arredondada da frente
  const lado = (i, H, so) => malha(q => { for (const s of [-1, 1]) for (let r = so ? 6 : 0; r < (so ? 9 : PERFIL.length - 1); r++) { const [y0, w0] = PERFIL[r], [y1, w1] = PERFIL[r + 1], a0 = i ? INI2 : RECUO(y0) + canto, a1 = i ? INI2 : RECUO(y1) + canto, X = px => -(px - (i ? INI2 : NAR)) * K; q([X(a0), Y(y0), s * w0 * K, ...uv(a0, y0, i, H)], [X(FIMC), Y(y0), s * w0 * K, ...uv(FIMC, y0, i, H)], [X(FIMC), Y(y1), s * w1 * K, ...uv(FIMC, y1, i, H)], [X(a1), Y(y1), s * w1 * K, ...uv(a1, y1, i, H)]); } });
  const baixo = i => malha(q => { const X = px => -(px - (i ? INI2 : NAR)) * K; for (const s of [-1, 1]) q([X(0), Y(164), s * 1.2, ...uv(0, 164, i)], [X(1192), Y(164), s * 1.2, ...uv(1192, 164, i)], [X(1192), Y(221), s * 1.2, ...uv(1192, 221, i)], [X(0), Y(221), s * 1.2, ...uv(0, 221, i)]); });
  const ponta = (ox, x0, dir) => malha(q => { // frente (dir 1) e traseira (dir -1)
    const P = (r, k) => { const [y, w] = PERFIL[r], l = k * w, c = dir > 0 ? canto * Math.max(0, (Math.abs(k) - .55) / .45) ** 2 : 0, X = dir > 0 ? -(RECUO(y) + c - NAR) * K : x0; return [X, Y(y), -dir * l * K, (ox + (93 + l * .965) / 186 * 425) / 2048, 1 - (752 + (y + 1) / 224 * 512) / AT]; };
    for (let r = 0; r < PERFIL.length - 1; r++) for (let k = -5; k < 5; k++) q(P(r, k / 5), P(r, (k + 1) / 5), P(r + 1, (k + 1) / 5), P(r + 1, k / 5));
    const b = dir > 0 ? -.1 : x0 + .04, U = (px, y) => [(ox + px / 186 * 425) / 2048, 1 - (752 + (y + 1) / 224 * 512) / AT]; q([b, Y(164), dir * 93 * K, ...U(0, 164)], [b, Y(164), -dir * 93 * K, ...U(186, 164)], [b, Y(222), -dir * 93 * K, ...U(186, 222)], [b, Y(222), dir * 93 * K, ...U(0, 222)]);
  });
  return { lado: [lado(0, AT), lado(1, AT)], luz: [lado(0, 752, 1), lado(1, 752, 1)], baixo: [baixo(0), baixo(1)], frente: ponta(0, 0, 1), tras: ponta(440, -(FIMC - INI2) * K, -1) };
}
function halo() { if (brilho) return brilho; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.09, '#fffbe8'); r.addColorStop(.2, 'rgba(255,240,200,.42)'); r.addColorStop(.5, 'rgba(255,225,170,.1)'); r.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return brilho = new THREE.CanvasTexture(c); }
const foto = k => { const t = new THREE.Texture(REC.tex[k]); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
export class Trem {
  constructor(mapa, cena, d) {
    this.mapa = mapa; this.cena = cena; this.d = d; this.t = 0; this.g = new THREE.Group(); this.carros = []; this.luzes = []; this.buz = 0; this.roda = 0; const F = REC.tex && REC.tex.trem; this.g.position.z = VIA; this.g.rotation.y = d > 0 ? 0 : Math.PI; geo = geo || pecas();
    const t = F ? foto('trem') : null, tl = REC.tex && REC.tex.trem_luz ? foto('trem_luz') : null; this.fotos = [t, tl]; const escuro = new THREE.MeshBasicMaterial({ color: 0x050607 }); this.mats = [escuro];
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group(), k = i ? 1 : 0, M = (o = {}) => { const m = new THREE.MeshBasicMaterial({ map: t, color: 0x888888, side: 2, ...o }); m.userData = { liso: 1, escuro: 1 }; this.mats.push(m); return m; }, corpo = M(), chassi = M({ alphaTest: .45 }), P = (g, m) => { const o = new THREE.Mesh(g, m); c.add(o); return o; };
      P(geo.lado[k], corpo); P(geo.baixo[k], chassi); if (!i) P(geo.frente, chassi); if (i === 2) P(geo.tras, chassi); const L = (FIMC - (i ? INI2 : NAR)) * K, b = P(new THREE.BoxGeometry(L - .7, .5, 1.9), escuro); b.position.set(-L / 2 - .15, .78, 0); if (i < 2) { const s = P(new THREE.BoxGeometry(VAO * K + .3, 2.1, 1.7), escuro); s.position.set(-L - VAO * K / 2, 1.95, 0); }
      if (tl) { const m = new THREE.MeshBasicMaterial({ map: tl, side: 2, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.mats.push(m); P(geo.luz[k], m).renderOrder = 2; this.luzes.push(m); }
      c.position.x = i ? -PASSO1 - PASSO2 * (i - 1) : 0; this.g.add(c); this.carros.push({ c, L, m: [corpo, chassi] });
    }
    const S = (cor, tam, x, y, z) => { const m = new THREE.SpriteMaterial({ map: halo(), color: cor, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.set(tam, tam, 1); this.mats.push(m); this.g.add(s); return s; };
    this.farois = [-1, 1].map(s => S(0xfff2d0, 1, .22, 1.32, s * .92)); this.lanternas = [-1, 1].map(s => S(0xff1c10, .9, -COMP - .12, 3.02, s * 1.05));
    this.sinais = [-1, 1].map(s => { const q = S(0xff2a14, 1.5, 0, 0, 0); this.g.remove(q); q.position.set(s * 28.4, 4.45, VIA); cena.add(q); return q; }); cena.add(this.g); this.farol = { x: 0, y: 0, z: VIA, yaw: d > 0 ? Math.PI / 2 : -Math.PI / 2, pitch: -.03, alc: 34, forca: 1.5 }; this.atualiza(0);
  }
  get n() { return nariz(this.t); }
  // ponto do trem mais perto de quem ouve: o som acompanha o trem inteiro
  perto(x) { const n = this.n, p = Math.max(n - COMP, Math.min(n, x * this.d)); return { x: p * this.d, z: VIA }; }
  dist(x, z) { return Math.hypot(this.perto(x).x - x, VIA - z); }
  atualiza(dt) {
    this.t += dt; const n = this.n, d = this.d, W = this.mapa.mundo; poeCaixa(W, this.t, d); this.g.position.x = n * d; this.g.position.y = n > -40 ? Math.sin(this.t * 31) * .006 : 0; this.farol.x = (n + .4) * d;
    for (const c of this.carros) { const x = Math.max(-24, Math.min(24, (this.g.position.x + d * (c.c.position.x - c.L / 2)))), l = this.mapa.amostra(x, 2.6, VIA - 2.4); for (const m of c.m) m.color.setRGB(Math.min(1, l.r * .8 + .1), Math.min(1, l.g * .8 + .1), Math.min(1, l.b * .8 + .1)); }
    this.luzes.forEach((m, i) => { const f = Math.sin(this.t * 23 + i * 5) + Math.sin(this.t * 37 + i * 3); m.color.setScalar(i === 1 ? (f > .2 ? .95 : .12) : f > -1.5 ? .8 : .25); });
    const longe = Math.min(1, Math.max(0, (-BORDA - n) / 60)); for (const s of this.farois) { const e = 1.7 + longe * 5; s.scale.set(e, e, 1); s.material.opacity = 1 - longe * .25; } const pisca = this.t < AVISO + .5 && this.t % .5 < .27; for (const s of this.sinais) s.visible = pisca;
    return this.t < DURA;
  }
  solta() { this.mapa.mundo.movel = null; this.cena.remove(this.g, ...this.sinais); for (const m of this.mats) m.dispose(); for (const t of this.fotos) if (t) t.dispose(); }
}
