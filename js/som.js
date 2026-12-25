// Sons: três gravados e o resto feito na hora.
import { cfg } from './config.js';
let ac, saida, amb; const buf = {}, ouv = { x: 0, z: 0, yaw: 0 };
export function liga() { if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); saida = ac.createGain(); const k = ac.createDynamicsCompressor(); saida.connect(k); k.connect(ac.destination); volume(); for (const n of ['tiro', 'floresta']) fetch('assets/sons/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => buf[n] = b).catch(() => {}); } catch (e) { ac = null; } }
export function volume() { if (saida) saida.gain.value = cfg.vol; }
export function ouvinte(x, z, yaw) { ouv.x = x; ouv.z = z; ouv.yaw = yaw; }
function destino(v, p) { // volume e lado conforme a distância
  const g = ac.createGain(); let q = v; if (p) { const dx = p.x - ouv.x, dz = p.z - ouv.z, d = Math.hypot(dx, dz); q *= Math.max(0, 1 - d / 48) ** 1.6; if (ac.createStereoPanner && d > 1) { const s = ac.createStereoPanner(); s.pan.value = Math.max(-.85, Math.min(.85, -(dx * Math.cos(ouv.yaw) - dz * Math.sin(ouv.yaw)) / d)); g.connect(s); s.connect(saida); g.gain.value = q; return [g, q]; } }
  g.gain.value = q; g.connect(saida); return [g, q];
}
export function tom(f, d, v, tipo = 'sine', p, fim) { if (!ac) return; const [g, q] = destino(v, p); if (q < .004) return; const o = ac.createOscillator(), t = ac.currentTime; o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(fim || f / 3 + 20, t + d); g.gain.setValueAtTime(q, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); o.start(); o.stop(t + d); }
export function ruido(d, v, f, tipo = 'lowpass', p) { if (!ac) return; const [g, q] = destino(v, p); if (q < .004) return; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), k = ac.createBiquadFilter(); s.buffer = b; k.type = tipo; k.frequency.value = f; s.connect(k); k.connect(g); s.start(); }
export const S = {
  tiro(a, p) { if (!ac) return; if (a === 0 && buf.tiro) { const [g, q] = destino(.8, p); if (q < .004) return; const s = ac.createBufferSource(); s.buffer = buf.tiro; s.connect(g); s.start(); } else if (a === 1) { ruido(.38, 1, 1100, 'lowpass', p); tom(140, .25, .6, 'square', p); } else { ruido(.12, .6, 2600, 'lowpass', p); tom(210, .09, .35, 'square', p); } },
  passo(p, chao) { ruido(.08, p ? .32 : .2, chao === 'nave' ? 1500 : 420, chao === 'nave' ? 'bandpass' : 'lowpass', p); },
  acerto(cab) { tom(cab ? 1500 : 950, .07, .3, 'square', null, cab ? 1900 : 800); }, abate() { tom(520, .12, .35, 'square', null, 700); setTimeout(() => tom(780, .2, .35, 'square', null, 1100), 100); },
  dano() { tom(130, .25, .6, 'triangle'); ruido(.12, .4, 700); }, morte(p) { tom(260, .7, .4, 'sawtooth', p, 60); }, pega() { tom(660, .1, .3, 'sine', null, 900); setTimeout(() => tom(990, .16, .3, 'sine', null, 1300), 80); },
  // Modo Monstros
  rosna(p, grande) { const f = grande ? 55 : 95 + Math.random() * 40; tom(f, grande ? .9 : .6, grande ? .55 : .3, 'sawtooth', p, f * .55); ruido(grande ? .8 : .5, grande ? .5 : .28, grande ? 240 : 520, 'lowpass', p); }, pancada(p, grande) { ruido(grande ? .5 : .16, grande ? 1 : .45, grande ? 180 : 600, 'lowpass', p); tom(grande ? 60 : 130, grande ? .4 : .12, grande ? .8 : .4, 'sine', p, 30); }, morreM(p, grande) { tom(grande ? 110 : 210, grande ? 1.1 : .7, .5, 'sawtooth', p, grande ? 25 : 50); ruido(grande ? .9 : .4, .6, grande ? 300 : 800, 'lowpass', p); }, onda() { [98, 98, 131].forEach((f, i) => setTimeout(() => tom(f, .5, .5, 'sawtooth', null, f * .8), i * 260)); }, limpou() { [392, 494, 587].forEach((f, i) => setTimeout(() => tom(f, .22, .3, 'square', null, f), i * 120)); },
  recarga() { tom(900, .05, .2, 'square'); setTimeout(() => tom(480, .07, .25, 'square'), 650); }, seco() { tom(1400, .03, .15, 'square'); }, bip(f = 700) { tom(f, .12, .3, 'sine', null, f); }, fim() { [523, 659, 784].forEach((f, i) => setTimeout(() => tom(f, .3, .3, 'square', null, f), i * 160)); },
};
export function ambiente(tipo) {
  if (amb) { try { amb.forEach(n => n.stop && n.stop()); } catch (e) {} amb = null; } if (!ac || !tipo) return;
  const g = ac.createGain(); g.connect(saida);
  if (tipo === 'floresta') { if (!buf.floresta) { setTimeout(() => { if (!amb) ambiente(tipo); }, 1500); return; } const s = ac.createBufferSource(); s.buffer = buf.floresta; s.loop = true; g.gain.value = .22; s.connect(g); s.start(); amb = [s]; }
  else if (tipo === 'zumbido') { g.gain.value = .09; amb = [48, 72.5].map(f => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(g); o.start(); return o; }); }
  else { const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); let u = 0; for (let i = 0; i < n; i++) { u = u * .985 + (Math.random() * 2 - 1) * .015; a[i] = u * 5 * Math.sin(i / n * Math.PI) ** .5; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; g.gain.value = .4; s.connect(g); s.start(); amb = [s]; }
}
