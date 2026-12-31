// Comportas da nave: alguém puxa a alavanca, o alarme toca e o vácuo suga para o espaço tudo o que estiver na frente.
import { V, limita } from './config.js';
const SX = 21, LARG = 3, ALT = 2.8; // parede de fora, largura e altura da porta
// x = parede, z = meio da porta, n = para onde ela olha (para dentro), al = alavanca
export const COMPORTAS = [{ x: SX, z: 16.5, n: -1, al: 14.1 }, { x: -SX, z: 11, n: 1, al: 13.4 }];
export const ALARME = 3, ABERTA = 5.2, FIM = ALARME + ABERTA, RECARGA = 45, ALCANCE = 15.5;
export const aberta = t => t >= ALARME && t < FIM;
export const naAlavanca = (P, x, y, z, f = 0) => y < 1 && Math.hypot(P.x + P.n * .7 - x, P.al - z) < 1.35 + f;
// força do vento num ponto: [direção x, direção z, m/s, distância] ou null. Parede no caminho protege
export function puxao(W, P, x, y, z, t) {
  const tx = P.x + P.n * .3, dx = tx - x, dz = P.z - z, d = Math.hypot(dx, dz) || .01; if (d > ALCANCE || Math.abs(x) > SX) return null; if (d > 1.5 && !W.ve(x, y + 1.25, z, P.x + P.n * .6, 1.5, P.z)) return null;
  return [dx / d, dz / d, Math.max(0, 13 - d * .74) * limita((t - ALARME) / .5, 0, 1), d];
}

/* ---------- anfitrião ---------- */
export class Vacuo {
  constructor(S) { this.S = S; this.mapa = null; this.t = []; this.quem = []; this.pegos = new Set(); }
  resumo() { return this.S.mapa && this.S.mapa.comportas ? this.t.map(t => Math.round(t * 100) / 100) : 0; }
  abre(q, i) { const S = this.S, P = (S.mapa.comportas || [])[i]; if (!P || !q.vivo || S.voo || !(this.t[i] < 0) || !naAlavanca(P, q.x, q.y, q.z, .8)) return; this.t[i] = 0; this.quem[i] = q.id; this.pegos.clear(); S.todos({ t: 'comp', i, id: q.id }); }
  tick(dt) {
    const S = this.S, W = S.mundo, L = S.mapa.comportas; if (this.mapa !== S.mapa) { this.mapa = S.mapa; this.t = (L || []).map(() => -1); } if (!L) return;
    for (let i = 0; i < L.length; i++) {
      if (this.t[i] < 0) continue; const P = L[i], t = this.t[i] += dt; P.bloco[7] = aberta(t); if (t > RECARGA) this.t[i] = -1; if (!aberta(t)) continue;
      const g = [...S.j.values()], dono = S.j.get(this.quem[i]) || g.find(q => !q.bot) || g[0], boca = (o, f) => Math.abs(o.x) > SX - f && o.x * P.x > 0 && Math.abs(o.z - P.z) < LARG / 2 + .1;
      for (const q of g) {
        if (!q.vivo) continue; if (q.bot) { const u = puxao(W, P, q.x, q.y, q.z, t); if (u && !(S.h && u[3] < 3.6)) W.anda(q, u[0] * u[2] * .6 * dt, u[1] * u[2] * .6 * dt); }
        if (boca(q, .75) && S.t >= q.prot && !(q.bot && S.h)) { if (S.h) S.h.morde({ id: -10, tipo: 'vacuo' }, q, 99999); else S.fere(dono, q, 99999, 10, false); if (S.fase !== 'jogo') return; }
      }
      if (S.h) for (const m of [...S.h.m.values()]) {
        if (!m.vivo) continue; const u = puxao(W, P, m.x, m.y, m.z, t); if (!u) continue; const v = u[2] * (m.T.chefe ? .3 : m.T.pesado ? .6 : 1); if (v < 1.2) continue; if (this.pegos.has(m.id)) continue; const x = m.x, z = m.z;
        m.vac = S.t + .12; m.at = m.sal = 0; m.cam = null; m.y += (Math.min(1.15, Math.max(0, 9 - u[3]) * .3) - m.y) * Math.min(1, dt * (m.y > 1.2 ? .8 : 5)); W.anda(m, u[0] * v * dt, u[1] * v * dt); if (Math.hypot(m.x - x, m.z - z) < v * dt * .3) m.y = Math.min(2, m.y + dt * 3); m.vx = (m.x - x) / dt; m.vz = (m.z - z) / dt;
        if (boca(m, .9)) { this.pegos.add(m.id); if (dono) S.h.fere(dono, m, m.T.chefe ? m.max * .4 : 99999, 10, false); if (S.fase !== 'jogo') return; if (m.vivo) { m.y = 0; m.trava = 1.4; m.vac = 0; } } // o chefão se segura no batente, mas sai machucado
      }
    }
  }
}

/* ---------- na nave: o que se vê ---------- */
export function poeComportas(m, textura) {
  const C = m.comportas = COMPORTAS.map(P => ({ ...P, t: -1 })), nada = { solido: false }, vis = [];
  for (const P of C) {
    const s = -P.n, F = { ...nada, cor: 0x7c868e }; m.mundo.bloco(P.x, P.z, .3, LARG, 0, ALT); P.bloco = m.mundo.blocos[m.mundo.blocos.length - 1]; P.bloco[7] = false;
    for (const l of [-1, 1]) { m.caixa(P.x + P.n * .12, P.z + l * (LARG / 2 + .14), .46, .3, 0, ALT + .28, 'metal', F); m.caixa(P.x + s * 1.2, P.z + l * (LARG / 2 + .1), 2.1, .2, 0, ALT + .1, 'metal', { ...nada, cor: 0x565e66 }); for (let y = .15; y < ALT; y += .42) m.caixa(P.x + P.n * .36, P.z + l * (LARG / 2 + .14), .02, .3, y, .2, 'liso', { ...nada, cor: 0xd8a820 }); }
    m.caixa(P.x + P.n * .12, P.z, .46, LARG + .58, ALT, .3, 'metal', F); m.caixa(P.x + s * 1.2, P.z, 2.1, LARG + .3, ALT, .12, 'metal', { ...nada, cor: 0x565e66 }); m.caixa(P.x + s * 1.2, P.z, 2.1, LARG + .3, -.12, .12, 'metal', { ...nada, cor: 0x565e66 });
    for (let i = 0; i < 5; i++) m.caixa(P.x + P.n * (.5 + i * .34), P.z, .12, LARG - .2, 0, .014, 'liso', { ...nada, cor: i % 2 ? 0x15171a : 0xd8a820 });
    m.caixa(P.x + P.n * .24, P.al, .22, .5, .75, .8, 'metal', { ...nada, cor: 0x8a3026 }); m.caixa(P.x + P.n * .36, P.al, .02, .34, .82, .5, 'liso', { ...nada, cor: 0x101316 }); m.luz(P.x + P.n * 1, 2.6, P.al, 0xffb070, .5, 5);
  }
  m.anima.push((dt, t) => {
    if (!vis.length) for (const P of C) { // folhas, alavanca, lâmpada e giroflex: montados no primeiro quadro
      const G = new THREE.Group(), l = m.amostra(P.x + P.n * 1.5, 1.5, P.z), cor = new THREE.Color(Math.min(1, l.r * .6 + .08), Math.min(1, l.g * .6 + .08), Math.min(1, l.b * .6 + .09)), M = new THREE.MeshBasicMaterial({ map: textura('metal'), color: cor }), A = new THREE.MeshBasicMaterial({ color: 0xc89a20 }), E = new THREE.MeshBasicMaterial({ color: 0x0a0c0e }), H = halo(), S = (c, e) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: H, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.scale.set(e, e, 1); G.add(s); return s; }; M.userData = { liso: 1, escuro: 1 };
      const fo = [-1, 1].map(s => { const g = new THREE.Group(), b = (x, y, z, w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); }; b(0, ALT / 2, s * LARG / 4, .16, ALT, LARG / 2, M); for (const y of [.5, 1.4, 2.3]) b(P.n * .1, y, s * LARG / 4, .06, .14, LARG / 2 - .16, M); b(P.n * .1, 1.75, s * LARG / 4, .05, .42, .62, E); b(P.n * .085, ALT / 2, s * .07, .02, ALT, .1, A); g.position.set(P.x, 0, P.z); g.userData.s = s; G.add(g); return g; });
      const al = new THREE.Group(), h = new THREE.Mesh(new THREE.BoxGeometry(.05, .46, .05), new THREE.MeshBasicMaterial({ color: 0xb8bcc0 })), k = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd02818 })); h.position.y = .23; k.position.y = .48; al.add(h, k); al.position.set(P.x + P.n * .4, 1.05, P.al); G.add(al);
      const lamp = S(0x40ff80, .5); lamp.position.set(P.x + P.n * .42, 1.72, P.al); const gir = [-1, 1].map(l => { const s = S(0xff2010, 2.2); s.position.set(P.x + P.n * .5, ALT + .5, P.z + l * 1.4); return s; }); m.cena.add(G); vis.push({ P, fo, al, lamp, gir, ab: 0 });
      if (!m.detrito) { const n = 90, g = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .13), new THREE.MeshBasicMaterial({ color: 0xa8a498, side: 2 }), n); g.frustumCulled = false; g.visible = false; g.p = Array.from({ length: n }, () => ({ k: Math.random(), a: Math.random(), y: Math.random(), v: .6 + Math.random() * .8 })); m.detrito = g; m.cena.add(g); }
    }
    let venta = null; for (const v of vis) {
      const { P } = v, T = P.t, ab = aberta(T), al = T >= 0 && T < FIM, alvo = ab ? 1 : 0; if (ab) venta = P; v.ab += limita(alvo - v.ab, -dt * 1.6, dt * 2.6); for (const f of v.fo) f.position.z = P.z + f.userData.s * v.ab * (LARG / 2 - .06); v.al.rotation.z += ((al ? 1 : 0) * P.n * -2 + P.n * -.35 - v.al.rotation.z) * Math.min(1, dt * 9);
      v.lamp.material.color.setHex(T < 0 ? 0x40ff80 : al ? 0xffffff : 0xff3018); v.lamp.material.opacity = T < 0 ? .8 + Math.sin(t * 3) * .2 : .8; v.gir.forEach((s, i) => { s.visible = al; s.material.opacity = Math.max(0, Math.sin(t * 9 + i * Math.PI)); });
    }
    const D = m.detrito; if (D) { D.visible = !!venta; if (venta) { const P = venta, M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), um = V(1, 1, 1); D.p.forEach((o, i) => { o.k += dt * o.v * (.35 + o.k * 1.6); if (o.k > 1.25) { o.k = 0; o.a = Math.random(); o.y = Math.random(); } const r = (1 - o.k) * 11, a = (o.a - .5) * 2.3 * Math.max(0, 1 - o.k * .8); e.set(t * 7 * o.v + i, t * 5 + i, i); M4.compose(V(P.x + P.n * r * Math.cos(a), .3 + (o.y * 2.6) * (1 - o.k * .4), limita(P.z + r * Math.sin(a), 8.6, 24.6)), q.setFromEuler(e), um); D.setMatrixAt(i, M4); }); D.instanceMatrix.needsUpdate = true; } }
  });
}
let hl = null; function halo() { if (hl) return hl; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.18, 'rgba(255,255,255,.7)'); r.addColorStop(.5, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return hl = new THREE.CanvasTexture(c); }
export const brilhoDe = halo;
