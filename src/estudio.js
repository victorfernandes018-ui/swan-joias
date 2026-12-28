// Fotografa cada peça sobre um fundo de estúdio. Gera as fotos de assets/produtos e assets/cortes; não vai para o site.
import * as THREE from 'three';
import { criarEstudio, criarMateriais, PECAS, FORMAS, joiaCorte } from './joias.js';
const L = 900, R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
R.setSize(L, L); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.08; R.setClearColor(0, 0);
criarMateriais(criarEstudio(R));
const cam = new THREE.PerspectiveCamera(26, 1, .1, 60); cam.position.z = 12; const ALT = 24 * Math.tan(13 * Math.PI / 180);
const FUNDOS = [['#eef0f0', '#dcdfe0'], ['#e4e7e8', '#cbd0d2'], ['#f1f0ee', '#dfdddb'], ['#d5dadc', '#b9c0c3']];
window.fotografar = (id, vista = 0, fundo = 0, transparente = false) => {
  const corte = FORMAS.includes(id), [f, d] = corte ? [() => joiaCorte(id), [3.1, 3.1]] : PECAS[id], o = f(), e = new THREE.Group(), u = o.userData; e.add(o);
  e.scale.setScalar(Math.min(ALT / d[0], ALT / d[1]) * (vista ? 1.5 : 1)); e.rotation.set((u.pitch || 0) + (vista ? .12 : 0), (u.yaw || 0) + (vista ? .5 : 0), vista ? .08 : 0);
  if (vista) e.position.y = -.25;
  const s = new THREE.Scene(); s.add(e); R.render(s, cam);
  const c = document.createElement('canvas'); c.width = c.height = L; const g = c.getContext('2d');
  if (!transparente) {
    const [a, b] = FUNDOS[fundo], k = g.createLinearGradient(0, 0, L, L); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(0, 0, L, L);
    // faixa de luz de janela
    g.save(); g.filter = 'blur(60px)'; g.globalAlpha = .5; g.fillStyle = '#fff'; g.translate(L * .2, -L * .2); g.rotate(.5); g.fillRect(0, 0, L * .28, L * 1.8); g.restore();
    const m = document.createElement('canvas'); m.width = m.height = L; const q = m.getContext('2d'); q.drawImage(R.domElement, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#3c444a'; q.fillRect(0, 0, L, L);
    [[5, 7, 6, .5], [22, 30, 20, .34], [48, 64, 46, .2]].forEach(([x, y, r, al]) => { g.save(); g.globalAlpha = al; g.filter = `blur(${r}px)`; g.drawImage(m, x, y); g.restore(); });
  }
  g.drawImage(R.domElement, 0, 0); return c.toDataURL('image/webp', .88);
};
window.IDS = Object.keys(PECAS); window.CORTES = ['redonda', 'coracao', 'esmeralda', 'princesa', 'gota', 'navete', 'oval'];
