// O soldado: corpo 3D feito das fotos de frente, costas e lado, com esqueleto. Os braços se ajustam à arma que ele segura.
import { projeta } from './luz.js';
import { V, limita } from './config.js';
import { R } from './recursos.js';
import { modeloArma } from './armas.js';
const corpos = []; const X = V(1, 0, 0), Q = () => new THREE.Quaternion();
// posições de descanso (metros): ombro, cotovelo e palma. O outro lado é espelhado.
const OMBRO = [.205, .007, -.012], COTO = [.339, -.325, -.012], MAO = [.379, -.622, -.012];
// por arma: onde ela fica e onde cada mão segura, a partir da altura dos ombros (direita = -x)
const PEGA = [
  { arma: [-.02, .0, .47], dir: [-.035, -.012, .455], esq: [.02, -.025, .45] },
  { arma: [-.08, -.035, .25], dir: [-.085, -.045, .235], esq: [-.05, .0, .58] },
  { arma: [-.08, -.02, .28], dir: [-.085, -.05, .27], esq: [-.045, .005, .56] },
  { arma: [-.07, -.02, .32], dir: [-.075, -.06, .305], esq: [-.04, -.015, .56] },
  { arma: [-.08, -.035, .25], dir: [-.085, -.06, .235], esq: [-.045, -.01, .55] },
  { arma: [-.08, -.05, .26], dir: [-.085, -.09, .25], esq: [-.045, -.1, .55] },
  null, { arma: [-.08, -.03, .3], dir: [-.085, -.1, .12], esq: [-.045, -.1, .4] },
  { arma: [-.08, -.03, .27], dir: [-.085, -.10, .25], esq: [-.045, -.045, .56] },
];
// corpos disponíveis: 0 = soldado, 1 = armadura pesada. Cada um tem suas juntas
function prepara(k) {
  const d = k ? R.pesado : R.corpo, J = d.jt || { om: OMBRO, co: COTO, ma: MAO, cab: 1.55, cx: [.125, .87, 0], jo: [.155, .48, .01], pe: [.185, .15, -.025] }; let geo, mapa; geo = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', d.p, 3], ['normal', d.n, 3], ['uv', d.u, 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(d.si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(d.sw, 4)); geo.setIndex(d.i); mapa = new THREE.Texture(k ? R.pesadoFoto : R.corpoFoto); mapa.anisotropy = 4; mapa.needsUpdate = true; return corpos[k] = { geo, mapa, J };
}
export function etiqueta(txt, cor) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 48; const g = c.getContext('2d'); g.font = '40px VT,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText(txt, 128, 26, 250); g.fillStyle = cor; g.fillText(txt, 128, 26, 250);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(1.5, .28, 1); s.position.y = 2.12; return s;
}
// dobra ombro e cotovelo até a palma chegar no alvo
function braco(J, s, ombro, coto, alvo) {
  const S = V(s * J.om[0], J.om[1], J.om[2]), C = V(s * J.co[0], J.co[1], J.co[2]), M = V(s * J.ma[0], J.ma[1], J.ma[2]), a = C.clone().sub(S), b = M.sub(C), A = a.length(), B = b.length(), d = alvo.clone().sub(S), D = limita(d.length(), .12, A + B - .004); d.normalize();
  const k = (A * A - B * B + D * D) / (2 * D), h = Math.sqrt(Math.max(0, A * A - k * k)), polo = V(s * .75, -1, -.15); polo.addScaledVector(d, -polo.dot(d)).normalize(); const E = S.clone().addScaledVector(d, k).addScaledVector(polo, h), fim = S.clone().addScaledVector(d, D);
  const qo = Q().setFromUnitVectors(a.normalize(), E.clone().sub(S).normalize()), qf = Q().setFromUnitVectors(b.normalize(), fim.sub(E).normalize()); ombro.quaternion.copy(qo); coto.quaternion.copy(qo.clone().invert().multiply(qf));
}
export class Soldado {
  constructor(cor, nome, tipo) {
    const pes = !!tipo && !!R.pesado, { geo, mapa, J } = corpos[+pes] || prepara(+pes); this.J = J; this.pes = pes;
    const o = [], n = (pai, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); if (pai) pai.add(b); o.push(b); return b; };
    const raiz = n(null, 0, 0, 0), tronco = n(raiz, 0, 1, 0); n(tronco, 0, J.cab - 1, -.01); const mi = n(tronco, 0, .45, 0);
    for (const s of [-1, 1]) n(mi, s * J.om[0], J.om[1], J.om[2]); for (const i of [0, 1]) { const s = i ? 1 : -1; n(o[4 + i], s * (J.co[0] - J.om[0]), J.co[1] - J.om[1], J.co[2] - J.om[2]); }
    for (const s of [-1, 1]) n(raiz, s * J.cx[0], J.cx[1], J.cx[2]); for (const i of [0, 1]) n(o[8 + i], (i ? 1 : -1) * (J.jo[0] - J.cx[0]), J.jo[1] - J.cx[1], J.jo[2] - J.cx[2]); for (const i of [0, 1]) n(o[10 + i], (i ? 1 : -1) * (J.pe[0] - J.jo[0]), J.pe[1] - J.jo[1], J.pe[2] - J.jo[2]);
    this.cor = new THREE.Color(cor); this.mat = new THREE.MeshLambertMaterial({ map: mapa, skinning: true, emissive: this.cor.clone(), emissiveIntensity: .07 });
    const m = this.malha = new THREE.SkinnedMesh(geo, this.mat); m.frustumCulled = false; m.add(raiz); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(o)); this.o = o;
    this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.g.add(m); if (nome) this.g.add(this.nome = etiqueta(nome, cor));
    const fm = new THREE.MeshBasicMaterial({ color: cor }), fx = (w, h, y, z) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .012), fm); f.position.set(0, y, z); tronco.add(f); }; if (pes) { fx(.16, .03, .47, -.236); fx(.1, .022, .44, .204); } else { fx(.2, .045, .27, -.311); fx(.13, .035, .375, .163); } // faixas da cor: mochila e peito
    this.suporte = new THREE.Group(); mi.add(this.suporte); this.arma = -1; this.trocaArma(0);
    const sb = new THREE.Mesh(new THREE.CircleGeometry(.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .45, depthWrite: false })); sb.position.y = .03; sb.userData.manchaBase = 1; this.g.add(this.sombra = sb); projeta(this.g);
    this.ph = 0; this.amp = 0; this.queda = 0; this.coice = 0; this.tLuz = 0; this.solta_ = 0;
  }
  trocaArma(i) { if (i === this.arma) return; this.arma = i; for (const m of this.mArma || []) m.dispose(); this.mArma = []; const ar = modeloArma(i); ar.traverse(q => { if (q.isMesh) { const l = [].concat(q.material).map(m => { const c = m.clone(); c.userData.c = m.color.clone(); this.mArma.push(c); return c; }); q.material = l.length > 1 ? l : l[0]; } }); this.suporte.clear(); this.suporte.add(ar); projeta(ar); this.tLuz = 0; this.suporte.position.set(...PEGA[i].arma); this.maos(0); }
  maos(k) { const p = PEGA[this.arma]; braco(this.J, -1, this.o[4], this.o[6], V(...p.dir)); braco(this.J, 1, this.o[5], this.o[7], V(...p.esq).add(V(k * .05, -k * .2, -k * .26))); } // k = 1: mão esquerda buscando o pente
  atira() { this.coice = 1; }
  luz(mapa_) { const l = mapa_.amostra(this.g.position.x, this.g.position.y + 1.4, this.g.position.z); this.mat.color.copy(l).lerp(new THREE.Color(1, 1, 1).multiplyScalar((l.r + l.g + l.b) / 3), .4).multiplyScalar(1.45); this.mat.color.multiply(new THREE.Color(1, 1, 1).lerp(this.cor, this.pes ? .2 : .22)); for (const m of this.mArma) m.color.copy(m.userData.c).multiply(l).multiplyScalar(1.35); }
  atualiza(dt, e, mapa_) { // e: {x,y,z,yaw,pitch,vivo,ar,rec}
    const g = this.g, dx = e.x - g.position.x, dz = e.z - g.position.z, vel = Math.min(8, Math.hypot(dx, dz) / Math.max(dt, .004)); g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw;
    const frente = dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw) < -.001 ? -1 : 1, alvo = e.vivo ? (vel > 4.6 ? .85 : vel > .4 ? .5 : 0) : 0;
    this.amp += (alvo - this.amp) * Math.min(1, dt * 9); this.ph += dt * frente * (vel > 4.6 ? 10.5 : 7.5); this.coice = Math.max(0, this.coice - dt * 5);
    const o = this.o, a = this.amp, rx = (b, v) => { b.rotation.x = v; };
    for (const [i, f] of [[0, this.ph + Math.PI], [1, this.ph]]) { rx(o[8 + i], e.ar ? (i ? -.7 : .2) : Math.sin(f) * a - (a < .1 ? (i ? .14 : -.1) : 0)); rx(o[10 + i], e.ar ? .9 : Math.max(0, -Math.cos(f)) * a * 1.9 + a * .15 + (a < .1 ? .06 : 0)); rx(o[12 + i], Math.sin(f - 1.1) * a * .6); o[8 + i].rotation.z = (i ? -1 : 1) * .05; }
    rx(o[1], Math.max(0, a - .6) * .5 + .05); rx(o[2], -e.pitch * .5); rx(o[3], -e.pitch - this.coice * .06 - .05); this.suporte.position.z = PEGA[this.arma].arma[2] - this.coice * .035;
    const k = this.solta_ + ((e.rec ? 1 : 0) - this.solta_) * Math.min(1, dt * 8); if (Math.abs(k - this.solta_) > .002) { this.solta_ = k; this.maos(k); this.suporte.rotation.x = k * .25; }
    this.queda = e.vivo ? 0 : Math.min(1, this.queda + dt * 2.6); this.malha.rotation.x = -1.5 * this.queda ** 2; this.malha.position.y = this.queda * .3; if (this.nome) this.nome.visible = e.vivo;
    if (mapa_ && (this.tLuz -= dt) <= 0) { this.tLuz = .15; this.luz(mapa_); }
  }
  solta(cena) { cena.remove(this.g); for (const m of this.mArma) m.dispose(); this.mat.dispose(); if (this.nome) { this.nome.material.map.dispose(); this.nome.material.dispose(); } }
}
