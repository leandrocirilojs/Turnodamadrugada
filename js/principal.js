// Junta tudo: carrega, cria ou entra na sala, controla o seu soldado e desenha.
import { cfg, V, VERSAO, ARMAS, ITENS, CORES, MAPAS, VEL_ANDA, VEL_CORRE, PULO, GRAVIDADE, OLHO, VIDA, RENASCE, MONSTROS, limita, angulo, direcao } from './config.js';
import * as Luz from './luz.js'; import { R, carrega } from './recursos.js'; import { criaMapa } from './mapas.js'; import { Soldado } from './soldado.js'; import { Monstro, temMonstros } from './monstros.js'; import { Ninho } from './ninho.js'; import { Peixe } from './peixe.js';
import { Rex, temRex } from './rex.js'; import { VISCERA, ARPAO } from './explosivo.js'; import { pressao } from './pos.js'; import { mergulho } from './mergulho.js'; import { VISCERA_REC, carregaViscera } from './recviscera.js'; import { CAPS, OBJ, libera } from './historia.js'; import { vidaMax, maxGran, tempoRecarga, passada, preco, PRECO_ARMA, carteira, guardaCarteira } from './melhorias.js'; import { Efeitos, modeloArma, modeloItem, marco } from './armas.js';
import { Anfitriao, Visitante, relogio, limpaCodigo } from './rede.js'; import { Servidor } from './servidor.js'; import { ent, anda, prepara, solta, toque, sensibilidade } from './controles.js';
import * as H from './hud.js'; import * as T from './telas.js'; import * as Som from './som.js'; import * as Voo from './pilota.js'; import { DESTINOS, PLANETAS, ALCANCE, longe, adianta, comNave, lados } from './planetas.js';
const $ = i => document.getElementById(i), S = Som.S;

/* ---------- cena ---------- */
const tela = (() => { // alguns computadores recusam a placa "de alto desempenho": tenta de novo do jeito simples
  let c = $('v'); for (const o of [{ powerPreference: 'high-performance' }, {}, { antialias: false, precision: 'mediump' }]) { try { return new THREE.WebGLRenderer({ canvas: c, ...o }); } catch (e) { const n = c.cloneNode(); c.replaceWith(n); c = n; } }
  if (window.falhou) window.falhou('video'); throw new Error('sem WebGL'); })(), cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, 1, .1, 200); cena.add(cam); cena.fog = new THREE.Fog(0, 10, 60);
cena.add(new THREE.AmbientLight(0xffffff, .62)); { const s = new THREE.DirectionalLight(0xffffff, .55); s.position.set(.6, 1, .4); cena.add(s); }
const fx = new Efeitos(cena); fx.pressao = pressao; const visor = new THREE.Group(); cam.add(visor); let visorArma = -1, mapa = null, itens = [];
function usaMapa(id, pouso = 0) {
  if (mapa && mapa.id === id && !!mapa.pouso === !!pouso) { if (mapa.vp !== undefined) mapa.vp = 0; return mapa; } if (mapa) { cena.remove(mapa.cena); mapa.descarta(); } itens.forEach(i => cena.remove(i));
  mapa = criaMapa(id, R, { pouso }); cena.add(mapa.cena); cena.background = new THREE.Color(mapa.ceu); cena.fog.color.set(mapa.ceu); [cena.fog.near, cena.fog.far] = mapa.nevoa; cam.far = mapa.longe || (id === 'posto' ? 90 : 240); cam.updateProjectionMatrix();
  itens = mapa.itens.map(([t, x, y, z]) => { const g = modeloItem(t); g.position.set(x, y, z); g.visible = false; cena.add(g); return g; }); return mapa;
}

/* ---------- estado ---------- */
let fase = 'carga', srv = null, rede = null, codigo = '', eu = -1, js = new Map(), mons = new Map(), horda = null, fimM = null, marcos = [], info = null, resta = 0, off = null, pausado = false, para = null, acorda = null, tremor = 0, tPing = 0, ultPing = null, mesaT = 0, tAlvo = 0, sobre = false;
const PENTES = () => ARMAS.map((a, i) => i ? 0 : a.pente), RESERVAS = () => ARMAS.map((a, i) => i ? 0 : a.reserva), ter = () => !!cfg.terceira && !L.zoom; // ter = câmera atrás do soldado
const AN = { x: 0, y: 0, vx: 0, vy: 0, yaw: 0, pitch: 0, ph: 0, cor: 0, ar: 0, tr: 0, arma: 0, dur: 1.2 }; let corMao = '', tomMao = ''; const CO = { rola: 0, baque: 0, susto: 0, lado: 1, cansa: 0, bate: 0 }; let tEco = 0, ultBum = null;
const L = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, hp: VIDA, max: VIDA, din: 0, up: {}, vivo: false, arma: 0, esp: 0, mun: PENTES(), res: RESERVAS(), gran: 2, zoom: 0, rec: 0, cool: 0, n: 0, abre: 0, volta: 0, passo: 0, coice: 0, ar: false, dCam: 3, matou: null };
const envia = (m, v) => { if (srv) srv.recebe(0, m); else if (rede) rede.envia(m, v); };
window.__mm = { get estado() { return { fase, eu, js, L, srv, mapa, codigo, rede, fx, cam, info, ent, mons, horda, marcos, voo: Voo.dados() }; } }; // útil para depurar no console

/* ---------- dinheiro e loja ---------- */
const perm = () => { const c = carteira(); return { up: c.up, arma: c.arma }; };
function deposita() { if (horda && horda.camp && L.din > 0) { const c = carteira(); c.din += L.din; guardaCarteira(c); L.din = 0; } }
function compraPerm(k) { // campanha: compra ou escolhe a arma inicial
  const c = carteira(), a = +k.slice(-1); if (k.startsWith('usa')) c.arma = c.armas.includes(a) ? a : 0; else { const p = k.startsWith('arma') ? c.armas.includes(a) ? null : PRECO_ARMA[a].cp : preco(c.up, k, 'cp'); if (p === null || p > c.din) return; c.din -= p; if (k.startsWith('arma')) { c.armas.push(a); c.arma = a; } else c.up[k] = (c.up[k] || 0) + 1; } S.pega(); guardaCarteira(c); envia({ t: 'perm', perm: perm() });
}
let lojaOn = false; const intervalo = () => fase === 'jogo' && !Voo.voando() && horda && !horda.camp && horda.onda > 0 && horda.falta < 0 && L.vivo;
function abreLoja() { if (!intervalo()) return; if (!lojaOn && pausado) return; lojaOn = pausado = true; solta(); T.loja(L, k => envia({ t: 'compra', k }), fechaLoja, horda.exp ? null : () => { fechaLoja(); envia({ t: 'pronto' }); }); }
function fechaLoja() { if (!lojaOn) return; lojaOn = false; volta(); }

/* ---------- entrar e sair ---------- */
function abreServidor(sala, net) { rede = net; srv = new Servidor((id, m, v) => { if (id === null || id === 0) trata(m); if (rede && id !== 0) rede.envia(id, m, v); }, sala); let t = performance.now(), n = 0; para = relogio(50, () => { const a = performance.now(), dt = Math.min(.25, (a - t) / 1000); t = a; meuPasso(); if (srv && !(pausado && parado())) srv.tick(dt); if (rede && ++n % 40 === 0) rede.confere(); }); srv.troca = usaMapa; srv.recebe(0, { t: 'oi', v: VERSAO, nome: cfg.nome || 'Soldado', cor: cfg.cor, co: cfg.corpo, perm: perm() }); srv.ajustaBots(); srv.avisa(); }
async function criar() {
  Som.liga(); let cancelou = false; T.espera('CRIANDO A SALA…', () => { cancelou = true; T.menu(); });
  const a = new Anfitriao({ recebe: (id, m) => srv && srv.recebe(id, m), saiu: id => srv && srv.saiu(id) });
  try { const c = await a.abre(); if (cancelou) { a.fecha(); return; } codigo = c; abreServidor(guardada(), a); } catch (e) { if (!cancelou) T.menu(e.message); }
}
function campanha(cap) { Som.liga(); codigo = ''; abreServidor({ ...guardada(), modo: 'campanha', cap }, null); }
function proximo() { if (!srv || !CAPS[srv.sala.cap + 1]) return; srv.lobby(); srv.muda({ modo: 'campanha', cap: srv.sala.cap + 1 }); comecar(); }
function tiraMarcos() { for (const g of marcos) if (g) cena.remove(g); marcos = []; H.alvo(null); }
function monstros() { Som.liga(); codigo = ''; abreServidor({ ...guardada(), modo: 'monstros' }, null); }
function exped() { Som.liga(); codigo = ''; abreServidor({ ...guardada(), modo: 'exped' }, null); }
function treinar() { Som.liga(); codigo = ''; abreServidor({ ...guardada(), modo: 'mata', bots: Math.max(3, guardada().bots || 0) }, null); }
const guardada = () => { try { return JSON.parse(localStorage.getItem('mm_sala')) || {}; } catch (e) { return {}; } };
async function entrar(c) {
  Som.liga(); let cancelou = false; const v = new Visitante({ recebe: trata, caiu: () => sair('A conexão com o anfitrião caiu.') }); T.espera('ENTRANDO NA SALA ' + c + '…', () => { cancelou = true; v.fecha(); T.menu(); });
  try { await v.abre(c); if (cancelou) return; rede = v; codigo = c; let n = 0; para = relogio(50, () => { meuPasso(); if (++n % 40 === 0) { v.confere(); envia({ t: 'ping', a: Math.round(performance.now()) }, true); } }); v.envia({ t: 'oi', v: VERSAO, nome: cfg.nome || 'Soldado', cor: cfg.cor, co: cfg.corpo, perm: perm() }); } catch (e) { if (!cancelou) T.entrar(c, e.message); }
}
function sair(msg) {
  deposita(); lojaOn = rotaOn = false;  if (para) para(); para = null; if (rede) rede.fecha(); rede = srv = null; eu = -1; info = null; limpaJogadores(); T.fecharLobby(); solta(); pausado = false; fase = 'menu'; document.body.classList.add('fora'); H.limpa(); H.ping(null); Som.ambiente(null); fx.limpa(); itens.forEach(i => i.visible = false); L.vivo = false;
  soltaVoo(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); if (acorda) { acorda.release().catch(() => {}); acorda = null; } T.menu(typeof msg === 'string' ? msg : '');
}
function comecar() { if (!srv) return; T.espera('MONTANDO O MAPA…'); setTimeout(() => { if (!srv) return; usaMapa(srv.sala.mapa, +comNave(srv.sala)); srv.inicia(mapa); }, 60); }
function limpaMonstros() { tiraMarcos(); for (const q of mons.values()) if (q.s) q.s.solta(cena); mons.clear(); }
function novoMonstro(id, k, x, y, z, yaw) { if (mons.has(id) || !MONSTROS[k]) return mons.get(id); const q = { id, tipo: k, T: MONSTROS[k], nome: MONSTROS[k].nome, vivo: true, buf: [], e: { x, y, z, yaw, pitch: 0, vivo: true }, tr: 2 + Math.random() * 6 }; mons.set(id, q); return q; }
// uma Cria sai do casulo: ele incha e treme, a pele racha com um jato escuro e ela se arrasta para fora gritando
function choca(q, i) {
  const c = mapa.casulos[i], d = V(Math.sin(c.ry), 0, Math.cos(c.ry)), b = V(c.x - d.x * .75, (c.y || 0) + 1.15, c.z - d.z * .75); q.casca = { a: performance.now(), lg: c.portal ? 6.5 : 0 }; if (c.portal) { b.set(0, 5, -107.5); S.cria('pulsa', 2, b, .5); } else { mapa.abreCasulo(i); S.cria('pulsa', 1, b); }
  setTimeout(() => { if (fase !== 'jogo' || !mapa.casulos) return; S.cria('rompe', 1.35, b); const f = d.clone().setY(.25).normalize(), g = fx.sg; g.jorro(b, 'bile', 70, 6.5, f, .8); g.jorro(b.clone().setY(b.y + .45), 'bile', 24, 4, f, 1.2); fx.nevoa(b.clone().addScaledVector(d, .3), 3, .8); const e = q.e, h = mapa.mundo.chao(c.x, (c.y || 0) + .2, c.z); fx.sg.empoca(c.x - d.x * .35, h, c.z - d.z * .35, 2, 3, .1); if (Math.hypot(c.x - L.x, c.z - L.z) < 7) tremor = Math.max(tremor, .09); setTimeout(() => { if (q.vivo && fase === 'jogo') S.cria(q.T.pesado ? 'grande' : Math.random() < .5 ? 'grito' : 'grito2', 1.1, e, (Math.random() * .16 + .95) / Math.sqrt(q.T.esc)); }, 330); }, 1000);
}
function limpaJogadores() { limpaMonstros(); for (const q of js.values()) if (q.s) q.s.solta(cena); js.clear(); }

/* ---------- mensagens ---------- */
function trata(m) {
  switch (m.t) {
    case 'eu': eu = m.id; break;
    case 'sala': {
      info = m; resta = Math.ceil(m.resta); const ids = new Set(m.j.map(q => q.id)); for (const [id, q] of js) if (!ids.has(id)) { if (q.s) q.s.solta(cena); js.delete(id); }
      for (const q of m.j) { const a = js.get(q.id); if (a) { a.nome = q.nome; a.cor = q.cor; if (a.co !== q.co && a.s) { a.s.solta(cena); a.s = null; } a.co = q.co; a.k = q.k; a.m = q.m; } else js.set(q.id, { ...q, vivo: !!q.vivo, buf: [], e: { x: 0, y: -50, z: 0, yaw: 0, pitch: 0, vivo: false }, fl: 0, arma: 0 }); }
      if (eu < 0) break; if (m.fase === 'lobby') { if (fase === 'jogo' || fase === 'fim') { fase = 'lobby'; foraDoJogo(); } fase = 'lobby'; T.lobby(m, eu, !!srv, codigo); }
      else if (m.fase === 'jogo') { if (fase !== 'jogo') entraNoJogo(m); }
      break;
    }
    case 'nasce': { const q = js.get(m.id); if (!q || fase !== 'jogo') break; q.vivo = true; q.buf = []; q.arma = 0; Object.assign(q.e, { x: m.x, y: 0, z: m.z, yaw: m.yaw, pitch: 0 }); if (m.id === eu) { Object.assign(L, { x: m.x, y: 0, z: m.z, vy: 0, yaw: m.yaw, pitch: 0, hp: m.hp || VIDA, max: vidaMax(m.u), up: m.u || {}, vivo: true, arma: m.e || 0, esp: m.e || 0, mun: PENTES(), res: RESERVAS(), gran: m.g === undefined ? 2 : m.g, zoom: 0, rec: 0, cool: .2, n: m.n, coice: 0, abre: 0 }); if (m.e) { L.mun[m.e] = ARMAS[m.e].pente; L.res[m.e] = ARMAS[m.e].reserva; } if (m.d !== undefined) L.din = m.d; H.morto(false); } break; }
    case 'din': { L.din = m.d; if (m.n > 0 && fase === 'jogo') H.ganho(m.n); if (lojaOn) abreLoja(); break; }
    case 'comprou': { Object.assign(L, { din: m.d, up: m.u, max: vidaMax(m.u), hp: m.hp, gran: m.g }); if (m.k.startsWith('arma')) { const a = m.e; L.esp = L.arma = a; L.mun[a] = ARMAS[a].pente; L.res[a] = ARMAS[a].reserva; L.rec = 0; L.zoom = 0; } else if (m.k === 'municao' && L.esp) { L.mun[L.esp] = ARMAS[L.esp].pente; L.res[L.esp] = ARMAS[L.esp].reserva; L.rec = 0; } S.pega(); if (lojaOn) abreLoja(); break; }
    case 'prontos': { if (horda) horda.prontos = m; H.recado(`Prontos: ${m.n} de ${m.de}`); break; }
    case 'onda': fechaLoja(); H.aviso(m.c ? 'ONDA ' + m.n + ': CHEFÃO!' : 'ONDA ' + m.n, 2400); S.onda(); break;
    case 'limpa': { H.aviso('ONDA ' + m.n + ' VENCIDA! LOJA ABERTA', 2600); if (horda) horda.prontos = null; S.limpou(); const h = m.hp.find(q => q[0] === eu); if (h) L.hp = h[1]; break; }
    case 'etapa': { if (fase === 'jogo') novaEtapa(m); break; }
    case 'pegou': { const E = horda && horda.E, q = js.get(m.id); if (marcos[m.i]) { cena.remove(marcos[m.i]); marcos[m.i] = null; } S.pega(); if (E && E.obj) { H.aviso(OBJ[E.obj].toUpperCase() + '!', 1100); if (m.id !== eu) H.recado(`${q ? q.nome : '?'} pegou: ${OBJ[E.obj]}`); } break; }
    case 'ruge': { const q = mons.get(m.id); if (!q || fase !== 'jogo') break; if (q.s && q.s.ruge) q.s.ruge(); S.ruge(q.e); const d = Math.hypot(q.e.x - L.x, q.e.z - L.z); if (L.vivo && d < 24) for (const t of [350, 700, 1050]) setTimeout(() => { tremor = Math.max(tremor, .09 * (1 - d / 26)); }, t); break; }
    case 'nm': { if (fase !== 'jogo') break; const q = novoMonstro(m.id, m.k, m.x, m.y, m.z, m.yaw); if (m.c !== undefined && mapa.abreCasulo) { choca(q, m.c); break; } fx.fumo(V(m.x, m.y + .5, m.z), 1.1, 1.1, .5); S.rosna(q.e, !!q.T.pesado, q.T.modelo); if (q.T.chefe && q.T.modelo === 'cria') { S.cria('grande', 1.6, q.e, .62); tremor = Math.max(tremor, .2); } break; }
    case 'exp': avisoExp(m); break;
    case 'pilota': case 'voo': case 'muda': if (fase === 'jogo') viagem(m); break;
    case 'lugar': { const l = mapa && mapa.lugares && mapa.lugares[m.i]; if (!l) break; achados.add(m.i); H.aviso(l.nome, 3200); S.pavor('fundo'); if (m.d) { H.recado(`${m.id === eu ? 'Você descobriu' : (js.get(m.id) || {}).nome + ' descobriu'} ${l.nome} · +$${m.d} para todos`); } break; }
    case 'salta': { const q = mons.get(m.id); if (!q || !q.s || !q.s.salta) break; q.s.salta(m.v); S.cria('bote', .9, q.e, 1.15 / Math.sqrt(q.T.esc)); if (q.T.pesado) setTimeout(() => { if (q.vivo && fase === 'jogo') { S.pancada(q.e, true); if (Math.hypot(q.e.x - L.x, q.e.z - L.z) < 7) tremor = Math.max(tremor, .12); } }, (m.v + .4) * 1000); break; }
    case 'estoura': { if (fase !== 'jogo') break; const p = V(m.x, m.y, m.z); fx.aviso(p, m.r, m.v, () => { S.pancada(p, true); fx.gosma(p.clone().setY(p.y + .6), 30, 8); for (let i = 0; i < 4; i++) fx.fumo(V(p.x + (Math.random() - .5) * m.r, p.y + .6, p.z + (Math.random() - .5) * m.r), 1.3, 1.2, .5); if (L.vivo && Math.hypot(p.x - L.x, p.z - L.z) < 8) tremor = Math.max(tremor, .14); }); break; }
    case 'surge': { const q = mons.get(m.id); if (!q) break; q.buf = []; Object.assign(q.e, { x: m.x, y: m.y, z: m.z }); if (q.s) { q.s.nasce = 0; q.s.t0 = 0; q.s.semChao = 0; } fx.fumo(V(m.x, m.y + .5, m.z), 1.1, 1.1, .5); S.rosna(q.e, !!q.T.pesado, q.T.modelo); break; }
    case 'gm': { const q = mons.get(m.id); if (!q || !q.s) break; q.s.ataca(); const G = !!q.T.pesado, lv = q.T.modelo === 'golem'; S.rosna(q.e, G, q.T.modelo); setTimeout(() => { if (!q.vivo || fase !== 'jogo') return; S.pancada(q.e, G); if (G) { const p = V(q.e.x + Math.sin(q.e.yaw) * 1.5, q.e.y + .1, q.e.z + Math.cos(q.e.yaw) * 1.5); if (lv) fx.lava(p, 12, 5); else if (q.T.modelo !== 'rex' && q.T.modelo !== 'cria') fx.gosma(p, 7, 4); fx.fumo(p, .9, .8, .5); if (L.vivo && Math.hypot(p.x - L.x, p.z - L.z) < 9) tremor = Math.max(tremor, .1); } }, q.T.golpe * 640); break; }
    case 'pedra': { const q = mons.get(m.id); if (q && q.s) q.s.joga(); if (fase !== 'jogo') break; fx.arremessa(m.a, V(...m.o), V(...m.p), m.v, .42, p => { S.pancada(p, !!m.a); if (m.a) { m.a === 2 ? fx.gosma(p.clone().setY(p.y + .15), 18, 6) : fx.lava(p.clone().setY(p.y + .15), 16, 6); fx.fumo(p.clone().setY(p.y + .4), 1.3, 1, .55); if (L.vivo && Math.hypot(p.x - L.x, p.z - L.z) < 6) tremor = Math.max(tremor, .12); } else fx.fumo(p.clone().setY(p.y + .2), .5, .6, .4); }); break; }
    case 'dm': { const v = mons.get(m.v); if (!v) break; const G = v.T.modelo === 'golem', p = V(v.e.x, v.e.y + (m.c ? v.T.partes[0][0] : v.T.partes[2][0] + .2), v.e.z); if (G) fx.lava(p, m.c ? 8 : 4, 3.5); else { const k = js.get(m.de), d = k ? V(v.e.x - k.e.x, .05, v.e.z - k.e.z).normalize() : V(0, .3, 0); if (k) p.addScaledVector(d, -.18); fx.ferida(p, d, m.c ? 16 : 9, v.T.modelo === 'exp' ? 'acido' : v.T.modelo === 'cria' ? 'bile' : 'sangue', m.c || m.d > 45); } if (v.s) { v.s.apanha(m.c || m.d > 40); if (v.s.vida) v.s.vida(m.p); if (m.p !== undefined) v.s.manca = m.p < 35 && !v.T.chefe ? 1 : m.p < 60 ? .35 : 0; const im = m.de === eu && v.imp && v.imp.length ? v.imp.splice(0) : null, k = js.get(m.de); if (im) for (const [o, d] of im) { v.s.tf = 0; v.s.fere(o, d); } else if (k) { const o = V(k.e.x, k.e.y + 1.45, k.e.z), d = V(p.x + (Math.random() - .5) * .3, p.y + (Math.random() - .5) * .35, p.z + (Math.random() - .5) * .3).sub(o).normalize(); v.s.fere(o, d); } } if (m.de === eu) { H.acerto(!!m.c); S.acerto(m.c); } break; }
    case 'mm': {
      const v = mons.get(m.v), k = js.get(m.k); if (k) k.k = m.kk; if (!v) break; v.vivo = false; if (v.T.ninho) { H.feedMonstro(k, v.nome, m.a, 0, m.k === eu); if (m.k === eu) S.abate(); break; } const G = v.T.modelo === 'golem'; if (v.s && mapa) tomba(v, k, m.a, m.c); S.morreM(v.e, !!v.T.pesado, v.T.modelo); if (G) { fx.lava(V(v.e.x, v.e.y + 1.2, v.e.z), 26, 6); fx.fumo(V(v.e.x, v.e.y + 1, v.e.z), 1.6, 1.3, .6); } else if (mapa) { const c = v.s && v.s.cai, r = v.s ? v.s.g.rotation.y : 0, l = c ? c.dist * v.T.esc + v.s.alt * .52 : 0, a = c ? Math.atan2(c.lx, c.lz) + r : 0, x = v.e.x + Math.sin(a) * l, z = v.e.z + Math.cos(a) * l; if (mapa.agua) for (let i = 0; i < (v.T.pesado ? 7 : 4); i++) fx.nevoa(V(v.e.x + (Math.random() - .5) * v.T.raio * 2, v.e.y + (v.T.meio || 1.1) + (Math.random() - .5) * .5, v.e.z + (Math.random() - .5) * v.T.raio * 2), 1, 1.1 + v.T.raio); else fx.poca({ x, y: mapa.mundo.chao(x, v.e.y + .2, z), z }, 1.5 + Math.random() * .7, v.T.modelo === 'exp' ? 2 : 1, .7); } if (!m.m) H.feedMonstro(k, v.nome, m.a, m.c, m.k === eu); if (m.k === eu && !m.m) { S.abate(); if (v.T.chefe) H.aviso('CHEFÃO DERROTADO!', 2200); else if (m.c) H.aviso('NA CABEÇA!', 900); } break;
    }
    case 'caiu': {
      const v = js.get(m.v), n = m.tipo === 'propria' ? 'Própria granada' : MONSTROS[m.tipo] ? MONSTROS[m.tipo].nome : 'Monstro'; if (v) { v.m = m.vm; v.vivo = false; S.morte(m.v === eu ? null : v.e); if (mapa) fx.poca({ x: v.e.x, y: mapa.mundo.chao(v.e.x, v.e.y + .2, v.e.z), z: v.e.z }); } H.feedQueda(v, n, m.v === eu);
      if (m.v === eu) { L.vivo = false; L.hp = 0; L.volta = m.volta === undefined ? null : m.volta; L.matou = m.k; ent.fogo = false; H.morto(true, n, '#ff9a5a'); if (cfg.vib && navigator.vibrate) navigator.vibrate([80, 40, 120]); } break;
    }
    case 's': {
      if (m.h && horda && horda.camp) Object.assign(horda, { prog: m.h[1], chefe: m.h[2], vidas: m.h[4] }); else if (m.h && horda && horda.exp) leExp(m.h); else if (m.h) horda = { onda: m.h[0], falta: m.h[1], chefe: m.h[2], prontos: horda && horda.prontos, T: horda && horda.T }; if (m.mo && fase === 'jogo' && !(m.T <= (horda.T || 0))) { horda.T = m.T; const viu = new Set(); for (const p of m.mo) { viu.add(p[0]); const q = novoMonstro(p[0], p[1], p[2], p[3], p[4], p[5]); if (!q || !q.vivo) continue; q.buf.push({ T: m.T, x: p[2], y: p[3], z: p[4], yaw: p[5], pitch: 0 }); if (q.buf.length > 12) q.buf.shift(); } for (const q of mons.values()) if (q.vivo && !viu.has(q.id) && q.buf.length && m.T - q.buf[q.buf.length - 1].T > 1200) q.vivo = false; }
      const a = performance.now(), o = a - m.T; off = off === null || o < off || o > off + 1500 ? o : off + 1.5; resta = m.r; for (const p of m.j) { const q = js.get(p[0]); if (!q || p[0] === eu) continue; if (!q.buf.length || m.T > q.buf[q.buf.length - 1].T) { q.buf.push({ T: m.T, x: p[1], y: p[2], z: p[3], yaw: p[4], pitch: p[5] }); if (q.buf.length > 12) q.buf.shift(); q.fl = p[6]; q.arma = p[7]; } } break;
    }
    case 'tiro': { if (m.id === eu || fase !== 'jogo') break; const q = js.get(m.id), o = V(...m.o); if (q && q.s) q.s.atira(); if (q) solta1(q, m.a); fx.fogo(o); S.tiro(m.a, o); for (const p of m.f) { const b = V(...p); fx.traco(o, b); impacto(b, m.f.length < 3 || Math.random() < .4); } fx.fumo(o, .35, .6, .3); break; }
    case 'gran': { if (fase !== 'jogo') break; { const dono = js.get(m.id); fx.granada(m.g, m.o, m.v, m.a, () => { if (!dono || !dono.vivo || fase !== 'jogo' || !js.has(m.id)) return null; const e = m.id === eu ? L : dono.e, d = direcao(e.yaw, e.pitch), l = d.clone().cross(V(0, 1, 0)).normalize(), c = l.clone().cross(d), p1 = m.id === eu && !ter(); return V(e.x, e.y + (p1 ? OLHO : 1.36), e.z).addScaledVector(d, p1 ? .75 : .8).addScaledVector(l, p1 ? -.10 : .12).addScaledVector(c, p1 ? -.17 : 0); }); if (m.a === 8 && fx.arps.length) fx.arps[fx.arps.length - 1].recolhe = p => S.recolhe(p); } if (m.id !== eu) { const q = js.get(m.id); if (q && q.s) q.s.atira(); if (m.a === 5) { S.tiro(5, V(...m.o)); fx.fogo(V(...m.o)); } else if (m.a === 8) { S.tiro(8, V(...m.o)); fx.arma8(V(...m.o), V(...m.v).normalize()); } else if (m.a === 7) { S.tiro(7, V(...m.o)); fx.cuspe(V(...m.o), V(...m.v).normalize()); } } break; }
    case 'arp': { if (fase !== 'jogo') break; const q = m.q < 0 ? null : m.m ? mons.get(m.q) : js.get(m.q), p = V(...m.p), d = fx.finca(m.g, m.p, q && (m.q === eu && !m.m ? L : q.e)); S.crava(p, !!q); if (q) { fx.ferida(p, d || V(0, 0, 1), 20, q.T && q.T.modelo === 'exp' ? 'acido' : 'sangue', true); if (mapa.agua) for (let i = 0; i < 3; i++) fx.nevoa(p.clone().add(V((Math.random() - .5) * .4, (Math.random() - .5) * .3, (Math.random() - .5) * .4)), 1, .9); } else { impacto(p, true); fx.fumo(p, .4, .7, .35); } if (mapa.agua) fx.bo.sopro(p, 30, { abre: 1.4, tam: [.006, .024] }); break; }
    case 'visc': { if (fase !== 'jogo') break; fx.visco(m.g, m.p, m.q); S.visco(V(...m.p)); break; }
    case 'bum': { if (fase !== 'jogo') break; ultBum = [m.p[0], m.p[2], performance.now()]; const p = V(...m.p); fx.explode(m.g, m.p, m.r); S.explode(p); const d = Math.hypot(p.x - L.x, p.z - L.z); if (d < 16) tremor = Math.max(tremor, .34 * (1 - d / 16)); if (cfg.vib && navigator.vibrate && d < 7) navigator.vibrate(90); break; }
    case 'dano': {
      const v = js.get(m.v), d = js.get(m.de) || mons.get(m.de); if (m.v === eu) { L.hp = m.hp; tremor = Math.max(tremor, .05); CO.susto = Math.min(.09, .03 + m.d * .0014); CO.lado = d && angulo(L.yaw - Math.atan2(d.e.x - L.x, d.e.z - L.z)) < 0 ? -1 : 1; S.dano(); H.sangue(m.d); if (cfg.vib && navigator.vibrate) navigator.vibrate(60); H.dor(d ? angulo(L.yaw - Math.atan2(d.e.x - L.x, d.e.z - L.z)) : null); }
      else if (v) { const p = V(v.e.x, v.e.y + (m.c ? 1.65 : 1.2), v.e.z), q = d ? V(v.e.x - d.e.x, .05, v.e.z - d.e.z).normalize() : V(0, .3, 0); fx.ferida(p, q, m.c ? 14 : 8, 'sangue', !!m.c); } if (m.de === eu && m.v !== eu) { H.acerto(!!m.c); S.acerto(m.c); } break;
    }
    case 'morte': {
      const v = js.get(m.v), k = js.get(m.k); if (k) { k.k = m.kk; k.m = m.km; } if (v) { v.k = m.vk; v.m = m.vm; v.vivo = false; S.morte(m.v === eu ? null : v.e); if (mapa) fx.poca({ x: v.e.x, y: mapa.mundo.chao(v.e.x, v.e.y + .2, v.e.z), z: v.e.z }); } H.feed(k, v, m.a, m.c, m.k === eu || m.v === eu);
      if (m.v === eu) { L.vivo = false; L.hp = 0; L.volta = RENASCE; L.matou = m.k; ent.fogo = false; H.morto(true, m.k === eu ? 'sua própria granada' : k && k.nome, k && CORES[k.cor]); if (cfg.vib && navigator.vibrate) navigator.vibrate([80, 40, 120]); }
      if (m.k === eu && m.v !== eu) { S.abate(); H.aviso(m.s >= 2 ? ['', '', 'DUPLA!', 'TRIPLA!', 'QUÁDRUPLA!', 'IMPARÁVEL!'][Math.min(m.s, 5)] : m.c ? 'NA CABEÇA!' : 'ABATE'); } break;
    }
    case 'item': { const g = itens[m.i]; if (g) g.visible = !!m.on; if (!m.on && m.id === eu && mapa) { const tp = mapa.itens[m.i][0], A = ITENS[tp].arma; S.pega(); H.aviso(ITENS[tp].nome, 1100); if (A) { L.esp = L.arma = A; L.mun[A] = ARMAS[A].pente; L.res[A] = ARMAS[A].reserva; L.rec = 0; L.zoom = 0; } else if (tp === 'granada') L.gran = m.g; else L.hp = m.hp; } break; }
    case 'volta': L.x = m.x; L.y = m.y; L.z = m.z; break;
    case 'fim': fechaRota(); soltaVoo(); pilotoId = -1; deposita(); fechaLoja(); fimM = m; tiraMarcos(); H.legenda(''); if (m.modo === 'campanha' && m.venceu) libera(m.cap + 2); fase = 'fim'; L.vivo = false; S.fim(); solta(); H.morto(false); H.aviso(m.modo ? m.venceu ? 'VITÓRIA!' : 'FIM DO TURNO' : 'FIM!', 1500); setTimeout(() => { if (fase !== 'fim') return; foraDoJogo(); T.resultado(js, eu, !!srv, fimM); }, 1500); break;
    case 'msg': if (fase === 'jogo') H.recado(m.m); else H.toast(m.m); break;
    case 'pong': { const p = Math.round(performance.now() - m.a); H.ping(Math.max(1, p)); break; }
    case 'tchau': sair(m.m); break;
  }
}
// viagens: embarcar, escolher o destino, voar junto e desembarcar
let pilotoId = -1, marcaV = null, marcaM = null, rotaOn = false; const podeVoo = () => fase === 'jogo' && L.vivo && !pausado && pilotoId < 0 && mapa && !!mapa.embarque && (!horda || (horda.camp ? !!(horda.E && horda.E.voo) : !horda.exp));
function soltaVoo() { if (Voo.voando()) Voo.termina(); $('assume').classList.remove('on'); if (marcaV) marcaV.visible = false; Voo.cortina(0); }
function abreRota() { if (rotaOn || !podeVoo()) return; for (const k in PLANETAS) adianta(k); rotaOn = pausado = true; solta(); T.destinos(mapa.id, d => { fechaRota(); meuPasso(); envia({ t: 'pilota', d }); }, fechaRota); }
function fechaRota() { if (!rotaOn) return; rotaOn = false; volta(); }
function embarca(m, segue) { // a tela do voo, para quem pilota e para quem vai junto
  fechaLoja(); fechaRota(); if (pausado) volta(); ent.corre = false; $('bC').classList.remove('on'); Voo.cortina(1, 0); setTimeout(() => { if (fase !== 'jogo' || pilotoId < 0 || Voo.voando()) return; Voo.comeca({ dest: m.d, segue, origem: mapa.navio ? { mapa, cena } : null, aoAndar: (p, e) => envia({ t: 'voo', p: Math.round(p * 1000) / 1000, e }, true), aoChegar: () => envia({ t: 'chega' }) }); Voo.cortina(0, .8); }, 60);
}
function viagem(m) {
  const q = js.get(m.id), quem = q ? q.nome : 'Alguém';
  if (m.t === 'pilota') {
    pilotoId = m.id; if (m.id < 0) { if (Voo.voando()) { Voo.termina(); H.recado('A viagem foi cancelada'); } if (mapa.vp !== undefined) mapa.vp = 0; return; }
    const lugar = DESTINOS[m.d]; if (m.id !== eu && !m.g) { H.aviso(quem.toUpperCase() + ' ASSUMIU O COMANDO', 2600); H.legenda('RÁDIO: Rota traçada para Marte. Dá para ver pela janela da frente.', 6000); S.onda(); return; }
    if (m.id === eu) Object.assign(L, { x: m.x, z: m.z, vy: 0, ar: false, zoom: 0, rec: 0 }); else { S.onda(); H.recado(`${quem} está pilotando: ${lugar.nome}`); } embarca(m, m.id !== eu);
  } else if (m.t === 'voo') {
    if (m.e) { Voo.recebe(m.e); return; } if (mapa.vp === undefined) return; const a = mapa.vp, passou = k => a < k && m.p >= k; mapa.vp = Math.max(a, m.p); if (pilotoId === eu) return; if (passou(.45)) { H.aviso('ENTRADA NA ATMOSFERA', 2600); S.pavor('fundo'); } if (passou(.62)) H.legenda('RÁDIO: Passamos! Base de Marte à vista. Preparem as armas.', 6000); if (passou(.9)) { H.aviso('SEGUREM-SE!', 2200); S.onda(); } if (passou(.995)) { tremor = .3; S.pancada(null, true); Voo.cortina(1, .5); }
  } else {
    if (Voo.voando()) Voo.termina(); Voo.cortina(1, 0); pilotoId = -1; info = m; const id = m.sala.mapa, D = DESTINOS[id]; achados.clear(); mapao(false); H.bussola(null); limpaMonstros(); fx.limpa(); usaMapa(id, 1); if (mapa.poeNinhos) mapa.poeNinhos(false); itens.forEach((g, i) => g.visible = m.itens[i] !== 0); Som.local(id, p => !mapa.mundo.ve(L.x, L.y + 1.5, L.z, p.x, (p.y || 0) + 1.3, p.z)); Som.ambiente(mapa.som); dicaAgua(); document.body.classList.toggle('vasto', !!mapa.vasto); off = null; tremor = 0;
    for (const o of js.values()) o.buf = []; for (const [id, x, y, z, yaw, n] of m.pos) { const o = js.get(id); if (o) Object.assign(o.e, { x, y, z, yaw }); if (id === eu) Object.assign(L, { x, y, z, yaw, pitch: 0, vy: 0, ar: false, n, zoom: 0 }); } setTimeout(() => Voo.cortina(0, 1.4), 350); H.aviso(D.chega, 3200); setTimeout(() => fase === 'jogo' && H.legenda(horda ? 'RÁDIO: Vocês chegaram. Tem coisa se mexendo por aí. Protejam-se!' : 'RÁDIO: Pouso confirmado. A luta continua aqui.', 6500), 2600);
  }
}
function comando(t) { // aviso e marca no chão perto da nave, da escotilha ou do painel
  const on = podeVoo(), E = on && mapa.embarque, perto = on && Math.abs(L.y - (E.y || 0)) < 2.2 && longe(E, L.x, L.z) < ALCANCE[E.t], camp = horda && horda.camp;
  if (on && marcaM !== mapa) { marcaM = mapa; marcaV = new THREE.Group(); for (const [x, z] of E.marca || []) { const g = marco(0x50ffb0, .9); g.children[1].visible = false; g.children[0].material.opacity = .22; g.children[0].scale.y = .5; g.children[0].position.y = .28; g.position.set(x, (E.y || 0) + .02, z); marcaV.add(g); } mapa.cena.add(marcaV); } if (marcaV) marcaV.visible = on && !camp;
  const b = $('assume'); if (perto) { const x = E.t === 'console' ? 'ASSUMIR O CONTROLE' : 'ENTRAR NA NAVE'; if (b.firstChild.nodeValue !== x) b.firstChild.nodeValue = x; } b.classList.toggle('on', perto);
  if (ent.usa && Voo.voando()) { if (!Voo.presa()) envia({ t: 'larga' }); } else if (ent.usa && perto) { if (camp) { meuPasso(); envia({ t: 'pilota', d: 'marte' }); } else abreRota(); } ent.usa = false;
}
const achados = new Set(); let tMapao = 0;
// mapa grande do mundo aberto: toque na bússola ou tecla M
function mapao(on) { const c = $('mapao'); if (on === undefined) on = !c.classList.contains('on'); on = on && fase === 'jogo' && mapa && !!mapa.vasto; c.classList.toggle('on', on); if (on) { c.width = c.height = Math.min(900, Math.round(Math.min(innerWidth, innerHeight) * .86 * Math.min(2, devicePixelRatio || 1))); minimapa(c); } }
$('bussola').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mapao(); }); $('mapao').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mapao(false); }); addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !/INPUT|SELECT/.test(e.target.tagName)) mapao(); });
function entraNoJogo(m) { tJogo = 0; achados.clear(); soltaVoo(); usaMapa(m.sala.mapa, +comNave(m.sala)); pilotoId = m.v ? m.v[0] : -1; if (m.v && mapa.vp !== undefined && !m.v[3]) mapa.vp = m.v[1]; if (m.v && m.v[3]) setTimeout(() => fase === 'jogo' && pilotoId >= 0 && embarca({ d: m.v[2] }, true), 80); H.bussola(null); mapao(false); if (mapa.vasto) setTimeout(() => fase === 'jogo' && H.toast(toque() ? 'Toque na bússola para abrir o mapa' : 'Tecla M abre o mapa'), 6000); document.body.classList.toggle('vasto', !!mapa.vasto); Som.local(mapa.id, p => !mapa.mundo.ve(L.x, L.y + 1.5, L.z, p.x, (p.y || 0) + 1.3, p.z)); limpaMonstros(); const CP = m.sala.modo === 'campanha' && CAPS[m.sala.cap]; horda = CP ? { camp: 1, cap: m.sala.cap, titulo: `CAPÍTULO ${m.sala.cap + 1}`, E: null, prog: 0, vidas: m.h ? m.h[4] : 3, chefe: 0 } : m.sala.modo === 'exped' ? { exp: 1, bits: 0, vidas: 3, chefe: 0, passo: 0, des: 0, onda: 1, falta: 1 } : m.sala.modo === 'monstros' ? { onda: m.h ? m.h[0] : 0, falta: m.h ? m.h[1] : -4, chefe: 0 } : null; if (mapa.poeNinhos && !(srv && horda && horda.exp)) mapa.poeNinhos(horda && horda.exp); document.body.classList.toggle('exped', !!(horda && horda.exp)); if (horda && horda.exp && m.h) leExp(m.h); itens.forEach((g, i) => g.visible = m.itens[i] !== 0); T.fecharLobby(); T.some(); fase = 'jogo'; pausado = false; off = null; L.vivo = false; fx.limpa(); H.limpa(); H.morto(true); document.body.classList.remove('fora'); Som.ambiente(mapa.som); if (CP && m.e) novaEtapa(m.e); if (mapa.embarque && !CP) { const de = mapa.id; setTimeout(() => fase === 'jogo' && mapa.id === de && pilotoId < 0 && H.legenda('RÁDIO: ' + { console: 'Os comandos ficam na janela de frente para Marte. Assuma e escolha para onde ir.', navio: 'A nave de vocês está pousada aqui. Entre nela para viajar a outro lugar.', porta: 'A escotilha verde leva para a nave de vocês. Dali dá para ir a qualquer lugar.' }[mapa.embarque.t], 7500), 5200); } if (CP && !m.e) H.legenda(`${CP.hora} · ${CP.intro}`, 7000); if (horda && horda.exp) setTimeout(() => fase === 'jogo' && horda && horda.exp && !horda.bits && H.legenda('RÁDIO: ' + RADIO[0], 9000), 2600); H.aviso(CP ? CP.nome.toUpperCase() : horda && horda.exp ? 'DESTRUA OS NINHOS' : horda ? 'SOBREVIVAM!' : MAPAS[mapa.id].toUpperCase(), 2200); for (const q of js.values()) { q.buf = []; q.vivo = false; } for (const q of m.j) if (q.vivo) js.get(q.id).vivo = true; if (navigator.wakeLock && !acorda) navigator.wakeLock.request('screen').then(w => { acorda = w; w.addEventListener('release', () => acorda = null); }).catch(() => {}); }
// expedição: ninhos, portal e a Mãe
const RADIO = ['Sete ninhos alimentam essa coisa. Siga os feixes vermelhos e destrua todos. Longe dos bichos, a loja abre.',
  'Um a menos! Ela sentiu. Os próximos vão estar mais bravos.', 'Dois ninhos. Cuidado: agora tem bicho que cospe ácido.', 'Três! Tem coisa maior andando por aí. Granada resolve.', 'Quatro. Passou da metade. Compre munição enquanto está calmo.', 'Cinco ninhos no chão. O chão inteiro está tremendo aqui.', 'Falta só um. Recarregue tudo antes de chegar perto.', 'Acabou! O Portal está abrindo, no fim da estrada sul... tem alguma coisa ENORME do outro lado.'];
const nNinhos = b => { let n = 0; for (; b; b >>= 1) n += b & 1; return n; };
function leExp(h) { Object.assign(horda, { bits: h[0], vidas: h[1], chefe: h[2], passo: h[3], calma: h[4], des: h[5], onda: h[6], falta: h[4] ? -1 : 1 }); if (mapa && mapa.sincNinhos) mapa.sincNinhos(h[0], h[5], h[3]); }
function avisoExp(m) {
  if (fase !== 'jogo' || !mapa.ninhos) return; const n = mapa.ninhos[m.i], p = n && V(n.x, n.y + 1.6, n.z), d = n ? Math.hypot(n.x - L.x, n.z - L.z) : 0, treme = (f, r) => { if (L.vivo && d < r) tremor = Math.max(tremor, f * (1 - d / r)); };
  if (m.k === 'acorda') { S.cria('pulsa', 1.4, p, .7); setTimeout(() => S.cria('grande', 1.8, p, .5), 500); treme(.2, 40); if (d < 45) H.aviso('O NINHO ACORDOU!', 2200); else H.recado('Um ninho acordou: ' + mapa.lugares[n.l].nome); }
  else if (m.k === 'dorme') H.recado('O ninho voltou a dormir: ' + mapa.lugares[n.l].nome);
  else if (m.k === 'grita') { S.cria('grande', 1.6, p, .58); fx.sg.jorro(p, 'sangue', 40, 7, V(0, 1, 0), 1.4); treme(.16, 26); }
  else if (m.k === 'morto') {
    S.cria('rompe', 2, p, .7); S.cria('grande', 1.9, p, .44); for (let i = 0; i < 9; i++) { const a = i * .7; fx.sg.jorro(p.clone().add(V(Math.cos(a) * .6, .3, Math.sin(a) * .6)), i % 3 ? 'sangue' : 'bile', 26, 9, V(Math.cos(a) * .7, .9, Math.sin(a) * .7).normalize(), .9); fx.nevoa(p.clone().add(V(Math.cos(a), i % 3 * .5, Math.sin(a))), i % 2 ? 1 : 3, 1.7); } for (let i = 0; i < 4; i++) fx.sg.empoca(n.x + Math.cos(i * 1.6) * 2.1, mapa.mundo.terra(n.x, n.z), n.z + Math.sin(i * 1.6) * 2.1, 2.6, 1, .1);
    treme(.42, 40); S.limpou(); const h = (m.hp || []).find(q => q[0] === eu); if (h && L.vivo) L.hp = h[1]; H.aviso(m.f ? 'NINHO DESTRUÍDO!' : 'TODOS OS NINHOS CAÍRAM!', 3000); setTimeout(() => fase === 'jogo' && H.legenda('RÁDIO: ' + RADIO[mapa.ninhos.length - m.f], 8000), 1500);
  } else if (m.k === 'portal') setTimeout(() => { if (fase !== 'jogo') return; S.pavor('fundo'); tremor = Math.max(tremor, .2); H.aviso('O PORTAL ABRIU', 3200); }, 3600);
  else if (m.k === 'chefe') { H.aviso('A MÃE', 4200); S.pavor('fundo'); for (const t of [0, 700, 1400, 2100]) setTimeout(() => { tremor = Math.max(tremor, .24); }, t); setTimeout(() => fase === 'jogo' && H.legenda('RÁDIO: Meu Deus... Não deixa ela chegar perto! Atira no ventre aceso, é o ponto fraco! E corre quando ela se abaixar!', 7000), 2600); }
  else if (m.k === 'maeGrita') { const q = mons.get(m.id); if (q && q.s && q.s.grito) q.s.grito(1.3); if (q) { S.cria('grande', 2, q.e, .42); const b = V(q.e.x + Math.sin(q.e.yaw) * .9, q.e.y + 1.5, q.e.z + Math.cos(q.e.yaw) * .9); fx.sg.jorro(b, 'bile', 50, 6, V(0, .6, 0), 1.3); fx.sg.jorro(b, 'sangue', 40, 5, V(0, .4, 0), 1.4); } tremor = Math.max(tremor, .22); H.aviso('ELA CHAMA AS CRIAS!', 1800); }
  else if (m.k === 'fecha') { S.pavor('fundo'); for (const t of [200, 1000, 1900, 2800]) setTimeout(() => { tremor = Math.max(tremor, .22); }, t); H.aviso('A MÃE CAIU!', 4000); }
}
// campanha: troca o objetivo, põe os marcadores e toca a fala do rádio
function novaEtapa(m) {
  const E = CAPS[m.c].etapas[m.i]; if (!E || !horda) return; tiraMarcos(); Object.assign(horda, { E, prog: 0 }); const poe = (x, z, r, cor, obj) => { const g = marco(cor, r, obj); g.position.set(x, mapa.mundo.chao(x, .4, z, .05), z); cena.add(g); marcos.push(g); return g; };
  if (E.tipo === 'pegar') m.pts.forEach(p => { if (p) poe(p[0], p[1], .6, 0xffc23a, E.obj); else marcos.push(null); }); else if (E.tipo === 'segurar') poe(...E.p, E.r, 0x40c0ff); else if (E.tipo === 'ir') poe(...E.p, E.r, 0x50ff80);
  if (m.i) { S.limpou(); const h = (m.hp || []).find(q => q[0] === eu); if (h && L.vivo) L.hp = h[1]; } H.aviso(E.txt.toUpperCase(), 3000); setTimeout(() => { if (fase === 'jogo' && horda && horda.E === E) H.legenda('RÁDIO: ' + E.fala, 7500); }, m.i ? 300 : 3800);
}
// o que a bússola e o mapa mostram em cada lugar na expedição: 1 ninho vivo, 2 destruído, 3 portal aberto
const marcaExp = i => { const k = mapa.ninhos.findIndex(n => n.l === i); return k >= 0 ? horda.bits >> k & 1 ? 2 : 1 : mapa.lugares[i].nome === 'O PORTAL' && horda.passo ? 3 : 0; };
// losango na tela apontando o objetivo mais próximo (ou o chefe)
const pv = V(); function apontaAlvo() {
  const EX = horda && horda.exp, E = EX ? { tipo: horda.passo === 2 ? 'chefe' : 'ir', quem: ['mae'] } : horda && horda.E; if (!E || !L.vivo) { H.alvo(null); return; } let p = null, md = 1e9; const olha = (x, y, z) => { const d = Math.hypot(x - L.x, z - L.z); if (d < md) { md = d; p = [x, y, z]; } };
  if (E.tipo === 'chefe') { for (const q of mons.values()) if (q.vivo && E.quem.includes(q.tipo)) olha(q.e.x, q.e.y + q.T.partes[0][0] + .6, q.e.z); } else if (EX) { if (horda.passo === 1) olha(mapa.portal.x, 6, mapa.portal.z); else if (!horda.passo) mapa.ninhos.forEach((n, i) => horda.bits >> i & 1 || olha(n.x, n.y + 3.6, n.z)); if (md < (horda.passo ? 14 : 9)) p = null; } else for (const g of marcos) if (g) olha(g.position.x, g.position.y + 1.9, g.position.z); if (!p || E.tipo === 'segurar' && md < E.r) { H.alvo(null); return; }
  pv.set(...p).project(cam); const tras = pv.z > 1; let x = pv.x, y = pv.y; if (tras) { x = -x; y = -.6; } const fora = tras || Math.abs(x) > .86 || Math.abs(y) > .72; if (fora) { if (tras && Math.abs(x) < .86) x = x < 0 ? -.86 : .86; x = limita(x, -.86, .86); y = limita(y, -.45, .72); } H.alvo((x + 1) / 2, (1 - y) / 2, md, fora);
}
function foraDoJogo() { solta(); pausado = false; document.body.classList.add('fora'); H.placar(false); }
function pausa(alterna) { if (fase !== 'jogo') return; if (lojaOn) { if (alterna) fechaLoja(); return; } if (rotaOn) { if (alterna) fechaRota(); return; } if (pausado) { if (alterna) volta(); return; } pausado = true; solta(); T.pausa(volta); } function volta() { pausado = false; if (parado()) off = null; T.some(); }
// sozinho neste aparelho, o menu e a loja param o jogo de verdade
const parado = () => !!srv && !rede && fase === 'jogo';
let tJogo = 0;
function ficha() {
  const m = info || { sala: {} }, k = js.get(eu), E = horda && horda.E, S_ = m.sala, A = ARMAS[L.arma], r = L.res[L.arma]; return { solo: parado(), anf: !!srv, mapa: MAPAS[mapa.id].replace(/^(O|A) /, '').toUpperCase() + (horda ? horda.camp ? ` / CAPÍTULO ${horda.cap + 1}` : horda.exp ? ` / ${nNinhos(horda.bits)} DE ${mapa.ninhos.length} NINHOS` : ` / ONDA ${Math.max(1, horda.onda)}` : ' / MATA-MATA'), objetivo: E ? E.txt : horda && horda.exp ? ['Destrua os 7 ninhos', 'Vá até o Portal', 'Mate a Mãe', 'Acabou!'][horda.passo] : horda ? horda.camp ? 'Prepare-se' : `Sobreviva a ${S_.ondas} ondas` : `Chegue a ${S_.abates} abates primeiro`, tempo: H.relogioTxt(Math.floor(tJogo)).padStart(5, '0'), vida: Math.max(0, Math.round(L.hp / L.max * 100)), mun: `${L.mun[L.arma]} / ${r === Infinity ? '∞' : r}`, nomeK: horda ? 'MONSTROS ELIMINADOS' : 'INIMIGOS ELIMINADOS', k: k ? k.k : 0 };
}
// minimapa da pausa: paredes vistas de cima, você, a equipe e o objetivo. O norte (z+) fica em cima
function minimapa(c) {
  const g = c.getContext('2d'), W = mapa.mundo, T_ = c.width, e = (T_ - 16) / 2 / Math.max(W.lx, W.lz), X = x => T_ / 2 - x * e, Y = z => T_ / 2 - z * e; g.clearRect(0, 0, T_, T_); g.strokeStyle = '#ffffff10'; g.lineWidth = 1; for (let i = 0; i <= T_; i += T_ / 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, T_); g.moveTo(0, i); g.lineTo(T_, i); g.stroke(); }
  g.fillStyle = '#ff9d4514'; g.fillRect(X(W.lx), Y(W.lz), W.lx * 2 * e, W.lz * 2 * e); if (mapa.vasto) { // relevo do mundo aberto: vales escuros são as estradas
    if (!mapa.chapa) { const N = 240, q = mapa.chapa = document.createElement('canvas'); q.width = q.height = N; const k = q.getContext('2d'), im = k.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (N / 2 - i) / N * 2 * W.lx, z = (N / 2 - j) / N * 2 * W.lz, h = W.terra(x, z), s = limita((W.terra(x + 1.5, z + 1.5) - h) * .5 + .5, 0, 1), a = (j * N + i) * 4, v = h < .25 ? 20 : 34 + Math.min(h, 12) * 7 + s * 40; im.data[a] = v * 1.12; im.data[a + 1] = v * .72; im.data[a + 2] = v * .46; im.data[a + 3] = 235; } k.putImageData(im, 0, 0); } g.drawImage(mapa.chapa, X(W.lx), Y(W.lz), W.lx * 2 * e, W.lz * 2 * e); }
  g.strokeStyle = '#ff9d4590'; g.strokeRect(X(W.lx), Y(W.lz), W.lx * 2 * e, W.lz * 2 * e); for (const b of W.blocos) { if (b[2] > 1.2 && !mapa.vasto || b[3] - b[2] < .6 || mapa.vasto && Math.max(b[1] - b[0], b[5] - b[4]) < 2.5) continue; const alto = b[3] > 2; g.fillStyle = alto ? '#ff9d45c0' : '#ff9d4548'; g.fillRect(X(b[1]), Y(b[5]), Math.max(1.6, (b[1] - b[0]) * e), Math.max(1.6, (b[5] - b[4]) * e)); }
  if (mapa.lugares) { g.textAlign = 'center'; g.font = `${Math.max(11, T_ / 34 | 0)}px Texto,monospace`; mapa.lugares.forEach((l, i) => { const v = !i || achados.has(i); g.strokeStyle = v ? '#ff9d45' : '#ff9d4550'; g.lineWidth = 1.5; g.beginPath(); g.arc(X(l.x), Y(l.z), l.r * e, 0, 7); g.stroke(); g.fillStyle = v ? '#ffe0b8' : '#ffe0b880'; g.lineWidth = 3; g.strokeStyle = '#000'; const n = v ? l.nome : '?', y = Y(l.z) + l.r * e + 13; g.strokeText(n, limita(X(l.x), 70, T_ - 70), y); g.fillText(n, limita(X(l.x), 70, T_ - 70), y); }); }
  if (horda && horda.exp) { mapa.ninhos.forEach((n, i) => { const v = horda.bits >> i & 1; g.fillStyle = v ? '#8a8078' : '#ff3a24'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(X(n.x), Y(n.z), Math.max(3.5, T_ / 95), 0, 7); g.stroke(); g.fill(); }); if (horda.passo === 1 || horda.passo === 2) { g.fillStyle = '#ff3a24'; g.fillRect(X(6), Y(-104), 12 * e, 5); } }
  if (mapa.navio && mapa.embarque) { const [a, b] = lados(mapa.embarque); g.fillStyle = '#50ffb0'; g.fillRect(X(mapa.embarque.x + a), Y(mapa.embarque.z + b), a * 2 * e, b * 2 * e); } g.fillStyle = '#7fe08a'; for (const m of marcos) if (m) { g.save(); g.translate(X(m.position.x), Y(m.position.z)); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore(); } if (horda) for (const q of js.values()) if (q.id !== eu && q.vivo) { g.fillStyle = CORES[q.cor]; g.beginPath(); g.arc(X(q.e.x), Y(q.e.z), 5, 0, 7); g.fill(); }
  g.save(); g.translate(X(L.x), Y(L.z)); g.rotate(-L.yaw); g.fillStyle = '#ffb060'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill(); g.restore();
}
function reiniciar() { if (!srv) return; pausado = false; srv.lobby(); comecar(); }
// decide como o monstro cai: para longe do tiro, voando na explosão ou desabando com tiro na cabeça
function tomba(v, k, a, cab) {
  const e = v.e, ex = (a === 5 || a === 6) && ultBum && performance.now() - ultBum[2] < 900, o = ex ? ultBum : k ? [k.e.x, k.e.z] : [e.x, e.z + 1], dist = Math.hypot(e.x - o[0], e.z - o[1]), forte = ex || a === 4 || a === 1 && dist < 7, W = mapa.mundo, alt = v.s.alt; let r = Math.atan2(e.x - o[0], e.z - o[1]) + (Math.random() - .5) * .7, jeito = forte && !v.T.pesado ? 'voa' : cab || v.T.pesado || Math.random() < .25 ? 'desaba' : 'tomba'; if (jeito === 'desaba' && Math.random() < .6) r = e.yaw + (Math.random() - .5) * .8;
  const livre = q => W.raio(e.x, e.y + .7, e.z, Math.sin(q), 0, Math.cos(q), alt + 2); const r0 = r; let l = livre(r); if (l < alt * .9) for (const g of [.8, -.8, 1.6, -1.6, 3.1]) { const q = livre(r0 + g); if (q > l) { l = q; r = r0 + g; if (l > alt * .9) break; } } const cel = matchMedia('(pointer:coarse)').matches; v.s.morre(r, jeito, jeito === 'voa' ? Math.max(0, Math.min(ex ? 1.8 : 1.1, l - alt)) : 0, v.T.estoura ? 1.3 : cel ? 12 : 22);
  const mortos = [...mons.values()].filter(q => !q.vivo && q.s && q.s.cai); if (mortos.length > (cel ? 6 : 12)) { const p = mortos[0].s; p.mt = Math.max(p.mt || 0, p.fica); } // só alguns corpos por vez
}
// manda a minha posição 20 vezes por segundo
function meuPasso() { if (fase === 'jogo' && L.vivo) envia({ t: 'p', n: L.n, p: [L.x, L.y, L.z, L.yaw, L.pitch, (L.ar ? 1 : 0) | (L.rec > 0 ? 2 : 0) | (lanterna ? 4 : 0), L.arma].map(v => Math.round(v * 100) / 100) }, true); }

/* ---------- mira e tiro ---------- */
const PARTES = [[1.66, .18, 1], [1.38, .3, 0], [1.05, .3, 0], [.7, .27, 0], [.35, .25, 0]];
function noAlvo(o, d, max) { // primeiro jogador atingido pelo raio
  let r = null; for (const q of (horda ? mons : js).values()) { if (q.id === eu || !q.vivo || !q.s || q.s.oculto) continue; for (const [h, rr, cab, fr = 0] of q.T ? q.T.partes : PARTES) { const x = q.e.x + Math.sin(q.e.yaw) * fr - o.x, y = q.e.y + h + (q.s.pulo || 0) - o.y, z = q.e.z + Math.cos(q.e.yaw) * fr - o.z, b = x * d.x + y * d.y + z * d.z; if (b < 0) continue; const c = x * x + y * y + z * z - b * b; if (c > rr * rr) continue; const t = b - Math.sqrt(rr * rr - c); if (t < max) { max = t; r = { q, cab, t }; } } } return r;
}
// bala na parede: faísca, marca e um pouco de poeira
function impacto(b, brilha) { if (!mapa) return; const n = mapa.mundo.normal(b.x, b.y, b.z); if (brilha) fx.faisca(b, n); if (n) { fx.marca(b, n); if (brilha) fx.fumo(b, .22, .5, .3); } }
// de onde a cápsula salta: ao lado da arma, na mão de quem atirou. A escopeta só solta depois de bombear
function porta(q) {
  const eu1 = q.id === eu && !ter(), e = q.id === eu ? L : q.e; if (!q.vivo) return null; const d = direcao(e.yaw, e.pitch), l = d.clone().cross(V(0, 1, 0)).normalize(), c = l.clone().cross(d), o = V(e.x, e.y + (eu1 ? OLHO : 1.42), e.z);
  const p = o.clone().addScaledVector(d, eu1 ? .5 : .34).addScaledVector(l, eu1 ? .035 : .14); if (eu1) p.addScaledVector(c, -.12); const v = p.clone().sub(o), n = v.length(), t = mapa.mundo.raio(o.x, o.y, o.z, v.x / n, v.y / n, v.z / n, n); if (t < n) p.copy(o).addScaledVector(v, Math.max(0, t - .04) / n); return { p, d, l, c };
}
const solta1 = (q, a) => { if (q && cam.position.distanceToSquared(V(q.e.x, q.e.y, q.e.z)) < 700) { const k = [0, 1, 2, 0, 2][a]; if (k !== undefined) fx.capsula(k, () => porta(q), a === 1 ? .36 : a === 4 ? .5 : 0); } };
const perto_ = () => fase === 'jogo' ? [...(L.vivo ? [L] : []), ...[...js.values()].filter(q => q.id !== eu && q.vivo && q.e).map(q => q.e), ...[...mons.values()].filter(q => q.vivo && q.e).map(q => q.e)] : []; // quem pode abrir portas
const olho = () => V(L.x, L.y + OLHO, L.z);
function pontoMirado(d) { const o = cam.position, ini = ter() ? Math.max(0, (L.x - o.x) * d.x + (L.y + 1.4 - o.y) * d.y + (L.z - o.z) * d.z) : 0, a = o.clone().addScaledVector(d, ini), t = mapa.mundo.raio(a.x, a.y, a.z, d.x, d.y, d.z, 120), h = noAlvo(a, d, t); return a.addScaledVector(d, h ? h.t : t); }
function atira() {
  const A = ARMAS[L.arma]; if (L.rec > 0 || L.cool > 0) return; if (L.mun[L.arma] <= 0) { recarrega(); if (L.rec <= 0) { S.seco(); L.cool = .25; } return; } L.mun[L.arma]--; L.cool = A.int; const o = olho(); let base = direcao(L.yaw, L.pitch);
  if (cfg.ajuda && toque()) { let md = .085; for (const q of (horda ? mons : js).values()) { if (q.id === eu || !q.vivo || !q.s) continue; const v = V(q.e.x, q.e.y + 1.2, q.e.z).sub(cam.position), a = v.angleTo(base); if (a < md && mapa.mundo.ve(o.x, o.y, o.z, q.e.x, q.e.y + 1.2, q.e.z)) { md = a; base = v.normalize(); } } }
  const cx = V(0, 1, 0).cross(base).normalize(), cy = base.clone().cross(cx), fim = [], ac = new Map(), boca = o.clone().addScaledVector(base, .75).addScaledVector(cx, -.12); boca.y -= .18;
  if (L.arma === 8) { const alvo = pontoMirado(base), v = alvo.sub(boca), d = v.length(); v.normalize().multiplyScalar(ARPAO.vel); v.y += 1.2 * d / ARPAO.vel; envia({ t: 'gran', a: 8, o: boca.toArray(), v: v.toArray() }); }
  else if (L.arma === 5 || L.arma === 7) { const vi = L.arma === 7, alvo = pontoMirado(base), v = alvo.sub(boca), d = v.length(); v.normalize().multiplyScalar(vi ? VISCERA.vel : 26); v.y += vi ? d * 1.5 / VISCERA.vel : Math.min(5, d * .17); envia({ t: 'gran', a: L.arma, o: boca.toArray(), v: v.toArray() }); }
  else for (let i = 0; i < A.balas; i++) {
    const e = (A.semMira && !L.zoom ? A.semMira : A.espalha) + L.abre, r = Math.sqrt(Math.random()) * e, g = Math.random() * 6.283, d = base.clone().addScaledVector(cx, Math.cos(g) * r).addScaledVector(cy, Math.sin(g) * r).normalize(), p = pontoMirado(d), v = p.clone().sub(o), dist = v.length(); v.normalize();
    const t = mapa.mundo.raio(o.x, o.y, o.z, v.x, v.y, v.z, Math.min(A.alc, dist + 3)), h = noAlvo(o, v, t), b = o.clone().addScaledVector(v, h ? h.t : t); fim.push([b.x, b.y, b.z].map(n => +n.toFixed(2))); fx.traco(boca, b);
    if (h && h.q.T && (h.q.imp = h.q.imp || []).length < 3) h.q.imp.push([o.clone(), v.clone()]); if (h) { const c = ac.get(h.q.id) || [0, 0]; c[h.cab]++; ac.set(h.q.id, c); } else if (t < A.alc) impacto(b, A.balas < 3 || i < 3);
  }
  if (mapa.agua && L.arma !== 8) fx.bo.sopro(boca, 22, { v: [base.x * 6, base.y * 6, base.z * 6], abre: 1.2, tam: [.005, .022], espuma: .3 }); if (L.arma === 8) fx.arma8(boca, base); else if (L.arma === 7) { if (ter()) fx.cuspe(boca, base); else { Luz.flash(boca, .9); fx.nevoa(o.clone().addScaledVector(base, 1.5).add(V(0, -.1, 0)), 1, .3); } } else { Luz.flash(boca, 1.5); if (ter()) { fx.fogo(boca); fx.fumo(boca, .35, .6, .3); } else fx.fumo(o.clone().addScaledVector(base, 1.5).add(V(0, -.12, 0)), .4, .7, .22); } S.tiro(L.arma); const q = js.get(eu); if (q && q.s) q.s.atira(); solta1(q, L.arma); L.abre = Math.min(.05, L.abre + A.coice * .7); L.pitch = limita(L.pitch + A.coice, -1.35, 1.2); L.coice = 1; tremor = Math.max(tremor, A.coice * .8); if (cfg.vib && toque() && navigator.vibrate) navigator.vibrate(12);
  if (L.arma !== 5 && L.arma !== 7 && L.arma !== 8) envia({ t: 'tiro', a: L.arma, o: [boca.x, boca.y, boca.z].map(n => +n.toFixed(2)), f: fim, h: [...ac].map(([id, c]) => [id, ...c]) }); if (!L.mun[L.arma]) recarrega();
}
function jogaGranada() {
  if (!L.gran || L.coolG > 0) return; L.gran--; L.coolG = .65; const d = direcao(L.yaw, limita(L.pitch + .12, -1.3, 1.3)), o = olho().addScaledVector(d, .3), alvo = ter() ? pontoMirado(direcao(L.yaw, L.pitch)).sub(o).normalize() : d; alvo.y += ter() ? .14 : 0; o.y -= .1; const v = alvo.normalize().multiplyScalar(11.5); v.y += 1.5; envia({ t: 'gran', a: 6, o: o.toArray(), v: v.toArray() }); S.pino(); if (L.rec <= 0) L.cool = Math.max(L.cool, .3); const q = js.get(eu); if (q && q.s) q.s.atira();
}
function recarrega() { const A = ARMAS[L.arma]; if (L.rec > 0 || L.mun[L.arma] >= A.pente) return; L.zoom = 0; if (L.res[L.arma] <= 0) { if (!L.mun[L.arma]) { L.arma = 0; if (!horda) L.esp = 0; } return; } L.rec = AN.dur = A.recarga * tempoRecarga(L.up); S.recarga(L.rec, L.arma); }

/* ---------- meu soldado ---------- */
function controla(dt) {
  if (ent.luz) { lanterna = !lanterna; ent.luz = false; S.bip(lanterna ? 1100 : 800); }  L.cool -= dt; L.coolG = Math.max(0, (L.coolG || 0) - dt); if (ent.gran && !pausado) jogaGranada(); if (ent.mira && L.arma === 4 && L.rec <= 0) { L.zoom = L.zoom ? 0 : 1; S.bip(L.zoom ? 900 : 650); } if (L.arma !== 4) L.zoom = 0; L.abre = Math.max(0, L.abre - dt * .09); L.coice = Math.max(0, L.coice - dt * 6); if (L.rec > 0 && (L.rec -= dt) <= 0) { const A = ARMAS[L.arma], n = Math.min(A.pente - L.mun[L.arma], L.res[L.arma]); L.mun[L.arma] += n; L.res[L.arma] -= n; }
  L.yaw += ent.yaw; L.pitch = limita(L.pitch + ent.pitch, -1.35, 1.2); ent.yaw = ent.pitch = 0;
  if (ent.camera) cfg.terceira = +!cfg.terceira; if (ent.troca && L.esp) { const n = ent.troca === 'a' ? 0 : ent.troca === 'b' ? L.esp : L.arma ? 0 : L.esp; if (n !== L.arma) { L.arma = n; L.rec = 0; L.cool = .3; S.bip(500); } } if (ent.rec) recarrega();
  const a = pausado ? { x: 0, y: 0 } : anda(), M = mapa.mundo, mexe = Math.hypot(a.x, a.y), corre = a.corre && a.y > .1 && !ent.fogo, AG = mapa.agua, v = (corre ? VEL_CORRE : VEL_ANDA) * (AG ? .84 : 1) * passada(L.up) * dt, s = Math.sin(L.yaw), c = Math.cos(L.yaw);
  if (mexe > .05) M.anda(L, (s * a.y - c * a.x) * v, (c * a.y + s * a.x) * v);
  if (AG) nadar(dt, a, pausado); if (ent.pulo && !L.ar) { L.vy = AG ? 3.1 : PULO; L.ar = true; } const ch = M.chao(L.x, L.y, L.z);
  if (L.ar) { L.vyAnt = L.vy; if (!AG) L.vy -= GRAVIDADE * dt; const ny = L.y + L.vy * dt; if (L.vy > 0 && !M.livre(L.x, ny, L.z, .3, 1.8, .1)) L.vy = 0; else L.y = ny; const c2 = M.chao(L.x, Math.max(L.y, ch - .3), L.z); if (L.vy <= 0 && L.y <= c2) { L.y = c2; L.ar = false; L.vy = 0; S.passo(undefined, mapa.piso(L.x, L.y, L.z), 1.7); AN.vy += 26; CO.baque = Math.min(.16, .04 + Math.abs(L.vyAnt || 0) * .014); } } else if (ch < L.y - .4) { L.ar = true; L.vy = 0; } else L.y += (ch - L.y) * Math.min(1, dt * 16);
  if (mexe > .2 && !L.ar && (L.passo += dt * mexe) > (corre ? .29 : .43)) { L.passo = 0; S.passo(undefined, mapa.piso(L.x, L.y, L.z), corre ? 1.25 : 1); } L.mexe = L.ar ? .5 : mexe * (corre ? 1 : .5);
  if (!pausado && (ARMAS[L.arma].auto ? ent.fogo : ent.clique || ent.fogo && toque())) atira(); ent.clique = ent.pulo = ent.rec = ent.camera = ent.gran = ent.mira = false; ent.troca = 0;
  mapa.itens.forEach(([t, x, y, z], i) => { if (itens[i].visible && Math.hypot(x - L.x, z - L.z) < 1.2 && Math.abs(y - L.y) < 1.2 && !(t === 'vida' && L.hp >= L.max) && !(t === 'granada' && L.gran >= maxGran(L.up)) && performance.now() - (itens[i].userData.t || 0) > 400) { itens[i].userData.t = performance.now(); meuPasso(); envia({ t: 'pega', i }); } });
}
// debaixo d'água: tudo é lento e macio, e o corpo flutua
function nadar(dt, a, parou) {
  if (!L.ar) return; const alto = mapa.mundo.chao(L.x, L.y, L.z), sobe = !parou && ent.sobe, incl = parou ? 0 : a.y * Math.sin(L.pitch) * (a.corre ? 4.4 : 3.2) * (Math.abs(L.pitch) > .16 ? 1 : 0), quer = (sobe ? 3.3 : L.y - alto < .5 && incl <= 0 ? -1.5 : incl ? 0 : -.55) + incl; L.vy += (quer - L.vy) * Math.min(1, dt * 3.2); if (L.y > mapa.agua - 2.2) L.vy = Math.min(L.vy, (mapa.agua - 2 - L.y) * 2);
  if ((L.bracada = (L.bracada || 0) + dt * Math.max(sobe ? 1 : 0, Math.hypot(a.x, a.y))) > .85) { L.bracada = 0; Som.ruido(.34, .30, 520, 'lowpass'); Som.ruido(.2, .10, 1500, 'bandpass'); }
}
function borbulha(dt, jogo) {
  const B = fx.bo; B.passa(dt, !!mapa.agua && jogo); if (!mapa.agua || !jogo || dt <= 0) return;
  for (const q of js.values()) { if (!q.vivo || !q.e) continue; const eu_ = q.id === eu, e = eu_ ? L : q.e, d = direcao(e.yaw, 0), p = V(e.x + d.x * .22, e.y + 1.5, e.z + d.z * .22); if ((q.sop = (q.sop === undefined ? Math.random() * 3 : q.sop) - dt * (eu_ ? 1 + CO.cansa * .8 : 1)) <= 0) { q.sop = 3.1 + Math.random() * 1.1; q.ex = .75; } if (q.ex > 0) { q.ex -= dt; if (Math.random() < dt * 34) B.sopro(p, 1, { v: [d.x * .7, -.1, d.z * .7], abre: .22, tam: [.006, .026], dura: [2, 4.5] }); }
    const v = q.ub ? Math.hypot(e.x - q.ub[0], e.y - q.ub[1], e.z - q.ub[2]) / dt : 0; q.ub = [e.x, e.y, e.z]; if ((e.ar || L.ar && eu_) && v > .8 && v < 14 && Math.random() < dt * v * 5) { const s = Math.random() < .5 ? -1 : 1; B.sopro(V(e.x - d.z * s * .32 - d.x * .1, e.y + .35 + Math.random() * .8, e.z + d.x * s * .32 - d.z * .1), 1, { v: [-d.x * .8, 0, -d.z * .8], abre: .25, tam: [.004, .014], dura: [.7, 1.8] }); } }
  for (const q of mons.values()) if (q.s && q.vivo && q.T.nada && !q.s.med) { const v = q.s.v || 0; if (v > 2 && Math.random() < dt * v * 3.4 * Math.min(2, q.T.esc)) { const s = Math.sin(q.e.yaw), c = Math.cos(q.e.yaw), l = -(.7 + Math.random() * .7) * q.T.esc; B.sopro(V(q.e.x + s * l, q.e.y + (q.T.meio || 1.1) + (Math.random() - .5) * .3 * q.T.esc, q.e.z + c * l), 1, { abre: .3, tam: [.004, .015 * Math.min(2, q.T.esc)], dura: [.6, 1.6], raio: .12 * q.T.esc }); } }
}
function camera(dt, t) {
  if (fase !== 'jogo' && fase !== 'fim') { const [a, b] = mapa.camera(t); cam.position.copy(a); cam.lookAt(b); return; }
  const d = direcao(L.yaw, L.pitch), o = V(L.x, L.y + (ter() ? 1.62 : OLHO), L.z), W = mapa.mundo;
  if (!L.vivo) { const k = js.get(L.matou) || mons.get(L.matou); if (k && k.vivo) { const y = Math.atan2(k.e.x - L.x, k.e.z - L.z); L.yaw += angulo(y - L.yaw) * Math.min(1, dt * 3); } const e = V(L.x, L.y + 2.6, L.z).addScaledVector(direcao(L.yaw, 0), -Math.min(3.4, W.raio(L.x, L.y + 1.8, L.z, -Math.sin(L.yaw), 0, -Math.cos(L.yaw), 3.6) - .25)); cam.position.lerp(e, Math.min(1, dt * 5)); cam.lookAt(L.x + Math.sin(L.yaw) * 4, L.y + 1, L.z + Math.cos(L.yaw) * 4); return; }
  if (ter()) { const lado = V(-Math.cos(L.yaw), 0, Math.sin(L.yaw)), k = Math.min(.5, W.raio(o.x, o.y, o.z, lado.x, 0, lado.z, .75) - .2), p = o.clone().addScaledVector(lado, Math.max(0, k)), q = Math.max(.35, W.raio(p.x, p.y, p.z, -d.x, -d.y, -d.z, 3) - .22); L.dCam = q < L.dCam ? q : L.dCam + (q - L.dCam) * Math.min(1, dt * 5); cam.position.copy(p).addScaledVector(d, -L.dCam); cam.position.y = Math.max(.15, cam.position.y + .12); }
  else { // o corpo mexe a cabeça: passo, respiração, baque ao cair
    cam.position.copy(o); const a = AN.am || 0, s = Math.sin(AN.ph), l = V(-Math.cos(L.yaw), 0, Math.sin(L.yaw)); cam.position.addScaledVector(l, s * a * .022); cam.position.y += -Math.abs(Math.cos(AN.ph)) * a * .034 + Math.sin(t * 1.5) * .006 * (1 + CO.cansa * 2) - CO.baque; }
  { const ve = L.vivo && !pausado ? anda() : { x: 0 }; CO.rola += ((-ve.x * .012 * (L.mexe || 0) * 1.6 + limita(angulo(L.yaw - (CO.yaw ?? L.yaw)) / Math.max(dt, .004) * .004, -.022, .022)) - CO.rola) * Math.min(1, dt * 7); CO.yaw = L.yaw; CO.baque *= Math.exp(-dt * 9); CO.susto *= Math.exp(-dt * 8); CO.cansa += ((L.mexe > .75 ? 1 : 0) - CO.cansa) * Math.min(1, dt * (L.mexe > .75 ? .25 : .12)); }
  if (tremor > .002) { cam.position.x += (Math.random() - .5) * tremor; cam.position.y += (Math.random() - .5) * tremor; tremor *= Math.exp(-dt * 9); } cam.lookAt(cam.position.clone().add(d)); cam.rotateZ((ter() ? .4 : 1) * (CO.rola + CO.susto * CO.lado)); if (CO.susto > .001) cam.rotateX(CO.susto * .5);
}
// Fotos das armas em 1ª pessoa, em assets/img. Basta a imagem 0 (parada): o fogo é desenhado por trás dela.
// A Colt tem também a 1 (clarão) e a 2 (fogo apagando). Se a foto não carregar, aparece o modelo 3D.
const foto = n => { const m = new Image(); m.src = 'assets/img/' + n + (/^(visc|arp)/.test(n) ? '.webp' : '.png'); return m; }, pronta = m => !!m && m.complete && m.naturalWidth > 0;
const FOTOS = [['mao0', 'mao1', 'mao2'], ['escopeta0'], ['fuzil0'], ['smg0'], ['rifle0'], ['lanca0'], [], ['visc0', 'visc1', 'visc2'], ['arp0', 'arp1', 'arp1']].map(l => l.map(foto)), FOGO = [foto('fogo1'), foto('fogo2')], CLARAO = [foto('clarao1'), foto('clarao2')]; let luzMao = 1;
// Encaixe das fotos em diagonal, em pixels da foto de 1344 x 756: ponta do cano na foto, onde ela deve ficar, giro e tamanho.
// Devolve o transform da mão e o do clarão (que nasce sempre na ponta do cano)
const encaixa = (bx, by, px, py, giro, tam) => { const g = giro * Math.PI / 180, x = (bx - 672) * tam, y = (by - 378) * tam, X = px - 672 - (x * Math.cos(g) - y * Math.sin(g)), Y = py - 378 - (x * Math.sin(g) + y * Math.cos(g)), pc = (a, b) => (a / b * 100).toFixed(2) + '%'; return { mao: `translate(calc(-50% + ${pc(X, 1344)}),${pc(Y, 756)}) rotate(${giro}deg) scale(${tam})`, fogo: `translate(calc(-50% + ${pc(px - 672, 1344)}),${pc(py - 378, 756)})` }; };
// foto do arpão: mais larga que as outras (1900 x 756), para a coronha sair da tela inteira
const LARGA = k => ({ mao: `translate(-50%,${((1 - k * 1900 / 1344) * 50).toFixed(2)}%) scale(${(k * 1900 / 1344).toFixed(4)})`, fogo: '' });
const ENCAIXE = [0, 125].map(d => [null, null, null, encaixa(513, 411, 735 - d, 322, 6, 1.32), encaixa(628, 394, 745 - d, 285, 0, 1.3), encaixa(428, 420, 690 - d, 366, 8, 1.26), null, encaixa(385, 345, 640 - d, 372, 12, 1.2), LARGA(d ? 1.22 : 1)]); // [deitado, em pé]
const poeImg = (e, m) => { if (e.src !== m.src) e.src = m.src; };
// balanço da arma: atraso ao virar, passo, corrida, pulo, coice, troca e recarga. Devolve [x, y, giro, tamanho] em % da altura
function balanco(dt) {
  if (dt <= 0) return AN.ult || [0, 0, 0, 1]; const c = L.mexe > .75 && L.coice < .05 && L.rec <= 0 && L.cool < .02, gx = limita(angulo(L.yaw - AN.yaw) / dt * 1.5, -7, 7), gy = limita((L.pitch - AN.pitch) / dt * 1.3, -5, 5); AN.yaw = L.yaw; AN.pitch = L.pitch;
  AN.vx += ((gx - AN.x) * 130 - AN.vx * 17) * dt; AN.vy += ((gy + (L.ar ? limita(-L.vy * .7, -4, 4) : 0) - AN.y) * 130 - AN.vy * 17) * dt; AN.x += AN.vx * dt; AN.y += AN.vy * dt; AN.cor += ((c ? 1 : 0) - AN.cor) * Math.min(1, dt * 7); if (L.mexe > .1 && !L.ar) AN.ph += dt * (L.mexe > .75 ? 10.8 : 7.3); AN.am = (AN.am || 0) + ((L.ar ? 0 : L.mexe || 0) - (AN.am || 0)) * Math.min(1, dt * 8);
  if (AN.arma !== L.arma) { AN.arma = L.arma; AN.tr = 1; } AN.tr = Math.max(0, AN.tr - dt * 3.2); const a = AN.am, s = Math.sin(AN.ph), t = performance.now() / 1000; let x = AN.x + s * a * 2.1, y = AN.y + Math.abs(Math.cos(AN.ph)) * a * 2 + Math.sin(t * 1.5) * .35 + 1.5, g = AN.x * .42 + s * a * 1.1, z = 1;
  y += AN.cor * 5; x -= AN.cor * 3; g -= AN.cor * 9; y -= L.coice * 1.5; z += L.coice * .035; g -= L.coice * .7 * (L.arma ? 1 : 1.6); y += AN.tr ** 2 * 60; g += AN.tr ** 2 * 14;
  if (L.rec > 0 && recPronta()) { const r = 1 - L.rec / AN.dur, T = (c, l) => Math.exp(-(((r - c) / l) ** 2)); for (const [m, dy, dg, dx] of RECARGAS[L.arma].trancos || TRANCOS) { const k = T(m, .019); y += dy * k; g += dg * k; x += dx * k; } g += Math.sin(r * 40) * .35; }
  else if (L.rec > 0) { // tira o pente embaixo, encaixa com um tranco e puxa o ferrolho
    const r = 1 - L.rec / AN.dur, S = (a, b) => { const k = limita((r - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, desce = S(0, .24), sobe = S(.6, .74), fim = S(.88, 1), T = (c, l) => Math.exp(-(((r - c) / l) ** 2)); y += desce * 9 - sobe * 3 - fim * 6; g += desce * -19 + sobe * 26 - fim * 7; x += desce * 5 - sobe * 10 + fim * 5; y += T(.17, .025) * 3 - T(.585, .022) * 7 + T(.8, .03) * 3; x += T(.8, .035) * 5 - T(.86, .025) * 4; g += T(.585, .025) * 5 - T(.8, .03) * 4 + Math.sin(r * 55) * .5 * desce * (1 - sobe);
  }
  y = Math.max(y, g > 0 ? g * 2 : -g * .72); return AN.ult = [x, y, g, z]; // desce junto com o giro, para o corte da foto não aparecer
}
// Recarga em camadas de fotos: cada camada é uma foto de 1344 x 756 em assets/img, de trás para a frente.
// Quadros: [momento da recarga de 0 a 1, x, y em pixels da foto, giro]. Entre dois quadros o movimento é suave. Fora dos momentos, a camada some.
// baixo = quanto a arma fica abaixo da borda da tela (em % da foto), desce = quanto ela baixa em cima do pente, borda = a coronha sai pela direita da tela
// fim = quando a foto normal volta, trancos = [momento, para baixo, giro, para o lado]
const TRANCOS = [[.17, 1.5, 0, 0], [.665, -4.5, 2.5, 0], [.795, 2.5, -2.5, 2]], CARTUCHO = t => [['cartucho', [[t, -110, 360, -10], [t + .07, 24, 12, 0], [t + .1, 50, -14, 0], [t + .135, 150, -62, 0], [t + .15, 148, -58, 0]]], ['vazia', [[t + .15, 68, -70, 0], [t + .165, 40, -30, 0], [t + .2, -120, 380, -10]]]];
// granada: a mão põe no furo (x, y = distância do primeiro furo), sai vazia, e o fundo dourado (cheia1 a 3) fica no tambor
const GRANADA_ = (t, x, y) => [['coloca', [[t, x - 300, y + 380, -8], [t + .075, x - 42, y + 34, 0], [t + .105, x + 7, y + 6, 0], [t + .14, x - 8, y, 0]]], ['dedos', [[t + .14, x - 8, y, 0], [t + .16, x - 34, y + 22, -1], [t + .205, x - 320, y + 390, -8]]]], SAI = [[.755, 0, 0, 0], [.82, 60, 520, 14]];
const RECARGAS = {
  7: VISCERA_REC,
  8: { pre: 'rec8_', larga: 1, baixo: 0, desce: 0, fim: .9, dur: .08, trancos: [[.16, 1.5, -1, 0], [.44, 1.4, -1.2, -.6], [.70, 4.5, -2.2, 1.4], [.86, -1.5, 1.2, 0]], cam: [
    ['arma', [[.02, 0, 0, 0], [.98, 0, 0, 0], [.99, 0, 0, 0]]],
    ['esq', [[.04, 0, 0, 0], [.12, 4, 18, 0], [.27, -130, 560, -8]]],
    ['lanca', [[.70, 0, 0, 0], [.98, 0, 0, 0], [.99, 0, 0, 0]]],
    ['poe', [[.24, -260, 620, -18], [.40, -20, 8, -2], [.46, -4, 2, 0], [.52, 0, 0, 0], [.70, 83, 46, 0], [.74, 83, 46, 0]]],
    ['esq', [[.74, 70, -33, 0], [.80, 40, 26, -2], [.88, 0, 0, 0], [.98, 0, 0, 0], [.99, 0, 0, 0]]] ] },
  4: { pre: 'rec4_', baixo: 5.5, desce: 0, trancos: [[.17, 1.5, 0, 0], [.665, 1.2, 1.6, 0], [.8, 2.2, -2.2, 1.6], [.855, 0, 1.8, -1.2]], cam: [
    ['posto', [[.1, 60, 520, 16], [.17, 0, 0, 0], [.2, -10, 40, 0], [.33, -70, 460, -14]]],
    ['posto', [[.655, 0, 0, 0], [.89, 0, 0, 0], [.94, 60, 520, 14]]],
    ['pente', [[.25, -160, 440, -16], [.41, 18, 92, -4.5], [.49, 34, 30, -4.5], [.585, 51, -34, -4.5]]],
    ['empurra', [[.585, 0, 0, 0], [.62, 0, 0, 0], [.665, 3, -12, 0], [.7, 3, -10, 0]]],
    ['vazia', [[.7, 40, 40, 4], [.73, 6, 76, 0], [.81, -260, 390, -12]]],
    ['arma', [[.1, 60, 520, 16], [.17, 0, 0, 0], [.89, 0, 0, 0], [.94, 60, 520, 14]]] ] },
  5: { pre: 'rec5_', baixo: 2.5, desce: 0, fim: .81, dur: .07, trancos: [[.265, 1.2, -1.2, 0], [.465, 1.2, -1.2, 0], [.665, 1.2, -1.2, 0], [.915, 3.5, -2, 1]], cam: [
    ['arma', [[.06, 60, 520, 16], [.13, 0, 0, 0], ...SAI]], ['cheia1', [[.265, 0, 0, 0], ...SAI]], ['cheia2', [[.465, 0, 0, 0], ...SAI]], ['cheia3', [[.665, 0, 0, 0], ...SAI]],
    ...GRANADA_(.13, 0, 0), ...GRANADA_(.33, -18, 54), ...GRANADA_(.53, 9, 87) ] },
  1: { pre: 'rec1_', baixo: 9.5, desce: 0, borda: 1, fim: .82, dur: .06, trancos: [[.295, 1.3, -1.1, 0], [.485, 1.3, -1.1, 0], [.675, 1.3, -1.1, 0], [.915, 5, -1.5, 1.5], [.965, -3.5, 1.5, -1]], cam: [...CARTUCHO(.16), ...CARTUCHO(.35), ...CARTUCHO(.54), ['arma', [[.07, 60, 560, 16], [.14, 0, 0, 0], [.76, 0, 0, 0], [.83, 60, 560, 14]]]] },
  3: { pre: 'rec3_', baixo: 5, desce: 4.5, ini: .47, cam: [
    ['cai', [[.1, 66, 485, 16], [.17, 6, -35, 0], [.2, 0, 4, 0], [.33, -50, 420, -12]]],
    ['cai', [[.655, 6, -35, 0], [.87, 6, -35, 0], [.93, 66, 485, 14]]],
    ['pente', [[.25, -200, 420, -20], [.41, -58, 78, -8], [.49, -43, 34, -8], [.57, -32, -29, -8]]],
    ['empurra', [[.57, 0, 0, 0], [.61, 0, 0, 0], [.665, 6, -35, 0], [.7, 6, -33, 0]]],
    ['vazia', [[.7, 26, 24, 4], [.73, 0, 60, 0], [.81, -260, 390, -12]]],
    ['arma', [[.1, 60, 520, 16], [.17, 0, 0, 0], [.87, 0, 0, 0], [.93, 60, 520, 14]]] ] },
  0: { pre: 'rec_', baixo: 1, desce: 10.5, cam: [
    ['cai', [[.165, 0, 0, 0], [.2, -10, 40, 0], [.33, -34, 420, -14]]],
    ['pente', [[.24, -120, 420, -12], [.42, 122, 196, 0], [.49, 139, 144, 0], [.56, 155, 92, 0]]],
    ['empurra', [[.56, 0, 6, 0], [.6, 2, 2, 0], [.665, 23, -74, 0], [.695, 21, -70, 0]]],
    ['vazia', [[.695, 46, -10, 0], [.72, 10, 40, -3], [.8, -190, 330, -14]]],
    ['arma', [[.1, 60, 520, 16], [.17, 0, 0, 0], [.795, 0, 0, 0]]],
    ['fecha', [[.795, 0, 0, 0], [.87, 0, 0, 0], [.93, 60, 520, 14]]] ] },
  2: { pre: 'rec2_', baixo: 5, desce: 4.5, ini: .47, borda: 1, cam: [
    ['cai', [[.1, 117, 425, 16], [.17, 57, -95, 0], [.2, 44, -62, 0], [.33, -30, 420, -12]]],
    ['cai', [[.655, 57, -95, 0], [.87, 57, -95, 0], [.93, 117, 425, 14]]],
    ['pente', [[.25, -170, 420, -10], [.41, -12, 66, 0], [.49, 8, 22, 0], [.585, 45, -67, 0]]],
    ['empurra', [[.585, 0, 0, 0], [.62, 0, 0, 0], [.665, 12, -28, 0], [.7, 12, -26, 0]]],
    ['vazia', [[.7, 52, 22, 5], [.73, 12, 60, 0], [.81, -260, 390, -12]]],
    ['arma', [[.1, 60, 520, 16], [.17, 0, 0, 0], [.87, 0, 0, 0], [.93, 60, 520, 14]]] ] },
};
for (const k in RECARGAS) { const R_ = RECARGAS[k]; R_.fotos = R_.cam.map(([n, q]) => { const m = new Image(); m.src = n.includes('/') ? n : `assets/img/${R_.pre}${n}.webp`; m.alt = ''; m.style.visibility = 'hidden'; if (R_.larga) Object.assign(m.style, { left: '0', top: '27.54%', width: '102.45%', height: '72.46%', marginLeft: (((698.9 + (-278 - 698.9) / 1.38) / 13.44).toFixed(2)) + '%' }); $('rec').append(m); return { m, q, n }; }); }
const recPronta = () => !cfg.terceira && !!RECARGAS[L.arma] && RECARGAS[L.arma].fotos.every(c => pronta(c.m)) && (L.arma !== 7 || VISCERA_REC.pronto());
function fotosRecarga(on, r, luz, B) {
  const d = $('rec'); d.style.display = on ? 'block' : 'none'; if (!on) { if (L.arma === 7 || L.esp === 7) carregaViscera(); VISCERA_REC.poe(d, -1); return; } const C = RECARGAS[L.arma], S = (i, f) => { const k = limita((r - i) / (f - i), 0, 1); return k * k * (3 - 2 * k); }, desce = S(C.ini || .57, C.ini ? .57 : .66) - S(.7, .77), W = innerHeight > innerWidth ? innerWidth * 1.75 : Math.min(innerWidth, innerHeight * 1.25), lado = C.borda ? Math.max(0, innerWidth / 2 / W - .642) * 100 : 0;
  d.style.translate = `${(B[0] * .75 + lado + (C.larga && innerHeight > innerWidth ? 11.44 : 0)).toFixed(2)}% ${(Math.max(-3, B[1]) * 1.35 + desce * C.desce + C.baixo).toFixed(2)}%`; d.style.scale = C.larga && innerHeight > innerWidth ? '1.22' : ''; d.style.rotate = B[2].toFixed(2) + 'deg'; d.style.filter = `brightness(${luz.toFixed(2)})${corMao}`;
  VISCERA_REC.poe(d, C === VISCERA_REC ? r : -1); for (const k in RECARGAS) for (const { m, q } of RECARGAS[k].fotos) { let i = 0; while (i < q.length - 1 && r >= q[i + 1][0]) i++; const a = q[i], b = q[i + 1]; if (RECARGAS[k] !== C || r < q[0][0] || !b) { m.style.visibility = 'hidden'; continue; } const u = (r - a[0]) / (b[0] - a[0]), z = u * u * (3 - 2 * u), v = j => a[j] + (b[j] - a[j]) * z; m.style.visibility = 'visible'; m.style.transform = `translate(${(v(1) / 13.44).toFixed(2)}%,${(v(2) / 7.56).toFixed(2)}%) rotate(${v(3).toFixed(1)}deg)`; }
}
function visorPrimeira(t, dt = 0) {
  const on = fase === 'jogo' && L.vivo && !cfg.terceira && !L.zoom && !Voo.voando(), F = FOTOS[L.arma], png = on && pronta(F[0]), img = $('mao'), fg = $('fogo'), bal = Math.sin(t * 11) * (L.mexe || 0), et = L.coice > .7 ? 1 : L.coice > .3 ? 2 : 0;
  img.style.display = png ? 'block' : 'none'; const solto = png && et && !pronta(F[et]); fg.style.display = solto ? 'block' : 'none';
  if (png) {
    const en = ENCAIXE[innerHeight > innerWidth ? 1 : 0][L.arma]; img.style.transform = en ? en.mao : ''; fg.style.transform = en ? en.fogo : ''; poeImg(img, et && !solto ? F[et] : L.arma === 8 && !L.mun[8] && pronta(F[1]) ? F[1] : F[0]); if (solto) { poeImg(fg, (en ? CLARAO : FOGO)[et - 1]); fg.style.marginBottom = (ARMAS[L.arma].fogoY || 0) + 'vh'; }
const B = balanco(dt); for (const e of [img, fg]) { e.style.translate = `${(B[0] * .75).toFixed(2)}% ${(Math.max(0, B[1]) * 1.35).toFixed(2)}%`; e.style.rotate = B[2].toFixed(2) + 'deg'; e.style.scale = B[3].toFixed(3); } const l = mapa.amostra(L.x, L.y + 1.4, L.z), alvo = limita(.35 + (l.r + l.g + l.b) / 3 * .75, .5, 1.05); luzMao += (alvo - luzMao) * .1; { // a pele pega a cor da lâmpada mais próxima
      const y = Math.max(.02, l.r * .3 + l.g * .59 + l.b * .11), G = [l.r, l.g, l.b].map(q => Math.round(limita(1 + (q / y - 1) * .38, .62, 1.4) * 20) / 20), forte = Math.max(...G) - Math.min(...G) > .12; if (forte && G.join() !== tomMao) { tomMao = G.join(); $('tmM').setAttribute('values', `${G[0]} 0 0 0 0 0 ${G[1]} 0 0 0 0 0 ${G[2]} 0 0 0 0 0 1 0`); } corMao = forte && !et ? ' saturate(.86) url(#tm)' : ' saturate(.86)'; const f = `brightness(${(et ? 1.08 : luzMao).toFixed(2)})` + corMao; if (img.dataset.f !== f) img.style.filter = img.dataset.f = f; }
    const rr = L.rec > 0 && recPronta() ? 1 - L.rec / AN.dur : -1; fotosRecarga(rr >= 0, rr, luzMao, B); if (rr >= 0) { const s = rr < .5 ? limita(rr / .12, 0, 1) : limita(1 - (rr - (RECARGAS[L.arma].fim || .9)) / (RECARGAS[L.arma].dur || .1), 0, 1); img.style.visibility = s >= 1 ? 'hidden' : 'visible'; img.style.translate = `${(B[0] * .75 + s * 4).toFixed(2)}% ${(Math.max(0, B[1]) * 1.35 + s * s * 75).toFixed(2)}%`; img.style.rotate = (B[2] + s * 10).toFixed(2) + 'deg'; } else img.style.visibility = 'visible';
  }
  if (!png) fotosRecarga(false); visor.visible = on && !png; if (visor.visible) { if (visorArma !== L.arma) { visorArma = L.arma; visor.clear(); const a = modeloArma(L.arma); a.rotation.y = Math.PI; a.scale.setScalar(1.05); const m = new THREE.MeshLambertMaterial({ color: 0x4a5238 }), p = new THREE.MeshLambertMaterial({ color: 0xb98a66 }); for (const [x, y, z, r] of [[.05, -.13, .2, .25], [-.1, -.12, -.06, -.35]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .4), m), h = new THREE.Mesh(new THREE.BoxGeometry(.075, .07, .1), p); b.position.set(x, y, z); b.rotation.y = r; h.position.z = -.23; b.add(h); visor.add(b); } visor.add(a); } visor.position.set(.17, -.19 + bal * .008 - (L.rec > 0 ? .16 : 0), -.42 + L.coice * .06); visor.rotation.x = L.coice * .08 - (L.rec > 0 ? .5 : 0); }
}
/* ---------- quadro ---------- */
let ant = 0, lanterna = true, degrau = matchMedia('(pointer:coarse)').matches ? 2 : 3, lento = 0, tN = 0; // degrau = [resolução, sombras] no automático
const DEGRAUS = [[360, 0], [400, 1], [540, 1], [720, 2]], qualidade = () => cfg.sombra < 0 ? DEGRAUS[degrau][1] : cfg.sombra, resolucao = () => cfg.res || DEGRAUS[degrau][0];
// no automático, se o aparelho não acompanhar, baixa um nível
function mede(ms) { if (cfg.sombra >= 0 && cfg.res || fase !== 'jogo' || document.hidden || ms > 400) return; tN++; if (ms > 38) lento++; if (tN >= 150) { if (lento > 90 && degrau > 0) degrau--; tN = lento = 0; } }
function quadro(ms) {
  requestAnimationFrame(quadro); const t = ms / 1000, real = t - ant; let dt = limita(real, 0, .05); ant = t; mede(real * 1000); if (pausado && parado()) dt = 0; else if (fase === 'jogo') tJogo += dt; if (!mapa) return;
  const RES = resolucao(); if (tela.domElement.height !== RES || Math.abs(cam.aspect - innerWidth / innerHeight) > .001) { tela.setSize(Math.round(RES * innerWidth / innerHeight), RES, false); $('v').style.imageRendering = RES >= 400 ? 'auto' : 'pixelated'; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  const jogo = fase === 'jogo' || fase === 'fim'; if (fase === 'jogo') { comando(t); if (Voo.voando()) { for (const k of ['fogo', 'clique', 'pulo', 'rec', 'camera', 'gran', 'mira', 'luz', 'loja', 'pronto']) ent[k] = false; ent.troca = 0; } else if (L.vivo) controla(dt); else { if (L.volta !== null) L.volta -= dt; H.contagem(L.volta === null && horda && horda.camp ? 'sem vidas: a equipe continua' : L.volta); ent.clique = ent.pulo = false; ent.yaw = ent.pitch = 0; } }
  const T0 = off === null ? 0 : ms - off - 110; // os outros são vistos 0,11 s atrás, para o movimento sair liso
  for (const q of js.values()) {
    if (!jogo) { if (q.s) q.s.g.visible = false; continue; } if (!q.s) { q.s = new Soldado(CORES[q.cor], q.id === eu ? '' : q.nome, q.co); cena.add(q.s.g); q.novo = true; } const e = q.e;
    if (q.id === eu) Object.assign(e, { x: L.x, y: L.y, z: L.z, yaw: L.yaw, pitch: L.pitch, ar: L.ar, rec: L.rec > 0, vivo: L.vivo });
    else { const b = q.buf; if (b.length) { let i = b.length - 1; while (i > 0 && b[i].T > T0) i--; const a = b[i], c = b[i + 1]; if (c && T0 > a.T) { const k = (T0 - a.T) / (c.T - a.T); if (Math.hypot(c.x - a.x, c.z - a.z) > 4) Object.assign(e, { x: c.x, y: c.y, z: c.z }); else { e.x = a.x + (c.x - a.x) * k; e.y = a.y + (c.y - a.y) * k; e.z = a.z + (c.z - a.z) * k; } e.yaw = a.yaw + angulo(c.yaw - a.yaw) * k; e.pitch = a.pitch + (c.pitch - a.pitch) * k; } else Object.assign(e, { x: a.x, y: a.y, z: a.z, yaw: a.yaw, pitch: a.pitch }); } e.ar = !!(q.fl & 1); e.rec = !!(q.fl & 2); e.vivo = q.vivo; }
    q.s.trocaArma(q.id === eu ? L.arma : q.arma); q.s.atualiza(dt, e, mapa); q.s.g.visible = q.id !== eu || !L.vivo || ter() && L.dCam > .7; if (q.id !== eu && q.vivo && q.s.amp > .3 && (q.ps = (q.ps || 0) + dt) > .33) { q.ps = 0; S.passo(e, mapa.piso(e.x, e.y, e.z)); }
    if (e.rec && !q.rec_ && q.vivo) { const a = q.id === eu ? L.arma : q.arma, d = q.id === eu ? AN.dur : ARMAS[a].recarga; if (q.id !== eu) S.recarga(d, a, e); if (a !== 1 && a !== 5 && a !== 7 && a !== 8) setTimeout(() => { if (fase !== 'jogo' || !q.vivo) return; const f = direcao(e.yaw, 0); fx.pente(V(e.x + f.x * .4 - f.z * .1, e.y + 1.15, e.z + f.z * .4 + f.x * .1), a, mapa.mundo.chao(e.x, e.y, e.z)); }, d * 230); } q.rec_ = e.rec;
  }
  for (const q of [...mons.values()]) {
    if (!jogo) { if (q.s) q.s.g.visible = false; continue; } if (!q.s) { if (!temMonstros()) continue; const RX = q.T.modelo === 'rex'; if (q.T.ninho) q.s = new Ninho(q.T); else { if (RX && !temRex()) continue; q.s = RX ? new Rex(q.tipo) : q.T.nada ? new Peixe(q.tipo) : new Monstro(q.tipo); } if (q.casca) { q.s.casca = { a: q.casca.a, lg: q.casca.lg }; q.s.semChao = 1; q.s.nasce = 1; } cena.add(q.s.g); } const e = q.e, b = q.buf; q.s.g.visible = true; e.vivo = q.vivo;
    if (b.length && q.vivo) { let i = b.length - 1; while (i > 0 && b[i].T > T0) i--; const a = b[i], c = b[i + 1]; if (c && T0 > a.T) { const k = Math.hypot(c.x - a.x, c.z - a.z) > 3 ? 1 : (T0 - a.T) / (c.T - a.T); e.x = a.x + (c.x - a.x) * k; e.y = a.y + (c.y - a.y) * k; e.z = a.z + (c.z - a.z) * k; e.yaw = a.yaw + angulo(c.yaw - a.yaw) * k; } else Object.assign(e, { x: a.x, y: a.y, z: a.z, yaw: a.yaw }); }
    if (q.T.ninho) { if (q.vivo && (q.tr -= dt) < 0) { const ac = q.s.k && q.s.k.des, d = Math.hypot(e.x - L.x, e.z - L.z); q.tr = ac ? .62 : 1.5; if (d < 34) Som.tom(ac ? 62 : 50, ac ? .3 : .17, .8, 'sine', e, 28); if (ac && Math.random() < .12) S.cria('chia2', .8, e, .6); } } else if (q.vivo && (q.tr -= dt) < 0) { q.tr = 4 + Math.random() * 7; S.gemido(e, q.T.modelo, q.T.vel > 3.4); } if (q.vivo && !q.T.nada && q.s.v > .35 && (q.ps = (q.ps || 0) + dt * (q.T.pesado ? .62 + q.s.v * .5 : q.s.v > 3.4 ? 3.3 : .77 + q.s.v * .54)) > 1) { q.ps = 0; const d = Math.hypot(e.x - L.x, e.z - L.z); if (d < 26) { S.pisada(e, mapa.piso(e.x, e.y, e.z), !!q.T.pesado, !q.T.pesado && q.s.v < 3.4 && (q.arr = !q.arr)); if (q.T.pesado && d < 9 && L.vivo) tremor = Math.max(tremor, .05 * (1 - d / 9) * q.T.esc); } }
    if (q.s.atualiza(dt, e, mapa)) { q.s.solta(cena); mons.delete(q.id); }
  }
  { const z = fase === 'jogo' && L.vivo && L.zoom, f = z ? 17 : 68 + CO.cansa * 3; if (Math.abs(cam.fov - f) > .1) { cam.fov += (f - cam.fov) * Math.min(1, dt * 16); if (Math.abs(cam.fov - f) < .3) cam.fov = f; cam.updateProjectionMatrix(); } $('luneta').classList.toggle('on', !!z); document.body.classList.toggle('luneta', !!z); mergulho(dt, { mapa, cam, zoom: z && Math.abs(cam.fov - 17) < 1, perto: fase === 'jogo' && L.arma === 4, hp: L.hp }); }
  if (jogo && L.vivo && L.hp < L.max * .35 && dt && (CO.bate -= dt) <= 0) { CO.bate = .62 + L.hp / L.max; S.coracao(); } if (jogo && (tEco -= dt) <= 0) { tEco = .3; Som.fechado(!mapa.aberto(L.x, L.y, L.z)); } camera(dt, t); visorPrimeira(t, dt); if (jogo) for (const q of js.values()) if (q.s && q.s.nome) { const k = limita(cam.position.distanceTo(q.s.g.position) / 8, 1, 3.2); q.s.nome.scale.set(1.5 * k, .28 * k, 1); q.s.nome.position.y = 2 + .12 * k; } borbulha(dt, jogo); fx.atualiza(dt, mapa); mapa.emJogo = jogo; mapa.olho = cam.position; if (mapa.vasto) { [cena.fog.near, cena.fog.far] = mapa.nevoa; if (jogo) H.bussola(L, mapa.lugares, achados, dt, horda && horda.exp ? marcaExp : null); if ($('mapao').classList.contains('on')) { if (!jogo || pausado || !L.vivo) mapao(false); else if ((tMapao -= dt) <= 0) { tMapao = .15; minimapa($('mapao')); } } } mapa.nivel = qualidade(); mapa.gente = perto_; for (const f of mapa.anima) f(dt, t); itens.forEach((g, i) => { if (g.visible) { const p = .75 + .25 * Math.sin(t * 2.2 + i); g.userData.luz[0].opacity = .4 * p; g.userData.luz[1].opacity = .3 * p; } });
  Som.ouvinte(L.x, L.z, L.yaw); { const w = Voo.voando() ? Voo.submersa() : !!mapa.agua && jogo; if (w !== molhado) { molhado = w; Som.submerso(w); } }
  if (fase === 'jogo') { { const on = intervalo() && !pausado; $('inter').classList.toggle('on', !!on); document.body.classList.toggle('pausaOnda', !!on); if (on) { const p = horda.prontos; const tx = p ? `PRONTO ${p.n}/${p.de}` : 'PRONTO'; if ($('bK').textContent !== tx) $('bK').textContent = tx; if (ent.loja) abreLoja(); if (ent.pronto && !horda.exp) envia({ t: 'pronto' }); } ent.loja = ent.pronto = false; } apontaAlvo(); for (const g of marcos) if (g && g.userData.n) { g.userData.n.rotation.y = t * 1.8; g.userData.n.position.y = .95 + Math.sin(t * 2) * .07; } if (info) H.status(L, resta, js, eu, info.sala.abates, horda); if ((tAlvo -= dt) <= 0 && L.vivo) { tAlvo = .06; const d = direcao(L.yaw, L.pitch), o = cam.position, w = mapa.mundo.raio(o.x, o.y, o.z, d.x, d.y, d.z, 60); sobre = !!noAlvo(o, d, w); sensibilidade((sobre && toque() && cfg.ajuda ? .55 : 1) * (L.zoom ? .3 : 1)); } H.mira(5 + (ARMAS[L.arma].espalha + L.abre) * 260 + (L.mexe || 0) * 3, sobre); if ((mesaT -= dt) <= 0 || ent.placar !== mesaV) { mesaT = .4; mesaV = ent.placar; H.placar(ent.placar, js, eu, !!horda); } }
  if (Voo.voando()) for (const q of [...js.values(), ...mons.values()]) if (q.s) q.s.g.visible = false;
  if (Voo.voando()) Voo.quadro(tela, dt, t, { ent, a: pausado ? { x: 0, y: 0 } : anda(), touch: toque(), nivel: qualidade() }); else { const gente = [...js.values()].filter(q => q.s), eu_ = js.get(eu), ou = jogo ? gente.filter(q => q.id !== eu && q.vivo && (q.bot || q.fl & 4)).map(q => q.e).sort((a, b) => Math.hypot(a.x - L.x, a.z - L.z) - Math.hypot(b.x - L.x, b.z - L.z)) : [];
    $('bN').classList.toggle('on', lanterna); Luz.quadro(tela, cena, cam, mapa, t, dt, { nivel: qualidade(), L, lig: lanterna && mapa.id !== 'marte', terceira: ter(), outros: mapa.id === 'marte' ? [] : ou, eu: eu_ && eu_.s && eu_.s.g, pessoas: [...gente, ...[...mons.values()].filter(q => q.s)].map(q => q.s.g), jogo, som: S.trovao }); }
}
let mesaV = false, molhado = null; function dicaAgua() { if (mapa.agua) setTimeout(() => fase === 'jogo' && mapa.agua && H.legenda(toque() ? 'Segure PULAR para nadar para cima. Olhe para baixo e ande para descer.' : 'Segure ESPAÇO para nadar para cima. Olhe para baixo e ande para descer.', 7000), 9800); }
function aplicar() { Som.volume(); $('v').style.filter = cfg.luz === 1 ? '' : `brightness(${cfg.luz})`; document.documentElement.style.setProperty('--z', cfg.botoes); document.body.classList.toggle('canhoto', !!cfg.canhoto); }

/* ---------- início ---------- */
for (const [i, f] of [['bL', () => abreLoja()], ['bK', () => envia({ t: 'pronto' })]]) $(i).addEventListener('click', e => { e.stopPropagation(); f(); });
T.acoes({ exped, compraPerm, info: ficha, minimapa, reiniciar, noFim: () => fase === 'fim', criar, treinar, monstros, campanha, proximo, entrar, sair, comecar, aplicar, voltarSala: () => srv && srv.lobby(), mudar: s => { if (!srv) return; srv.muda(s); try { localStorage.setItem('mm_sala', JSON.stringify(srv.sala)); } catch (e) {} } });
prepara(() => fase === 'jogo' && !pausado, pausa); aplicar();
addEventListener('pagehide', () => { if (rede) rede.fecha(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && fase === 'jogo' && navigator.wakeLock && !acorda) navigator.wakeLock.request('screen').then(w => acorda = w).catch(() => {}); });
const daUrl = () => limpaCodigo((location.hash.match(/sala=([\w]+)/) || [])[1] || ''); addEventListener('hashchange', () => { if (fase === 'menu' && daUrl()) T.entrar(daUrl()); });
carrega(p => { const c = $('cg'); if (c) c.style.width = p * 100 + '%'; if (window.andou) window.andou(); }).then(() => Promise.race([document.fonts.load('40px VT').catch(() => {}), new Promise(ok => setTimeout(ok, 4000))])).then(() => { { const n = Object.keys(MAPAS); usaMapa(n[Math.random() * n.length | 0]); } fase = 'menu'; if (window.pronto) window.pronto(); requestAnimationFrame(quadro); daUrl() ? T.entrar(daUrl()) : T.menu(); }).catch(e => { console.error(e); if (window.falhou) window.falhou(location.protocol === 'file:' ? 'arquivo' : 'erro', e.message); });
