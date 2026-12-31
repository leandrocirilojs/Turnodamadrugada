// Teclado, mouse e toque viram um único conjunto de comandos.
import { cfg, limita } from './config.js';
export const ent = { mx: 0, my: 0, yaw: 0, pitch: 0, fogo: false, clique: false, pulo: false, corre: false, rec: false, troca: 0, camera: false, placar: false, gran: false, mira: false, loja: false, pronto: false, luz: false, usa: false, sobe: 0 };
const $ = i => document.getElementById(i), teclas = {}; let stick = null, olha = null, dedoF = null, dedoP = null, ativo = () => false, aoPausar = () => {}, travado = false, segura = 1;
export const toque = () => document.body.classList.contains('toque');
export const sensibilidade = v => { segura = v; };
export function solta() { for (const k in teclas) teclas[k] = 0; stick = olha = dedoF = null; ent.mx = ent.my = 0; ent.fogo = false; ent.sobe = 0; $('js').style.display = $('jk').style.display = 'none'; if (document.pointerLockElement) document.exitPointerLock(); }
export function anda() { // junta teclado e direcional
  const x = ent.mx + (teclas.KeyD || teclas.ArrowRight ? 1 : 0) - (teclas.KeyA || teclas.ArrowLeft ? 1 : 0), y = ent.my + (teclas.KeyW || teclas.ArrowUp ? 1 : 0) - (teclas.KeyS || teclas.ArrowDown ? 1 : 0), L = Math.max(1, Math.hypot(x, y));
  return { x: x / L, y: y / L, corre: !!(teclas.ShiftLeft || teclas.ShiftRight || ent.corre) };
}
export function prepara(estaAtivo, pausar) {
  ativo = estaAtivo; aoPausar = pausar; const cl = document.body.classList, modo = t => cl.toggle('toque', t); modo(!matchMedia('(hover:hover) and (pointer:fine)').matches);
  const vira = (x, y) => { ent.yaw -= x * segura; ent.pitch -= y * segura; };
  addEventListener('pointerdown', e => {
    modo(e.pointerType !== 'mouse'); if (!ativo() || e.target.closest('.tela,button')) return;
    if (e.pointerType === 'mouse') { if (travado || !$('v').requestPointerLock) { if (e.button === 0) { ent.fogo = ent.clique = true; } if (e.button === 2) ent.mira = true; } else { try { const r = $('v').requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (x) {} } return; }
    if ((e.clientX < innerWidth / 2) !== !!cfg.canhoto) { if (stick) return; stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; for (const i of ['js', 'jk']) { const s = $(i).style; s.display = 'block'; s.left = e.clientX + 'px'; s.top = e.clientY + 'px'; } } else if (!olha) olha = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', e => {
    if (stick && e.pointerId === stick.id) { let x = e.clientX - stick.x, y = e.clientY - stick.y; const L = Math.hypot(x, y); if (L > 50) { x *= 50 / L; y *= 50 / L; } ent.mx = Math.abs(x) > 6 ? x / 50 : 0; ent.my = Math.abs(y) > 6 ? -y / 50 : 0; $('jk').style.left = stick.x + x + 'px'; $('jk').style.top = stick.y + y + 'px'; }
    const o = olha && e.pointerId === olha.id ? olha : dedoF && e.pointerId === dedoF.id ? dedoF : null; if (o) { vira((e.clientX - o.x) * .0062 * cfg.sens, (e.clientY - o.y) * .005 * cfg.sens); o.x = e.clientX; o.y = e.clientY; }
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerType === 'mouse') ent.fogo = false; if (e.pointerId === dedoP) { dedoP = null; ent.sobe = 0; } if (stick && e.pointerId === stick.id) { stick = null; ent.mx = ent.my = 0; $('js').style.display = $('jk').style.display = 'none'; } if (olha && e.pointerId === olha.id) olha = null; if (dedoF && e.pointerId === dedoF.id) { dedoF = null; ent.fogo = false; $('bF').classList.remove('seg'); } });
  addEventListener('mousemove', e => { if (travado && ativo()) vira(e.movementX * .0024 * cfg.sens, e.movementY * .0022 * cfg.sens); });
  addEventListener('wheel', e => { if (ativo()) ent.troca = 1; }, { passive: true }); addEventListener('contextmenu', e => { if (ativo()) e.preventDefault(); });
  document.addEventListener('pointerlockchange', () => { travado = !!document.pointerLockElement; if (!travado && ativo()) aoPausar(); });
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat && !/INPUT|SELECT/.test(e.target.tagName)) aoPausar(true); return; } if (!ativo()) return; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; teclas[e.code] = 1; if (e.code === 'Space') ent.sobe = 1;
    if (e.code === 'Space') ent.pulo = true; if (e.code === 'KeyR') ent.rec = true; if (e.code === 'KeyQ') ent.troca = 1; if (e.code === 'Digit1') ent.troca = 'a'; if (e.code === 'Digit2') ent.troca = 'b'; if (e.code === 'KeyV') ent.camera = true; if (e.code === 'KeyG') ent.gran = true; if (e.code === 'KeyL') ent.luz = true; if (e.code === 'KeyB') ent.loja = true; if (e.code === 'Enter') ent.pronto = true; if (e.code === 'KeyF') ent.mira = true; if (e.code === 'KeyE') ent.usa = true; if (e.code === 'Tab') ent.placar = true;
  });
  addEventListener('keyup', e => { teclas[e.code] = 0; if (e.code === 'Space') ent.sobe = 0; if (e.code === 'Tab') ent.placar = false; }); addEventListener('blur', () => { for (const k in teclas) teclas[k] = 0; ent.fogo = false; ent.sobe = 0; ent.placar = false; });
  const bt = (i, f) => $(i).addEventListener('pointerdown', e => { e.preventDefault(); f(e); });
  bt('bF', e => { dedoF = { id: e.pointerId, x: e.clientX, y: e.clientY }; ent.fogo = ent.clique = true; $('bF').classList.add('seg'); }); bt('bP', e => { ent.pulo = true; ent.sobe = 1; dedoP = e.pointerId; }); bt('bR', () => ent.rec = true); bt('bT', () => ent.troca = 1); bt('bV', () => ent.camera = true); bt('bG', () => ent.gran = true); bt('bZ', () => ent.mira = true); bt('bN', () => ent.luz = true); bt('assume', () => ent.usa = true); bt('larga', () => ent.usa = true); bt('bS', () => ent.placar = !ent.placar); bt('bC', () => { ent.corre = !ent.corre; $('bC').classList.toggle('on', ent.corre); });
  $('bM').addEventListener('click', () => aoPausar(true));
}
