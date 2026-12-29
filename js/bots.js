// Cérebro dos bots: procuram inimigo, pegam itens, desviam e atiram com erro humano.
import { ARMAS, ITENS, VIDA, OLHO, VEL_CORRE, VEL_ANDA, angulo, limita } from './config.js';
export function pensa(S, q, dt) {
  const INI = S.h ? S.h.m : S.j, b = q.bot, W = S.mundo, A = ARMAS[q.arma], olho = q.y + OLHO; b.tv = (b.tv || 0) - dt; b.rec = Math.max(0, (b.rec || 0) - dt); b.int = Math.max(0, (b.int || 0) - dt);
  // quem ele vê (a cada 0,2 s)
  if (b.tv <= 0) {
    b.tv = .2; let melhor = null, md = 40; for (const o of INI.values()) { if (o === q || !o.vivo || S.t < o.prot) continue; const d = Math.hypot(o.x - q.x, o.z - q.z), frente = Math.abs(angulo(Math.atan2(o.x - q.x, o.z - q.z) - q.yaw)) < 1.25 || d < 5 || b.alvo === o.id && S.t - b.viu < 3; if (d < md && frente && W.ve(q.x, olho, q.z, o.x, o.y + 1.3, o.z)) { md = d; melhor = o; } }
    if (melhor) { if (b.alvo !== melhor.id || S.t - (b.viu || -9) > 1.5) b.reage = .35 + Math.random() * .35; b.alvo = melhor.id; b.viu = S.t; b.vendo = 1; } else b.vendo = 0;
  }
  const al = INI.get(b.alvo), vendo = b.vendo && al && al.vivo; let mx = 0, mz = 0, vel = VEL_CORRE * .85;
  if (vendo) {
    const dx = al.x - q.x, dz = al.z - q.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz); b.reage -= dt; b.erro = b.erro || 0; if ((b.te = (b.te || 0) - dt) <= 0) { b.te = .4; b.erro = (Math.random() - .5) * .13; b.lado = Math.random() < .5 ? -1 : 1; }
    q.yaw += angulo(yaw + b.erro - q.yaw) * Math.min(1, dt * 7); q.pitch = Math.atan2(al.y + (al.T ? al.T.partes[1][0] : 1.25) - olho, d);
    const ideal = q.arma === 1 ? S.h ? 6 : 4 : 11, f = d > ideal + 3 ? 1 : d < ideal - 3 ? S.h ? -1 : -.8 : 0; mx = dx / d * f - dz / d * b.lado * .8; mz = dz / d * f + dx / d * b.lado * .8; vel = S.h && d < 6 ? VEL_CORRE * .8 : VEL_ANDA; b.cam = null;
    if (q.gran > 0 && d > 7 && d < 16 && b.reage <= 0 && Math.random() < dt / 11) { q.gran--; const tv = .85 + d * .03; S.lanca(q, 6, [q.x + dx / d * .5, olho, q.z + dz / d * .5], [dx / tv, (al.y - olho + .3) / tv + 7 * tv, dz / tv]); }
    if (b.reage <= 0 && b.int <= 0 && b.rec <= 0 && d < A.alc && Math.abs(angulo(yaw - q.yaw)) < .16) {
      b.int = A.int * (A.auto ? 1.25 : 1.9 + Math.random()); b.mun--; q.ult = S.t; q.prot = 0; const chance = limita(.62 - d * .016 - (Math.hypot(al.vx || 0, al.vz || 0) > 4 ? .12 : 0), .1, .6); let c = 0, cab = 0;
      for (let i = 0; i < A.balas; i++) if (Math.random() < chance) Math.random() < .1 ? cab++ : c++;
      const o = [q.x + Math.sin(q.yaw) * .7, olho - .25, q.z + Math.cos(q.yaw) * .7], fs = []; for (let i = 0; i < A.balas; i++) { const e = A.espalha + (c + cab ? .01 : .05), y = q.yaw + (Math.random() - .5) * e * 2, p = q.pitch + (Math.random() - .5) * e * 2, D = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], t = c + cab ? Math.min(d, W.raio(q.x, olho, q.z, ...D, 60)) : W.raio(q.x, olho, q.z, ...D, 60); fs.push([+(q.x + D[0] * t).toFixed(2), +(olho + D[1] * t).toFixed(2), +(q.z + D[2] * t).toFixed(2)]); }
      S.todos({ t: 'tiro', id: q.id, a: q.arma, o: o.map(n => +n.toFixed(2)), f: fs }); if (c + cab) S.fere(q, al, S.danoDe(q.arma, c, cab, d), q.arma, cab > 0);
      if (b.mun <= 0) { b.rec = A.recarga; if (q.arma) { if (b.res <= 0) { q.arma = 0; q.esp = 0; b.mun = 7; } else { const n = Math.min(b.res, A.pente); b.res -= n; b.mun = n; } } else b.mun = 7; }
    }
  } else {
    if (S.mapa.vasto && S.h) { const hu = [...S.j.values()].filter(o => !o.bot && o.vivo).sort((m, n) => Math.hypot(m.x - q.x, m.z - q.z) - Math.hypot(n.x - q.x, n.z - q.z))[0]; if (hu && Math.hypot(hu.x - q.x, hu.z - q.z) > 48) { if ((b.longe = (b.longe || 0) + dt) > 4) { b.longe = 0; const w = W.perto(hu.x, hu.z, 5, 11); if (w) { q.x = w[0]; q.z = w[1]; q.y = W.terra(...w); b.cam = null; } } } else b.longe = 0; } // no mundo aberto, bot que ficou para trás alcança a equipe
    // vai atrás de vida, arma ou de quem viu por último
    if (!b.cam || !b.cam.length || (b.tc = (b.tc || 0) - dt) <= 0) {
      b.tc = 2.5 + Math.random() * 2; let alvo = null, md = 1e9; S.itens.forEach(it => { if (it.volta > 0 || it.y > .5) return; const quer = it.tipo === 'vida' ? q.hp < 60 : ITENS[it.tipo].bot && !q.arma; const d = Math.hypot(it.x - q.x, it.z - q.z); if (quer && d < md && d < 26) { md = d; alvo = it; } });
      if (!alvo && S.h && (S.h.camp || S.mapa.vasto)) { const hu = [...S.j.values()].filter(o => !o.bot && o.vivo); if (hu.length && Math.random() < (S.mapa.vasto ? .95 : .8)) { const h = hu[Math.random() * hu.length | 0]; if (Math.hypot(h.x - q.x, h.z - q.z) > 4) alvo = h; } } // na campanha, acompanha os jogadores
      if (!alvo && al && al.vivo && S.t - b.viu < 6) alvo = al; if (!alvo) { const o = [...INI.values()].filter(o => o !== q && o.vivo); alvo = o.length && Math.random() < .65 ? o[Math.random() * o.length | 0] : null; }
      if (!alvo) { const p = S.mapa.nascer[Math.random() * S.mapa.nascer.length | 0]; alvo = { x: p[0], z: p[1] }; } b.cam = W.caminho(q.x, q.z, alvo.x, alvo.z);
    }
    while (b.cam.length && Math.hypot(b.cam[0][0] - q.x, b.cam[0][1] - q.z) < .45) b.cam.shift();
    if (b.cam.length) { const dx = b.cam[0][0] - q.x, dz = b.cam[0][1] - q.z, d = Math.hypot(dx, dz) || 1; mx = dx / d; mz = dz / d; q.yaw += angulo(Math.atan2(mx, mz) - q.yaw) * Math.min(1, dt * 6); } q.pitch *= .9;
  }
  const L = Math.hypot(mx, mz), x = q.x, z = q.z; if (L > .1) W.anda(q, mx / Math.max(1, L) * vel * dt, mz / Math.max(1, L) * vel * dt); q.y = W.chao(q.x, q.y, q.z);
  q.vx = (q.x - x) / dt; q.vz = (q.z - z) / dt; if (L > .1 && Math.hypot(q.vx, q.vz) < .6) { b.preso = (b.preso || 0) + dt; if (b.preso > .5) { b.preso = 0; b.cam = null; b.lado = -(b.lado || 1); } } else b.preso = 0;
  S.itens.forEach((it, i) => { if (it.volta <= 0 && Math.hypot(it.x - q.x, it.z - q.z) < 1.2 && (it.tipo === 'vida' ? q.hp < VIDA : ITENS[it.tipo].bot && !q.arma)) S.pega(q, i); }); q.fl = b.rec > 0 ? 2 : 0;
}
