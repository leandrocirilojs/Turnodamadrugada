// A nave por fora, feita a partir de uma foto: a forma vem no nave.json (metade, a outra é espelhada) e a foto no nave.webp.
import { V } from './config.js';
import { baixa, teima } from './baixa.js';
import { SOL } from './marte.js';
let G = null; export const COMP = 13.5, SOBE = .34; // comprimento em metros e altura das patas
export const temNavio = () => !!G;
export async function carregaNavio() {
  try {
    const [d, f] = await Promise.all([baixa('assets/nave/nave.json').then(r => r.json()), teima('assets/nave/nave.webp')]); if (!f) return; const un = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), p = un(d.p, Int16Array), u = un(d.u, Uint16Array), n = p.length / 3, tex = new THREE.Texture(f); tex.anisotropy = 8; tex.needsUpdate = true;
    const P = [], U = [], I = []; for (const s of [1, -1]) { const o = P.length / 3; for (let i = 0; i < n; i++) { P.push(p[i * 3] / 3e4 * COMP, p[i * 3 + 1] / 3e4 * COMP + SOBE, p[i * 3 + 2] / 3e4 * COMP * s); U.push(u[i * 2] / 65535, u[i * 2 + 1] / 65535); } for (let i = 0; i < d.nx - 1; i++) for (let j = 0; j < d.na - 1; j++) { const a = o + i * d.na + j, b = a + d.na; s > 0 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal, m = (d.nx >> 1) * d.na + (d.na >> 1); if (N.getZ(m) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
    // a emenda do meio (alto e barriga) usa a mesma normal dos dois lados
    for (let i = 0; i < d.nx; i++) for (const j of [0, d.na - 1]) { const a = i * d.na + j, b = a + n, y = N.getY(a) + N.getY(b), x = N.getX(a) + N.getX(b), l = Math.hypot(x, y) || 1; N.setXYZ(a, x / l, y / l, 0); N.setXYZ(b, x / l, y / l, 0); }
    // caixas de colisão: fatias ao longo do casco
    const fat = []; for (let k = 0; k < 9; k++) { const x0 = (k / 9 - .5) * COMP, x1 = ((k + 1) / 9 - .5) * COMP; let w = 0, h = 0, b = 9; for (let i = 0; i < n; i++) { const x = P[i * 3]; if (x < x0 || x > x1) continue; w = Math.max(w, P[i * 3 + 2]); h = Math.max(h, P[i * 3 + 1]); b = Math.min(b, P[i * 3 + 1]); } fat.push([(x0 + x1) / 2, x1 - x0, w * 1.9, b, h]); }
    G = { g, tex, fat, pecas: pecas() }; g.userData.fica = 1;
  } catch (e) { console.warn('nave', e); }
}
// motores de trás, antenas e patas. Usam os recortes de baixo da foto: turbina e chapa escura
function pecas() {
  const L = [], uv = (g, x0, x1) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, x0 + (x1 - x0) * Math.min(1, Math.max(0, u.getX(i))), .012 + .14 * Math.min(1, Math.max(0, u.getY(i)))); return g; }, E = [.0885, .167], T = [.002, .082], p = (g, r = E) => L.push(uv(g, ...r)), C = COMP, cil = (a, b, h, n = 18, ab = false) => new THREE.CylinderGeometry(a, b, h, n, 1, ab), X = -C * .485, Y = C * .15 + SOBE;
  p(cil(1.02, 1.3, .6, 30).rotateZ(Math.PI / 2).scale(1, .66, 1).translate(X + .05, Y, 0)); for (const [z, y, r] of [[-.68, 0, .5], [.68, 0, .5], [0, .3, .3], [0, -.36, .3]]) { p(cil(r * .82, r, .75, 24, true).rotateZ(Math.PI / 2).translate(X - .5, Y + y, z)); p(new THREE.CircleGeometry(r * .86, 24).rotateY(-Math.PI / 2).translate(X - .62, Y + y, z), T); }
  for (const [x, y, z, h] of [[-1.9, 4.2, .4, .95], [-1.6, 4.25, .5, .5], [-1.45, 4.28, .35, 1.9], [.9, 4.3, .2, 1.1], [4.4, 2.5, -1.5, 1.4], [4.5, 2.4, -1.45, .8]]) p(cil(.012, .022, h, 6).translate(x, y + h / 2 - .25, z));
  for (const x of [-3.7, 2.9]) for (const s of [-1, 1]) { p(cil(.13, .17, 1.3, 12).translate(x, .68, s * 1.35)); p(cil(.36, .46, .13, 18).translate(x, .065, s * 1.35)); p(cil(.07, .07, 1.1, 8).rotateX(s * .8).translate(x + .3, .65, s * 1.05)); }
  return L.map(g => { g.userData.fica = 1; return g; });
}
const monta = mat => { const g = new THREE.Group(); for (const q of [G.g, ...G.pecas]) { const o = new THREE.Mesh(q, mat); o.userData.fica = 1; g.add(o); } return g; };
let brasa = null; const luzMotor = () => { if (!brasa) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), e = q.createRadialGradient(32, 32, 2, 32, 32, 32); e.addColorStop(0, '#fff'); e.addColorStop(.25, '#ffd9a0'); e.addColorStop(.6, '#ff7a2055'); e.addColorStop(1, '#0000'); q.fillStyle = e; q.fillRect(0, 0, 64, 64); brasa = new THREE.CanvasTexture(c); } return brasa; };
// para o voo: luz do sol calculada na hora, motores acesos e jatos de pouso. O bico fica em +x
export function navioVoo(sol, cor, amb, chao) {
  const g = monta(new THREE.ShaderMaterial({ uniforms: { f: { value: G.tex }, l: { value: sol }, c: { value: new THREE.Color(...cor) }, a: { value: new THREE.Color(...amb) }, b: { value: new THREE.Color(...chao) } }, side: 2, vertexShader: 'varying vec3 n,p;varying vec2 u;void main(){u=uv;n=mat3(modelMatrix)*normal;vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: 'uniform sampler2D f;uniform vec3 l,c,a,b;varying vec3 n,p;varying vec2 u;void main(){vec3 N=normalize(n),t=texture2D(f,u).rgb,v=normalize(cameraPosition-p);if(dot(N,v)<0.)N=-N;float k=max(0.,dot(N,l)),s=pow(max(0.,dot(reflect(-l,N),v)),18.);vec3 e=mix(b,a,N.y*.5+.5)+c*k;gl_FragColor=vec4(t*e+c*s*k*.10,1.);}' }));
  const add = (x, y, z, s) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: luzMotor(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; }, X = -COMP * .485 - .75, Y = COMP * .15 + SOBE; g.userData.fogo = [add(X, Y, .68, 2.1), add(X, Y, -.68, 2.1), add(X, Y + .3, 0, 1.2), add(X, Y - .36, 0, 1.2)];
  g.userData.jatos = []; for (const x of [-3.2, 1.9]) for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4).translate(0, -2, 0), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){float x=abs(u.x-.5)*2.,y=1.-u.y,a=smoothstep(.75-y*.5,0.,x)*pow(1.-y,1.6);gl_FragColor=vec4(mix(vec3(1.,.42,.12),vec3(.75,.85,1.),pow(1.-y,3.))*a*k*1.7,1.);}' })); o.position.set(x, 1.05, s * 1.5); g.add(o); g.userData.jatos.push(o); }
  return g;
}
// parada no mapa: a cor já sai com o sol, a sombra e as lâmpadas do lugar
export function navioNoMapa(m, x, z, antes) {
  if (antes) { for (const [c, L, w, b, h] of G.fat) m.mundo.bloco(x + c, z, L, w, Math.max(0, b - .2), h - Math.max(0, b - .2), false); for (const a of [-3.7, 2.9]) for (const s of [-1, 1]) m.mundo.bloco(x + a, z + s * 1.35, .5, .5, 0, 1, false); m.luz(x - 1.5, 1.7, z + 4.2, 0xffb070, .8, 6); m.luz(x - 1.5, 1.7, z - 4.2, 0xffb070, .8, 6); return; }
  const c0 = m.amb, sol = m.luzes[0].c, lamp = m.luzes.filter(l => l.alc < 60 && Math.hypot(l.x - x, l.z - z) < 14), pinta = g => { const h = g.clone(), P = h.attributes.position, N = h.attributes.normal, C = []; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), k = Math.max(0, nx * SOL.x + ny * SOL.y + nz * SOL.z), ao = .42 + .58 * Math.min(1, Math.max(0, (Y - .1) / 1.7) * .8 + Math.max(0, ny) * .5), q = [c0.r * 1.55, c0.g * 1.5, c0.b * 1.46].map((v, j) => v * ao * (.82 + .3 * ny) + [sol.r, sol.g, sol.b][j] * k * .92);
    for (const l of lamp) { const dx = l.x - x - X, dy = l.y - Y, dz = l.z - z - Z, d = Math.hypot(dx, dy, dz); if (d > l.alc) continue; const f = (1 - d / l.alc) ** 1.3 * Math.max(0, (dx * nx + dy * ny + dz * nz) / d) * .8; q[0] += l.c.r * f; q[1] += l.c.g * f; q[2] += l.c.b * f; } C.push(...q); } h.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return h; };
  const g = new THREE.Group(), mt = new THREE.MeshBasicMaterial({ map: G.tex, vertexColors: true, side: 2 }); for (const q of [G.g, ...G.pecas]) g.add(new THREE.Mesh(pinta(q), mt)); g.position.set(x, 0, z); m.cena.add(g);
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), e = q.createRadialGradient(32, 32, 10, 32, 32, 32); e.addColorStop(0, '#000c'); e.addColorStop(1, '#0000'); q.fillStyle = e; q.fillRect(0, 0, 64, 64); const s = new THREE.Mesh(new THREE.PlaneGeometry(COMP * 1.12, 7.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.position.y = .03; g.add(s);
}
