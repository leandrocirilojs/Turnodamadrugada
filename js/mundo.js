// Colisão e raios contra as caixas do mapa. Usado pelo jogador, pelos tiros e pelo anfitrião.
// As caixas ficam numa grade de 4 m: cada pergunta só olha as que estão por perto, então o mapa pode ser enorme.
const CEL = 4, FOLGA = 1;
export class Mundo {
  constructor(lx, lz) { this.lx = lx; this.lz = lz; this.blocos = []; this.grade = null; this.relevo = null; this.topo = 0; this.marcaN = 0; }
  bloco(x, z, w, d, y0, h, marca = true) { this.blocos.push([x - w / 2, x + w / 2, y0, y0 + h, z - d / 2, z + d / 2, marca]); }
  /* relevo: alturas a cada 2 m. A conta segue os mesmos triângulos do desenho, então o pé encosta certo no chão */
  poeRelevo(f, meia, passo = 2) { const n = Math.round(meia * 2 / passo) + 1, H = new Float32Array(n * n); let topo = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const h = Math.max(0, f(i * passo - meia, j * passo - meia)); H[i * n + j] = h; if (h > topo) topo = h; } this.relevo = { H, n, meia, passo }; this.topo = topo; this.grade = null; }
  terra(x, z) {
    const r = this.relevo; if (!r) return 0; const H = r.H, n = r.n; let u = (x + r.meia) / r.passo, v = (z + r.meia) / r.passo; u = u < 0 ? 0 : u > n - 1.001 ? n - 1.001 : u; v = v < 0 ? 0 : v > n - 1.001 ? n - 1.001 : v;
    const i = u | 0, j = v | 0, k = i * n + j, a = H[k], b = H[k + n], c = H[k + 1], d = H[k + n + 1]; u -= i; v -= j; return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  // refaz a grade de caixas quando a lista muda
  arruma() {
    const B = this.blocos, nx = this.nx = Math.ceil(this.lx * 2 / CEL) + 1, nz = this.nz = Math.ceil(this.lz * 2 / CEL) + 1, C = this.cels = Array.from({ length: nx * nz }, () => []); this.de = B; this.qtd = B.length; this.vis = new Uint32Array(B.length);
    B.forEach((b, k) => { const i0 = this.ci(b[0] - FOLGA), i1 = this.ci(b[1] + FOLGA), j0 = this.cj(b[4] - FOLGA), j1 = this.cj(b[5] + FOLGA); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) C[i * nz + j].push(k); });
  }
  ci(x) { const i = Math.floor((x + this.lx) / CEL); return i < 0 ? 0 : i >= this.nx ? this.nx - 1 : i; }
  cj(z) { const j = Math.floor((z + this.lz) / CEL); return j < 0 ? 0 : j >= this.nz ? this.nz - 1 : j; }
  junto(x, z) { if (this.de !== this.blocos || this.qtd !== this.blocos.length) this.arruma(); return this.cels[this.ci(x) * this.nz + this.cj(z)]; }
  // para que lado aponta a superfície neste ponto (para a marca de bala). null = nada aqui, ou objeto que não aceita marca
  normal(x, y, z) {
    if (y < this.terra(x, z) + .04) return this.relevo ? this.inclina(x, z) : [0, 1, 0]; const e = .04, B = this.blocos;
    for (const k of this.junto(x, z)) { const b = B[k]; if (x < b[0] - e || x > b[1] + e || y < b[2] - e || y > b[3] + e || z < b[4] - e || z > b[5] + e) continue; if (!b[6]) return null; const d = [x - b[0], b[1] - x, y - b[2], b[3] - y, z - b[4], b[5] - z].map(Math.abs), i = d.indexOf(Math.min(...d)), n = [0, 0, 0]; n[i >> 1] = i & 1 ? 1 : -1; return n; }
    return null;
  }
  inclina(x, z) { const a = this.terra(x - .5, z) - this.terra(x + .5, z), b = this.terra(x, z - .5) - this.terra(x, z + .5); if (Math.abs(a) + Math.abs(b) < .02) return [0, 1, 0]; const l = Math.hypot(a, 1, b); return [a / l, 1 / l, b / l]; }

  livre(x, y, z, r = .34, h = 1.8, degrau = .36) {
    if (Math.abs(x) > this.lx - r || Math.abs(z) > this.lz - r) return false; if (this.relevo && this.terra(x, z) > y + degrau) return false;
    const B = this.blocos, L = r <= FOLGA ? this.junto(x, z) : null, n = L ? L.length : B.length;
    for (let i = 0; i < n; i++) { const b = B[L ? L[i] : i]; if (x > b[0] - r && x < b[1] + r && z > b[4] - r && z < b[5] + r && y + degrau < b[3] && y + h > b[2]) return false; }
    return true;
  }
  // altura do chão sob o jogador, sem subir mais que um degrau
  chao(x, y, z, r = .34) {
    let c = this.terra(x, z); r *= .8; const B = this.blocos;
    for (const k of this.junto(x, z)) { const b = B[k]; if (b[3] <= y + .37 && b[3] > c && x > b[0] - r && x < b[1] + r && z > b[4] - r && z < b[5] + r) c = b[3]; }
    return c;
  }
  anda(p, dx, dz, r = .34) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .2));
    for (let i = 0; i < n; i++) {
      if (this.livre(p.x + dx / n, p.y, p.z, r)) p.x += dx / n;
      if (this.livre(p.x, p.y, p.z + dz / n, r)) p.z += dz / n;
    }
  }
  // distância até a primeira caixa no caminho (ou max)
  raio(ox, oy, oz, dx, dy, dz, max = 100) {
    let melhor = max; this.junto(ox, oz);
    if (dy < -1e-6) melhor = Math.min(melhor, oy / -dy);
    if (this.relevo) melhor = this.raioTerra(ox, oy, oz, dx, dy, dz, melhor);
    if (++this.marcaN > 4e9) { this.marcaN = 1; this.vis.fill(0); } const B = this.blocos, V = this.vis, M = this.marcaN, C = this.cels;
    let i = Math.floor((ox + this.lx) / CEL), j = Math.floor((oz + this.lz) / CEL); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ax = Math.abs(dx) < 1e-9, az = Math.abs(dz) < 1e-9;
    let tx = ax ? Infinity : ((i + (dx > 0 ? 1 : 0)) * CEL - this.lx - ox) / dx, tz = az ? Infinity : ((j + (dz > 0 ? 1 : 0)) * CEL - this.lz - oz) / dz; const px = ax ? Infinity : CEL / Math.abs(dx), pz = az ? Infinity : CEL / Math.abs(dz);
    for (;;) {
      const L = C[(i < 0 ? 0 : i >= this.nx ? this.nx - 1 : i) * this.nz + (j < 0 ? 0 : j >= this.nz ? this.nz - 1 : j)];
      for (let q = 0; q < L.length; q++) {
        const id = L[q]; if (V[id] === M) continue; V[id] = M; const b = B[id]; if (b[7]) continue; /* vazado: segura o corpo, não segura tiro nem visão */ let t0 = 0, t1 = melhor;
        if (Math.abs(dx) < 1e-7) { if (ox < b[0] || ox > b[1]) continue; }
        else { let a = (b[0] - ox) / dx, c = (b[1] - ox) / dx; if (a > c) { const w = a; a = c; c = w; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (Math.abs(dy) < 1e-7) { if (oy < b[2] || oy > b[3]) continue; }
        else { let a = (b[2] - oy) / dy, c = (b[3] - oy) / dy; if (a > c) { const w = a; a = c; c = w; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (Math.abs(dz) < 1e-7) { if (oz < b[4] || oz > b[5]) continue; }
        else { let a = (b[4] - oz) / dz, c = (b[5] - oz) / dz; if (a > c) { const w = a; a = c; c = w; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (t0 < melhor) melhor = t0;
      }
      if (tx < tz) { if (tx >= melhor) break; i += si; tx += px; } else { if (tz >= melhor) break; j += sj; tz += pz; }
    }
    const v = this.movel; if (v) { let a = 0, b = melhor; for (const [o, d, i] of [[ox, dx, 0], [oy, dy, 2], [oz, dz, 4]]) { if (Math.abs(d) < 1e-7) { if (o < v[i] || o > v[i + 1]) return melhor; continue; } let p = (v[i] - o) / d, q = (v[i + 1] - o) / d; if (p > q) [p, q] = [q, p]; if (p > a) a = p; if (q < b) b = q; if (a > b) return melhor; } if (a > 0) melhor = a; } // caixa que se move (o trem)
    return melhor;
  }
  raioTerra(ox, oy, oz, dx, dy, dz, max) {
    let t = 0, a = 0; const k = 1 / (1.3 + Math.abs(dy)); for (let n = 0; n < 700 && t < max; n++) { const y = oy + dy * t; if (dy >= 0 && y > this.topo) return max; const h = y - this.terra(ox + dx * t, oz + dz * t); if (h < 0) { if (t < .5) { t += .1; a = t; continue; } let b = t; for (let q = 0; q < 6; q++) { const m = (a + b) / 2; if (oy + dy * m < this.terra(ox + dx * m, oz + dz * m)) b = m; else a = m; } return a; } a = t; t += h * k > .2 ? h * k : .2; } return max;
  }
  ve(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    return d < .01 || this.raio(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - .05;
  }

  // grade de 0,5 m no nível do chão, para bots e monstros acharem caminho sem atravessar parede fina
  preparaGrade() {
    this.gx = Math.floor(this.lx * 4); this.gz = Math.floor(this.lz * 4);
    this.grade = new Uint8Array(this.gx * this.gz);
    for (let i = 0; i < this.gx; i++) for (let j = 0; j < this.gz; j++) { const x = (i + .5) / 2 - this.lx, z = (j + .5) / 2 - this.lz, y = this.terra(x, z); this.grade[i * this.gz + j] = this.livre(x, y, z, .36) && (!this.relevo || this.terra(x + .5, z) - y < .45 && this.terra(x - .5, z) - y < .45 && this.terra(x, z + .5) - y < .45 && this.terra(x, z - .5) - y < .45) ? 1 : 0; }
  }
  celula(x, z) {
    const i0 = Math.floor((x + this.lx) * 2), j0 = Math.floor((z + this.lz) * 2), y = this.terra(x, z) + .5;
    for (const reto of [1, 0]) for (let r = 0; r < (reto ? 5 : 9); r++) for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) { if (r && Math.abs(i - i0) < r && Math.abs(j - j0) < r) continue; const X = (i + .5) / 2 - this.lx, Z = (j + .5) / 2 - this.lz; if (i >= 0 && j >= 0 && i < this.gx && j < this.gz && this.grade[i * this.gz + j] && (!reto || this.ve(x, y, z, X, this.terra(X, Z) + .5, Z))) return i * this.gz + j; }
    return -1;
  }
  // caminho em largura: devolve lista de pontos [x, z]
  caminho(ax, az, bx, bz) {
    if (!this.grade) this.preparaGrade();
    const ini = this.celula(ax, az), fim = this.celula(bx, bz), G = this.gz, N = this.grade.length;
    if (ini < 0 || fim < 0) return []; if (!this.pDe || this.pDe.length !== N) { this.pDe = new Int32Array(N); this.pFila = new Int32Array(N); }
    const de = this.pDe.fill(-1), fila = this.pFila, lim = this.relevo ? 170 : 1e9, fi = fim / G | 0, fj = fim % G; let a = 0, b = 0; // no mapa aberto a busca não passa de 85 m
    fila[b++] = fim; de[fim] = fim;
    while (a < b) {
      const c = fila[a++]; if (c === ini) break;
      const i = c / G | 0, j = c % G;
      for (const [di, dj] of VIZ) {
        const u = i + di, v = j + dj, n = u * G + v;
        if (u < 0 || v < 0 || u >= this.gx || v >= G || !this.grade[n] || de[n] >= 0) continue;
        if (di && dj && (!this.grade[u * G + j] || !this.grade[i * G + v])) continue;
        if (u - fi > lim || fi - u > lim || v - fj > lim || fj - v > lim) continue;
        de[n] = c; fila[b++] = n;
      }
    }
    if (de[ini] < 0) return [];
    const r = []; let c = ini, n = 0;
    while (c !== fim && n++ < 800) { c = de[c]; r.push([((c / G | 0) + .5) / 2 - this.lx, (c % G + .5) / 2 - this.lz]); }
    return r;
  }
  // um ponto livre entre r0 e r1 metros daqui, com altura para ficar de pé (mapas abertos)
  perto(x, z, r0, r1, alt = 2.2) { if (!this.grade) this.preparaGrade(); for (let n = 0; n < 40; n++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, i = Math.floor((X + this.lx) * 2), j = Math.floor((Z + this.lz) * 2); if (Math.abs(X) > this.lx - 4 || Math.abs(Z) > this.lz - 4 || !this.grade[i * this.gz + j]) continue; const y = this.terra(X, Z); if (this.livre(X, y, Z, .5) && this.raio(X, y + .6, Z, 0, 1, 0, alt + 1) > alt) return [X, Z]; } return null; }
}
const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
