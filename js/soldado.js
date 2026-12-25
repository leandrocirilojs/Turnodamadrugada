// O soldado do jogo original ganhou esqueleto: agora quem anima é a placa de vídeo, e 8 na tela não pesam.
import { V, ARMAS, limita, angulo } from './config.js';
import { R } from './recursos.js';
import { modeloArma } from './armas.js';
let geo, mapa; const X = V(1, 0, 0), Q = () => new THREE.Quaternion();
const mira = {}; for (const s of [-1, 1]) mira[s] = Q().setFromUnitVectors(V(s * .44, -.59, .04).normalize(), V(-s * .2, -.12, .5).normalize());

function prepara() {
  let m; R.soldado.updateMatrixWorld(true); R.soldado.traverse(o => { if (o.isMesh && !m) m = o; });
  geo = m.geometry.clone().applyMatrix4(m.matrixWorld); geo.computeBoundingBox(); const b = geo.boundingBox; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, 0);
  mapa = m.material.map; if (mapa) mapa.magFilter = mapa.minFilter = THREE.NearestFilter;
  const p = geo.attributes.position, si = [], sw = [], v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const s = v.x < 0 ? -1 : 1, k = s < 0 ? 0 : 1, a = V(s * .2, 1.45, -.06), ab = V(s * .64, .86, -.02).sub(a), u = limita(v.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1), dist = v.distanceTo(a.clone().addScaledVector(ab, u));
    let I = [1, 0, 0, 0], W = [1, 0, 0, 0];
    if (v.y > .7 && v.y < 1.5 && (Math.abs(v.x) > .3 || Math.abs(v.x) > .21 && dist < .14)) { const w = Math.min(1, u * 5); I = [4 + k, 1, 0, 0]; W = [w, 1 - w, 0, 0]; }
    else if (v.y > 1.48) { const w = limita((v.y - 1.48) / .08, 0, 1); I = [2, 1, 0, 0]; W = [w, 1 - w, 0, 0]; }
    else if (v.y < .9) { const w = Math.min(1, (.9 - v.y) * 8), j = limita((.6 - v.y) / .18, 0, 1), f = v.y < .16 ? 1 : 0; I = [1, 6 + k, 8 + k, 10 + k]; W = [1 - w, w * (1 - j), w * j * (1 - f), w * j * f]; }
    si.push(...I); sw.push(...W);
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
}
export function etiqueta(txt, cor) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 48; const g = c.getContext('2d'); g.font = '40px VT,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText(txt, 128, 26, 250); g.fillStyle = cor; g.fillText(txt, 128, 26, 250);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(1.5, .28, 1); s.position.y = 2.12; return s;
}
export class Soldado {
  constructor(cor, nome) {
    if (!geo) prepara();
    const o = [], n = (pai, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); if (pai) pai.add(b); o.push(b); return b; };
    const raiz = n(null, 0, 0, 0), tronco = n(raiz, 0, .95, 0); n(tronco, 0, .55, -.03); const mi = n(tronco, 0, .5, -.06);
    for (const s of [-1, 1]) n(mi, s * .2, 0, 0); for (const s of [-1, 1]) n(raiz, s * .1, .92, 0);
    n(o[6], 0, -.42, 0); n(o[7], 0, -.42, 0); n(o[8], 0, -.36, -.04); n(o[9], 0, -.36, -.04);
    this.cor = new THREE.Color(cor); this.mat = new THREE.MeshLambertMaterial({ map: mapa, skinning: true, side: 2, emissive: this.cor.clone(), emissiveIntensity: .2 });
    const m = this.malha = new THREE.SkinnedMesh(geo, this.mat); m.frustumCulled = false; m.add(raiz); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(o)); this.o = o;
    this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.g.add(m); if (nome) this.g.add(this.nome = etiqueta(nome, cor));
    const f = new THREE.Mesh(new THREE.BoxGeometry(.3, .07, .02), new THREE.MeshBasicMaterial({ color: cor })); f.position.set(0, .34, -.33); tronco.add(f); // faixa da cor na mochila
    this.suporte = new THREE.Group(); this.suporte.position.set(0, -.14, .56); mi.add(this.suporte); this.arma = -1; this.trocaArma(0);
    const sb = new THREE.Mesh(new THREE.CircleGeometry(.42, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .45, depthWrite: false })); sb.position.y = .03; this.g.add(this.sombra = sb);
    this.ph = 0; this.amp = 0; this.queda = 0; this.coice = 0; this.tLuz = 0; this.vx = this.vz = 0;
  }
  trocaArma(i) { if (i === this.arma) return; this.arma = i; this.suporte.clear(); this.suporte.add(modeloArma(i)); }
  atira() { this.coice = 1; }
  luz(mapa_) { const l = mapa_.amostra(this.g.position.x, this.g.position.y + 1.4, this.g.position.z); this.mat.color.copy(l).multiplyScalar(2.3).lerp(this.cor, .22); }
  atualiza(dt, e, mapa_) { // e: {x,y,z,yaw,pitch,vivo,ar,rec}
    const g = this.g, dx = e.x - g.position.x, dz = e.z - g.position.z, vel = Math.min(8, Math.hypot(dx, dz) / Math.max(dt, .004)); g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw;
    const frente = dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw) < -.001 ? -1 : 1, alvo = e.vivo ? (vel > 4.6 ? .85 : vel > .4 ? .5 : 0) : 0;
    this.amp += (alvo - this.amp) * Math.min(1, dt * 9); this.ph += dt * frente * (vel > 4.6 ? 10.5 : 7.5); this.coice = Math.max(0, this.coice - dt * 5);
    const o = this.o, a = this.amp, rx = (b, v) => { b.rotation.x = v; };
    for (const [i, f] of [[0, this.ph + Math.PI], [1, this.ph]]) { rx(o[6 + i], e.ar ? (i ? -.7 : .2) : Math.sin(f) * a); rx(o[8 + i], e.ar ? .9 : Math.max(0, -Math.cos(f)) * a * 1.9 + a * .15); rx(o[10 + i], Math.sin(f - 1.1) * a * .6); }
    rx(o[1], Math.max(0, a - .6) * .5); rx(o[2], -e.pitch * .5); rx(o[3], -e.pitch - this.coice * .25 + (e.rec ? .55 : 0)); o[4].quaternion.copy(mira[-1]); o[5].quaternion.copy(mira[1]);
    this.queda = e.vivo ? 0 : Math.min(1, this.queda + dt * 2.6); this.malha.rotation.x = -1.5 * this.queda ** 2; this.malha.position.y = this.queda * .16; if (this.nome) this.nome.visible = e.vivo;
    if (mapa_ && (this.tLuz -= dt) <= 0) { this.tLuz = .15; this.luz(mapa_); }
  }
  solta(cena) { cena.remove(this.g); this.mat.dispose(); if (this.nome) { this.nome.material.map.dispose(); this.nome.material.dispose(); } }
}
