// Carrega modelos e converte para o visual do jogo.
import { V } from './config.js'; import { baixa, teima } from './baixa.js';
import { carregaMonstros } from './monstros.js';
import { carregaRex } from './rex.js'; import { carregaNavio } from './navio.js';
export const R = {};
const M = 'assets/modelos/';
const glb = async n => { const b = (await baixa(M + n + '.glb')).arrayBuffer(); return new Promise((ok, no) => new THREE.GLTFLoader().parse(b, M, ok, () => no(new Error('não abriu ' + n + '.glb')))); };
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
const TEXTURAS = ['trem', 'trem_luz', 'trem2', 'trem2_luz', 'trem3', 'abissal', 'feras', 'peixinhos', 'passagens', 'embarque', 'console', 'cabine', 'cabine_luz', 'manche', 'asfalto', 'metal', 'chao', 'areia', 'tijolo', 'caixote', 'concreto', 'parede', 'teto', 'piso', 'madeira', 'grade', 'arvore', 'ceu_posto', 'ceu_marte', 'bomba', 'buraco', 'fumaca', 'sangue', 'marte_disco', 'saturno', 'ceu_nave', 'painel', 'capsulas', 'moveis', 'kit', 'loja', 'letreiro', 'cobertura', 'oficina', 'terra', 'toras', 'azulejo', 'hospital', 'placas', 'solo_marte', 'penhasco', 'rocha_marte', 'casco', 'solar', 'escotilha', 'conteiner', 'torre', 'caverna', 'costela', 'placaosso', 'carne', 'vertebra', 'osso', 'coluna', 'porta', 'coracao', 'casulo', 'bolsa', 'ceu_ventre', 'mar_areia', 'mar_rocha', 'mar_casco', 'mar_coral', 'peixe', 'alga', 'caustica'], EXT = { trem: 'webp', trem_luz: 'webp', trem2: 'webp', trem2_luz: 'webp', trem3: 'webp', abissal: 'webp', feras: 'webp', peixinhos: 'webp', passagens: 'webp', alga: 'webp', cabine: 'webp', cabine_luz: 'webp', manche: 'webp', costela: 'webp', placaosso: 'webp', carne: 'webp', vertebra: 'webp', osso: 'webp', coluna: 'webp', porta: 'webp', coracao: 'webp', casulo: 'webp', bolsa: 'webp', saturno: 'webp', arvore: 'png', buraco: 'webp', fumaca: 'webp', sangue: 'webp', torre: 'webp', caverna: 'webp' };
const imagem = n => teima('assets/texturas/' + n + '.' + (EXT[n] || 'jpg'));
// carros feitos a partir das fotos: a forma vem no .json e a foto no .webp
const CARROS = ['hatch', 'picape', 'jipe', 'sedan', 'van'];
async function carro(n) {
  try {
    const [d, f] = await Promise.all([baixa('assets/carros/' + n + '.json').then(r => r.json()), foto('assets/carros/' + n + '.webp')]);
    const t = new THREE.Texture(f), g = new THREE.Group(); t.anisotropy = 4; t.needsUpdate = true;
    for (const k of ['casco', 'saia']) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(d[k].p, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(d[k].u, 2)); b.setIndex(d[k].i); const o = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ map: t, side: 2, alphaTest: k === 'saia' ? .5 : 0 })); o.userData.fica = 1; g.add(o); }
    return { g, m: d.m };
  } catch (e) { return null; }
}
const foto = u => teima(u).then(m => { if (!m) throw new Error('não baixou ' + u); return m; });
// corpo do soldado e armas vistas de fora
async function tropa() {
  const p = 'assets/soldado/', j = n => baixa(p + n + '.json').then(r => r.json()); [R.corpo, R.corpoFoto] = await Promise.all([j('corpo'), foto(p + 'corpo.webp')]);
  R.perfil = {}; await Promise.all([['pistola', 0], ['escopeta', 1], ['fuzil', 2], ['smg', 3], ['rifle', 4], ['lanca', 5], ['visceral', 7], ['arpao', 8]].map(async ([n, i]) => { const [d, f] = await Promise.all([j(n), foto(p + n + '.webp')]); d.foto = f; R.perfil[i] = d; }));
}
export async function carrega(prog) {
  let n = 0; const T = TEXTURAS.length + CARROS.length + 6, conta = p => p.then(x => { prog(++n / T); return x; });
  R.tex = {}; const fotos = Promise.all(TEXTURAS.map(k => conta(imagem(k).then(m => { R.tex[k] = m; }))));
  const autos = Promise.all(CARROS.map(c => conta(carro(c)))), bichos = conta(carregaMonstros()), casco = carregaNavio();
  const pes = Promise.all([baixa('assets/soldado/pesado.json').then(r => r.json()), foto('assets/soldado/pesado.webp')]).then(([d, f]) => { R.pesado = d; R.pesadoFoto = f; }).catch(() => {}), rex = conta(carregaRex());
  const [, ufo, dono] = await Promise.all([conta(tropa()), conta(glb('ufo')), conta(glb('dono').catch(() => null))]);
  await fotos; await bichos; await pes; await rex;
  R.ufo = normaliza(lambert(ufo.scene), 7, 'x');
  if (dono) R.dono = normaliza(lambert(dono.scene), 42);
  await casco; R.autos = {}; (await autos).forEach((a, i) => { if (a) R.autos[CARROS[i]] = a; });
  // o cenário antigo (1 MB) só é baixado se faltar alguma foto
  if (Object.keys(R.autos).length < CARROS.length || !R.tex.arvore) { const cen = await baixa(M + 'cenario.json').then(r => r.json()); R.cenario = { carros: cen.carros.map(constroi), arvore: constroi(cen.arvore), perua: constroi(cen.perua) }; }
}
