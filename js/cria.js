// A Cria: criatura do Ventre. Anda de quatro com as mãos e os pés presos no chão, salta em cima da presa, grita e sai rasgando dos casulos.
import { limita } from './config.js';
const ang = (y, z) => Math.atan2(z, y), volta = a => Math.atan2(Math.sin(a), Math.cos(a)), mola = (a, b, k) => a + (b - a) * Math.min(1, k), suave = (a, b, x) => { x = limita((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const CASCA = { rompe: 1, sai: 2.05, longe: 1.25 }; // o casulo racha com 1 s, ela termina de sair com 2 s, a 1,25 m dele
function medidas(J) { // comprimento e ângulo de cada osso na pose de descanso, vistos de lado
  const o = (a, b) => { const y = b[1] - a[1], z = b[2] - a[2]; return { l: Math.hypot(y, z), a: ang(y, z) }; };
  return { br: o(J.om, J.co), an: o(J.co, J.mao), mao: o(J.mao, J.dedo), co: o(J.cx, J.j), ca: o(J.j, J.pe), pe: o(J.pe, J.ponta), om: [J.om[1] - J.tronco[1], J.om[2] - J.tronco[2]] };
}
// dois ossos alcançando um ponto: devolve o giro de cada um. dobra = +1 cotovelo para trás, -1 joelho para a frente
function alcanca(sy, sz, ty, tz, A, B, dobra) {
  const y = ty - sy, z = tz - sz, D = limita(Math.hypot(y, z), .08, (A.l + B.l) * .995), g = ang(y, z), c = Math.acos(limita((A.l * A.l + D * D - B.l * B.l) / (2 * A.l * D), -1, 1)), a1 = g + dobra * c, a2 = ang(Math.cos(g) * D - Math.cos(a1) * A.l, Math.sin(g) * D - Math.sin(a1) * A.l);
  return [volta(a1 - A.a), volta(a2 - B.a)];
}
export function posaCria(M, dt, e, v, at, jo, D) {
  const o = M.o, J = M.J, c = M.c || (M.c = { m: medidas(J), p: 0, ph: Math.random() * 6, tq: 0, cy: 0, cz: 0, y: 0, z: 0, bo: 0, gr: 0 }), m = c.m, T = M.t, esc = M.T.esc; v /= esc;
  let t = 9; if (M.casca) { t = (performance.now() - M.casca.a) / 1000; if (t > CASCA.sai) M.casca = null; } const dentro = t < CASCA.sai, saiu = suave(1.02, 1.95, t), lon = M.casca && M.casca.lg || CASCA.longe, gr = M.casca && M.casca.lg;
  // bote: abaixa, voa e cai
  let pr = 0, ar = 0; if (M.pu) { M.pu += dt; const k = M.pu - .38; if (k < 0) pr = suave(0, .3, M.pu); else if (k < M.puT) ar = Math.sin(k / M.puT * Math.PI) * .8 + .2; else if (k > M.puT + .12) M.pu = 0; } M.pulo = ar > .2 ? Math.sin(limita((M.pu - .38) / M.puT, 0, 1) * Math.PI) * (.55 + M.puT * .7) : 0;
  c.p = mola(c.p, dentro ? 1 - suave(1.35, 1.95, t) : pr ? -.12 : ar ? .3 : at ? .66 : jo ? .5 : v < .35 ? .24 + Math.sin(T * .7) * .08 : 0, dt * (at || ar ? 13 : 7)); const p = c.p, q = 1 - p;
  // passada: quem está no chão não escorrega
  const s = limita(.15 + v * .055, 0, .34), anda = limita(v / .8, 0, 1) * (ar ? 0 : 1); c.ph += dt * Math.min(4.2, v / (4 * s)); const pe = f => { const u = ((c.ph + f) % 1 + 1) % 1; if (u < .5) return [0, s * (1 - 4 * u) * anda]; const w = (u - .5) * 2; return [Math.sin(w * Math.PI) * .15 * anda, (-s + 2 * s * suave(0, 1, w)) * anda]; };
  const bob = Math.sin(c.ph * Math.PI * 4) * .022 * anda, resp = Math.sin(T * 2.6) * .025, ry = -.29 * Math.max(0, q) - pr * .1 + bob - (at < 0 ? -at * .06 : 0), th = 1.04 * q + resp + bob * 1.5 + (at < 0 ? at * .3 : at * .45) + (jo < 0 ? jo * .35 : jo * .3) - D * .3 + ar * .15, gin = Math.sin(c.ph * Math.PI * 2) * anda;
  o[0].position.set(0, ry, 0); o[0].rotation.set(0, 0, gin * .07); o[1].rotation.set(th, -gin * .13 + (at < 0 ? at * .35 : at * .4) * M.lado, gin * .05 + D * M.lado * .25);
  // cabeça: olha sempre para a frente, com trancos secos
  if ((c.tq -= dt) <= 0) { c.tq = .12 + Math.random() * (Math.random() < .3 ? .15 : 1.3); c.ay = (Math.random() - .5) * .9; c.az = (Math.random() - .5) * 1.1; } const calma = at || jo || ar ? .15 : 1; c.cy = mola(c.cy, c.ay * calma, dt * 22); c.cz = mola(c.cz, c.az * calma, dt * 22); o[2].rotation.set(-th * .9 + .06 + (jo < 0 ? jo * .5 : jo * .25) - (at > 0 ? at * .25 : 0) - ar * .15 + D * .4, c.cy - o[1].rotation.y, c.cz * .6);
  // boca
  if (M.grita > 0) M.grita -= dt; const bo = dentro ? (t > 1.05 && t < 1.95 ? .85 : .1) : M.grita > 0 ? .8 + Math.sin(T * 31) * .06 : at ? .75 : jo ? .9 : ar || pr ? .85 : .1 + Math.max(0, Math.sin(T * 1.9 + M.ph)) * .16 + D * .4; c.bo = mola(c.bo, bo, dt * 15); o[13].rotation.x = c.bo;
  if (M.mae) { // ventre que bate, auréola que gira, véu que balança
    const f = 1 + (1 - M.res) * .9, u = T * f * 1.15 % 1, bt = Math.exp(-(((u - .1) / .055) ** 2)) + .7 * Math.exp(-(((u - .33) / .07) ** 2)), gr_ = M.grita > 0 ? Math.sin(T * 26) * .05 + .08 : 0; M.bate = bt; const w = 1 + Math.sin(T * 1.3) * .025 + bt * .035 + gr_; o[16].scale.set(w, w * (1 + bt * .015), w); o[16].rotation.set(Math.sin(T * 1.9) * .05 - bob, gin * .07, Math.sin(T * 1.1) * .05);
    c.hr = (c.hr || 0) + dt * (.22 + (M.grita > 0 ? 3.2 : 0) + (at || jo ? .9 : 0) + (1 - M.res) * .5); o[17].rotation.set(-.12 + Math.sin(T * .8) * .06, Math.sin(T * .53) * .1, c.hr); o[18].rotation.set(-.32 * q + Math.sin(T * 1.7) * .09 - v * .05, 0, Math.sin(T * 1.25) * .12 - gin * .16);
  }
  const C = Math.cos(th), Z = Math.sin(th), sy = J.tronco[1] + ry + m.om[0] * C - m.om[1] * Z, sz = J.tronco[2] + m.om[0] * Z + m.om[1] * C, hy = J.cx[1] + ry, hz = J.cx[2], livre = Math.max(suave(.28, .62, p), ar, dentro ? 1 - suave(1.5, 1.95, t) : 0);
  for (const i of [0, 1]) {
    const l = i ? 1 : -1, principal = l === M.lado, [ly, lz] = pe(i ? 0 : .5), k = principal ? 1 : .8, r = alcanca(sy, sz, .11 + ly, sz + .13 + lz + (v < .35 && principal ? .12 : 0), m.br, m.an, 1);
    let a = r[0] - th, b = r[1] - r[0], h = volta(ang(-.3, 1) - m.mao.a) - r[1]; // no chão: a palma assenta e as garras apontam para a frente
    const fa = (dentro ? -1.5 + suave(1.3, 1.9, t) * .4 + i * .3 : ar ? -1.7 : -.45 + (at < 0 ? at * 2 * k : at * -.35) + (jo ? .5 : 0) + Math.sin(T * 2 + i * 2) * .08) - th * .75, fb = ar ? -.15 : dentro ? -.5 : -.75 + (at > 0 ? at * .55 : 0), fh = at < 0 || ar ? -.55 : -.25;
    o[3 + i].rotation.set(a + (fa - a) * livre, 0, l * (.34 * (1 - livre) + (at < 0 ? -at * .45 * k : at > 0 ? -at * .35 : ar ? .12 : .12) * livre)); o[5 + i].rotation.set(b + (fb - b) * livre, 0, -l * .3 * (1 - livre)); o[14 + i].rotation.set(h + (fh - h) * livre, 0, l * -.06);
    const [py, pz] = pe(i ? .5 : 0), g = alcanca(hy, hz, .21 + py, hz - .02 + pz + ar * -.45 + q * .05, m.co, m.ca, -1); // o pé anda na ponta dos dedos
    o[7 + i].rotation.set(g[0], 0, l * (.1 + .24 * Math.max(0, q))); o[9 + i].rotation.set(g[1] - g[0], 0, -l * .12 * q); o[11 + i].rotation.set(-g[1] + ar * .8, 0, -l * .1 * q);
  }
  // posição do corpo inteiro: salto, saída do casulo ou subida do chão
  const y0 = M.nasce < 1 && !M.semChao ? -((1 - M.nasce) ** 2) * M.alt / esc * .95 : 0, k = 1 - saiu; M.malha.position.set(0, M.pulo / esc + y0 + (dentro ? k * (gr ? 3 : .42) / esc : 0), dentro ? -lon / esc * k : 0); M.malha.scale.setScalar(dentro ? 1 - k * (1 - Math.min(1, (gr ? 2 : .82) / esc)) : 1); M.oculto = dentro && t < CASCA.rompe; M.malha.visible = !M.oculto; M.sombra.visible = !M.oculto && M.nasce > .4; const f = 1 - Math.min(.6, M.pulo * .5); M.sombra.scale.setScalar(f);
}
export function caiCria(M, dt) { const o = M.o, k = Math.min(1, dt * 9); if (M.mae) { M.bate = 0; const w = Math.max(.72, o[16].scale.x - dt * .09); o[16].scale.setScalar(w); o[17].rotation.x += (.9 - o[17].rotation.x) * Math.min(1, dt * 1.6); } M.malha.visible = true; M.oculto = false; M.malha.scale.setScalar(1); o[0].position.y += (0 - o[0].position.y) * k; o[1].rotation.y *= 1 - k; o[2].rotation.z *= 1 - k; o[13].rotation.x += (.7 - o[13].rotation.x) * k; for (const i of [14, 15]) o[i].rotation.x += (-.9 - o[i].rotation.x) * k; }
