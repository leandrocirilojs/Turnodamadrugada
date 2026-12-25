// Carrega modelos e converte para o visual do jogo.
import { V } from './config.js';
export const R = {};
const M = 'assets/modelos/';
async function baixa(u) { const r = await fetch(u); if (!r.ok) throw new Error('não baixou ' + u); return r; }
const glb = n => new Promise((ok, no) => new THREE.GLTFLoader().load(M + n + '.glb', ok, undefined, () => no(new Error('não baixou ' + n + '.glb'))));
const nitida = m => { if (m) { m.magFilter = THREE.NearestFilter; m.minFilter = THREE.NearestFilter; } return m; };

// formato compacto usado pelos cenários do jogo original
function constroi(D) {
  const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, G = new THREE.Group();
  const mats = D.t.map(([u, c]) => { const t = new THREE.TextureLoader().load(u); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return new THREE.MeshLambertMaterial({ map: t, side: 2, alphaTest: c ? .5 : 0 }); });
  for (const [m, v, i] of D.p) {
    const d = new Int16Array(un(v)), g = new THREE.BufferGeometry(), n = d.length / 5, p = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) { for (let q = 0; q < 3; q++) p[k * 3 + q] = d[k * 5 + q] / 64; uv[k * 2] = d[k * 5 + 3] / 512; uv[k * 2 + 1] = d[k * 5 + 4] / 512; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(un(i)), 1)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mats[m]); o.userData.fica = 1; G.add(o);
  }
  return G;
}
function lambert(cena, extra = {}) { cena.traverse(o => { if (o.isMesh) { const m = o.material; o.material = new THREE.MeshLambertMaterial({ map: nitida(m.map), color: m.map ? 0xffffff : m.color, side: 2, skinning: !!o.isSkinnedMesh, ...extra }); o.frustumCulled = false; o.userData.fica = 1; } }); return cena; }
function normaliza(cena, alt, eixo = 'y') { // centra, põe no chão e ajusta o tamanho
  cena.updateMatrixWorld(true); const b = new THREE.Box3(), v = V();
  cena.traverse(o => { if (!o.isMesh) return; if (o.isSkinnedMesh) o.skeleton.update(); const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.boneTransform(i, v); b.expandByPoint(v.applyMatrix4(o.matrixWorld)); } });
  const t = b.getSize(V()), g = new THREE.Group(), w = new THREE.Group(); cena.position.sub(V((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2)); w.add(cena); w.scale.setScalar(alt / t[eixo]); g.add(w); return g;
}
// Fotos usadas como textura (assets/texturas). Se uma faltar, o mapa usa o desenho antigo dela.
const TEXTURAS = ['asfalto', 'metal', 'chao', 'areia', 'tijolo', 'caixote', 'concreto', 'parede', 'teto', 'piso', 'madeira', 'grade', 'arvore', 'ceu_posto'];
const imagem = n => new Promise(ok => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ok(null); m.src = 'assets/texturas/' + n + (n === 'arvore' ? '.png' : '.jpg'); });
export async function carrega(prog) {
  let n = 0; const T = 7, conta = p => p.then(x => { prog(++n / T); return x; });
  R.tex = {}; const fotos = conta(Promise.all(TEXTURAS.map(k => imagem(k).then(m => { R.tex[k] = m; }))));
  const [sol, colt, ufo, trex, dono, cen] = await Promise.all([conta(glb('soldier')), conta(glb('colt')), conta(glb('ufo')), conta(glb('trex').catch(() => null)), conta(glb('dono').catch(() => null)), conta(baixa(M + 'cenario.json').then(r => r.json()))]);
  await fotos; R.soldado = sol.scene;
  const g = lambert(colt.scene); g.rotation.y = -Math.PI / 2; g.scale.setScalar(.27 / new THREE.Box3().setFromObject(g).getSize(V()).z); const w = new THREE.Group(); w.add(g); g.position.sub(new THREE.Box3().setFromObject(g).getCenter(V())); R.colt = w;
  R.ufo = normaliza(lambert(ufo.scene), 7, 'x');
  if (trex) { const c = normaliza(lambert(trex.scene), 9), mix = new THREE.AnimationMixer(trex.scene), a = trex.animations.find(q => /WalkCycle$/.test(q.name)) || trex.animations[0]; if (a) mix.clipAction(a).play(); R.trex = { cena: c, mix }; }
  if (dono) R.dono = normaliza(lambert(dono.scene), 42);
  R.cenario = { carros: cen.carros.map(constroi), arvore: constroi(cen.arvore), perua: constroi(cen.perua) };
}
