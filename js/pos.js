// Acabamento da imagem, como numa câmera: brilho das lâmpadas, contraste, cor de cada mapa, granulado e olhos que se acostumam ao escuro.
import { limita } from './config.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', q = v => ({ value: v }), quadC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), quadS = new THREE.Scene(); quadM.frustumCulled = false; quadS.add(quadM);
const mat = (uni, fs) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, depthTest: false, depthWrite: false });
const claro = mat({ a: q(null), p: q(new THREE.Vector2()) }, 'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);c+=texture2D(a,u+o*p).rgb;}c*=.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.,m),1.);}');
const borra = mat({ a: q(null), d: q(new THREE.Vector2()) }, 'uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316;c+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
const junta = mat({ a: q(null), b1: q(null), b2: q(null), t: q(0), ex: q(1), som: q(new THREE.Vector3()), luz: q(new THREE.Vector3(1, 1, 1)), dor: q(0), ca: q(1), gr: q(1), asp: q(1), sat: q(.86), ag: q(0) }, `uniform sampler2D a,b1,b2;uniform float t,ex,dor,ca,gr,asp,sat,ag;uniform vec3 som,luz;
float ale(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract(p.x*p.y);}
void main(){vec2 d=u-.5;float r2=dot(d,d);vec2 o=d*r2*.0125*(ca+dor*1.6+ag*2.),w=u+vec2(sin(u.y*17.+t*1.25)+sin(u.y*41.-t*1.9)*.4,cos(u.x*13.+t*1.05))*.0017*ag;w=clamp(w,.001,.999);vec3 c=vec3(texture2D(a,w-o).r,texture2D(a,w).g,texture2D(a,w+o).b);
float l0=max(c.r,max(c.g,c.b));c*=mix(ex,.86,smoothstep(.35,1.,l0));vec3 b=texture2D(b1,u).rgb*.2+texture2D(b2,u).rgb*.32;c+=b*(1.-min(c,1.)*.8);
float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat-dor*.55);c+=som*(1.-smoothstep(0.,.45,l));c*=mix(vec3(1.),luz,smoothstep(.15,.8,l));
c=max(c,0.);vec3 k=max(vec3(0.),c-.7);c=min(c,.7)+k/(1.+k*3.33);c=mix(c,c*c*(3.-2.*c),.28);
c*=1.-smoothstep(.12,.62,r2*(1.+dor*.7))*(.22+dor*.4);c+=vec3(.16,0.,0.)*dor*smoothstep(.1,.5,r2);
float g=ale(u*vec2(asp,1.)*(1.+fract(t*7.13))+fract(t*3.7))-.5;c+=g*gr*(.036-.018*smoothstep(.1,.7,l));gl_FragColor=vec4(c,1.);}`);
// cor de cada mapa: [sombras r, g, b], [luzes r, g, b], saturação
const COR = { voo: [[.002, .005, .01], [1.03, 1, .95], .9], posto: [[.004, .008, .022], [1.05, 1, .92], .84], nave: [[0, .012, .018], [.97, 1.02, 1.03], .86], marte: [[.012, .006, .004], [1.02, 1, .96], .8], hospital: [[.004, .012, .006], [1.02, 1.03, .93], .78], floresta: [[0, .008, .02], [1.05, .99, .92], .8], metro: [[.004, .008, .014], [1.02, 1.01, .95], .82], abismo: [[0, .010, .015], [.95, 1.02, 1.03], .95], ventre: [[.001, .004, .004], [1.03, 1, .92], .74] };
let A = null, m1, m1b, m2, m2b, expo = 1, dor = 0, ant = '';
const rt = (w, h, ms) => { const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: ms ? THREE.RGBAFormat : THREE.RGBAFormat }, r = ms ? new THREE.WebGLMultisampleRenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o); if (ms) r.samples = 4; return r; };
const passa = (tela, m, alvo) => { quadM.material = m; tela.setRenderTarget(alvo); tela.render(quadS, quadC); };
// q = { nivel, L, jogo, amostra }
export function desenha(tela, cena, cam, m, t, dt, q_) {
  if (!q_.nivel) { tela.setRenderTarget(null); tela.render(cena, cam); return; }
  const W = tela.domElement.width, H = tela.domElement.height, ms = q_.nivel > 1 && tela.capabilities.isWebGL2, k = [W, H, ms].join(); if (k !== ant) { ant = k; for (const r of [A, m1, m1b, m2, m2b]) if (r) r.dispose(); A = rt(W, H, ms); const a = Math.max(2, W >> 2), b = Math.max(2, H >> 2); m1 = rt(a, b); m1b = rt(a, b); m2 = rt(a >> 1, b >> 1); m2b = rt(a >> 1, b >> 1); }
  tela.setRenderTarget(A); tela.render(cena, cam);
  claro.uniforms.a.value = A.texture; claro.uniforms.p.value.set(1 / W, 1 / H); passa(tela, claro, m1); const bl = (de, por, para) => { borra.uniforms.a.value = de.texture; borra.uniforms.d.value.set(1 / de.width, 0); passa(tela, borra, por); borra.uniforms.a.value = por.texture; borra.uniforms.d.value.set(0, 1 / de.height); passa(tela, borra, para); };
  bl(m1, m1b, m1); borra.uniforms.a.value = m1.texture; borra.uniforms.d.value.set(1 / m1.width, 0); passa(tela, borra, m2); bl(m2, m2b, m2); bl(m2, m2b, m2);
  const L = q_.L, c = m.amostra(cam.position.x, cam.position.y, cam.position.z), lum = (c.r + c.g + c.b) / 3, alvo = m.id === 'marte' ? 1 : m.id === 'ventre' ? 1.04 : m.id === 'abismo' ? 1.08 : limita(1.38 - lum * .46, .92, 1.3); expo += (alvo - expo) * Math.min(1, dt * .9); const v = q_.jogo && L.vivo ? limita(1 - L.hp / L.max / .38, 0, 1) : 0; dor += (v * (.8 + .2 * Math.sin(t * 6.5)) - dor) * Math.min(1, dt * 5);
  const U = junta.uniforms, C = COR[m.id] || COR.posto; U.a.value = A.texture; U.b1.value = m1.texture; U.b2.value = m2.texture; U.t.value = t % 97; U.ex.value = expo; U.som.value.set(...C[0]); U.luz.value.set(...C[1]); U.sat.value = C[2]; U.dor.value = dor; U.ag.value = m.agua && !m.seco ? 1 : 0; U.asp.value = W / H; passa(tela, junta, null);
}
