// Luneta da nave: quem segura a mira em Marte mergulha da órbita até o chão; em Saturno, viaja até os anéis.
// Os vídeos começam no planeta inteiro. Cada um entra no ponto em que o planeta tem o mesmo tamanho que na luneta.
const V3 = THREE.Vector3, lim = (v, a, b) => Math.max(a, Math.min(b, v)), ESPERA = .9, AUMENTO = 1.35;
// tam = [segundo, centro x, centro y, raio] do planeta em cada momento do vídeo, em pixels de 1280 x 720. alt = [segundo, metros]
const ASTROS = {
  marte: { nome: 'MARTE', video: 'marte_mergulho.mp4', vel: 1.15, dura: 10, medida: 'ALT', chegou: 'SUPERFÍCIE',
    tam: [[0, 642.6, 414.6, 341.7], [.83, 639.4, 425.9, 362.7], [1.67, 635.9, 438.7, 389], [2.5, 631.9, 455, 424.6], [3.33, 628.2, 479.1, 480.6], [3.75, 625.4, 495.5, 523.8], [4.25, 622, 522.6, 605]],
    alt: [[0, 17e6], [2.5, 1.1e7], [4.25, 4.2e6], [4.9, 1.2e5], [5.4, 9e3], [6.5, 1800], [7.5, 260], [8.4, 34], [9.3, 5], [10, 1.2]] },
  saturno: { nome: 'SATURNO', video: 'saturno_mergulho.mp4', vel: 1.7, dura: 20, medida: 'DIST', chegou: 'ANÉIS DE GELO E ROCHA', desce: [15.5, .24, 1.8], // no fim a luneta desce para os anéis: [segundo, quanto abaixo do meio, aumento]
   
    tam: [[0, 581.5, 378.5, 174], [2.5, 578.3, 382, 200], [5, 576.3, 387, 241], [7.5, 569, 393.5, 290], [10, 559.4, 401.1, 343], [12.5, 551.8, 409.5, 394]],
    alt: [[0, 9.6e8], [5, 5.2e8], [10, 2.9e8], [15, 1.7e8], [17.5, 9e7], [20, 7.4e7]] },
};
const entre = (T, t, f) => { let i = 0; while (i < T.length - 2 && t > T[i + 1][0]) i++; return f(T[i], T[i + 1], lim((t - T[i][0]) / (T[i + 1][0] - T[i][0]), 0, 1)); };
let caixa = null, txt = null, mirando = 0, on = null, desde = 0, ini = null, hpAnt = 0, folga = 0; const V_ = {}; // V_ = vídeo de cada astro
function traz(quem) {
  if (!caixa) { caixa = document.createElement('div'); caixa.id = 'mergulho'; txt = document.createElement('div'); txt.id = 'altMarte'; const l = document.getElementById('luneta'); l.parentNode.insertBefore(caixa, l); l.append(txt); }
  if (V_[quem]) return; const v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: 'assets/img/' + ASTROS[quem].video + '?v=1' }); v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disablePictureInPicture = true; v.style.display = 'none';
  V_[quem] = v; v.addEventListener('loadeddata', () => { v.pronto = true; }); caixa.append(v); v.load();
}
const escreve = s => { if (txt && txt.textContent !== s) txt.textContent = s; };
function sai() { if (on) { V_[on].pause(); caixa.style.opacity = 0; } on = null; mirando = 0; escreve(''); }
const numero = m => m >= 1e9 ? (m / 1e9).toFixed(2).replace('.', ',') + ' mi km' : m >= 1000 ? Math.round(m / 1000).toLocaleString('pt-BR') + ' km' : m >= 10 ? Math.round(m) + ' m' : m.toFixed(1).replace('.', ',') + ' m';
// perto = o jogador já tem o rifle na mão: hora de baixar o vídeo da janela mais próxima
export function mergulho(dt, { mapa, cam, zoom, perto, hp }) {
  const T_ = mapa && mapa.astros; if (!T_) { sai(); return; } const o = cam.position; if (perto) for (const P of T_) if (Math.sign(P.z) === Math.sign(o.z) && Math.abs(o.z) > 5) traz(P.quem);
  if (hp < hpAnt - .5) folga = 2.5; hpAnt = hp; folga = Math.max(0, folga - dt); if (!zoom || !caixa || folga > 0) { sai(); return; }
  const d = new V3(); cam.getWorldDirection(d); let P = null, disco = 0; for (const a of T_) { const c = new V3(a.x - o.x, a.y - o.y, a.z - o.z), r = Math.asin(a.raio / c.length()); if (d.angleTo(c) < r * (on ? 1.1 : .96)) { P = a; disco = r; } }
  if (!P || on && on !== P.quem || mapa.mundo.raio(o.x, o.y, o.z, d.x, d.y, d.z, 60) < 59) { sai(); return; } // fora do planeta ou parede na frente
  const A = ASTROS[P.quem], vid = V_[P.quem], H = innerHeight, meio = Math.tan(cam.fov * Math.PI / 360); if (!vid) { traz(P.quem); return; }
  if (!on) {
    mirando += dt; escreve(A.nome + (vid.pronto ? '  //  MANTENHA A MIRA' : '  //  FOCALIZANDO')); if (mirando < ESPERA || !vid.pronto) return;
    const Rj = Math.tan(disco) / meio * H / 2, alvo = Rj / (H / 720) / AUMENTO, ult = A.tam[A.tam.length - 1][0]; let t = 0; while (t < ult && entre(A.tam, t, (a, b, k) => a[3] + (b[3] - a[3]) * k) < alvo) t += .05;
    const [vx, vy] = entre(A.tam, t, (a, b, k) => [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]), p = new V3(P.x, P.y, P.z).project(cam), dx = p.x * innerWidth / 2 - (vx - 640) * AUMENTO * H / 720, dy = -p.y * H / 2 - (vy - 360) * AUMENTO * H / 720, r = Math.min(innerWidth, H) * .425;
    ini = { x: lim(dx, -(H * 16 / 9 * AUMENTO / 2 - r), H * 16 / 9 * AUMENTO / 2 - r), y: lim(dy, -(H * AUMENTO / 2 - r), H * AUMENTO / 2 - r) }; for (const k in V_) V_[k].style.display = k === P.quem ? 'block' : 'none'; vid.currentTime = t; vid.playbackRate = A.vel; const q = vid.play(); if (q && q.catch) q.catch(() => {}); on = P.quem; desde = 0; caixa.style.opacity = 1;
  }
  desde += dt; const k = lim(desde / 1.8, 0, 1), s = 1 - k * k * (3 - 2 * k), acabou = vid.currentTime > A.dura - .3; if (acabou) A.parado = (A.parado || 0) + dt; else A.parado = 0;
  const T = performance.now() / 1000, sx = Math.sin(T * .7) * H * .004, sy = Math.sin(T * 1.1) * H * .003; // mão firme, mas não de pedra
  const q = A.desce ? lim((vid.currentTime - A.desce[0]) / (A.dura - A.desce[0]), 0, 1) : 0, z = q * q * (3 - 2 * q), esc = 1.03 + (AUMENTO - 1.03) * s + (A.desce ? (A.desce[2] - 1.03) * z : 0) + Math.min(.16, A.parado * .008), baixo = A.desce ? A.desce[1] * z * esc * H : 0;
  vid.style.transform = `translate(-50%,-50%) translate(${(ini.x * s + sx).toFixed(1)}px,${(ini.y * s + sy - baixo).toFixed(1)}px) scale(${esc.toFixed(4)})`;
  const m = entre(A.alt, vid.currentTime, (a, b, q) => Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * q)); escreve(A.nome + '  //  ' + (acabou ? A.chegou : A.medida + ' ' + numero(m)));
}
