// Colisão e raios contra as caixas do mapa. Usado pelo jogador, pelos tiros e pelo anfitrião.
export class Mundo {
  constructor(lx, lz) { this.lx = lx; this.lz = lz; this.blocos = []; this.grade = null; }
  bloco(x, z, w, d, y0, h, marca = true) { this.blocos.push([x - w / 2, x + w / 2, y0, y0 + h, z - d / 2, z + d / 2, marca]); }
  // para que lado aponta a superfície neste ponto (para a marca de bala). null = nada aqui, ou objeto que não aceita marca
  normal(x, y, z) {
    if (y < .04) return [0, 1, 0]; const e = .04;
    for (const b of this.blocos) { if (x < b[0] - e || x > b[1] + e || y < b[2] - e || y > b[3] + e || z < b[4] - e || z > b[5] + e) continue; if (!b[6]) return null; const d = [x - b[0], b[1] - x, y - b[2], b[3] - y, z - b[4], b[5] - z].map(Math.abs), i = d.indexOf(Math.min(...d)), n = [0, 0, 0]; n[i >> 1] = i & 1 ? 1 : -1; return n; }
    return null;
  }

  livre(x, y, z, r = .34, h = 1.8, degrau = .36) {
    if (Math.abs(x) > this.lx - r || Math.abs(z) > this.lz - r) return false;
    for (const b of this.blocos)
      if (x > b[0] - r && x < b[1] + r && z > b[4] - r && z < b[5] + r && y + degrau < b[3] && y + h > b[2]) return false;
    return true;
  }
  // altura do chão sob o jogador, sem subir mais que um degrau
  chao(x, y, z, r = .34) {
    let c = 0; r *= .8;
    for (const b of this.blocos)
      if (b[3] <= y + .37 && b[3] > c && x > b[0] - r && x < b[1] + r && z > b[4] - r && z < b[5] + r) c = b[3];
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
    let melhor = max;
    if (dy < -1e-6) melhor = Math.min(melhor, oy / -dy);
    for (const b of this.blocos) {
      let t0 = 0, t1 = melhor;
      if (Math.abs(dx) < 1e-7) { if (ox < b[0] || ox > b[1]) continue; }
      else { let a = (b[0] - ox) / dx, c = (b[1] - ox) / dx; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
      if (Math.abs(dy) < 1e-7) { if (oy < b[2] || oy > b[3]) continue; }
      else { let a = (b[2] - oy) / dy, c = (b[3] - oy) / dy; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-7) { if (oz < b[4] || oz > b[5]) continue; }
      else { let a = (b[4] - oz) / dz, c = (b[5] - oz) / dz; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
      if (t0 < melhor) melhor = t0;
    }
    return melhor;
  }
  ve(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    return d < .01 || this.raio(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - .05;
  }

  // grade de 0,5 m no nível do chão, para bots e monstros acharem caminho sem atravessar parede fina
  preparaGrade() {
    this.gx = Math.floor(this.lx * 4); this.gz = Math.floor(this.lz * 4);
    this.grade = new Uint8Array(this.gx * this.gz);
    for (let i = 0; i < this.gx; i++) for (let j = 0; j < this.gz; j++) this.grade[i * this.gz + j] = this.livre((i + .5) / 2 - this.lx, 0, (j + .5) / 2 - this.lz, .36) ? 1 : 0;
  }
  celula(x, z) {
    const i0 = Math.floor((x + this.lx) * 2), j0 = Math.floor((z + this.lz) * 2);
    for (const reto of [1, 0]) for (let r = 0; r < (reto ? 5 : 9); r++) for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++)
      if (i >= 0 && j >= 0 && i < this.gx && j < this.gz && this.grade[i * this.gz + j] && (!reto || this.ve(x, .5, z, (i + .5) / 2 - this.lx, .5, (j + .5) / 2 - this.lz))) return i * this.gz + j;
    return -1;
  }
  // caminho em largura: devolve lista de pontos [x, z]
  caminho(ax, az, bx, bz) {
    if (!this.grade) this.preparaGrade();
    const ini = this.celula(ax, az), fim = this.celula(bx, bz), G = this.gz;
    if (ini < 0 || fim < 0) return [];
    const de = new Int32Array(this.grade.length).fill(-1), fila = new Int32Array(this.grade.length); let a = 0, b = 0;
    fila[b++] = fim; de[fim] = fim;
    while (a < b) {
      const c = fila[a++]; if (c === ini) break;
      const i = c / G | 0, j = c % G;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const u = i + di, v = j + dj, n = u * G + v;
        if (u < 0 || v < 0 || u >= this.gx || v >= G || !this.grade[n] || de[n] >= 0) continue;
        if (di && dj && (!this.grade[u * G + j] || !this.grade[i * G + v])) continue;
        de[n] = c; fila[b++] = n;
      }
    }
    if (de[ini] < 0) return [];
    const r = []; let c = ini, n = 0;
    while (c !== fim && n++ < 800) { c = de[c]; r.push([((c / G | 0) + .5) / 2 - this.lx, (c % G + .5) / 2 - this.lz]); }
    return r;
  }
}
