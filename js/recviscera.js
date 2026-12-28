// Recarga da Víscera em 1ª pessoa, montada com os quadros do vídeo: a arma fica parada e a mão esquerda troca de pose por cima.
// Cada pose desliza até o lugar da próxima e as duas se fundem no meio do caminho. Tudo em pixels da foto de 1344 x 756.
const CX = { murcha: [534, 406, 165, 249], m2: [36, 432, 548, 519], m3: [2, 409, 689, 493], m4: [32, 396, 650, 506], m5: [165, 630, 424, 236], m7: [-109, 576, 643, 321], m8: [31, 426, 560, 534], m9: [-39, 418, 687, 527], m10: [199, 368, 501, 605], m11: [156, 328, 535, 660], bolsa: [505, 318, 192, 273], m12: [-264, 272, 747, 860], m13: [-513, 166, 1110, 1010], m14: [-558, 171, 1288, 1005], m15: [-310, 162, 931, 977], vazia: [332, 268, 1004, 490], mv: [133, 382, 499, 617], 'assets/texturas/fumaca.webp': [560, 40, 300, 300] };
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), sv = k => k * k * (3 - 2 * k), passa = (r, a, b) => sv(lim((r - a) / (b - a), 0, 1));
const ENTRA = [.1, .165], SAI = [.925, .975]; // a arma sobe e desce
// [pose, momento em que ela está no lugar, quanto falta até a próxima: x, y, giro, e se passa direto (1) ou para um instante (0)]
const MAO = [
  [['', .13, [130, -330, 6], 0], ['m2', .205, [119.9, 28.5, 9.7], 0], ['m3', .255, [-21.3, 87.2, 8.1], 0], ['m4', .345, [-99.3, 186, 2.3], 1], ['m5', .378, [-150, 260, -8], 1], ['', .43]],
  [['', .415, [70, -250, 6], 1], ['m7', .47, [-9, -171.6, -13.8], 1], ['m8', .53, [99.8, -5, 8], 0], ['m9', .59, [-24, -53.4, -22.7], 0], ['m10', .64, [-5.1, -12.2, .5], 0], ['m11', .69, [0, 0, 0], 0], ['m11', .727]],
  // daqui em diante a bolsa já está presa na arma (camada própria) e só a mão se mexe
  [['mv', .725, [-202.5, -123.4, .1], 0], ['m12', .765, [74.2, -14.8, 23.1], 1], ['m13', .8, [119.2, 13, 2.4], 0], ['m14', .838, [-67.7, 4.6, -16.2], 1], ['m15', .868, [93.1, 202.9, -4.6], 1], ['mv', .905, [0, 0, 0], 0], ['mv', .98]],
];
const mao = nome => r => {
  for (const L of MAO) for (let i = 0; i < L.length; i++) {
    if (L[i][0] !== nome) continue; const a = L[i - 1], b = L[i], c = L[i + 1], mesma = q => q && q[0] === nome;
    if (a && !mesma(a) && r >= a[1] && r < b[1]) { const k = (r - a[1]) / (b[1] - a[1]), s = (a[3] ? k * .75 + sv(k) * .25 : sv(k)) - 1, op = a[0] ? lim((k - .38) / .16, 0, 1) : 1; if (op > 0) return [a[2][0] * s, a[2][1] * s, a[2][2] * s, op]; }
    if (c && r >= b[1] && r < c[1]) { if (mesma(c)) return [0, 0, 0, 1]; const k = (r - b[1]) / (c[1] - b[1]), s = b[3] ? k * .75 + sv(k) * .25 : sv(k); if (c[0] && k > .54) continue; return [b[2][0] * s, b[2][1] * s, b[2][2] * s, 1]; }
  } return null;
};
// a arma inteira entra por baixo no começo e sai no fim (vale para tudo que está preso nela)
const junto = f => r => { if (r < ENTRA[0] || r >= SAI[1]) return null; const q = f(r); if (!q) return null; const e = 1 - passa(r, ...ENTRA), s = passa(r, ...SAI), k = e + s, B = Math.exp(-(((r - .33) / .02) ** 2)); return [q[0] + 60 * k, q[1] + 520 * k, (q[2] || 0) + 15 * k, q[3] === undefined ? 1 : q[3], (q[4] || 1), q[5]]; };
const quando = (a, b, f) => r => r >= a && r < b ? f ? f(r) : [0, 0, 0, 1] : null;
const pulsa = r => { const a = passa(r, .655, .7), b = Math.max(0, 1 - Math.abs(r - .87) / .03); return a * (1 + .16 * Math.sin(r * 105) * (r < .76 ? 1 : .35)) + b * .55; }; // brilho da bolsa nova
const nuvem = (t, dur, x, y, tam) => r => { const k = (r - t) / dur; return k <= 0 || k >= 1 ? null : [x + k * 34, y - k * 120, k * 55 + t * 400, Math.sin(Math.min(1, k * 2.4) * Math.PI / 2) * (1 - k) * .8, tam * (.35 + k * .95)]; };
const F = 'assets/texturas/fumaca.webp';
export const VISCERA_REC = { pre: 'rec7_', baixo: 2.2, desce: 0, borda: 1, fim: .935, dur: .065,
  trancos: [[.3, 2.2, -1.6, -1.2], [.345, 3.2, -2.6, -2], [.378, -6, 4.2, 2.6], [.6, -2.6, 1.4, .6], [.645, -2.2, 1.2, 0], [.69, 1.2, -.8, 0], [.8, 1.6, 1.4, 0], [.835, 2.4, 3, 3.4], [.868, -4.5, -4.2, -2.4]],
  cam: [
    ['vazia', junto(quando(0, 1))], ['murcha', junto(quando(0, .232, r => { const g = Math.sin(r * 90) * Math.exp(-Math.max(0, r - .165) * 30) * 1.4; return [g * 2, 0, g, 1]; }))], ['mv', junto(mao('mv'))], ['bolsa', junto(quando(.722, .99, r => [0, 0, 0, 1, 1, pulsa(r)]))],
    ...['m2', 'm3', 'm4', 'm5', 'm7', 'm8', 'm9', 'm10'].map(n => [n, junto(mao(n))]), ...['m11', 'm12', 'm13', 'm14', 'm15'].map(n => [n, junto(n === 'm11' ? r => { const q = mao(n)(r); return q && [...q, 1, pulsa(r)]; } : mao(n))]),
    [F, nuvem(.37, .2, -70, 330, .7)], [F, nuvem(.862, .11, 30, 90, 1.5)], [F, nuvem(.866, .1, -230, 60, .9)] ] };
// q = [x, y, giro, opacidade, tamanho, brilho] ou null
export function poeQuadro(m, n, q) {
  const s = m.style; if (!m.dataset.cx) { const [x, y, w, h] = CX[n]; m.dataset.cx = 1; s.inset = 'auto'; s.left = x / 13.44 + '%'; s.top = y / 7.56 + '%'; s.width = w / 13.44 + '%'; s.height = h / 7.56 + '%'; if (!n.includes('/')) s.transformOrigin = `${(672 - x) / w * 100}% ${(378 - y) / h * 100}%`; }
  if (!q) { if (s.visibility !== 'hidden') s.visibility = 'hidden'; return; } const [, , w, h] = CX[n]; s.visibility = 'visible'; s.opacity = q[3] === undefined ? 1 : q[3].toFixed(2); s.transform = `translate(${(q[0] / w * 100).toFixed(2)}%,${(q[1] / h * 100).toFixed(2)}%) rotate(${(q[2] || 0).toFixed(2)}deg)` + (q[4] && q[4] !== 1 ? ` scale(${q[4].toFixed(3)})` : ''); const b = q[5] === undefined ? '' : `brightness(${(.86 + q[5] * .3).toFixed(2)}) saturate(${(.8 + q[5] * .4).toFixed(2)})`; if (m.dataset.b !== b) s.filter = m.dataset.b = b;
}
