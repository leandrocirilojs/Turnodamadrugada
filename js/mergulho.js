// Luneta em Marte (mapa da nave): quem segura a mira no planeta mergulha da órbita até o chão.
// O vídeo já está gravado de trás para a frente: 0 s = planeta inteiro, 10 s = pedras no chão. Ele entra no ponto em que o planeta tem o mesmo tamanho que na luneta.
const V3 = THREE.Vector3, lim = (v, a, b) => Math.max(a, Math.min(b, v)), QPS = 24, ESPERA = .9, AUMENTO = 1.35;
// quadro do vídeo: [segundo, centro x, centro y, raio] do planeta, em pixels de 1280 x 720
const TAM = [[0, 642.6, 414.6, 341.7], [.83, 639.4, 425.9, 362.7], [1.67, 635.9, 438.7, 389], [2.5, 631.9, 455, 424.6], [3.33, 628.2, 479.1, 480.6], [3.75, 625.4, 495.5, 523.8], [4.25, 622, 522.6, 605]];
// altitude em metros ao longo do vídeo
const ALT = [[0, 17e6], [2.5, 1.1e7], [4.25, 4.2e6], [4.9, 1.2e5], [5.4, 9e3], [6.5, 1800], [7.5, 260], [8.4, 34], [9.3, 5], [10, 1.2]];
const entre = (T, t, f) => { let i = 0; while (i < T.length - 2 && t > T[i + 1][0]) i++; return f(T[i], T[i + 1], lim((t - T[i][0]) / (T[i + 1][0] - T[i][0]), 0, 1)); };
let caixa = null, vid = null, txt = null, mirando = 0, on = false, desde = 0, ini = null, hpAnt = 0, folga = 0, pronto = false;
function monta() {
  caixa = document.createElement('div'); caixa.id = 'mergulho'; vid = document.createElement('video'); Object.assign(vid, { muted: true, playsInline: true, preload: 'auto', src: 'assets/img/marte_mergulho.mp4?v=1' }); vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.disablePictureInPicture = true;
  vid.addEventListener('canplaythrough', () => { pronto = true; }); vid.addEventListener('loadeddata', () => { pronto = true; }); txt = document.createElement('div'); txt.id = 'altMarte'; const l = document.getElementById('luneta'); l.parentNode.insertBefore(caixa, l); caixa.append(vid); l.append(txt); vid.load();
}
const escreve = s => { if (txt && txt.textContent !== s) txt.textContent = s; };
function sai() { if (!on && !mirando) { escreve(''); return; } on = false; mirando = 0; if (caixa) { caixa.style.opacity = 0; vid.pause(); } escreve(''); }
const numero = m => m >= 1000 ? Math.round(m / 1000).toLocaleString('pt-BR') + ' km' : m >= 10 ? Math.round(m) + ' m' : m.toFixed(1).replace('.', ',') + ' m';
// perto = o jogador já tem o rifle na mão: hora de baixar o vídeo
export function mergulho(dt, { mapa, cam, zoom, perto, hp }) {
  const P = mapa && mapa.marteLonge; if (!P) { sai(); return; } if (perto && !caixa) monta(); if (hp < hpAnt - .5) { folga = 2.5; } hpAnt = hp; folga = Math.max(0, folga - dt); if (!zoom || !caixa || folga > 0) { sai(); return; }
  const o = cam.position, d = new V3(); cam.getWorldDirection(d); const c = new V3(P.x - o.x, P.y - o.y, P.z - o.z), D = c.length(), ang = d.angleTo(c), disco = Math.asin(P.raio / D);
  if (ang > disco * (on ? 1.02 : .94) || mapa.mundo.raio(o.x, o.y, o.z, d.x, d.y, d.z, 60) < 59) { sai(); return; } // fora do planeta ou parede na frente
  const H = innerHeight, meio = Math.tan(cam.fov * Math.PI / 360);
  if (!on) {
    mirando += dt; escreve(!pronto ? 'MARTE  //  FOCALIZANDO' : 'MARTE  //  MANTENHA A MIRA'); if (mirando < ESPERA || !pronto) return;
    const Rj = Math.tan(disco) / meio * H / 2, alvo = Rj / (H / 720) / AUMENTO; let t = 0; while (t < 4.2 && entre(TAM, t, (a, b, k) => a[3] + (b[3] - a[3]) * k) < alvo) t += .05;
    const [vx, vy] = entre(TAM, t, (a, b, k) => [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]), p = new V3(P.x, P.y, P.z).project(cam), dx = p.x * innerWidth / 2 - (vx - 640) * AUMENTO * H / 720, dy = -p.y * H / 2 - (vy - 360) * AUMENTO * H / 720, r = Math.min(innerWidth, H) * .425;
    ini = { x: lim(dx, -(H * 16 / 9 * AUMENTO / 2 - r), H * 16 / 9 * AUMENTO / 2 - r), y: lim(dy, -(H * AUMENTO / 2 - r), H * AUMENTO / 2 - r) }; vid.currentTime = t; vid.playbackRate = 1.15; const q = vid.play(); if (q && q.catch) q.catch(() => {}); on = true; desde = 0; caixa.style.opacity = 1;
  }
  desde += dt; const k = lim(desde / 1.8, 0, 1), s = 1 - k * k * (3 - 2 * k), fim = Math.max(0, desde - 6.5), T = performance.now() / 1000, sx = Math.sin(T * .7) * H * .004, sy = Math.sin(T * 1.1) * H * .003; // mão firme, mas não de pedra
  vid.style.transform = `translate(-50%,-50%) translate(${(ini.x * s + sx).toFixed(1)}px,${(ini.y * s + sy).toFixed(1)}px) scale(${(1.03 + (AUMENTO - 1.03) * s + Math.min(.16, fim * .008)).toFixed(4)})`;
  const m = entre(ALT, vid.currentTime, (a, b, q) => Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * q)); escreve(vid.currentTime > 9.7 ? 'MARTE  //  SUPERFÍCIE' : 'MARTE  //  ALT ' + numero(m));
}
