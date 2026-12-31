// A cápsula de comando da nave: pousada em Marte depois do voo, e o fogo que passa pelas janelas de quem viaja na cabine de trás.
import { cx, cil } from './cenario.js';
const PI = Math.PI;
export const FOGUEIRA = 'uniform float t,k;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float r(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}float b(vec2 p){return r(p)*.55+r(p*2.1+3.)*.29+r(p*4.4+7.)*.16;}void main(){vec2 p=vec2(u.x*3.+b(u*4.+t)*.6,u.y*2.6-t*5.);float n=b(p),e=smoothstep(.7-k*.45,1.,n+(1.-u.y)*.4);vec3 c=mix(vec3(.6,.08,.01),vec3(1.,.42,.09),e);c=mix(c,vec3(1.,.86,.6),pow(e*n*1.5,3.));gl_FragColor=vec4(c,clamp(e*k*1.3+k*.25,0.,1.));}';
export function janelas(m, zs) { // devolve uma função que acende o fogo de 0 a 1
  const U = { t: { value: 0 }, k: { value: 0 } }, mt = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FOGUEIRA, transparent: true, depthWrite: false, side: 2 }), L = zs.map(z => { const o = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), mt); o.position.set(0, 2.2, z); o.renderOrder = 5; o.visible = false; m.cena.add(o); return o; });
  return (k, t) => { U.k.value = k; U.t.value = t % 100; for (const o of L) o.visible = k > .01; };
}
export function capsula(m, X, Z, ry) { // bico em -z antes do giro
  const p = (g, o = {}) => m.peca(g, X, 0, Z, ry, { tex: 'casco', cor: 0xc9c4bd, ganho: 1.15, ...o }), E = { cor: 0x5b5652 }, Y = 2.05, V2 = (a, b) => new THREE.Vector2(a, b);
  const giro = (P, n = 28) => { const g = new THREE.LatheGeometry(P.map(q => V2(...q)), n), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 5, u.getY(i) * 3); return g.rotateX(-PI / 2); }; // o eixo fica deitado em z, com o fim da lista no bico
  p(giro([[1.5, -3.4], [1.72, -3.1], [1.78, -1.6], [1.78, .6], [1.66, 1.7], [1.36, 2.7], [.92, 3.45], [.4, 3.85], [0.01, 3.95]]).scale(1, .82, 1).translate(0, Y, 0)); p(new THREE.CircleGeometry(1.5, 28).scale(1, .82, 1).translate(0, Y, 3.4), E);
  for (const z of [-1.7, -.2, 1.2, 2.6]) p(new THREE.TorusGeometry(1.755 - (z < -1.5 ? .11 : 0), .055, 8, 36).scale(1, .82, 1).translate(0, Y, z), E); // costelas
  p(new THREE.SphereGeometry(1.86, 28, 12, 0, PI * 2, PI * .62, PI * .38).scale(1, .9, 1.95).translate(0, Y + .05, .1), { tex: 'metal', cor: 0x2b2522, ganho: .9 }); // escudo queimado
  for (const [a, w] of [[0, .62], [-.62, .5], [.62, .5]]) { const g = new THREE.PlaneGeometry(w * 1.5, .62).rotateX(-.95).rotateY(PI).translate(0, 0, -1.02).rotateY(-a).translate(0, Y + .72, -1.72); p(g, { tex: 'liso', cor: 0x0c1418, ganho: 1.4 }); }
  for (const s of [-1, 1]) {
    p(cil(.46, 2.5, 0, 0, 0, 18, .5).rotateX(PI / 2).translate(s * 2.12, Y + .28, 1.75)); p(cil(.36, .7, 0, 0, 0, 18, .52).rotateX(PI / 2).translate(s * 2.12, Y + .28, 3.3), { tex: 'metal', cor: 0x3a3532 }); p(new THREE.CircleGeometry(.34, 18).translate(s * 2.12, Y + .28, 3.5), { tex: 'liso', cor: 0xff7a30, brilha: 1 }); p(cil(.02, .5, 0, 0, 0, 14, .46).rotateX(-PI / 2).translate(s * 2.12, Y + .28, .25), E); p(cx(.7, .12, 1.5, s * 1.75, Y + .28, 1.7), E);
    for (const z of [-1.9, 2.1]) { const g = cil(.075, 1.75, 0, 0, 0, 10); g.rotateZ(s * .5).translate(s * 1.75, .82, z); p(g, { tex: 'metal', cor: 0x8c8c90 }); p(cil(.05, 1.2, 0, 0, 0, 8).rotateZ(s * 1.05).translate(s * 1.45, .72, z + .02), E); p(cil(.42, .1, s * 2.15, .06, z, 18, .34), { tex: 'metal', cor: 0x55504c }); m.mundo.bloco(X + (Math.abs(Math.sin(ry)) > .5 ? z * Math.sin(ry) : s * 2.15), Z + (Math.abs(Math.sin(ry)) > .5 ? -s * 2.15 * Math.sin(ry) : z), .6, .6, 0, .5); }
  }
  // porta aberta com luz e rampa, do lado -x (que vira +z depois do giro de -90 graus)
  p(cx(.14, 1.75, 1.15, -1.72, Y - .1, .15), { tex: 'metal', cor: 0x24282c }); p(new THREE.PlaneGeometry(.92, 1.5).rotateY(-PI / 2).translate(-1.8, Y - .1, .15), { tex: 'liso', cor: 0xffd9a0, brilha: 1 }); for (const a of [-.55, .55]) p(cx(.2, 1.8, .12, -1.76, Y - .1, .15 + a), E); { const g = cx(2, .08, 1, 0, 0, 0); g.rotateZ(.62).translate(-2.55, .62, .15); p(g, { tex: 'metal', cor: 0x77787c }); }
  p(cil(.012, 1.6, .5, Y + 2.2, 1.2, 6), E); for (const [x, z, c] of [[1.79, -.9, 0xff4030], [-1.79, -.9, 0x50ff80]]) p(new THREE.SphereGeometry(.07, 8, 6).translate(x, Y + .2, z), { tex: 'liso', cor: c, brilha: 1 });
  const deit = Math.abs(Math.sin(ry)) > .5; m.mundo.bloco(X, Z, deit ? 7 : 3.4, deit ? 3.4 : 7, .55, 3.1); m.luz(X + (deit ? 0 : -2.6), 1.9, Z + (deit ? 2.6 : 0), 0xffc890, .9, 6);
}
