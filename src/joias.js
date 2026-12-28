// Construção das joias: fio de ouro, pedras, pérolas e correntes.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import T from './tracos.json';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

/* ---------- luz de estúdio ---------- */
export function criarEstudio(renderer) {
  const s = new THREE.Scene();
  const sala = new THREE.Mesh(
    new THREE.SphereGeometry(20, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;void main(){float h=normalize(p).y;
        vec3 c=mix(vec3(.13,.13,.135),vec3(.86,.87,.88),smoothstep(-.6,.7,h));
        gl_FragColor=vec4(c,1.);}`,
    }));
  s.add(sala);
  const painel = (w, h, x, y, z, i, cor = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  painel(7, 11, -11, 5, 7, 7);            // luz principal
  painel(3, 13, 12, 3, 5, 5, '#eef4ff');  // recorte frio
  painel(12, 3, 0, 14, 2, 6);             // topo
  painel(2, 9, 4, 1, 14, 3);              // reflexo de frente
  painel(6, 9, 13, -2, -8, .03, '#202225'); // bandeiras escuras: dão contorno ao ouro
  painel(5, 12, -5, -3, 14, .05, '#26282b');
  painel(6, 8, -14, -5, -4, .04, '#202225');
  for (let i = 0; i < 22; i++) {          // pontos de luz para as pedras
    const a = i * 2.399, y = 1 - (i / 21) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y));
    painel(.9, .9, Math.cos(a) * r * 16, y * 16, Math.sin(a) * r * 16, 14);
  }
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  new THREE.CubeCamera(.1, 60, rt).update(renderer, s);
  renderer.toneMapping = tm;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromCubemap(rt.texture).texture;
  return { env, cubo: rt.texture };
}

/* ---------- materiais ---------- */
export const METAIS = { prata: '#e9e9e8', ouro: '#e2b676', rose: '#e0a78f' };
export const M = {};
export const giro = { value: 0 };

function gema(cubo, cor, disp = .035, degraus = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { cubo: { value: cubo }, cor: { value: new THREE.Color(cor) }, disp: { value: disp }, degraus: { value: degraus }, giro },
    vertexShader: `varying vec3 lp;varying vec3 lc;varying mat3 mw;
      void main(){mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=m*instanceMatrix;
      #endif
      lp=position;lc=(inverse(m)*vec4(cameraPosition,1.)).xyz;
      mw=mat3(normalize(m[0].xyz),normalize(m[1].xyz),normalize(m[2].xyz));
      gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);}`,
    fragmentShader: `uniform samplerCube cubo;uniform vec3 cor;uniform float disp,degraus;uniform float giro;
      varying vec3 lp;varying vec3 lc;varying mat3 mw;
      vec3 luz(vec3 d){d=mw*d;float c=cos(giro),s=sin(giro);d=vec3(c*d.x+s*d.z,d.y,-s*d.x+c*d.z);
        return min(textureLod(cubo,vec3(-d.x,d.yz),0.).rgb,vec3(9.));}
      vec3 fundo(vec3 d,float k){if(degraus>.5){vec2 q=abs(d.xz)*vec2(1.45,1.);float m=max(q.x,q.y);float inc=.35+.5*fract(floor(m*7.)*.37+k);vec2 e=q.x>q.y?vec2(sign(d.x),0.):vec2(0.,sign(d.z));return normalize(vec3(e.x*inc,.8,e.y*inc));}float q=length(d.xz),z=step(.3,q)+step(.62,q);float a=atan(d.z,d.x)+k+z*.196;float f=(floor(a/.3927)+.5)*.3927-k-z*.196;float s=.7+(z-1.)*.13;return normalize(vec3(cos(f)*s,.73,sin(f)*s));}
      vec3 dentro(vec3 v,vec3 n,float ior){vec3 t=refract(v,n,1./ior);
        vec3 p=lp+t*.5;t=reflect(t,fundo(p,0.));t=reflect(t,fundo(-p,.196));
        t.y=abs(t.y);return luz(t);}
      void main(){
        vec3 v=normalize(lp-lc);vec3 n=normalize(cross(dFdx(lp),dFdy(lp)));if(dot(n,v)>0.)n=-n;
        float f=.06+.94*pow(1.-max(dot(-v,n),0.),5.);
        vec3 r=vec3(dentro(v,n,2.38-disp).r,dentro(v,n,2.38).g,dentro(v,n,2.38+disp).b);
        r=pow(r,vec3(1.25))*1.12+.13;
        gl_FragColor=vec4(mix(r*cor,luz(reflect(v,n)),f),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function criarMateriais({ env, cubo }) {
  const ouro = { metalness: 1, roughness: .17, envMap: env, envMapIntensity: 1.05 };
  M.ouro = new THREE.MeshStandardMaterial({ color: METAIS.prata, ...ouro });
  M.corrente = M.ouro;
  M.perola = new THREE.MeshPhysicalMaterial({
    color: '#fff1e6', emissive: '#ffe9dc', emissiveIntensity: .2, roughness: .32, metalness: .04, envMap: env, envMapIntensity: .95,
    clearcoat: 1, clearcoatRoughness: .12, iridescence: .55, iridescenceIOR: 1.55, iridescenceThicknessMaximum: 380,
    sheen: .5, sheenColor: new THREE.Color('#ffd9d2'), sheenRoughness: .4,
  });
  M.diamante = gema(cubo, '#ffffff', .05);
  M.degraus = gema(cubo, '#ffffff', .03, 1);
  M.agua = gema(cubo, '#a9d8ea', .02);
  M.champanhe = gema(cubo, '#ffd9ae', .03);
}

/* ---------- fio de espessura variável ---------- */
export function fio(pts, raio, { fechado = false, lados = 14, passo = .035, material = M.ouro, max = 700 } = {}) {
  const curva = new THREE.CatmullRomCurve3(pts, fechado, 'centripetal');
  const n = Math.min(max, Math.max(12, Math.round(curva.getLength() / passo)));
  const P = curva.getSpacedPoints(n);
  const fr = curva.computeFrenetFrames(n, fechado);
  const pos = [], nor = [], idx = [];
  const rf = typeof raio === 'function' ? raio : () => raio;
  const anel = (c, N, B, r, eixo) => {
    for (let j = 0; j < lados; j++) {
      const a = j / lados * TAU, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      pos.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r);
      if (eixo) d.addScaledVector(eixo[0], eixo[1]).normalize();
      nor.push(d.x, d.y, d.z);
    }
  };
  const tampa = (i, s) => { // ponta arredondada
    const r = rf(i / n);
    const es = s < 0 ? [1, .8, .5, 0] : [0, .5, .8, 1];
    es.forEach((e) => {
      const c = P[i].clone().addScaledVector(fr.tangents[i], s * e * r);
      anel(c, fr.normals[i], fr.binormals[i], Math.max(1e-4, r * Math.sqrt(1 - e * e)), [fr.tangents[i], s * e * 3]);
    });
  };
  if (!fechado) tampa(0, -1);
  for (let i = 0; i <= n; i++) anel(P[i], fr.normals[i], fr.binormals[i], rf(i / n));
  if (!fechado) tampa(n, 1);
  const an = pos.length / 3 / lados;
  for (let i = 0; i < an - 1; i++) for (let j = 0; j < lados; j++) {
    const a = i * lados + j, b = i * lados + (j + 1) % lados, c = a + lados, d = b + lados;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material);
  m.userData = { curva, total: idx.length };
  return m;
}

/* traço do logo -> pontos 3D */
const amostra = (v, u) => { const x = u * (v.length - 1), i = Math.min(v.length - 2, Math.floor(x)); return v[i] + (v[i + 1] - v[i]) * (x - i); };
export function traco(nome, { cx = 0, cy = 0, e = .01, g = 1, min = 1.5, z } = {}) {
  const t = T[nome];
  const pts = t.map((p, i) => V((p[0] - cx) * e, (cy - p[1]) * e, z ? z(i / (t.length - 1)) : 0));
  const rs = t.map((p) => Math.max(min, p[2] * g) * e);
  return { pts, raio: (u) => amostra(rs, u) };
}

/* ---------- pedras ---------- */
const canto = (a, c) => { const x = ((a / TAU) % 1 + 1) % 1 * c.length, i = Math.floor(x), u = x - i, p = c[i % c.length], q = c[(i + 1) % c.length]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; };
const formas = {
  redonda: (a) => [Math.cos(a), Math.sin(a)],
  gota: (a) => { const t = a - Math.PI / 2; return [-Math.sin(t) * Math.pow(Math.abs(Math.sin(t / 2)), .85) * 1.28, Math.cos(t) * 1.36]; }, // ponta em a = 90 graus
  oval: (a) => [Math.cos(a) * .84, Math.sin(a) * 1.16],
  navete: (a) => { const s = Math.sin(a), c = Math.cos(a); return [Math.sign(c) * Math.pow(Math.abs(c), 1.55) * .62, s * 1.38]; },
  princesa: (a) => canto(a, [[.9, 0], [.9, .9], [0, .9], [-.9, .9], [-.9, 0], [-.9, -.9], [0, -.9], [.9, -.9]]),
  esmeralda: (a) => canto(a, [[.8, -.86], [.8, .86], [.52, 1.15], [-.52, 1.15], [-.8, .86], [-.8, -.86], [-.52, -1.15], [.52, -1.15]]),
  coracao: (a) => { const t = a - Math.PI / 2, s = Math.sin(t); return [-1.12 * s * s * s, -(13 * Math.cos(t + Math.PI) - 5 * Math.cos(2 * t) + 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 14.5 * -1 * -1]; },
};
export const FORMAS = Object.keys(formas);
const cacheGema = {};
function geoGema(forma) {
  if (cacheGema[forma]) return cacheGema[forma];
  const f = formas[forma], pts = [];
  const roda = (n, r, y, o = 0) => { for (let i = 0; i < n; i++) { const a = (i + o) / n * TAU; const k = f(a); pts.push(V(k[0] * r, y, k[1] * r)); } };
  if (forma === 'coracao' || forma === 'esmeralda' || forma === 'princesa') { // em camadas: aceita contorno concavo
    const n = forma === 'coracao' ? 40 : 48, P = [], I = [];
    const cam = forma === 'esmeralda' ? [[.62, .3], [.8, .22], [1, .04], [1, -.04], [.74, -.32], [.46, -.56], [.16, -.72]] : [[.58, .32], [.82, .2], [1, .03], [1, -.03], [.5, -.46], [.02, -.82]];
    cam.forEach(([r, y]) => { for (let i = 0; i < n; i++) { const k = f(i / n * TAU); P.push(k[0] * r, y, k[1] * r); } });
    const c0 = P.length / 3; P.push(0, cam[0][1], 0, 0, cam.at(-1)[1], 0);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(c0, j, i, c0 + 1, (cam.length - 1) * n + i, (cam.length - 1) * n + j);
      for (let l = 0; l < cam.length - 1; l++) { const a = l * n + i, b = l * n + j; I.push(a, b, a + n, b, b + n, a + n); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return (cacheGema[forma] = g);
  }
  const n = forma === 'redonda' ? 16 : 32;
  roda(8, .56, .33); roda(8, .82, .2, .5); roda(n, 1, .02); roda(n, 1, -.03); roda(8, .5, -.46, .5); pts.push(V(0, -.84, 0));
  return (cacheGema[forma] = new ConvexGeometry(pts));
}
export function pedra(forma, tam, mat = M.diamante) {
  if (forma === 'esmeralda' && mat === M.diamante) mat = M.degraus;
  const m = new THREE.Mesh(geoGema(forma), mat);
  m.scale.setScalar(tam); m.rotation.x = Math.PI / 2; // mesa virada para a frente
  const g = new THREE.Group(); g.add(m); return g;
}
/* pedra com virola de ouro. No giro de 90 graus, a ponta da gota aponta para baixo (-y) */
export function cravada(forma, tam, mat = M.diamante, esp = .09) {
  const g = pedra(forma, tam, mat), f = formas[forma], p = [];
  for (let i = 0; i < 64; i++) { const k = f(i / 64 * TAU); p.push(V(k[0] * tam * 1.05, -k[1] * tam * 1.05, 0)); }
  g.add(fio(p, tam * esp, { fechado: true, lados: 10, passo: tam * .07 }));
  return g;
}
export function perola(r) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), M.perola); return m; }

/* fileira de brilhantes sobre uma curva */
export function pave(pts, tams, mat = M.diamante) {
  const g = new THREE.Group();
  const im = new THREE.InstancedMesh(geoGema('redonda'), mat, pts.length);
  const aro = new THREE.InstancedMesh(new THREE.TorusGeometry(1.03, .13, 8, 24), M.ouro, pts.length);
  const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), q0 = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  pts.forEach((p, i) => {
    const s = Array.isArray(tams) ? tams[i] : tams;
    im.setMatrixAt(i, m.compose(p, q, V(s, s, s))); aro.setMatrixAt(i, m.compose(p, q0, V(s, s, s)));
  });
  g.add(im, aro); return g;
}

/* corrente de elos */
export function corrente(pts, elo = .05, mat = M.corrente) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const n = Math.max(2, Math.round(c.getLength() / (elo * 1.42)));
  const im = new THREE.InstancedMesh(new THREE.TorusGeometry(elo * .5, elo * .13, 8, 16), mat, n + 1);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), x = V(1, 0, 0);
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n);
    q.setFromUnitVectors(x, t); qr.setFromAxisAngle(x, i % 2 ? Math.PI * .28 : -Math.PI * .28);
    im.setMatrixAt(i, m.compose(p, q.multiply(qr), V(1.65, 1, 1)));
  }
  im.frustumCulled = false;
  return im;
}

/* folha/pluma: contorno em amêndoa com nervura, base na origem, ponta em +y */
export function pluma(h, w, curva = .2, r = .022, { nervura = true } = {}) {
  const g = new THREE.Group(), lado = (s) => {
    const p = []; for (let i = 0; i <= 14; i++) { const u = i / 14; p.push(V(s * w * Math.sin(Math.PI * Math.pow(u, .8)) * (1 - u * .25) + curva * h * u * u, h * u, .05 * h * Math.sin(Math.PI * u))); } return p;
  };
  const rr = (u) => r * (.55 + .75 * Math.sin(Math.PI * Math.min(1, u * 1.05)));
  g.add(fio(lado(1), rr, { passo: h / 40, lados: 10 }), fio(lado(-1), rr, { passo: h / 40, lados: 10 }));
  if (nervura) { const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8 * .72; p.push(V(curva * h * u * u, h * u, .05 * h * Math.sin(Math.PI * u))); } g.add(fio(p, (u) => r * (.8 - .6 * u), { passo: h / 30, lados: 8 })); }
  return g;
}

/* ================= as peças ================= */

/* o logo inteiro em ouro, com a base na linha d'água (y = 0) */
export function logoOuro() {
  const g = new THREE.Group(), o = { cx: 836, cy: 624.5, g: 1.05, min: 1.35 };
  const ordem = [['asa1', 0, .5], ['asa1b', .1, .3], ['asa2', .2, .4], ['asa2b', .3, .35], ['cauda', .35, .55], ['corpo', .45, 1],
    ['w1', 1.1, .7], ['w2', 1.6, .45], ['w3', 1.9, .6], ['a1', 2.3, .35], ['a2', 2.5, .35], ['n1', 2.75, .2], ['n2', 2.85, .5]];
  const z = { asa1: (u) => -.35 * Math.sin(u * 3) , asa1b: (u) => .02 - .3 * u, asa2: (u) => .3 * Math.sin(u * 3), asa2b: (u) => .3 * u, cauda: (u) => .3 * Math.sin(u * 3), w1: (u) => .28 * Math.sin(Math.min(1, u * 2.2) * Math.PI) };
  g.userData.fios = ordem.map(([n, t0, d]) => {
    const t = traco(n, { ...o, z: z[n] }), m = fio(t.pts, t.raio, { passo: .03 });
    g.add(m); return { m, t0, d };
  });
  // brilhantes que diminuem ao longo da asa
  const c = g.userData.fios[2].m.userData.curva, pts = [], tam = [];
  for (let i = 0; i < 15; i++) { const u = .3 + i * .043; const p = c.getPointAt(u); p.z += .055; pts.push(p); tam.push(.034 + .022 * Math.sin(i / 14 * Math.PI)); }
  const pv = pave(pts, tam); g.add(pv);
  g.userData.pedras = [pv];
  return g;
}

function colarColo() {
  const g = new THREE.Group();
  const t = traco('corpo', { cx: 700, cy: 420, e: .0105, g: 1.35, min: 2 });
  g.add(fio(t.pts, t.raio));
  const pr = perola(.6); pr.position.set(-.11, -.53, 0); g.add(pr);
  const c = new THREE.CatmullRomCurve3(t.pts), p = [], s = [];
  for (let i = 0; i < 11; i++) { const q = c.getPointAt(.34 + i * .03); q.z += .07; p.push(q); s.push(.05 - i * .0022); }
  g.add(pave(p, s));
  const topo = V(.64, 1.6);
  const arg = new THREE.Mesh(new THREE.TorusGeometry(.12, .026, 12, 32), M.ouro); arg.position.set(.64, 1.67, 0); arg.rotation.y = 1.1; g.add(arg);
  g.add(corrente([V(.64, 1.76), V(.0, 2.35), V(-1.1, 3.6), V(-2.6, 6)], .1), corrente([V(.64, 1.76), V(1.28, 2.35), V(2.38, 3.6), V(3.88, 6)], .1));
  g.position.x = -.5;
  const f = new THREE.Group(); f.add(g); return f;
}

function brincosAsa() {
  const g = new THREE.Group();
  const um = () => {
    const a = new THREE.Group(), o = { cx: 609, cy: 467, e: .0102, g: 1.25, min: 1.9 };
    const nomes = ['asa1', 'asa1b', 'asa2', 'asa2b'];
    const inner = new THREE.Group();
    nomes.forEach((n, i) => { const t = traco(n, { ...o, z: (u) => (i < 2 ? -.12 : .12) * Math.sin(u * 3) }); const m = fio(t.pts, t.raio); inner.add(m);
      if (n === 'asa1' || n === 'asa2') { const p = [], s = []; for (let k = 0; k < 12; k++) { const q = m.userData.curva.getPointAt(.42 + k * .042); q.z += .06; p.push(q); s.push(.034 + k * .0016); } inner.add(pave(p, s)); } });
    inner.rotation.z = 2.18; a.add(inner);
    const d = cravada('redonda', .2); d.position.set(0, .2, .06); a.add(d);
    const pr = perola(.17); pr.position.set(-.02, -.24, .1); a.add(pr);
    return a;
  };
  const e = um(), d = um(); e.position.set(-1.35, 1.6, 0); d.position.set(1.35, 1.6, 0); d.scale.x = -1;
  // espelhar inverte as faces: refaz a ordem dos triângulos
  g.add(e, d); return g;
}

function anelNado() {
  const g = new THREE.Group(), p = [];
  for (let i = 0; i <= 24; i++) { const a = (62 - i / 24 * 294) * Math.PI / 180; p.push(V(Math.cos(a), Math.sin(a), -.1 + .24 * i / 24)); }
  // o aro sobe e vira pescoço
  p.push(V(-.44, .95, .17), V(-.32, 1.14, .2), V(-.29, 1.38, .22), V(-.37, 1.64, .22), V(-.43, 1.9, .2), V(-.33, 2.15, .19), V(-.1, 2.24, .19), V(.11, 2.1, .18), V(.17, 1.9, .18), V(.32, 1.73, .18));
  g.add(fio(p, (u) => .046 + .024 * Math.sin(u * Math.PI) - .03 * Math.max(0, (u - .8) / .2), { passo: .025 }));
  [[1.05, .2, -1.0, .15], [.85, .17, -1.35, .0], [.62, .14, -1.72, -.14]].forEach(([h, w, r, z]) => {
    const f = pluma(h, w, .26, .024); f.position.set(.42, .92, -.05 + z * .5); f.rotation.z = r + .62; f.rotation.y = z; g.add(f);
  });
  const d = cravada('gota', .27); d.rotation.z = 2.75; d.position.set(.09, 1.17, .16); g.add(d);
  const b = [], s = []; for (let i = 0; i < 13; i++) { const a = (196 + i * 7.5) * Math.PI / 180; b.push(V(Math.cos(a) * 1.0, Math.sin(a) * 1.0, .16)); s.push(.036); }
  g.add(pave(b, s));
  g.position.y = -.65; const f = new THREE.Group(); f.add(g); f.userData = { yaw: -.5, pitch: .16 }; return f;
}

function braceleteRevoada() {
  const g = new THREE.Group(), R = 1.55, p = [];
  for (let i = 0; i <= 60; i++) { const a = (-90 + 12 + i / 60 * 336) * Math.PI / 180; p.push(V(Math.cos(a) * R, 0, -Math.sin(a) * R * .86)); }
  g.add(fio(p, .036));
  const N = 9;
  [-1, 1].forEach((s) => { for (let i = 0; i < N; i++) {
    const a = (90 - s * (9 + i * 13.5)) * Math.PI / 180, x = Math.cos(a) * R, z = Math.sin(a) * R * .86;
    const k = 1 - i * .055, h = new THREE.Group();
    const f = pluma(.62 * k, .15 * k, .24, .02); f.rotation.z = -s * .95; if (s < 0) f.scale.x = 1;
    const f2 = pluma(.5 * k, .12 * k, -.24, .018, { nervura: false }); f2.rotation.z = -s * 2.1;
    const d = cravada('redonda', .085 * k); d.position.z = .06;
    h.add(f, f2, d); h.position.set(x, 0, z); h.rotation.y = Math.PI / 2 - a; g.add(h);
  } });
  const c = cravada('gota', .2, M.champanhe); c.position.set(0, .06, R * .86 + .08); g.add(c);
  const f = new THREE.Group(); f.add(g); f.userData = { yaw: -.25, pitch: .42 }; return f;
}

function brincosOrvalho() {
  const g = new THREE.Group();
  const um = (s) => {
    const a = new THREE.Group();
    a.add(fio([V(0, 0), V(.0, .22, -.05), V(.0, .38, -.22), V(0, .3, -.42), V(0, -.1, -.5)], .02));
    const arco = fio([V(-.42, -.2), V(-.3, .02), V(0, .1), V(.3, .02), V(.42, -.2)], (u) => .018 + .026 * Math.sin(u * Math.PI)); a.add(arco);
    const d = cravada('redonda', .13); d.position.set(0, .1, .05); a.add(d);
    [[-.42, -.2, 1.0, .13], [-.15, .07, 2.1, .17], [.15, .07, 1.45, .14], [.42, -.2, 2.35, .2]].forEach(([x, y, L, t], i) => {
      const X = x * s, Y = y;
      const c = corrente([V(X, Y), V(X, Y - L * .5), V(X, Y - L)], .06, M.ouro); a.add(c);
      const q = cravada('gota', t, i % 2 ? M.agua : M.diamante); q.rotation.z = Math.PI; q.position.set(X, Y - L - t * 1.44, 0); a.add(q);
      const b = perola(.055 + .012 * i); b.position.set(X, Y - L * .55, 0); a.add(b);
    });
    return a;
  };
  const e = um(1), d = um(-1); e.position.set(-.85, 1.3, 0); d.position.set(.85, 1.3, 0); g.add(e, d); return g;
}

function tiaraOdette() {
  const g = new THREE.Group(), R = 2.9;
  const arc = (a, y = 0, k = 1) => V(Math.sin(a) * R * k, y - .42 * (1 - Math.cos(a * 1.2)), Math.cos(a) * R * k - R);
  const faixa = (y, r, m = 1.32) => { const p = []; for (let i = 0; i <= 50; i++) p.push(arc(-m + i / 50 * 2 * m, y)); return fio(p, r); };
  g.add(faixa(0, .036), faixa(.2, .024));
  const p = [], s = []; const por = (a, o) => { o.position.copy(arc(a, .2)); o.rotation.y = a; g.add(o); };
  for (let i = 0; i < 33; i++) { const a = -1.24 + i / 32 * 2.48; const q = pave([V(0, -.1, .02)], .068); por(a, q); }
  // plumas que crescem até o centro
  [-1, 1].forEach((l) => { for (let i = 0; i < 7; i++) {
    const a = l * (.54 + i * .113), h = 1.3 - i * .13, h1 = new THREE.Group();
    const f = pluma(h, .13 + .012 * (7 - i), .2, .023); if (l > 0) f.rotation.z = -.16; else { f.children.forEach((m) => { m.geometry.scale(-1, 1, 1); inverte(m.geometry); }); f.rotation.z = .16; }
    const n = perola(.075 - i * .005); n.position.set(l * (.2 * h + .16 * h), h * 1.02, 0);
    h1.add(f, n); por(a, h1);
  } });
  // dois cisnes formam um coração
  [-1, 1].forEach((l) => {
    const t = traco('corpo', { cx: 832, cy: 540, e: .0056, g: 1.35, min: 2.2 });
    const m = fio(t.pts.map((v) => V(l < 0 ? v.x : -v.x, v.y, v.z)), t.raio); m.position.set(0, .28, .06); g.add(m);
  });
  const d = cravada('gota', .2); d.position.set(0, .9, .06); d.rotation.z = Math.PI; g.add(d);
  const top = perola(.09); top.position.set(0, 1.27, .06); g.add(top);
  g.position.y = -.35; const f = new THREE.Group(); f.add(g); f.userData = { yaw: 0, pitch: .12 }; return f;
}
function inverte(g) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } g.computeVertexNormals(); }


/* ---------- fileiras orientadas: p posição, n face da pedra, t eixo comprido, s tamanho ---------- */
const cacheVirola = {};
function virola(forma) {
  if (cacheVirola[forma]) return cacheVirola[forma];
  const p = []; for (let i = 0; i < 48; i++) { const k = formas[forma](i / 48 * TAU); p.push(V(k[0] * 1.04, 0, k[1] * 1.04)); }
  return (cacheVirola[forma] = fio(p, .1, { fechado: true, lados: 8, passo: .12 }).geometry);
}
export function fileira(itens, forma = 'redonda', mat = M.diamante) {
  if (forma === 'esmeralda' && mat === M.diamante) mat = M.degraus;
  const g = new THREE.Group(), a = new THREE.InstancedMesh(geoGema(forma), mat, itens.length), b = new THREE.InstancedMesh(virola(forma), M.ouro, itens.length);
  const m = new THREE.Matrix4(), x = new THREE.Vector3(), z = new THREE.Vector3();
  itens.forEach(({ p, n, t, s }, i) => {
    x.crossVectors(n, t).normalize(); z.crossVectors(x, n).normalize();
    m.makeBasis(x.clone().multiplyScalar(s), n.clone().normalize().multiplyScalar(s), z.clone().multiplyScalar(s)).setPosition(p);
    a.setMatrixAt(i, m); b.setMatrixAt(i, m);
  });
  a.frustumCulled = b.frustumCulled = false; g.add(a, b); return g;
}
const pol = (a, R = 1, z = 0) => V(Math.sin(a) * R, Math.cos(a) * R, z); // a = 0 no topo
const aro = (r = .045, R = 1) => { const p = []; for (let i = 0; i < 40; i++) p.push(pol(i / 40 * TAU, R)); return fio(p, r, { fechado: true, passo: .03 }); };
const pose = (o, d) => { const f = new THREE.Group(); f.add(o); f.userData = d; return f; };
const DE_PE = { yaw: -.55, pitch: .72 };

function anelPedra(forma, tam, { mat = M.diamante, lados = 0, forma2 = 'redonda' } = {}) {
  const g = new THREE.Group(); g.add(aro(.047));
  const y = 1.05 + tam * .62;
  const c = cravada(forma, tam, mat, .07); c.rotation.x = -Math.PI / 2; c.position.y = y; g.add(c);
  for (let i = 0; i < 4; i++) { // cesto da pedra
    const a = Math.PI / 4 + i * Math.PI / 2, k = forma === 'esmeralda' ? [[.72, 1], [-.72, 1], [-.72, -1], [.72, -1]][i] : formas[forma](a);
    g.add(fio([V(k[0] * tam * .18, 1.0, -k[1] * tam * .14), V(k[0] * tam * .7, 1.03 + tam * .2, -k[1] * tam * .7), V(k[0] * tam * 1.06, y + tam * .12, -k[1] * tam * 1.06)], .026, { lados: 8 }));
  }
  if (lados) { const it = []; for (const s of [-1, 1]) for (let i = 0; i < lados; i++) { const a = s * (tam * .95 + .1 + i * .125); it.push({ p: pol(a, 1.055), n: pol(a), t: V(0, 0, 1), s: .056 }); } g.add(fileira(it, forma2)); }
  g.position.y = -.2; return pose(g, DE_PE);
}
function anelMeia() {
  const g = new THREE.Group(); g.add(aro(.05)); const it = [];
  for (let i = -7; i <= 7; i++) { const a = i * .2; it.push({ p: pol(a, 1.07), n: pol(a), t: V(0, 0, 1), s: .1 }); }
  g.add(fileira(it)); return pose(g, DE_PE);
}
function anelNavetes() {
  const g = new THREE.Group(); g.add(aro(.036)); const it = [];
  for (let i = -5; i <= 5; i++) { const a = i * .185, tg = V(Math.cos(a), -Math.sin(a), 0), l = i % 2 ? 1 : -1; it.push({ p: pol(a, 1.07, l * .09), n: pol(a), t: tg.multiplyScalar(.62).add(V(0, 0, l * .8)), s: .125 * (1 - Math.abs(i) * .035) }); }
  g.add(fileira(it, 'navete')); return pose(g, DE_PE);
}
const queda = (x, y) => { const g = new THREE.Group(); [-1, 1].forEach((s) => g.add(corrente([V(x, y), V(x + s * .5, y + .75), V(x + s * 1.35, y + 2.1), V(x + s * 2.8, y + 5)], .085))); return g; };
function colarGota() {
  const g = new THREE.Group(), d = cravada('gota', .5, M.diamante, .07); d.rotation.z = Math.PI; d.position.y = -.75; g.add(d);
  const b = cravada('redonda', .15); b.position.y = .14; g.add(b, queda(0, .3)); return pose(g, {});
}
function colarCoracao() {
  const g = new THREE.Group();
  [-1, 1].forEach((l) => { const t = traco('corpo', { cx: 832, cy: 430, e: .0082, g: 1.3, min: 2 }); g.add(fio(t.pts.map((v) => V(l < 0 ? v.x : -v.x, v.y, v.z)), t.raio)); });
  const d = cravada('coracao', .3); d.position.set(0, -.2, 0); g.add(d, corrente([V(0, .56), V(0, .3), V(0, .04)], .07));
  const a = corrente([V(-.62, 1.33), V(-1.0, 2.1), V(-1.7, 3.4), V(-3, 6)], .085), b = corrente([V(.62, 1.33), V(1.0, 2.1), V(1.7, 3.4), V(3, 6)], .085); g.add(a, b);
  return pose(g, {});
}
function colarRiviera() {
  const it = [], c = new THREE.CatmullRomCurve3([V(-2.6, 5), V(-2.05, 2), V(-1.45, .2), V(-.7, -.95), V(0, -1.3), V(.7, -.95), V(1.45, .2), V(2.05, 2), V(2.6, 5)]);
  const L = c.getLength(); let d = L / 2; const poe = (d, s) => { const u = d / L; it.push({ p: c.getPointAt(u), n: V(0, 0, 1), t: c.getTangentAt(u), s }); };
  poe(d, .24); let q = .24; for (let x = 0; x < L / 2 - .3;) { const s = Math.max(.1, q - .008); x += (q + s) * 1.09; q = s; if (x < L / 2) { poe(d + x, s); poe(d - x, s); } }
  return pose(fileira(it), {});
}
const volta = (rx, ry, f = .05) => { const p = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; p.push(V(Math.cos(a) * rx * (1 + f * Math.sin(a * 2 + .6)), Math.sin(a) * ry * (1 + f * Math.cos(a * 3)), 0)); } return p; };
function pulseiraRiviera() {
  const c = new THREE.CatmullRomCurve3(volta(1.75, 1.5), true), it = [], n = 46;
  for (let i = 0; i < n; i++) it.push({ p: c.getPointAt(i / n), n: V(0, 0, 1), t: c.getTangentAt(i / n), s: .1 });
  return pose(fileira(it, 'princesa'), { pitch: -.35 });
}
function pulseiraPerolas() {
  const g = new THREE.Group(), p = volta(1.7, 1.45, .06), c = new THREE.CatmullRomCurve3(p, true); g.add(corrente([...p, p[0]], .1));
  for (let i = 0; i < 9; i++) { const o = i % 3 === 1 ? cravada('redonda', .13) : perola(.17); o.position.copy(c.getPointAt(i / 9)); o.position.z = .04; g.add(o); }
  return pose(g, { pitch: -.35 });
}
function argolas() {
  const g = new THREE.Group();
  [-1, 1].forEach((l) => { const e = new THREE.Group(), p = [], it = []; for (let i = 0; i <= 40; i++) p.push(pol(.16 + i / 40 * (TAU - .32), .95)); e.add(fio(p, .05));
    for (let i = 0; i < 25; i++) { const a = .75 + i * .195; it.push({ p: pol(a, 1.01), n: pol(a), t: V(0, 0, 1), s: .078 }); } e.add(fileira(it));
    e.rotation.y = -.85; e.position.set(l * .95, l * .12, 0); g.add(e); });
  return pose(g, { pitch: .25 });
}
function brincosCoracao() {
  const g = new THREE.Group();
  [-1, 1].forEach((l) => { const e = cravada('coracao', .62, M.diamante, .07); e.position.set(l * .85, l * .16, 0); e.rotation.z = -l * .16; e.rotation.y = -l * .1; g.add(e); });
  return pose(g, {});
}

/* obra, e enquadramento [largura, altura] */
export const PECAS = {
  'colar-cisne': [colarColo, [4.3, 4.7]], 'anel-cisne': [anelNado, [3.5, 4]], 'colar-coracao': [colarCoracao, [4.6, 4.6]], 'brincos-asa': [brincosAsa, [5.4, 5]],
  'anel-oval': [() => anelPedra('oval', .4, { lados: 6 }), [3.3, 3.3]], 'anel-esmeralda': [() => anelPedra('esmeralda', .4), [3.3, 3.3]], 'anel-meia-alianca': [anelMeia, [3, 3]], 'anel-navetes': [anelNavetes, [3, 3]],
  'colar-gota': [colarGota, [4.2, 4.2]], 'colar-riviera': [colarRiviera, [5.6, 5.2]],
  'brincos-orvalho': [brincosOrvalho, [3.4, 4.9]], 'brincos-coracao': [brincosCoracao, [4.4, 4.4]], argolas: [argolas, [4.4, 4.4]],
  'bracelete-revoada': [braceleteRevoada, [4.3, 4.3]], 'pulseira-riviera': [pulseiraRiviera, [4.7, 4.7]], 'pulseira-perolas': [pulseiraPerolas, [4.7, 4.7]],
  'tiara-odette': [tiaraOdette, [6.7, 5]],
};
export function joiaCorte(forma) { const g = new THREE.Group(); g.add(pedra(forma, 1)); return g; }
export { T as TRACOS };
