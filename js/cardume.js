// Cardumes do Abismo: sardinha, peixe-lanterna e peixe-machadinha, com a foto de lado e a de cima. A cauda bate no shader; aqui só se decide para onde cada um vai.
import { V } from './config.js'; import { textura } from './mapas.js'; import { H1 } from './ventre.js';
const PI = Math.PI, S = .82, AW = 1024, AH = 384;
// corpo sem as nadadeiras, medido na foto: [x, alto, baixo, meia largura]. l e d = canto da foto de lado e da de cima [x, y] e onde ela está na folha
const ESPECIES = [
  { tam: .44, x: [34, 446], y: [166, 326], cy: 251, l: [34, 166, 2, 2], d: [34, 470, 2, 190], dy: 546, cima: [470, 624], brilho: 1, luz: 0, corpo: [[37, 251, 254, 1], [48, 241, 266, 9], [62, 232, 273, 14], [86, 224, 283, 20], [109, 218, 288, 23], [140, 212, 294, 26], [200, 208, 297, 28], [260, 212, 291, 24], [322, 223, 278, 17], [360, 232, 267, 11], [386, 236, 262, 4]] },
  { tam: .34, x: [484, 892], y: [158, 336], cy: 252, l: [484, 158, 346, 2], d: [484, 455, 346, 190], dy: 545, cima: [455, 636], brilho: .25, luz: 1, corpo: [[487, 259, 264, 2], [497, 238, 276, 17], [511, 224, 284, 24], [534, 214, 291, 28], [560, 208, 296, 30], [605, 204, 301, 30], [652, 206, 299, 28], [699, 213, 293, 23], [746, 223, 283, 16], [800, 233, 272, 10], [832, 236, 267, 4]] },
  { tam: .27, x: [936, 1308], y: [142, 352], cy: 252, l: [936, 142, 688, 2], d: [936, 494, 688, 190], dy: 545, cima: [494, 600], brilho: .55, luz: 0, corpo: [[938, 251, 256, 2], [948, 235, 272, 13], [961, 221, 287, 20], [982, 206, 309, 27], [1010, 189, 329, 30], [1040, 178, 341, 30], [1080, 172, 347, 28], [1120, 175, 341, 23], [1153, 192, 304, 18], [1190, 210, 280, 12], [1240, 229, 261, 5]] }];
// cardumes: [x, y, z, raio, espécie, quantos]
const GRUPOS = [[-6, 4, 8, 7, 0, 60], [12, 5.5, 4, 9, 2, 40], [14, 7.5, -13, 6, 0, 56], [-16, 5.5, -13, 7, 1, 48]];
function molda(E) {
  const K = E.tam / (E.x[1] - E.x[0]), xc = (E.x[0] + E.x[1]) / 2, P = [], N = [], A = [], B = [], C = [], I = [], uv = ([x0, y0, X, Y], x, y) => [((x - x0) * S + X) / AW, 1 - ((y - y0) * S + Y) / AH];
  const poe = (x, X, Y, n, a, b, c) => { P.push(x * K, (E.cy - Y) * K, (xc - X) * K); N.push(...n); A.push(...a); B.push(...b); C.push(c); }, liga = (b0, n, m) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b0 + i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } };
  E.corpo.forEach(([X, t, b, w]) => { const c = (t + b) / 2, h = (b - t) / 2; for (let j = 0; j <= 8; j++) { const a = j / 8 * 2 * PI - PI / 2, s = Math.sin(a), q = Math.cos(a), x = q * w; poe(x, X, c - s * h, [q, s * .8, 0], uv(E.l, X, c - s * h * .92), uv(E.d, X, E.dy + x * .9), Math.max(0, s - .55) / .45); } }); liga(0, E.corpo.length - 1, 8);
  let b0 = P.length / 3; for (let i = 0; i <= 7; i++) for (const Y of E.y) { const X = E.x[0] + (E.x[1] - E.x[0]) * (.3 + i / 10); poe(0, X, Y, [1, 0, 0], uv(E.l, X, Y), [0, 0], -1); } liga(b0, 7, 1); // cauda e nadadeiras do meio
  b0 = P.length / 3; for (let i = 0; i <= 2; i++) for (const y of E.cima) { const X = E.x[0] + (E.x[1] - E.x[0]) * (.2 + i * .14); poe(y - E.dy, X, E.cy + Math.abs(y - E.dy) * .35 + 12, [0, 1, 0], uv(E.d, X, y), [0, 0], -1); } liga(b0, 2, 1); // nadadeiras do peito
  const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', P, 3); F('normal', N, 3); F('uv', A, 2); F('uvT', B, 2); F('cm', C, 1); g.setIndex(I); return g;
}
function pele(E) {
  const m = new THREE.MeshBasicMaterial({ map: textura('peixinhos'), alphaTest: .45, side: 2 }), P = THREE.MeshBasicMaterial.prototype; m.onBeforeCompile = function (s) {
    P.onBeforeCompile.call(this, s); s.uniforms.uTm = { value: new THREE.Vector3(E.tam, E.brilho, E.luz) };
    s.vertexShader = 'attribute vec2 uvT;attribute float cm,fa;varying vec2 vT;varying float vCm;varying vec3 vNp;uniform vec3 uTm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{vT=uvT;vCm=cm;float k=clamp(.5-position.z/uTm.x,0.,1.),a=fa-k*4.6,q=uTm.x*(.012+.115*k*k);transformed.x+=sin(a)*q;vNp=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normalize(normal+vec3(0.,0.,cos(a)*.5*k*sign(normal.x))));}');
    s.fragmentShader = 'varying vec2 vT;varying float vCm;varying vec3 vNp;uniform vec3 uTm;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 texelColor=texture2D(map,vUv);if(vCm>.01)texelColor=mix(texelColor,vec4(texture2D(map,vT).rgb,1.),smoothstep(0.,.8,vCm));diffuseColor*=texelColor;')
      .replace('float mol=0.,poca=0.;', `{vec3 n=normalize(vNp);if(!gl_FrontFacing&&abs(n.y)<.2)n=-n;float lu=dot(alb,vec3(.33));c*=.40+.28*n.y;c=c/(1.+max(0.,dot(c,vec3(.33))-.10)*2.2);c*=mix(vec3(.62),vec3(1.12),smoothstep(.08,.6,lu));float fi=vCm<-.5?.42:1.;c*=fi;vec3 br=vec3(0.);br+=vec3(.55,.92,.95)*uTm.y*fi*smoothstep(.12,.6,lu)*pow(max(0.,dot(n,normalize(uSol+Vv))),9.)*.55;
for(int i=0;i<4;i++){if(uLi[i]<=0.)continue;float q=cone(i,vW);if(q>.004)br+=vec3(.9,1.,1.)*uTm.y*fi*q*smoothstep(.1,.5,lu)*pow(max(0.,dot(n,normalize(normalize(uLp[i]-vW)+Vv))),26.)*smoothstep(.35,.8,lu)*.34;}
c+=min(br,vec3(.42))*alb*alb*1.1;c=min(c,alb*.5+.015);c+=vec3(.25,.85,1.)*uTm.z*smoothstep(.05,.20,min(alb.g,alb.b)-alb.r)*smoothstep(.2,.4,alb.b)*1.8;}float mol=0.,poca=0.;`);
  }; m.customProgramCacheKey = function () { return P.customProgramCacheKey.call(this) + 'CD'; }; return m;
}
export function cardumes(m) {
  const q = new THREE.Matrix4(), p = V(), e = V(), up = V(0, 1, 0), esc = V(); GRUPOS.forEach(([cx, cy, cz, R, k, n], c) => {
    const g = molda(ESPECIES[k]), fa = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); fa.setUsage(THREE.DynamicDrawUsage); g.setAttribute('fa', fa); const im = new THREE.InstancedMesh(g, pele(ESPECIES[k]), n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; m.cena.add(im);
    const F = Array.from({ length: n }, (_, i) => { const j = i * 4 + c; fa.array[i] = H1(j, 7) * 20; return { a: H1(j, 1) * 6.28, r: .74 + H1(j, 2) * .3, y: (H1(j, 3) - .5) * 1.8, d: V(), v: 8 + H1(j, 5) * 4, s: .8 + H1(j, 6) * .45 }; }), lado = c % 2 ? 1 : -1;
    m.anima.push((dt, t) => {
      const G = m.gente && m.emJogo ? m.gente() : [], bx = cx + Math.sin(t * .1 + c) * 4; F.forEach((f, i) => {
        const w = t * (.22 + c * .03) * lado + f.a * .35 + c * 1.7, r = R * f.r, Y = cy + f.y + Math.sin(t * .5 + f.a * 2) * .4, X = bx + Math.cos(w) * r, Z = cz + Math.sin(w) * r * .7, w2 = w + .05 * lado; p.set(X, Y, Z).add(f.d);
        for (const o of G) { const d = Math.hypot(o.x - p.x, o.y + 1 - p.y, o.z - p.z) + .01; if (d < 3.6) { f.d.x += (p.x - o.x) / d * dt * 26; f.d.z += (p.z - o.z) / d * dt * 26; f.d.y += dt * 5; } } f.d.multiplyScalar(Math.exp(-dt * 1.4)).clampLength(0, 5);
        e.set(bx + Math.cos(w2) * r, Y + Math.cos(t * .5 + f.a * 2) * .04, cz + Math.sin(w2) * r * .7).add(f.d); q.lookAt(e, p, up).setPosition(p).scale(esc.setScalar(f.s)); im.setMatrixAt(i, q); fa.array[i] = (fa.array[i] + dt * (f.v + f.d.length() * 6)) % 6283.185;
      }); im.instanceMatrix.needsUpdate = fa.needsUpdate = true;
    });
  });
}
