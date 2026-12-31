// Monta os três mapas. Cada caixa vira geometria e colisão, e a luz é calculada uma vez só (fica leve no celular).
import { console3d } from './console.js'; import { antes, depois } from './embarque.js'; import { poePortas, chegadas } from './passagens.js'; import { janelas } from './capsula.js'; import { poeComportas, COMPORTAS } from './comporta.js'; import { poeDutos } from './ventilacao.js';
import { V, limita } from './config.js';
import { clima, estado } from './luz.js';
import { Mundo } from './mundo.js';
import { R as REC } from './recursos.js';
import { Rex, temRex } from './rex.js';
import * as MR from './marte.js';
import * as MV from './moveis.js';
import * as LJ from './loja.js';
import * as OF from './oficina.js';
import * as CN from './cenario.js';
import { hospital, floresta, metro } from './fases.js'; import { ventre } from './ventre.js'; import { abismo } from './abismo.js';

const TEX = {};
const BASE = { abissal: '#6a5458', feras: '#5c6468', peixinhos: '#8a9a9c', passagens: '#5a6068', madeira: '#9a6a40', metal: '#6d7885', chao: '#3d454f', teto: '#2b323c', piso: '#d9d4c8', parede: '#d8c9a4', tijolo: '#9c4a36', asfalto: '#4a4c50', concreto: '#8d8f88', areia: '#c8602f', rocha: '#8a3a1e', caixote: '#8a6238', liso: '#ffffff', grade: '#59616b', terra: '#3a3226', toras: '#5a4430', azulejo: '#c8ccc6', hospital: '#b8c4b4', costela: '#8a8272', placaosso: '#a09478', vertebra: '#8a7e66', carne: '#5a1c1c', osso: '#a89c80', placas: '#444444', mar_areia: '#7d8a88', mar_rocha: '#5a625c', mar_casco: '#6a706a', mar_coral: '#b0b0b0', caustica: '#404040', peixe: '#4a565c', alga: '#3a6a50' };
const METROS = { casco: 4, asfalto: 5, metal: 4, chao: 2, areia: 7, tijolo: 2.4, concreto: 4, parede: 4, teto: 5, piso: 3, madeira: 2, grade: 3, terra: 5, toras: 3, azulejo: 3, hospital: 4, costela: 4.2, placaosso: 4.4, vertebra: 4.6, mar_casco: 4, mar_rocha: 4 }; // quantos metros cada foto cobre antes de repetir
export function textura(k) {
  if (TEX[k]) return TEX[k];
  const foto = REC.tex && REC.tex[k];
  if (foto) { const t = new THREE.Texture(foto); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return TEX[k] = t; }
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = BASE[k]; g.fillRect(0, 0, 64, 64);
  if (k !== 'liso') for (let i = 0; i < 620; i++) { g.fillStyle = Math.random() < .5 ? '#0000001f' : '#ffffff14'; g.fillRect(Math.random() * 64 | 0, Math.random() * 64 | 0, 2, 2); }
  g.fillStyle = k === 'tijolo' ? '#d8cbb8' : '#00000055';
  if (k === 'madeira') for (let y = 0; y < 64; y += 16) { g.fillRect(0, y, 64, 1); g.fillRect((y * 3 + 9) % 64, y, 1, 16); }
  if (k === 'piso') for (let v = 0; v < 64; v += 32) { g.fillRect(0, v, 64, 2); g.fillRect(v, 0, 2, 64); }
  if (k === 'metal' || k === 'chao' || k === 'teto') {
    g.fillStyle = '#00000070'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64); g.fillStyle = '#ffffff30'; g.fillRect(2, 2, 62, 1);
    for (const [a, b] of [[6, 6], [56, 6], [6, 56], [56, 56]]) g.fillRect(a, b, 3, 3);
    if (k === 'chao') { g.fillStyle = '#00000040'; for (let y = 14; y < 52; y += 8) g.fillRect(12, y, 40, 3); }
  }
  if (k === 'parede') { g.fillStyle = '#00000018'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 6, 64); }
  if (k === 'tijolo') for (let y = 0; y < 64; y += 16) { g.fillRect(0, y, 64, 2); for (let x = y % 32 ? 16 : 0; x < 64; x += 32) g.fillRect(x, y, 2, 16); }
  if (k === 'caixote') { g.fillStyle = '#3a2410'; g.fillRect(0, 0, 64, 5); g.fillRect(0, 59, 64, 5); g.fillRect(0, 0, 5, 64); g.fillRect(59, 0, 5, 64); for (let i = 5; i < 59; i++) g.fillRect(i, i - 3, 2, 6); for (const y of [23, 41]) g.fillRect(5, y, 54, 1); }
  if (k === 'grade') { g.fillStyle = '#00000060'; for (let i = 0; i < 64; i += 8) g.fillRect(i, 0, 4, 64); }
  if (k === 'concreto') { g.fillRect(0, 0, 64, 1); g.fillRect(0, 0, 1, 64); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter;
  return TEX[k] = t;
}
const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];

export class Mapa {
  constructor(id, lx, lz, amb) {
    this.id = id; this.mundo = new Mundo(lx, lz); this.amb = new THREE.Color(amb); this.luzes = []; this.caixas = []; this.pecas = [];
    this.est = [1, 1, 1]; this.def = []; this.pisos = []; this.chaos = []; this.cena = new THREE.Group(); this.nascer = []; this.itens = []; this.anima = [];
  }
  // y0 = base da caixa. op: solido, brilha (luz própria), cor
  caixa(x, z, w, d, y0, h, tex, op = {}) {
    this.caixas.push({ x, z, w, d, y0, h, tex, cor: new THREE.Color(op.cor === undefined ? 0xffffff : op.cor), brilha: op.brilha });
    if (op.solido !== false) this.mundo.bloco(x, z, w, d, y0, h);
  }
  luz(x, y, z, cor, forca = 1, alc = 12) { this.luzes.push({ x, y, z, c: new THREE.Color(cor).multiplyScalar(forca), alc }); }
  // lâmpadas que falham ou fogo que treme (até 3 por mapa): [x, y, z, 'falha' ou 'fogo'] junto de uma luz já criada
  pisca(...l) { l.slice(0, 3).forEach(([x, y, z, tipo], g) => { const q = this.luzes.reduce((a, b) => Math.hypot(b.x - x, b.y - y, b.z - z) < Math.hypot(a.x - x, a.y - y, a.z - z) ? b : a); q.g = g; this.def[g] = tipo; }); }
  // de que é feito o chão num ponto (para o som dos passos)
  piso(x, y, z) { let k = null, a = -9; for (const c of this.chaos) if (x > c[0] && x < c[1] && z > c[2] && z < c[3] && c[4] <= y + .12 && c[4] >= a) { a = c[4]; k = c[5]; } if (y > a + .15) k = 'metal'; if (this.clima === 'chuva' && this.aberto(x, y, z)) return k === 'terra' ? 'lama' : 'agua'; return { asfalto: 'pedra', concreto: 'pedra', tijolo: 'pedra', madeira: 'madeira', caixote: 'madeira', toras: 'madeira', terra: 'terra', areia: 'areia', piso: 'azulejo', azulejo: 'azulejo', hospital: 'azulejo', placaosso: 'lama', vertebra: 'pedra', costela: 'pedra' }[k] || 'metal'; }
  aberto(x, y, z) { return this.mundo.raio(x, y + 1.7, z, 0, 1, 0, 9) >= 8.9; }
  tempo(t) { for (let g = 0; g < this.def.length; g++) this.est[g] = estado(this.def[g], g, t) * (this.abalo ? 1 - this.abalo * (Math.sin(t * 41 + g * 9) > 0 ? .9 : .2) : 1); }
  // parede reta com vãos: vaos = [[centro, largura, base, topo]] ao longo do eixo
  parede(eixo, fixo, a, b, h, tex, vaos = [], esp = .3, op) {
    const poe = (i, f, y0, y1) => { if (f - i < .02 || y1 - y0 < .02) return; const c = (i + f) / 2, l = f - i; eixo === 'x' ? this.caixa(c, fixo, l, esp, y0, y1 - y0, tex, op) : this.caixa(fixo, c, esp, l, y0, y1 - y0, tex, op); };
    let p = a;
    for (const [c, l, y0 = 0, y1 = 2.6] of [...vaos].sort((m, n) => m[0] - n[0])) { poe(p, c - l / 2, 0, h); poe(c - l / 2, c + l / 2, 0, y0); poe(c - l / 2, c + l / 2, y1, h); p = c + l / 2; }
    poe(p, b, 0, h);
  }
  foto(k) { return textura(k); }
  // cor da luz num ponto (para tingir soldados e objetos)
  amostra(x, y, z) {
    const c = this.amb.clone(); if (this.lua && this.lua.fora(x, z)) { const k = this.mundo.raio(x, y + .3, z, this.lua.d.x, this.lua.d.y, this.lua.d.z, 34) > 33.9 ? .6 : .25; c.r += this.lua.c.r * k; c.g += this.lua.c.g * k; c.b += this.lua.c.b * k; }
    for (const l of this.luzes) { const d = Math.hypot(l.x - x, l.y - y, l.z - z); if (d < l.alc) { const k = (1 - d / l.alc) ** 1.3 * .75 * (l.g === undefined ? 1 : this.est[l.g]); c.r += l.c.r * k; c.g += l.c.g * k; c.b += l.c.b * k; } }
    c.r = Math.min(c.r, 1.3); c.g = Math.min(c.g, 1.3); c.b = Math.min(c.b, 1.3);
    return c;
  }
  // peça 3D solta (geometria com uv na folha de móveis), iluminada junto com o mapa
  peca(g, x, y, z, ry = 0, op = {}) { g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); this.pecas.push({ g, tex: op.tex || 'moveis', cor: new THREE.Color(op.cor === undefined ? 0xffffff : op.cor), brilha: op.brilha, neutro: op.neutro || 0, ganho: op.ganho || 1 }); }
  montaPecas(grupos) {
    const w = new Mundo(this.mundo.lx, this.mundo.lz); w.blocos = this.mundo.blocos.filter(b => (b[3] - b[2] >= .5 && b[3] >= 3.1 && Math.min(b[1] - b[0], b[5] - b[4]) < .4) || (b[2] >= 3 && b[3] - b[2] < .4 && b[1] - b[0] > 4)); // só as paredes fazem sombra nas peças
    for (const q of this.pecas) {
      const G = grupos[q.tex] || (grupos[q.tex] = { p: [], u: [], c: [], i: [], w: [], o: [] }), p = q.g.attributes.position, n = q.g.attributes.normal, u = q.g.attributes.uv, base = G.p.length / 3;
      for (let i = 0; i < p.count; i++) {
        const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); G.p.push(X, Y, Z); G.u.push(u.getX(i), u.getY(i)); let r = 1, g = 1, b = 1; const pw = [0, 0, 0];
        if (!q.brilha) { const f = .95 + ny * .2; r = this.amb.r * f; g = this.amb.g * f; b = this.amb.b * f; for (const l of this.luzes) { const dx = l.x - X, dy = l.y - Y, dz = l.z - Z, d = Math.hypot(dx, dy, dz); if (d > l.alc || d < .01) continue; const nl = Math.max(0, (dx * nx + dy * ny + dz * nz) / d); if (w.raio(X + nx * .03, Y + ny * .03, Z + nz * .03, dx / d, dy / d, dz / d, d) < d - .3) continue; const k = (1 - d / l.alc) ** 1.3 * (nl * .8 + .25); if (l.g !== undefined) { pw[l.g] += k * q.ganho; continue; } r += l.c.r * k; g += l.c.g * k; b += l.c.b * k; } const c = (r + g + b) / 3, t = q.neutro, k = q.ganho; r = Math.min((r + (c - r) * t) * k, 1.35); g = Math.min((g + (c - g) * t) * k, 1.35); b = Math.min((b + (c - b) * t) * k, 1.35); }
        G.c.push(r * q.cor.r, g * q.cor.g, b * q.cor.b); G.w.push(...pw); G.o.push(q.cor.r, q.cor.g, q.cor.b, q.brilha ? 0 : .4);
      }
      const ix = q.g.index; if (ix) for (let i = 0; i < ix.count; i++) G.i.push(base + ix.getX(i)); else for (let i = 0; i < p.count; i++) G.i.push(base + i); q.g.dispose();
    }
    this.pecas = null;
  }
  monta() {
    antes(this, Mapa.op); poePortas(this);
    const grupos = {}, P = [0, 0, 0], N = [0, 0, 0], m = this.mundo;
    for (const q of this.caixas) {
      if (q.w > .4 && q.d > .4) this.chaos.push([q.x - q.w / 2, q.x + q.w / 2, q.z - q.d / 2, q.z + q.d / 2, q.y0 + q.h, q.tex]);
      const G = grupos[q.tex] || (grupos[q.tex] = { p: [], u: [], c: [], i: [], w: [], o: [] });
      const min = [q.x - q.w / 2, q.y0, q.z - q.d / 2], tam = [q.w, q.h, q.d];
      for (const [e, s] of FACES) {
        if (e === 1 && s < 0 && q.y0 <= .01) continue;
        const a = (e + 1) % 3, b = (e + 2) % 3, na = Math.max(1, Math.min(48, Math.ceil(tam[a] / 1.4))), nb = Math.max(1, Math.min(48, Math.ceil(tam[b] / 1.4))), base = G.p.length / 3, um = METROS[q.tex] || 2;
        N[0] = N[1] = N[2] = 0; N[e] = s;
        for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) {
          P[e] = min[e] + (s > 0 ? tam[e] : 0); P[a] = min[a] + tam[a] * i / na; P[b] = min[b] + tam[b] * j / nb;
          G.p.push(P[0], P[1], P[2]);
          if (q.tex === 'caixote' || q.tex === 'conteiner') G.u.push(i / na, j / nb); else if (e === 1) G.u.push(P[0] / um, P[2] / um); else if (e === 0) G.u.push(P[2] / um, P[1] / um); else G.u.push(P[0] / um, P[1] / um);
          let r = this.amb.r, g = this.amb.g, bl = this.amb.b; const pw = [0, 0, 0];
          if (q.brilha) { r = g = bl = 1; const l = this.luzes.find(l => l.g !== undefined && Math.hypot(l.x - q.x, l.y - q.y0, l.z - q.z) < 1.6); if (l) { r = g = bl = .12; pw[l.g] = .9 / Math.max(l.c.r, l.c.g, l.c.b); } } else {
            const f = e === 1 ? (s > 0 ? 1 : .7) : e === 0 ? .85 : .95; r *= f; g *= f; bl *= f;
            // recua um pouco para dentro da face: evita luz vazando pelas quinas
            const ox = P[0] + N[0] * .05 - (P[0] - q.x) * .02, oy = P[1] + N[1] * .05 - (e === 1 ? 0 : (P[1] - q.y0 - q.h / 2) * .02), oz = P[2] + N[2] * .05 - (P[2] - q.z) * .02;
            if (this.lua && this.lua.fora(q.x, q.z)) { const L = this.lua.d, nl = L.x * N[0] + L.y * N[1] + L.z * N[2]; if (nl > 0 && m.raio(ox, oy, oz, L.x, L.y, L.z, 34) > 33.9) { r += this.lua.c.r * nl; g += this.lua.c.g * nl; bl += this.lua.c.b * nl; } }
            for (const l of this.luzes) {
              if (Math.abs(l.x - ox) > l.alc || Math.abs(l.z - oz) > l.alc) continue; const dx = l.x - ox, dy = l.y - oy, dz = l.z - oz, d = Math.hypot(dx, dy, dz); if (d > l.alc) continue;
              const nl = (dx * N[0] + dy * N[1] + dz * N[2]) / d; if (nl <= 0) continue;
              if (m.raio(ox, oy, oz, dx / d, dy / d, dz / d, d) < d - .3) continue;
              const k = (1 - d / l.alc) ** 1.3 * (nl * .7 + .3); if (l.g !== undefined) { pw[l.g] += k; continue; } r += l.c.r * k; g += l.c.g * k; bl += l.c.b * k;
            }
          }
          G.c.push(r * q.cor.r, g * q.cor.g, bl * q.cor.b); G.w.push(...pw); G.o.push(q.cor.r, q.cor.g, q.cor.b, q.brilha ? 0 : q.tex === 'liso' ? .5 : 1);
        }
        for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const v = base + i * (nb + 1) + j; s > 0 ? G.i.push(v, v + nb + 1, v + 1, v + 1, v + nb + 1, v + nb + 2) : G.i.push(v, v + 1, v + nb + 1, v + 1, v + nb + 2, v + nb + 1); }
      }
    }
    this.montaPecas(grupos);
    for (const k in grupos) {
      const q = grupos[k], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); g.setAttribute('pisca', new THREE.Float32BufferAttribute(q.w, 3)); g.setAttribute('tom', new THREE.Float32BufferAttribute(q.o, 4)); g.setIndex(q.i);
      const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: textura(k), vertexColors: true })), chove = this.clima === 'chuva' && ['asfalto', 'concreto', 'terra'].includes(k); o.material.userData = { mapa: 1, molha: chove ? 1 : 0 }; if (chove) this.pisos.push(o); o.matrixAutoUpdate = false; this.cena.add(o);
    }
    this.caixas = null; clima(this); return this;
  }
  // põe um modelo pronto, tingido pela luz do lugar
  poe(modelo, x, y, z, ry = 0, esc = 1, colide) {
    const o = modelo.clone(), l = this.amostra(x, y + 1.5, z); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(esc);
    o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiply(l); } }); this.cena.add(o);
    if (colide) this.mundo.bloco(x, z, colide[0], colide[1], y, colide[2]);
    return o;
  }
  estrelas(n = 700) {
    const v = []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = Math.random() * 60 - 14, r = 90 + Math.random() * 20; v.push(Math.cos(a) * r, y, Math.sin(a) * r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); this.cena.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })));
  }
  // carro em foto; quartos = giro em quartos de volta (a colisão só aceita ângulo reto)
  auto(k, x, z, quartos = 0) {
    const a = REC.autos && REC.autos[k]; if (!a) return false; const o = a.g.clone(), l = this.amostra(x, 1.6, z).multiplyScalar(1.15), q = a.m, v = [0, 1, 0, -1][quartos & 3], u = [1, 0, -1, 0][quartos & 3]; o.position.set(x, 0, z); o.rotation.y = quartos * Math.PI / 2;
    o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.copy(l); } }); this.cena.add(o); if (!TEX.sombra) { const c = document.createElement('canvas'); c.width = c.height = 64; const x_ = c.getContext('2d'), gr = x_.createRadialGradient(32, 32, 14, 32, 32, 32); gr.addColorStop(0, '#000d'); gr.addColorStop(1, '#0000'); x_.fillStyle = gr; x_.fillRect(0, 0, 64, 64); TEX.sombra = new THREE.CanvasTexture(c); }
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(q.larg * 1.5, q.comp * 1.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TEX.sombra, transparent: true, depthWrite: false })); sb.position.y = .02; o.add(sb); const b = (c, w, L, y, h) => this.mundo.bloco(x + v * c, z + u * c, v ? L : w, v ? w : L, y, h, false);
    b(0, q.larg, q.comp, 0, q.capo); b((q.c0 + q.c1) / 2, q.larg * .84, q.c1 - q.c0, q.capo, q.alt - q.capo); return true;
  }
  // bomba de gasolina em foto, com a frente virada para lado (+1 ou -1 em x)
  bomba(x, z, y0, lado) {
    if (!REC.tex || !REC.tex.bomba) return false; const mat = new THREE.MeshBasicMaterial({ map: textura('bomba'), color: this.amostra(x + lado, 1.4, z).multiplyScalar(.62) }), g = new THREE.Group();
    const cx = (w, h, d, y, F, L, T) => { const b = new THREE.BoxGeometry(d, h, w), uv = b.attributes.uv; [[L, 1], [L, 1], [T, 0], [T, 0], [F, 0], [F, 0]].forEach((_, i) => { const q = i < 2 ? F : i < 4 ? T : L; for (let j = 0; j < 4; j++) { const k = i * 4 + j; uv.setXY(k, (q[0] + uv.getX(k) * q[2]) / 512, 1 - (q[1] + (1 - uv.getY(k)) * q[3]) / 640); } }); const o = new THREE.Mesh(b, mat); o.position.y = y; g.add(o); };
    cx(.66, 1.42, .52, .71, [2, 2, 252, 508], [258, 2, 196, 508], [364, 524, 132, 100]); cx(.48, .24, .26, 1.6, [2, 522, 252, 106], [264, 522, 76, 106], [264, 522, 60, 20]); cx(.2, .08, .16, 1.45, [364, 524, 132, 100], [364, 524, 132, 100], [364, 524, 132, 100]);
    g.position.set(x, y0, z); if (lado < 0) g.rotation.y = Math.PI; this.cena.add(g); this.mundo.bloco(x, z, .54, .68, y0, 1.72, false); return true;
  }
  // planeta feito de uma foto do lado visível: a foto fica sempre de frente para quem olha, então a borda sai perfeita de qualquer janela
  planetaFoto(k, x, y, z, raio, ar) {
    const c = V(x, y, z), o = new THREE.Mesh(new THREE.SphereGeometry(raio, 96, 64), new THREE.ShaderMaterial({ uniforms: { f: { value: textura(k) }, c: { value: c }, R: { value: raio }, a: { value: new THREE.Color(...ar) } },
      vertexShader: 'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: 'uniform sampler2D f;uniform vec3 c,a;uniform float R;varying vec3 p;void main(){vec3 v=cameraPosition-c;float D=length(v);v/=D;vec3 x=normalize(cross(vec3(0.,1.,0.),v)),y=cross(v,x),n=(p-c)/R;vec2 q=vec2(dot(n,x),dot(n,y))/sqrt(1.-R*R/(D*D));float r=length(q);gl_FragColor=vec4(texture2D(f,.5+.4925*q*min(1.,.994/max(r,.001))).rgb*.86+a*pow(min(r,1.),14.)*smoothstep(.75,-.5,q.x-q.y*.5)*.22,1.);}' }));
    const t = textura(k); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; o.position.copy(c); this.cena.add(o); o.halo = this.halo(c, raio, ar, .42); (this.astros = this.astros || []).push({ x, y, z, raio, quem: 'marte' }); return o;
  }
  // Saturno com os anéis: recorte de um quadro do vídeo, sempre de frente para quem olha
  saturno(x, y, z, raio) {
    const L = raio / .1805, A = L * 857 / 1960, t = textura('saturno'); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, color: 0xe6e6e6 })); o.center.set(.5163, 1 - .4737); o.scale.set(L, A, 1); o.position.set(x, y, z); o.renderOrder = 3; this.cena.add(o); this.halo(V(x, y, z), raio, [1, .82, .5], .3); (this.astros = this.astros || []).push({ x, y, z, raio, quem: 'saturno' });
  }
  // planeta com lado iluminado, lado escuro e atmosfera na borda. sol = direção da luz, ar = cor da atmosfera
  planeta(k, x, y, z, raio, sol, ar, giro = .01, ini = 0) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(raio, 56, 36), new THREE.ShaderMaterial({ uniforms: { f: { value: textura(k) }, s: { value: V(...sol).normalize() }, a: { value: new THREE.Color(...ar) }, g: { value: ini } },
      vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: 'uniform sampler2D f;uniform vec3 s,a;uniform float g;varying vec2 u;varying vec3 n,v;void main(){vec3 m=normalize(n);float l=dot(m,s),d=smoothstep(-.12,.75,l),b=1.-max(dot(m,normalize(v)),0.);vec3 c=texture2D(f,vec2(u.x+g,u.y)).rgb;gl_FragColor=vec4(c*c*(d*1.05+.012)+a*pow(b,3.2)*smoothstep(-.25,.5,l)*.75,1.);}' }));
    this.halo(V(x, y, z), raio, ar, .55);
    TEX[k].wrapS = THREE.RepeatWrapping; o.position.set(x, y, z); this.cena.add(o); this.anima.push(dt => { o.material.uniforms.g.value += dt * giro * .16; }); return o;
  }
  halo(p, raio, ar, op) { // atmosfera acesa em volta
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.halo || (TEX.halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), e = q.createRadialGradient(64, 64, 50, 64, 64, 64); e.addColorStop(0, '#fff6'); e.addColorStop(.35, '#fff2'); e.addColorStop(1, '#fff0'); q.fillStyle = e; q.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })()), color: new THREE.Color(...ar), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: op })); h.scale.setScalar(raio * 2.42); h.position.copy(p); this.cena.add(h); return h;
  }
  // céu em foto: uma esfera que acompanha a câmera
  ceuFoto(k, giro = 0, raio = 85, baixo = 0) { // baixo: a foto vai de -baixo graus até o alto da cabeça
    if (!REC.tex || !REC.tex[k]) return false; const o = new THREE.Mesh(baixo ? new THREE.SphereGeometry(raio, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2 + baixo * Math.PI / 180) : new THREE.SphereGeometry(raio, 32, 20), new THREE.MeshBasicMaterial({ map: textura(k), side: THREE.BackSide, fog: false, depthWrite: false })); this.ceuM = o.material; this.ceuO = o; o.material.color.setScalar(this.ceuB || 1);
    o.rotation.y = giro; o.renderOrder = 1; o.frustumCulled = false; o.onBeforeRender = (r, c, cam) => { o.position.setFromMatrixPosition(cam.matrixWorld); o.updateMatrixWorld(); }; this.cena.add(o); return true;
  }
  // pinheiros em volta do muro: a fileira da frente são dois planos cruzados, as de trás são um só, virado para o mapa
  mata() {
    const f = REC.tex && REC.tex.arvore; if (!f) return false; const L = f.naturalWidth / f.naturalHeight, a = new THREE.PlaneGeometry(L, 1).translate(0, .5, 0), b = a.clone().rotateY(Math.PI / 2), g = new THREE.BufferGeometry(), n = a.attributes.position.count;
    for (const k of ['position', 'uv']) g.setAttribute(k, new THREE.Float32BufferAttribute([...a.attributes[k].array, ...b.attributes[k].array], k === 'uv' ? 2 : 3)); g.setIndex([...a.index.array, ...[...b.index.array].map(i => i + n)]);
    const N = 87, mat = new THREE.MeshBasicMaterial({ map: textura('arvore'), alphaTest: .4, side: 2 }), esc = this.mataK || 1, I = [new THREE.InstancedMesh(g, mat, N / 3), new THREE.InstancedMesh(a, mat, N / 3 * 2)], q_ = [0, 0], d = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const fila = i % 3, t = fila ? 1 : 0, w = (i + fila * .33) / N * 6.283, q = Math.max(Math.abs(Math.cos(w)), Math.abs(Math.sin(w))), r = (29 + fila * 5.5 + i * 7 % 5 * .5) / q, alt = 10.5 + i * 13 % 7 * .8 + fila * 1.6, k = .8 - fila * .2 + i % 4 * .05;
      d.position.set(Math.cos(w) * r, -.35, Math.sin(w) * r); d.rotation.y = t ? Math.PI / 2 - w + (i % 5 - 2) * .12 : i * 1.9; d.scale.set(i % 2 ? alt : -alt, alt, alt); d.updateMatrix(); I[t].setMatrixAt(q_[t], d.matrix); I[t].setColorAt(q_[t]++, c.setRGB(k * .86 * esc, k * .95 * esc, k * esc));
    }
    for (const m of I) { m.frustumCulled = false; this.cena.add(m); } return true;
  }
  descarta() { if (this.altura) this.altura.dispose();  this.cena.traverse(o => { if (o.geometry && !o.userData.fica) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
}

/* ---------- O POSTO ---------- */
function posto(R) {
  const m = new Mapa('posto', 25, 23, 0x262e3b); m.clima = 'chuva'; m.ceuB = .7; m.mataK = .5; m.ceu = 0x0f141c; m.nevoa = [16, 74]; m.som = 'chuva';
  m.luz(0, 4.1, 7, 0xffd9a0, 1.25, 14); m.luz(-6, 4.1, 7, 0xffd9a0, .8, 11); m.luz(6, 4.1, 7, 0xffd9a0, .8, 11);
  m.luz(-4, 3, -9.5, 0xd8ffe4, .9, 9); m.luz(4, 3, -9.5, 0xd8ffe4, .9, 9); m.luz(0, 3, -16.5, 0xff9a60, .8, 9);
  m.luz(-19, 5.4, -1, 0xffb060, 1.1, 13); m.luz(19, 5.4, 2, 0xffb060, 1.1, 13); m.luz(-14, 5.4, 18, 0xffb060, .8, 11); m.luz(15, 5.4, 18, 0xffb060, .8, 11); m.luz(18.5, 3, -15, 0xfff0c0, 1, 9); m.luz(-18, 3.8, -15, 0x80b0ff, .8, 9);
  m.caixa(0, 0, 50, 46, -.2, .2, 'asfalto', { solido: false }); m.caixa(0, 0, 110, 110, -.3, .08, 'concreto', { solido: false, cor: 0x3f4a34 });
  // muro
  for (const s of [-1, 1]) { m.caixa(0, s * 23, 50.4, .4, 0, 2.6, 'tijolo'); m.caixa(s * 25, 0, .4, 46, 0, 2.6, 'tijolo'); } CN.acabaMuro(m, 25, 23, 2.6);
  // loja: frente com porta e janelas, duas saídas laterais e depósito
  const W = 'parede', L3 = LJ.temLoja(REC); if (L3) m.luz(6, 1.4, -12, 0xe8f6ff, .55, 4);
  m.caixa(0, -13, 16, 14, 0, .05, 'piso', { solido: false });
  m.parede('x', -6, -8, 8, 3.4, W, [[0, 2.6], [-5, 3.4, 1, 2.5], [5, 3.4, 1, 2.5]]);
  m.parede('x', -20, -8, 8, 3.4, W); m.parede('z', -8, -20, -6, 3.4, W, [[-16.5, 1.8]]); m.parede('z', 8, -20, -6, 3.4, W, [[-9, 1.8]]);
  m.parede('x', -13, -8, 8, 3.4, W, [[-4.5, 2], [4.5, 2]], .25);
  m.caixa(0, -13, 16.6, 14.6, 3.4, .25, 'concreto'); if (L3 && REC.tex.letreiro) LJ.letreiro(m, 0, 2.98, -5.77); else m.caixa(0, -5.75, 12, .2, 2.75, .6, 'liso', { cor: 0xffc23a, brilha: 1, solido: false });
  for (const x of [-4, 4]) if (L3) MV.painelLuz(m, x, 3.4, -9.5, 2.2, .55); else m.caixa(x, -9.5, 2, .4, 3.3, .08, 'liso', { cor: 0xdfffe8, brilha: 1, solido: false });
  for (const x of [-3.4, 0, 3.4]) if (L3) { LJ.gondola(m, x, -10, Math.PI / 2); m.mundo.bloco(x, -10, .9, 2.8, 0, 1.5); } else { m.caixa(x, -10, .9, 2.8, 0, 1.5, 'madeira'); for (let i = 0; i < 10; i++) m.caixa(x + (i % 2 ? .5 : -.5), -11.1 + (i >> 1) * .55, .14, .3, .35 + (i % 3) * .4, .25, 'liso', { cor: [0xc83030, 0x3080c0, 0x38a850, 0xe0b840][i % 4], solido: false }); }
  if (L3) { LJ.balcao(m, -6.9, -10, Math.PI / 2); LJ.caixa(m, -6.95, 1.1, -9.2, -Math.PI / 2); LJ.geladeira(m, 7.42, -12, -Math.PI / 2); m.mundo.bloco(-6.9, -10, .9, 3, 0, 1.1); m.mundo.bloco(7.42, -12, .84, 1.6, 0, 2); } else { m.caixa(-6.9, -10, .9, 3, 0, 1.1, 'madeira'); m.caixa(7.3, -12, .8, 1.6, 0, 2, 'liso', { cor: 0xb02828 }); }
  for (const [x, z, y] of [[-6.6, -18.8, 0], [-5.2, -18.8, 0], [-6, -18.8, 1.2], [1, -16.6, 0], [6.8, -18.6, 0], [6.8, -15, 0], [-1.4, -18.9, 0]]) m.caixa(x, z, 1.2, 1.2, y, 1.2, 'caixote');
  // escada de caixas para o telhado, com mureta
  m.caixa(9.3, -18.5, 1.6, 1.8, 0, .95, 'caixote'); m.caixa(9.3, -16.7, 1.6, 1.8, 0, 1.9, 'caixote'); m.caixa(9.3, -14.9, 1.6, 1.8, 0, 2.8, 'caixote');
  m.caixa(0, -5.9, 16.6, .25, 3.65, .7, 'concreto'); m.caixa(-8.2, -13, .25, 14.6, 3.65, .7, 'concreto'); m.caixa(0, -13, 2.4, 1.6, 3.65, 1.2, 'metal');
  // bombas e cobertura
  const C3 = L3 && REC.tex.cobertura; if (C3) { LJ.cobertura(m, 0, 7, 19, 9, 4.4, [[-7.5, 4], [-7.5, 10], [7.5, 4], [7.5, 10]]); m.mundo.bloco(0, 7, 19, 9, 4.4, .45); for (const x of [-6, 0, 6]) MV.painelLuz(m, x, 4.4, 7, 2.4, .7); } else {
  m.caixa(0, 7, 19, 9, 4.4, .45, 'liso', { cor: 0xd8d2c0 }); m.caixa(0, 11.55, 19, .12, 4.4, .5, 'liso', { cor: 0xc83a28, brilha: 1, solido: false }); m.caixa(0, 2.45, 19, .12, 4.4, .5, 'liso', { cor: 0xc83a28, brilha: 1, solido: false });
  for (const x of [-7.5, 7.5]) for (const z of [4, 10]) m.caixa(x, z, .5, .5, 0, 4.4, 'concreto');
  for (const x of [-6, 0, 6]) m.caixa(x, 7, 2.4, .3, 4.32, .08, 'liso', { cor: 0xfff0d0, brilha: 1, solido: false }); }
  for (const x of [-3.6, 3.6]) { m.caixa(x, 7, 1.6, 5.4, 0, .18, 'concreto'); for (const z of [5.4, 8.6]) { if (m.bomba(x, z, .18, Math.sign(x))) continue; m.caixa(x, z, .8, .9, .18, 1.7, 'liso', { cor: 0xb52f22 }); for (const s of [-1, 1]) m.caixa(x + s * .41, z, .04, .55, 1.25, .35, 'liso', { cor: 0xbfe8c8, brilha: 1, solido: false }); } }
  // oficina (direita) e contêiner (esquerda)
  m.parede('x', -20.5, 14, 23.5, 3.2, 'tijolo'); m.parede('z', 23.5, -20.5, -9.5, 3.2, 'tijolo'); m.parede('z', 14, -20.5, -9.5, 3.2, 'tijolo', [[-17.5, 1.7]]); m.parede('x', -9.5, 14, 23.5, 3.2, 'tijolo', [[18.7, 5, 0, 2.7]]); m.caixa(18.75, -15, 10, 11.5, 3.2, .2, 'grade');
  if (OF.temOficina(REC)) { m.luz(18.7, 2.9, -17.8, 0xfff0d8, .7, 7); OF.bancada(m, 18.7, -19.99, 0); OF.painel(m, 18.7, 1.95, -20.325); OF.gaveteiro(m, 22.8, -13, -Math.PI / 2); OF.pneus(m, 14.75, -19.75, 5); OF.pneus(m, 22.85, -10.25, 4); OF.pneus(m, 22.85, -19.8, 3); OF.pneuEmPe(m, 14.35, -12, Math.PI / 2); OF.pneuEmPe(m, 14.35, -11.2, Math.PI / 2); MV.luminaria(m, 18.7, 3.2, -17.6, 2.4); MV.luminaria(m, 18.7, 3.2, -12.2, 2.4); } else { m.caixa(18.7, -20, 5, .7, 0, 1, 'madeira'); m.caixa(22.6, -13, 1, 2.4, 0, 1.3, 'metal'); } m.caixa(16, -13, 1.2, 1.2, 0, 1.2, 'caixote');
  CN.container(m, -18, -15, 7, 3, 2.55, 0x4f8ccc); m.caixa(-13.6, -17.6, 1.4, 1.4, 0, .95, 'caixote'); m.caixa(-13.6, -19.2, 1.4, 1.6, 0, 1.9, 'caixote'); m.caixa(-15.4, -19.2, 2, 1.6, 0, 2.2, 'caixote');
  // proteção espalhada
  for (const [x, z, w, d, h, t] of [[-12, 1, 3.4, .5, 1.1, 'concreto'], [12, -2.5, 3.4, .5, 1.1, 'concreto'], [-1, 16, 4, .5, 1.1, 'concreto'], [-19, 8, .5, 3.6, 1.1, 'concreto'], [20.5, 8, 1.3, 1.3, 1.3, 'caixote'], [20.5, 9.4, 1.3, 1.3, 1.3, 'caixote'], [-21.5, -7, 2.6, 1.4, 1.4, 'metal'], [11, 19.5, 1.3, 1.3, 1.3, 'caixote'], [12.3, 19.5, 1.3, 1.3, 1.3, 'caixote'], [11.6, 19.5, 1.2, 1.2, 1.3, 'caixote'], [-22, 19, 1.4, 1.4, 1.4, 'caixote'], [0, -21.4, 1.3, 1.3, 1.3, 'caixote'], [-10.5, -9, .8, .8, 1.1, 'metal']]) m.caixa(x, z, w, d, t === 'caixote' && x === 11.6 ? 1.3 : 0, h, t);
  for (const [x, z] of [[-19, -1], [19, 2], [-14, 18], [15, 18]]) { m.caixa(x, z, .22, .22, 0, 5.4, 'metal'); m.caixa(x, z, .9, .4, 5.4, .2, 'liso', { cor: 0xffd9a0, brilha: 1, solido: false }); }
  m.pisca([15, 5.4, 18, 'falha'], [6, 4.1, 7, 'falha'], [0, 3, -16.5, 'falha']); m.monta();
  const C = R.cenario;
  if (!m.auto('hatch', 13.5, 9)) m.poe(C.perua, 13.5, 0, 9, 0, 1, [2.2, 4.8, 1.35]);
  if (!m.auto('picape', -14, 11.5, 3)) m.poe(C.carros[0], -14, 0, 11.5, 0, 1, [4.2, 2, 1.3]);
  if (!m.auto('jipe', 18.7, -14.6)) m.poe(C.carros[2], 18.7, 0, -14.6, Math.PI / 2, 1, [2, 4.6, 1.4]);
  m.auto('sedan', -12.2, -3.6, 1); m.auto('van', -22.6, 13.4, 2);
  if (!m.mata()) { // sem a foto do pinheiro, usa as árvores antigas
    const pts = []; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = 33 + (i * 7 % 11); pts.push([Math.cos(a) * (r + 2), Math.sin(a) * r]); }
    const d = new THREE.Object3D(), l = m.amb.clone().multiplyScalar(2.6);
    for (const p of C.arvore.children) { const mat = p.material.clone(); mat.color.multiply(l); const I = new THREE.InstancedMesh(p.geometry, mat, pts.length); I.userData.fica = 1; pts.forEach(([x, z], i) => { d.position.set(x, -.2, z); d.rotation.y = i; d.scale.setScalar(.8 + i % 5 * .1); d.updateMatrix(); I.setMatrixAt(i, d.matrix); }); I.frustumCulled = false; m.cena.add(I); }
  }
  m.ceuFoto('ceu_posto', 1);
  m.nascer = [[-22, 21], [22, 21], [-22.5, -20], [12, -21], [0, 19.5], [-6, -16], [5, -16], [22, -6], [-22, 3], [18, -11.5], [-11, -20], [22, 14]];
  m.itens = [['fuzil', 0, 3.65, -9.5], ['escopeta', 0, 0, -15], ['vida', 0, 0, 7], ['vida', -18, 0, -15], ['escopeta', 21, 0, -18.5], ['vida', 5.4, 0, -8], ['vida', 22, 0, 18]];
  m.camera = t => [V(Math.sin(t * .08) * 13, 4.6 + Math.sin(t * .1), 20), V(-2, 2, -4)];
  return m;
}

/* ---------- A NAVE ---------- */
function nave(R) {
  const m = new Mapa('nave', 21, 25, 0x272e39); m.poeira = 260; m.ceu = 0x02030a; m.nevoa = [16, 60]; m.som = 'zumbido';
  for (const z of [-20, -10, 10, 20]) m.luz(0, 3.6, z, 0xaaffee, .8, 10); m.luz(0, 2.4, 0, 0x40e0ff, 1.2, 10);
  for (const [x, z, c] of [[-12, 16.5, 0xffe0b0], [12, 16.5, 0xffc880], [-12, 0, 0xbbccff], [12, 0, 0x90ff90], [-12, -16.5, 0xffffff], [12, -16.5, 0xff4028]]) { m.luz(x - 4, 3.6, z, c, .98, 11.5); m.luz(x + 4, 3.6, z, c, .98, 11.5); }
  m.caixa(0, 0, 42, 50, -.2, .2, 'chao', { solido: false }); m.caixa(0, 0, 42, 50, 4, .2, 'teto');
  const M = 'metal', faixa = { cor: 0x40ffc0, brilha: 1, solido: false }, F3 = MV.temMoveis(REC), QP = Math.PI / 2;
  for (const s of [-1, 1]) {
    m.parede('z', s * 21, -25, 25, 4, M, COMPORTAS.filter(P => P.x * s > 0).map(P => [P.z, 3, 0, 2.8])); m.parede('z', s * 4, -25, 25, 4, M, [[-19, 2.6], [-12, 2.6], [0, 3.6], [12, 2.6], [19, 2.6]]);
    for (const z of [-8.3, 8.3]) m.parede('x', z, Math.min(s * 4, s * 21), Math.max(s * 4, s * 21), 4, M, [[s * 8, 2.4], [s * 17, 2.4]]);
    for (const x of [s * 3.83, s * 4.17]) for (const [a, b] of [[-25, -20.3], [-17.7, -13.3], [-10.7, -1.8], [1.8, 10.7], [13.3, 17.7], [20.3, 25]]) F3 ? MV.faixa(m, 'fx', x + Math.sign(x - s * 4) * .016 - Math.sign(x - s * 4) * .01, .3, (a + b) / 2, b - a, .17, Math.sign(x - s * 4) * QP, { brilha: 1, cor: 0x8cf5d0 }) : m.caixa(x, (a + b) / 2, .03, b - a, .25, .1, 'liso', faixa);
    if (F3) for (const [a, b] of [[-25, -8.45], [-8.15, 8.15], ...(s > 0 ? [[8.45, 14.7], [18.3, 25]] : [[12.8, 25]])]) MV.faixa(m, 'fx', s * 20.835, .3, (a + b) / 2, b - a, .17, -s * QP, { brilha: 1, cor: 0x8cf5d0 }); else m.caixa(s * 20.82, 0, .03, 50, .25, .1, 'liso', faixa);
    for (const z of [-19, -12, 0, 12, 19]) { m.caixa(s * 4, z, .34, 1, F3 ? 2.86 : 2.7, F3 ? .12 : .16, 'liso', { cor: 0xff5030, brilha: 1, solido: false }); if (F3) for (const l of [-1, 1]) MV.faixa(m, 'hz', s * 4 + l * .165, 2.71, z, z ? 2.6 : 3.6, .17, l * QP); }
  }
  m.parede('x', -25, -21, 21, 4, M, [[0, 7, 1.1, 3.4]]); m.parede('x', 25, -21, 21, 4, M, [[0, 7, 1.1, 3.4]]);
  for (let z = -21; z <= 21; z += 6) if (F3) { if (Math.abs(z) > 2) MV.luminaria(m, 0, 4, z); for (const s of [-1, 1]) for (const x of [8, 16]) MV.painelLuz(m, s * x, 4, z); } else { if (Math.abs(z) > 2) m.caixa(0, z, 2.4, .5, 3.95, .06, 'liso', { cor: 0xcfffee, brilha: 1, solido: false }); for (const s of [-1, 1]) for (const x of [8, 16]) m.caixa(s * x, z, 2.4, .4, 3.95, .06, 'liso', { cor: 0xbfe0ff, brilha: 1, solido: false }); }
  poeComportas(m, textura); poeDutos(m, textura);
  // reator no centro
  if (F3) { MV.reator(m, 0, 0, 4, textura('moveis')); m.mundo.bloco(0, 0, 1.36, 1.36, 0, 4); } else { m.caixa(0, 0, 2.2, 2.2, 0, .9, 'metal'); m.caixa(0, 0, 1.2, 1.2, .9, 2.4, 'liso', { cor: 0x60e8ff, brilha: 1 }); m.caixa(0, 0, 2.2, 2.2, 3.3, .7, 'metal'); }
  // corredor
  for (const [x, z] of [[-2.8, -8], [2.8, -5.5], [2.8, 8], [-2.8, 5.5], [-2.9, 15.5], [2.9, -15.5]]) m.caixa(x, z, 1.2, 1.2, 0, 1.2, 'caixote');
  const CO = REC.tex && REC.tex.console; if (CO) console3d(m, 0, -24.84); else m.caixa(0, -23.2, 5, .9, 0, 1.05, 'metal'); if (!CO) if (!REC.tex || !REC.tex.painel) for (let i = -4; i <= 4; i++) m.caixa(i * .5, -23, .3, .3, 1.05, .05, 'liso', { cor: [0x40ff80, 0xff4040, 0x40c0ff, 0xffd030][(i + 4) % 4], brilha: 1, solido: false });
  // refeitório
  if (F3) { for (const z of [13.5, 19]) for (const x of [-13.35, -10.65]) MV.mesa(m, x, z, 2.5); MV.mesaRedonda(m, -6.9, 15.6); } else for (const z of [13.5, 19]) { m.caixa(-12, z, 5, 1.6, .75, .12, 'liso', { cor: 0xaab4c0 }); m.caixa(-12, z, .5, 1, 0, .75, 'metal'); } m.caixa(-20, 17, 1.4, 6, 0, 1.1, 'metal'); if (F3) { for (const x of [-7.7, -6.6]) MV.armario(m, x, 24.55, 1.08, 2.1, .55, Math.PI, 'gab'); m.mundo.bloco(-7.15, 24.55, 2.2, .57, 0, 2.1); } else m.caixa(-7, 23, 1.6, 1.6, 0, 2.2, 'liso', { cor: 0xdde6ee });
  // estoque: pilhas que dão para subir
  for (const [x, z, y] of [[9, 14, 0], [10.3, 14, 0], [10.3, 14, 1.25], [10.3, 15.3, 0], [15, 20, 0], [16.3, 20, 0], [16.3, 20, 1.25], [17.6, 20, 0], [15, 12, 0], [19.8, 23.8, 0], [19.8, 10.6, 0], [7, 22.5, 0]]) m.caixa(x, z, 1.25, 1.25, y, 1.25, 'caixote'); m.caixa(13, 23.5, 1.2, 1.4, 0, .7, 'caixote');
  // alojamento
  if (F3) { for (const z of [-5, 0, 5]) MV.cama(m, -19.65, z, 0, 2); for (const z of [-2.5, 4]) { for (const l of [-1, 1]) for (const d of [-.75, .75]) MV.armario(m, -11 + l * .25, z + d, 1.5, 2, .5, l * QP, 'arm'); m.mundo.bloco(-11, z, 1, 3, 0, 2); } } else { for (const z of [-5, 0, 5]) { m.caixa(-19, z, 3, 1.5, 0, .55, 'metal'); m.caixa(-19, z, 2.8, 1.35, .55, .14, 'liso', { cor: 0x4f9a8a, solido: false }); m.caixa(-19, z, 3, 1.5, 2, .15, 'metal'); } m.caixa(-11, -2.5, 1, 3, 0, 2, 'metal', { cor: 0x90a0b0 }); m.caixa(-11, 4, 1, 3, 0, 2, 'metal', { cor: 0x90a0b0 }); }
  // laboratório
  for (const [x, z] of [[9, -4], [9, 4], [15, -3], [15, 3]]) { m.caixa(x, z, 1.3, 2.8, 0, 1, 'metal', { cor: 0xc8d4e0 }); if (F3) { for (const d of [-.5, .5]) MV.tubo(m, x, z + d, 1, .85, x < 12 ? -QP : QP); } else m.caixa(x, z, .5, .5, 1, .6, 'liso', { cor: 0x60ff60, brilha: 1, solido: false }); }
  if (F3) for (const z of [-5, 0, 5]) { MV.tubo(m, 19.9, z, 0, 4, -QP); m.mundo.bloco(19.95, z, 1.3, 1.2, 0, 4); } else for (const z of [-5, 0, 5]) { m.caixa(19.8, z, 1.4, 1.4, 0, .4, 'metal'); m.caixa(19.8, z, 1.1, 1.1, .4, 2.6, 'liso', { cor: 0x3fae78, brilha: 1 }); m.caixa(19.8, z, 1.4, 1.4, 3, 1, 'metal'); }
  // banheiro
  m.caixa(-12.5, -16.65, 16.7, 16.4, 0, .012, 'azulejo', { solido: false, cor: 0xb4beba }); m.caixa(-20.83, -16.65, .04, 16.4, 0, 2.2, 'azulejo', { solido: false }); m.caixa(-12.5, -24.83, 16.6, .04, 0, 2.2, 'azulejo', { solido: false });
  for (const [z, q] of [[-22, 0], [-19, 1], [-16, 0], [-13, 0]]) { CN.divisoria(m, -20.8, -15.9, z - 1.4, [.5, 1.25, .3, .8][(z + 22) / 3]); CN.vaso(m, -20.25, z, q); } CN.lavatorio(m, -10, -16.5, 5); for (const x of [-13.5, -12.4, -11.3]) CN.mictorio(m, x, -24.8);
  // cela
  CN.grades(m, 14, -23, -11, 4, [-17, 2.6]); m.caixa(9, -21, 2.4, 1.2, 0, 1, 'metal'); if (F3) MV.cama(m, 19.65, -12, Math.PI); else m.caixa(18, -12, 3, 1.4, 0, .6, 'metal'); m.caixa(9, -12, 1.3, 1.3, 0, 1.3, 'caixote');
  if (REC.tex && REC.tex.sangue) for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: textura('sangue'), color: 0x8a7070, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); o.position.set(9 + i * 1.2, .012 + i * .001, -14 - i * 5 % 8); o.rotation.y = i * 2.3; o.scale.setScalar(1 + i * 7 % 5 * .22); m.cena.add(o); }
  else for (let i = 0; i < 9; i++) m.caixa(9 + i * 1.2, -14 - i * 5 % 8, .9, .6, .005, .012, 'liso', { cor: 0x6a0c08, solido: false });
  m.pisca([16, 3.6, -16.5, 'falha'], [0, 3.6, -10, 'falha'], [-8, 3.6, 0, 'falha']); m.monta(); if (F3) MV.bolhas(m);
  if (m.ceuFoto('ceu_nave', .6, 200)) {
    const pm = m.planetaFoto('marte_disco', 9, 5.4, -88, 17, [1, .55, .32]), n0 = m.cena.children.length; m.saturno(-4, 5, 92, 8); const sat = m.cena.children.slice(n0), am = m.astros[0], espaco = m.ceuO;
    // viagem: Marte cresce na janela, o fogo da entrada passa por fora e no fim aparece o deserto. vp = de 0 (órbita) a 1 (pousou)
    const fogo = janelas(m, [-25.35, 25.35]); let deserto = null, vk = 0; m.vp = 0; m.anima.push((dt, t) => {
      vk += (m.vp - vk) * Math.min(1, dt * (m.vp < vk ? 1.4 : 1.1)); if (vk < .001 && !m.vp) { if (!pm.visible || am.z !== -88) vk = 0; else return; } const k = limita(vk / .45, 0, 1) ** 1.5, c = pm.material.uniforms.c.value; c.set(9 - 8 * k, 5.4 - 3.6 * k, -88 + 41 * k); pm.position.copy(c); pm.halo.position.copy(c); Object.assign(am, { x: c.x, y: c.y, z: c.z });
      const la = vk > .53; if (la && !deserto) { const a = m.ceuM; m.ceuFoto('ceu_marte', 0, 200, 9.9); deserto = m.ceuO; m.ceuO = espaco; m.ceuM = a; } if (deserto) deserto.visible = la; espaco.visible = pm.visible = pm.halo.visible = !la; for (const s of sat) s.visible = !la; fogo(limita((vk - .41) / .07, 0, 1) * limita((.625 - vk) / .05, 0, 1), t); });
    if (!CO) { const pn = new THREE.Mesh(new THREE.PlaneGeometry(4.9, .86).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: textura('painel') })); pn.position.set(0, 1.062, -23.2); pn.rotation.y = 0; m.cena.add(pn); }
  } else { m.estrelas();
    const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(12, 2), new THREE.MeshLambertMaterial({ color: 0xc4532a, emissive: 0x3a1004, flatShading: true, fog: false })); pl.position.set(14, 5, -80); m.cena.add(pl);
    const sat = new THREE.Mesh(new THREE.IcosahedronGeometry(6, 1), new THREE.MeshBasicMaterial({ color: 0xc8a86a, fog: false })), an = new THREE.Mesh(new THREE.TorusGeometry(10, .8, 4, 24), new THREE.MeshBasicMaterial({ color: 0xe8d8a8, fog: false })); an.rotation.x = 1.3; sat.add(an); sat.position.set(-8, 4, 80); m.cena.add(sat);
  }
  m.nascer = [[-18, 22.5], [18.5, 17], [-19, -10], [18.5, -23], [-14, 0], [12, 0], [0, 22.5], [0, -20.5], [-9, -22], [7, 11], [-7, 11], [8, -15.5]];
  m.itens = [['fuzil', 0, 0, 14], ['escopeta', -12, 0, -10.5], ['vida', 0, 0, -13], ['vida', -15, 0, 3], ['fuzil', 18, 0, -17], ['vida', 13, 0, 17], ['escopeta', 17, 0, 0], ['vida', -17.5, 0, 12]];
  m.camera = t => [V(Math.sin(t * .1) * 2.4, 2.6, 22 - (t * .5 % 4) * 0), V(Math.sin(t * .07) * 3, 1.5, 0)];
  return m;
}

/* ---------- MARTE ---------- */
function marte(R, op = {}) {
  const m = new Mapa('marte', 29, 29, 0x7c6860); m.ceu = 0xb79a82; m.nevoa = [26, 190]; m.som = 'vento'; m.vento = 420; m.baixa = [.018, .9, 0xb89072];
  m.luz(MR.SOL.x * 300, MR.SOL.y * 300, MR.SOL.z * 300, 0xffdcb4, 1.02, 3000); m.luz(-15, 2.8, -15, 0xcfe8ff, .7, 8); m.luz(15, 2.8, 15, 0xcfe8ff, .7, 8);
  const M = 'casco', C = { cor: 0xf0ece6 };
  // módulos da base, com três entradas cada
  for (const s of [-1, 1]) {
    const x = s * 15, z = s * 15, v = s > 0;
    m.parede('x', z - 5, x - 5, x + 5, 3, M, v ? [[x, 2.6]] : [[x - 2, 2, 1, 2.3]], .3, C); m.parede('x', z + 5, x - 5, x + 5, 3, M, v ? [[x + 2, 2, 1, 2.3]] : [[x, 2.6]], .3, C);
    m.parede('z', x - 5, z - 5, z + 5, 3, M, v ? [[z, 2.6]] : [[z + 3, 1.8]], .3, C); m.parede('z', x + 5, z - 5, z + 5, 3, M, v ? [[z - 3, 1.8]] : [[z, 2.6]], .3, C);
    m.caixa(x, z, 10.6, 10.6, 3, .25, M, C); m.caixa(x, z, 3, .4, 2.92, .08, 'liso', { cor: 0xe8f4ff, brilha: 1, solido: false });
    m.caixa(x + s * 2.5, z + s * 2.8, 2.6, 1, 0, 1, M); m.caixa(x - s * 3.8, z + s * 3.9, 1.2, 1.2, 0, 1.2, 'conteiner'); m.caixa(x + s * 6.4, z - s * 1, 1.4, 1.6, 0, 1, 'conteiner'); m.caixa(x + s * 6.4, z + s * .7, 1.4, 1.6, 0, 2, 'conteiner'); m.caixa(x + s * 6.4, z + s * 2.4, 1.4, 1.6, 0, 2.9, 'conteiner');
  }
  // plataforma central com degraus dos quatro lados
  m.caixa(0, 0, 8, 8, 0, 1.4, 'concreto', { cor: 0xc4b4a8 });
  for (let i = 1; i <= 4; i++) { const h = 1.4 - i * .28, d = 4 + (i - .5) * .5; for (const s of [-1, 1]) { m.caixa(0, s * d, 3, .5, 0, h, 'concreto', { cor: 0xc4b4a8 }); m.caixa(s * d, 0, .5, 3, 0, h, 'concreto', { cor: 0xc4b4a8 }); } }
  for (const [x, z] of [[-3, -3], [3, 3], [3, -3], [-3, 3]]) m.caixa(x, z, 1.1, 1.1, 1.4, 1, 'conteiner');
  // destroços da nave e contêineres
  for (const [x, z, w, d, h] of [[-14, 6, 6, .6, 2.2], [-17, 9, .6, 5, 1.6], [13, -7, 5, .7, 2.4], [17, -10.5, .7, 5, 1.5], [6, 13, 3, .6, 1.2], [-6, -13, 3, .6, 1.2], [0, 20, 5, .6, 1.8], [0, -20, 5, .6, 1.8], [-22, -3, .6, 4, 1.8], [22, 3, .6, 4, 1.8]]) MR.placa(m, x, z, w, d, h);
  for (const s of [-1, 1]) { CN.modulo(m, s * 15, s * 15, s, 5, 3); MR.base(m, s * 15, s * 15, s, 5, 3); CN.solar(m, s * 15 + s * 2, 3.25, s * 15 - 2.6, s > 0 ? 0 : Math.PI, 3); CN.antena(m, s * 15 + s * 4.1, 3.25, s * 15 + 4); CN.tanque(m, -s * 9, s * 19, 0); } CN.rover(m, 6.5, -8.5, .6); CN.solar(m, -23.5, 0, 3.5, Math.PI / 2, 2); m.mundo.bloco(-23.5, 3.5, 1.2, 4.2, 0, 1.3);
  m.caixa(0, 0, 6.2, .16, 1.4, .012, 'concreto', { cor: 0xf0a860, solido: false }); m.caixa(0, 0, .16, 6.2, 1.4, .012, 'concreto', { cor: 0xf0a860, solido: false }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.caixa(a * 3.85, b * 3.85, .16, .16, 1.4, .22, 'liso', { cor: a * b > 0 ? 0xff5030 : 0x50ff80, brilha: 1, solido: false });
  const pedras = [[-9, 1, 1.3], [9, -1, 1.3], [-20, 18, 1.9], [20, -18, 1.9], [-24, 10, 1.6], [24, -10, 1.6], [-13, 24, 1.5], [13, -24, 1.5], [6, 25, 1.2], [-6, -25, 1.2], [8, 7, 1], [-8, -7, 1], [-25, -24, 1.7], [25, 24, 1.7], [24, 8.5, 1.1], [-24, -8.5, 1.1], [-3, 13, 1.1], [3, -13, 1.1]];
  if (op.pouso) pedras.shift(); // a pedra que ficaria debaixo do bico da nave
  for (const [x, z, r] of pedras) m.mundo.bloco(x, z, r * 1.7, r * 1.7, 0, r * 1.25, false);
  m.mundo.bloco(-15, 20, 3.4, 3.4, 0, 1.5, false); m.monta(); MR.chao(m); MR.penhascos(m); MR.rochas(m, pedras); MR.caverna(m); MR.torre(m, -40, -46, 30); MR.poeira(m);
  // deserto do lado de fora, visto pelas falhas do paredão
  const geo = new THREE.PlaneGeometry(420, 420, 42, 42).rotateX(-Math.PI / 2), a = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), d = Math.hypot(x, z); a.setY(i, d > 60 ? (Math.sin(x * .05) + Math.cos(z * .06) + 1) * Math.min(3, (d - 60) * .05) : -.4); uv.setXY(i, x / 7, z / 7); } geo.computeVertexNormals(); m.cena.add(m.areal = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: textura('areia'), color: 0xe8d4c4 })));
  CN.manchas(m, [[6, -11.5, 3, 1, .97], [9.2, -13.4, 3, 1, .97]]);
  const u = m.poe(R.ufo, -14, .2, 20, .6, .9); u.rotation.z = .18; m.ceuFoto('ceu_marte', 0, 225, 9.9);
  // moradores: o T-Rex dá voltas do lado de fora e o dono de Marte observa
  if (temRex()) { const g = new Rex('rex', 3.7), e = { x: 47, y: -.3, z: 0, yaw: 0, vivo: true }; m.cena.add(g.g); m.anima.push((dt, t) => { const w = t * .045; e.x = Math.cos(w) * 51; e.z = Math.sin(w) * 51; e.yaw = -w; g.atualiza(dt, e, m); if (!g.ru && Math.random() < dt / 25) g.ruge(); }); }
  if (R.dono) { const g = R.dono; g.position.set(27, -5, -142); m.cena.add(g); m.anima.push((dt, t) => { g.rotation.y = -.2 + Math.sin(t * .2) * .25; }); }
  m.nascer = [[-26, 26], [26, -26], [26, 15], [-26, -14], [-15, -13], [15, 13], [0, 24], [0, -24], [-21, 0], [21, -3], [-10, 11], [10, -12]];
  m.itens = [['fuzil', 0, 1.4, 0], ['escopeta', -15, 0, -16.5], ['escopeta', 15, 0, 16.5], ['vida', -11, 0, 8.5], ['vida', 11, 0, -8.5], ['vida', 24, 0, 21], ['vida', -24, 0, -20]];
  m.camera = t => [V(Math.sin(t * .06) * 27, 7, Math.cos(t * .06) * 27), V(0, 2, 0)];
  return m;
}
const FABRICA = { posto, nave, marte, hospital, floresta, metro, ventre, abismo };
// armas novas e granadas de cada fase: [tipo, x, y, z]
const EXTRAS = {
  posto: [['pilha', -5, 0, -15.2], ['pilha', 18.5, 0, -11], ['pilha', -19, 0, -6], ['pilha', 3, 0, 13], ['pilha', -9, 0, 17.5], ['arpao', 9, 0, -20.5], ['visceral', -21, 0, -8.5], ['smg', -11, 0, 18.5], ['rifle', 21.5, 0, -6.5], ['lanca', -21.8, 0, -18.5], ['granada', 5.4, 0, -18.4], ['granada', -14, 0, 3.5], ['granada', 14.5, 0, 14.5]],
  nave: [['pilha', 9, 0, -3], ['pilha', -9, 0, 9], ['pilha', 2, 0, -15], ['arpao', 12, 0, 13], ['visceral', -12.5, 0, 17], ['smg', -7, 0, -19.5], ['rifle', 0, 0, 23.4], ['lanca', 17.5, 0, -7], ['granada', -6.2, 0, 4], ['granada', 7.2, 0, 19.5], ['granada', -19, 0, -13.5]],
  marte: [['visceral', -25, 0, -6.5], ['smg', 9, 0, 16.5], ['rifle', -24.5, 0, 22.5], ['lanca', 0, 0, -23], ['granada', -9, 0, -16], ['granada', 18.5, 0, 0], ['granada', -16.5, 0, 14]],
  hospital: [['pilha', -12, 0, -15.5], ['pilha', 9, 0, -10], ['pilha', -13, 0, 18.8], ['pilha', 16.5, 0, 4.5], ['pilha', 5.5, 0, 10], ['visceral', -17, 0, -17], ['smg', -4.6, 0, 18.8], ['rifle', 0, 0, -17.4], ['lanca', 14.4, 0, 17.4], ['granada', 17.6, 0, -4.4], ['granada', -19.4, 0, 14.6], ['granada', 0, 0, 16.4]],
  floresta: [['pilha', -12.4, 0, -10.2], ['pilha', 17.2, 0, 13.2], ['pilha', 13, 0, -10.5], ['pilha', -9, 0, 16], ['pilha', 5, 0, -19], ['arpao', 16, 0, -12], ['visceral', -23, 0, -17], ['smg', 20.5, 0, 9], ['rifle', -11, 0, -15], ['lanca', -24.5, 0, 24.8], ['granada', 5.4, 0, -10], ['granada', -21, 0, 7], ['granada', 11, 0, 20]],
  metro: [['pilha', -19, 0, 2.8], ['pilha', 6, 0, -3], ['pilha', 12.5, 0, 9], ['pilha', -14, 0, -9], ['pilha', 20, 0, -5], ['visceral', -7, 0, 8.5], ['smg', -20, 0, 9], ['rifle', 24.5, 0, -5], ['lanca', 17, 0, 9], ['granada', -5, 0, -9], ['granada', 14.6, 0, 11.8], ['granada', -16, 0, -5.2]],
  abismo: [['pilha', -4, 0, -6], ['pilha', 10, 0, 12], ['pilha', -15, 0, 8], ['arpao', 6.6, 0, 7.4], ['arpao', -12, 0, -10.5], ['visceral', 25.5, 0, 9], ['smg', -9, 0, -8.5], ['rifle', -1, .03, 20], ['lanca', 14.5, 0, -22.5], ['granada', 7, 0, 3], ['granada', -20.5, .03, 13], ['granada', 20, 0, 24]],
  ventre: [['pilha', 5, 0, 8], ['pilha', -9, 0, 4], ['pilha', 12, 0, -9], ['visceral', 0, 0, 4.6], ['smg', -11.6, 0, -11.4], ['rifle', 23.4, 0, -20], ['lanca', 0, 0, -4.6], ['granada', 11.6, 0, 11.4], ['granada', -20.4, 0, 0], ['granada', 20.4, 0, 0]],
};
export function criaMapa(id, recursos, op) {
  Mapa.op = op; const m = (FABRICA[id] || posto)(recursos, op), W = m.mundo; m.pouso = op && op.pouso || 0; if (m.embarque) { if (!W.grade) W.preparaGrade(); depois(m, op); } if (!W.grade) W.preparaGrade(); for (let [t, x, y, z] of EXTRAS[m.id] || []) { if (!W.livre(x, y, z, .36)) { const c = W.celula(x, z); if (c < 0) continue; x = ((c / W.gz | 0) + .5) / 2 - W.lx; z = (c % W.gz + .5) / 2 - W.lz; } m.itens.push([t, x, y, z]); } chegadas(m); return m; // se o ponto cair num móvel, vai para o lugar livre mais perto
}
