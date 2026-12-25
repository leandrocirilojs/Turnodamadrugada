// Liga os jogadores entre si (WebRTC, com PeerJS). O anfitrião recebe todo mundo; os outros falam só com ele.
import { PREFIXO, SINAL, TURN } from './config.js';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => LETRAS[n % 32]).join('');
export const limpaCodigo = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const ERROS = { 'peer-unavailable': 'Sala não encontrada. Confira o código.', 'browser-incompatible': 'Este navegador não permite jogar em rede. Tente o Chrome.', network: 'Sem conexão com o servidor de salas. Confira a internet.', 'server-error': 'O servidor de salas está fora do ar. Tente de novo em alguns minutos.', 'socket-error': 'Sem conexão com o servidor de salas.', 'socket-closed': 'Sem conexão com o servidor de salas.' };
const erro = e => new Error(ERROS[e && e.type] || 'Não deu para conectar (' + (e && e.type || 'erro') + ').');
function opcoes() { const o = { debug: 0, ...(SINAL || {}) }; if (TURN.length) o.config = { iceServers: [...(Peer.prototype.constructor.defaultIce || [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }]), ...TURN] }; return o; }

// canal rápido: posição velha não precisa ser reenviada
function rapido(conn, recebe) {
  try { const c = conn.peerConnection.createDataChannel('pos', { negotiated: true, id: 101, ordered: false, maxRetransmits: 0 }); c.onmessage = e => { try { recebe(JSON.parse(e.data)); } catch (x) {} }; conn.rapido = c; } catch (e) {}
}
function manda(conn, m, veloz) {
  if (!conn.open) return; const c = conn.rapido;
  if (veloz) { if (c && c.readyState === 'open') { if (c.bufferedAmount < 20000) c.send(JSON.stringify(m)); return; } const d = conn.dataChannel; if (d && d.bufferedAmount > 30000) return; }
  conn.send(m);
}
export class Anfitriao {
  constructor(ev) { this.ev = ev; this.conns = new Map(); this.prox = 1; }
  abre(tent = 0) {
    return new Promise((ok, no) => {
      this.codigo = novoCodigo(); const p = this.peer = new Peer(PREFIXO + this.codigo, opcoes()); let aberto = false;
      const t = setTimeout(() => { if (!aberto) { p.destroy(); no(erro({ type: 'network' })); } }, 15000);
      p.on('open', () => { aberto = true; clearTimeout(t); ok(this.codigo); });
      p.on('connection', c => this.entra(c));
      p.on('disconnected', () => { if (aberto && !this.fechado) setTimeout(() => { if (!this.fechado && !p.destroyed && p.disconnected) p.reconnect(); }, 2000); });
      p.on('error', e => { if (aberto) return; clearTimeout(t); p.destroy(); if (e.type === 'unavailable-id' && tent < 4) this.abre(tent + 1).then(ok, no); else no(erro(e)); });
    });
  }
  entra(c) {
    c.on('open', () => {
      const id = this.prox++; c.idj = id; c.visto = Date.now(); this.conns.set(id, c); const r = m => { c.visto = Date.now(); if (m && typeof m === 'object' && this.conns.has(id)) this.ev.recebe(id, m); };
      rapido(c, r); c.on('data', r); const f = () => this.tira(id); c.on('close', f); c.on('error', f);
    });
  }
  tira(id) { const c = this.conns.get(id); if (!c) return; this.conns.delete(id); try { c.close(); } catch (e) {} this.ev.saiu(id); }
  confere() { for (const [id, c] of this.conns) if (Date.now() - c.visto > 12000) this.tira(id); }
  envia(id, m, veloz) { if (id === null) { for (const c of this.conns.values()) manda(c, m, veloz); } else { const c = this.conns.get(id); if (c) manda(c, m, veloz); } }
  fecha() { this.fechado = true; this.envia(null, { t: 'tchau', m: 'O anfitrião fechou a sala.' }); const p = this.peer; setTimeout(() => p && p.destroy(), 300); }
}
export class Visitante {
  constructor(ev) { this.ev = ev; }
  abre(codigo) {
    return new Promise((ok, no) => {
      const p = this.peer = new Peer(opcoes()); let feito = false; const falha = e => { if (feito) return; feito = true; clearTimeout(t); p.destroy(); no(e); };
      const t = setTimeout(() => falha(new Error('A conexão demorou demais. Uma das redes pode estar bloqueando: tente outro Wi‑Fi ou o 4G.')), 20000);
      p.on('error', e => falha(erro(e)));
      p.on('open', () => {
        const c = this.conn = p.connect(PREFIXO + codigo, { reliable: true, serialization: 'json' }); const r = m => { this.visto = Date.now(); if (m && typeof m === 'object') this.ev.recebe(m); };
        c.on('open', () => { if (feito) return; feito = true; clearTimeout(t); this.visto = Date.now(); rapido(c, r); ok(); }); c.on('data', r); c.on('close', () => this.cai()); c.on('error', e => feito ? this.cai() : falha(erro(e)));
      });
    });
  }
  cai() { if (this.fechado) return; this.fechado = true; this.peer.destroy(); this.ev.caiu(); }
  confere() { if (this.visto && !this.fechado && Date.now() - this.visto > 12000) this.cai(); }
  envia(m, veloz) { if (this.conn && !this.fechado) manda(this.conn, m, veloz); }
  fecha() { this.fechado = true; if (this.peer) this.peer.destroy(); }
}
// relógio num worker: continua batendo mesmo se a aba ficar em segundo plano
export function relogio(ms, f) {
  try { const w = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`]))); w.onmessage = f; return () => w.terminate(); } catch (e) { const i = setInterval(f, ms); return () => clearInterval(i); }
}
