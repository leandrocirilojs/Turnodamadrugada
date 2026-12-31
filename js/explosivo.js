// Física das granadas. O anfitrião usa para decidir o estrago e todos usam para desenhar o mesmo voo.
export const PAVIO = 2.1, GRANADA = { dano: 170, raio: 5.2, max: 4, inicio: 2 }, LANCADA = { dano: 125, raio: 4 };
// Víscera (a = 7): bola de carne quase reta. Quem é atingido fica infectado e perde vida aos poucos. dano = respingo em quem está perto
export const VISCERA = { dano: 24, raio: 2.3, vel: 34, praga: 6, cada: .5, dura: 3 };
// Arpão (a = 8): quase reto, crava no que acertar e o cabo traz a presa. puxa = segundos puxando, forca = m/s
export const ARPAO = { vel: 38, puxa: .9, forca: 10.5 };
// anda um passo. g = { x, y, z, vx, vy, vz, a } (a = 5: veio do lança-granadas). Devolve true se bateu em algo
export function passo(M, g, dt) {
  g.vy -= (g.a === 5 ? 9 : g.a === 7 ? 3 : g.a === 8 ? 2.4 : 14) * dt; const v = Math.hypot(g.vx, g.vy, g.vz), d = v * dt; if (v < .05) return false; const X = g.vx / v, Y = g.vy / v, Z = g.vz / v, t = M.raio(g.x, g.y, g.z, X, Y, Z, d + .07);
  if (t >= d + .069) { g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; return false; }
  const k = Math.max(0, t - .07); g.x += X * k; g.y += Y * k; g.z += Z * k; const n = M.normal(g.x + X * .09, g.y + Y * .09, g.z + Z * .09) || (Y < -.5 ? [0, 1, 0] : [Math.abs(X) > Math.abs(Z) ? -Math.sign(X) : 0, 0, Math.abs(X) > Math.abs(Z) ? 0 : -Math.sign(Z)]), p = g.vx * n[0] + g.vy * n[1] + g.vz * n[2];
  if (p < 0) { g.vx = (g.vx - n[0] * p * 1.42) * .74; g.vy = (g.vy - n[1] * p * 1.42) * (n[1] ? 1 : .74); g.vz = (g.vz - n[2] * p * 1.42) * .74; } if (n[1] > 0) { g.vx *= .72; g.vz *= .72; } if (n[1] > 0 && Math.abs(g.vy) < .7) { g.vy = 0; g.vx *= .9; g.vz *= .9; g.y = Math.max(g.y, .07); } return p < -.6;
}
