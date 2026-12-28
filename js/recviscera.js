// Recarga da Víscera em 1ª pessoa: toca os quadros recortados do vídeo (arma, mãos, fumaça e gotas), 80 desenhos em 3 s.
// Todos moram num arquivo só: 4 bytes com o tamanho do índice, o índice em JSON e as imagens em seguida. Só os próximos ficam abertos na memória.
const INI = .1, FIM = .985, NA_FRENTE = 7, FOTO = 1280, SOBRA = 330; // SOBRA = braço prolongado à esquerda da foto, para telas largas
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), passa = (r, a, b) => { const k = lim((r - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
let idx = null, dados = null, pedido = 0, tela = null, ctx = null, posto = -1; const abertos = new Map();
export function carregaViscera() {
  if (pedido) return; pedido = 1;
  fetch('assets/img/visc_rec.bin?v=3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true); idx = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); dados = new Uint8Array(b, 4 + n); for (let i = 0; i < 4; i++) abre(i); }).catch(() => setTimeout(() => { pedido = 0; }, 8000));
}
function abre(i) {
  const q = idx.fr[i]; if (q === undefined || abertos.has(q)) return; const [o, n] = idx.q[q], c = { im: null }, b = new Blob([dados.subarray(o, o + n)], { type: 'image/webp' }); abertos.set(q, c);
  if (window.createImageBitmap) createImageBitmap(b).then(m => { if (abertos.get(q) === c) c.im = m; else m.close(); }).catch(() => abertos.delete(q));
  else { const m = new Image(), u = URL.createObjectURL(b); m.onload = () => { c.im = m; URL.revokeObjectURL(u); }; m.src = u; }
}
// r = quanto da recarga já passou (0 a 1); -1 = guardar
function poe(caixa, r) {
  if (r < 0) { if (tela && posto !== -1) { tela.style.visibility = 'hidden'; posto = -1; } if (idx && abertos.size > 4) { fecha(0, 3); } return; }
  if (!idx) return;
  if (!tela) { tela = document.createElement('canvas'); tela.width = idx.w; tela.height = idx.h; tela.style.cssText = `position:absolute;top:0;height:100%;left:${-SOBRA / FOTO * 100}%;width:${(1 + SOBRA / FOTO) * 100}%;visibility:hidden;transform-origin:62% 50%`; ctx = tela.getContext('2d'); caixa.append(tela); }
  const N = idx.fr.length, i = lim(Math.floor((r - .1) / .88 * N), 0, N - 1); for (let k = 0; k <= NA_FRENTE; k++) abre(i + k); fecha(i - 1, i + NA_FRENTE);
  if (r < INI || r >= FIM) { tela.style.visibility = 'hidden'; return; }
  let k = i; while (k > i - 3 && k >= 0 && !(abertos.get(idx.fr[k]) || {}).im) k--; const q = idx.fr[k], c = abertos.get(q); // o próximo ainda não abriu: segura o anterior
  if (c && c.im && q !== posto) { posto = q; const [, , x, y, w, h] = idx.q[q]; ctx.clearRect(0, 0, tela.width, tela.height); ctx.drawImage(c.im, x, y, w, h); }
  if (posto < 0) return; const e = 1 - passa(r, .1, .165), s = passa(r, .925, .975), f = e + s; // sobe no começo e desce no fim
  tela.style.visibility = 'visible'; tela.style.transform = `translate(${(f * 4).toFixed(2)}%,${(f * 69).toFixed(2)}%) rotate(${(f * 15).toFixed(2)}deg)`;
}
function fecha(a, b) { const usa = new Set(idx.fr.slice(0, 4)); for (let i = Math.max(0, a); i <= b; i++) usa.add(idx.fr[i]); for (const [q, c] of abertos) if (!usa.has(q) && q !== posto) { if (c.im && c.im.close) c.im.close(); abertos.delete(q); } }
export const VISCERA_REC = { baixo: 2.2, desce: 0, borda: 1, fim: .935, dur: .065, cam: [], pronto: () => !!idx, poe,
  trancos: [[.335, 1.6, -1.2, -.8], [.383, -4, 2.8, 1.8], [.645, -1.8, 1, 0], [.795, 1.2, 1, 0], [.845, 3, 2.6, 2.6], [.868, -3, -2.6, -1.6]] };
