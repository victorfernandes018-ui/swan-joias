import * as THREE from 'three';
import { criarEstudio, criarMateriais, METAIS, M, giro, PECAS, joiaCorte, fio, cravada, perola, corrente, TRACOS } from './joias.js';
import { PRODUTOS, CATEGORIAS, CORTES } from './produtos.js';

const WHATSAPP = document.documentElement.dataset.whatsapp || '';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const suave = (x) => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
const por = (id) => PRODUTOS.find((p) => p.id === id);
const ACAB = { prata: 'Prata 925', ouro: 'Banho de ouro', rose: 'Banho rosé' };
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let palco3d = null; // preenchido quando há WebGL

/* ================= sacola e favoritos ================= */
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const sacola = ler('swan-sacola').filter((i) => i.img || por(i.id)), favs = ler('swan-favoritos').filter(por);
const aviso = $('#aviso');
function dizer(t) { ($('dialog[open]') || document.body).append(aviso); aviso.textContent = t; requestAnimationFrame(() => aviso.classList.add('on')); clearTimeout(dizer.t); dizer.t = setTimeout(() => aviso.classList.remove('on'), 2600); }
function guardar() {
  try { localStorage.setItem('swan-sacola', JSON.stringify(sacola)); localStorage.setItem('swan-favoritos', JSON.stringify(favs)); } catch { /* sem espaço: vale só nesta visita */ }
  contar();
}
function contar() {
  const n = sacola.reduce((a, i) => a + i.qtd, 0);
  for (const [s, v] of [['[data-n-sac]', n], ['[data-n-fav]', favs.length]]) { const b = $(s); b.hidden = !v; b.textContent = v; }
  $$('[data-fav]').forEach((b) => b.setAttribute('aria-pressed', favs.includes(b.dataset.fav)));
}
function favoritar(id) { const i = favs.indexOf(id); if (i < 0) { favs.push(id); dizer('Guardada nos favoritos'); } else favs.splice(i, 1); guardar(); }

/* ================= vitrine ================= */
function cartao(p) {
  const f1 = el('img', { src: `assets/produtos/${p.id}.webp`, alt: '', width: 900, height: 900, loading: 'lazy' }), f2 = el('img', { src: `assets/produtos/${p.id}-2.webp`, alt: '', width: 900, height: 900, loading: 'lazy', className: 'f2' });
  const a = el('a', { href: `#joia/${p.id}` }, el('span', { className: 'foto' }, f1, f2), el('span', { className: 'nome', textContent: p.nome }), el('span', { className: 'preco', textContent: reais(p.preco) }));
  const b = el('button', { type: 'button', className: 'fav' }); b.dataset.fav = p.id; b.setAttribute('aria-label', `Favoritar ${p.nome}`); b.append($('#t-cor').content.cloneNode(true)); b.onclick = () => favoritar(p.id);
  return el('li', { className: 'cartao' }, a, b);
}
$('#trilho').append(...PRODUTOS.filter((p) => p.novo).map(cartao));
$$('[data-rola]').forEach((b) => b.addEventListener('click', () => { const t = $('#trilho'); t.scrollBy({ left: b.dataset.rola * t.clientWidth * .75, behavior: calmo.matches ? 'auto' : 'smooth' }); }));
const setas = () => { const t = $('#trilho'), [a, b] = $$('[data-rola]'); a.disabled = t.scrollLeft < 8; b.disabled = t.scrollLeft > t.scrollWidth - t.clientWidth - 8; };
$('#trilho').addEventListener('scroll', setas, { passive: true }); addEventListener('resize', setas); setas();

const filtro = { cat: '', corte: '' };
function pintarGrade() {
  let l = PRODUTOS.filter((p) => (!filtro.cat || p.cat === filtro.cat) && (!filtro.corte || p.corte === filtro.corte));
  const o = $('#ordem').value; if (o) l = l.toSorted((a, b) => (o === 'menor' ? 1 : -1) * (a.preco - b.preco));
  $('#grade').replaceChildren(...l.map(cartao));
  $('#grade').classList.toggle('todas', l.length === PRODUTOS.length);
  const chip = (t, on, f) => { const b = el('button', { type: 'button', textContent: t, onclick: f }); b.setAttribute('aria-pressed', on); return b; };
  const foco = document.activeElement?.closest?.('#filtros') ? [...$('#filtros').children].indexOf(document.activeElement) : -1;
  $('#filtros').replaceChildren(chip('Todas', !filtro.cat, () => { filtro.cat = ''; pintarGrade(); }), ...Object.entries(CATEGORIAS).map(([k, v]) => chip(v, filtro.cat === k, () => { filtro.cat = k; pintarGrade(); })),
    ...(filtro.corte ? [(() => { const b = chip(`Lapidação ${CORTES[filtro.corte].toLowerCase()} ×`, true, () => { filtro.corte = ''; pintarGrade(); }); b.setAttribute('aria-label', `Tirar o filtro de lapidação ${CORTES[filtro.corte].toLowerCase()}`); return b; })()] : []));
  if (foco >= 0) ($('#filtros').children[foco] || $('#filtros').firstChild).focus();
  $('#achados').textContent = l.length ? `${l.length} ${l.length > 1 ? 'joias' : 'joia'}` : 'Nenhuma joia com essa combinação. Tire um dos filtros para ver mais.';
  contar();
}
$('#ordem').onchange = pintarGrade; pintarGrade();
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-cat],a[data-corte]'); if (!a) return;
  filtro.cat = a.dataset.cat || ''; filtro.corte = a.dataset.corte || ''; pintarGrade(); if (gaveta.open) gaveta.close();
});

/* ================= página da joia ================= */
const dlg = $('#produto'), gaveta = $('#gaveta'); let atual = null, marcado = null;
function abrirJoia(id) {
  const p = por(id); if (!p) return; atual = p; if (gaveta.open) gaveta.close();
  $('#p-nome').textContent = p.nome; $('#p-preco').textContent = reais(p.preco); $('#p-desc').textContent = p.desc;
  $('#p-img').src = `assets/produtos/${id}.webp`; $('#p-palco').setAttribute('aria-label', `${p.nome} em 3D. Arraste ou use as setas para girar.`);
  $('#p-form').reset(); $('#p-erro').textContent = ''; $('#p-tams').hidden = p.cat !== 'aneis';
  const fav = $('#p-fav'); fav.dataset.fav = id; contar();
  const comb = [...PRODUTOS.filter((q) => q.id !== id && q.cat !== p.cat && q.corte === p.corte), ...PRODUTOS.filter((q) => q.id !== id && q.cat !== p.cat && q.corte !== p.corte)].slice(0, 3);
  $('#p-comb').replaceChildren(...comb.map((q) => el('li', {}, el('a', { href: `#joia/${q.id}` }, el('img', { src: `assets/produtos/${q.id}.webp`, alt: '', width: 900, height: 900 }), q.nome))));
  if (!dlg.open) { marcado = document.activeElement; dlg.showModal(); document.documentElement.classList.add('travado'); }
  dlg.scrollTop = 0; palco3d?.mostrar(id);
}
dlg.addEventListener('close', () => { document.documentElement.classList.remove('travado'); palco3d?.esconder(); if (location.hash.startsWith('#joia/')) history.replaceState(null, '', location.pathname + location.search); marcado?.focus?.({ preventScroll: true }); atual = null; });
const rota = () => { const m = location.hash.match(/^#joia\/(.+)/); if (m) abrirJoia(m[1]); else if (dlg.open) dlg.close(); };
addEventListener('hashchange', rota);
$('#p-fav').onclick = () => favoritar(atual.id);
$('#p-form').addEventListener('change', (e) => { if (e.target.name === 'acab') palco3d?.metal(e.target.value); if (e.target.name === 'tam') $('#p-erro').textContent = ''; });
$('#p-form').addEventListener('submit', (e) => {
  e.preventDefault(); const f = new FormData(e.target), tam = f.get('tam'), acab = f.get('acab');
  if (atual.cat === 'aneis' && !tam) { $('#p-erro').textContent = 'Escolha o tamanho do aro para continuar.'; $('#p-tams input').focus(); return; }
  const ja = sacola.find((i) => i.id === atual.id && i.tam === (tam || undefined) && i.acab === acab);
  if (ja) ja.qtd++; else sacola.push({ id: atual.id, acab, tam: tam || undefined, qtd: 1 });
  guardar(); dlg.close(); abrirGaveta('sacola');
});

/* ================= gaveta: sacola, favoritos, busca, menu ================= */
const TIT = { sacola: 'Sua sacola', favoritos: 'Favoritos', busca: 'Buscar', menu: 'Menu' }; let modo = '';
function linhaItem(p, extra, lado) { return el('li', {}, el('img', { src: p.img || `assets/produtos/${p.id}.webp`, alt: '', width: 900, height: 900 }), el('div', {}, p.img ? el('strong', { textContent: p.nome }) : el('a', { href: `#joia/${p.id}`, textContent: p.nome }), ...extra), lado); }
const vazio = (t, cta) => el('div', { className: 'g-vazio' }, el('p', { textContent: t }), el('a', { className: 'btn', href: '#catalogo', textContent: cta, onclick: () => gaveta.close() }));
function pintarGaveta() {
  const c = $('#g-corpo');
  if (modo === 'sacola') {
    if (!sacola.length) return c.replaceChildren(vazio('Sua sacola está vazia.', 'Ver as joias'));
    const ul = el('ul', { className: 'g-lista' }, ...sacola.map((i) => {
      const p = i.img ? i : por(i.id), det = [ACAB[i.acab], i.tam && `aro ${i.tam}`].filter(Boolean).join(', ');
      const muda = (d) => { i.qtd += d; if (i.qtd < 1) sacola.splice(sacola.indexOf(i), 1); guardar(); pintarGaveta(); $('#g-tit').focus(); };
      const q = el('div', { className: 'qtd' }, el('button', { type: 'button', textContent: '−', onclick: () => muda(-1), ariaLabel: i.qtd > 1 ? `Diminuir ${p.nome}` : `Tirar ${p.nome} da sacola` }), el('span', { textContent: i.qtd }), el('button', { type: 'button', textContent: '+', onclick: () => muda(1), ariaLabel: `Aumentar ${p.nome}` }));
      return linhaItem(p, [el('p', { textContent: det || 'Feita a partir do seu traço' }), q], el('span', { className: 'g-preco', textContent: i.img ? 'A combinar' : reais(p.preco * i.qtd) }));
    }));
    const total = sacola.reduce((a, i) => a + (i.img ? 0 : por(i.id).preco * i.qtd), 0), tem = sacola.some((i) => i.img);
    const txt = ['Olá, Swan! Quero fazer este pedido:', ...sacola.map((i) => i.img ? `• ${i.qtd}x ${i.nome} (mando a imagem do desenho)` : `• ${i.qtd}x ${por(i.id).nome}, ${ACAB[i.acab]}${i.tam ? `, aro ${i.tam}` : ''}: ${reais(por(i.id).preco * i.qtd)}`), `Total: ${reais(total)}${tem ? ' + desenho a combinar' : ''}`].join('\n');
    return c.replaceChildren(ul, el('div', { className: 'g-fim' }, el('p', { className: 'g-total' }, el('span', { textContent: tem ? 'Total, sem o desenho' : 'Total' }), el('strong', { textContent: reais(total) })), el('a', { className: 'btn', target: '_blank', rel: 'noopener', href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`, textContent: 'Fechar pedido no WhatsApp' }), el('p', { className: 'g-nota', textContent: 'Frete e pagamento são combinados na conversa.' })));
  }
  if (modo === 'favoritos') return c.replaceChildren(favs.length ? el('ul', { className: 'g-lista' }, ...favs.map((id) => { const p = por(id); return linhaItem(p, [el('p', { textContent: reais(p.preco) })], el('button', { type: 'button', className: 'link', textContent: 'Tirar', ariaLabel: `Tirar ${p.nome} dos favoritos`, onclick: () => { favs.splice(favs.indexOf(id), 1); guardar(); pintarGaveta(); $('#g-tit').focus(); } })); })) : vazio('Toque no coração de uma joia para guardar aqui.', 'Ver as joias'));
  if (modo === 'busca') {
    const inp = el('input', { type: 'search', placeholder: 'Anel, pérola, coração...', ariaLabel: 'Buscar joias' }), res = el('div', { className: 'g-res' });
    const ver = () => { const t = semAcento(inp.value.trim()).split(/\s+/).filter(Boolean).map((x) => x.length > 4 ? x.replace(/(ei|oe)?s$/, '') : x), l = PRODUTOS.filter((p) => { const h = semAcento([p.nome, p.desc, CATEGORIAS[p.cat], CORTES[p.corte]].join(' ')); return t.every((x) => h.includes(x)); });
      res.replaceChildren(l.length ? el('ul', { className: 'g-lista' }, ...l.map((p) => linhaItem(p, [el('p', { textContent: reais(p.preco) })], ''))) : el('p', { className: 'g-nada', textContent: `Nada encontrado para “${inp.value}”. Tente o tipo da joia ou da pedra.` })); };
    inp.oninput = ver; c.replaceChildren(el('div', { className: 'g-busca' }, inp), res); ver(); return inp.focus();
  }
  const ir = (t, h, d = {}) => { const a = el('a', { href: h, textContent: t, onclick: () => gaveta.close() }); Object.assign(a.dataset, d); return a; };
  c.replaceChildren(el('nav', { className: 'g-menu', ariaLabel: 'Menu' }, ir('Novidades', '#novidades'), ...Object.entries(CATEGORIAS).map(([k, v]) => ir(v, '#catalogo', { cat: k })), ir('Lapidações', '#lapidacao'), ir('Desenhe a sua joia', '#desenhe')));
}
function abrirGaveta(m) { modo = m; gaveta.dataset.modo = m; $('#g-tit').textContent = TIT[m]; if (!gaveta.open) gaveta.showModal(); document.documentElement.classList.add('travado'); pintarGaveta(); if (m !== 'busca') $('#g-tit').focus(); }
gaveta.addEventListener('close', () => { if (!dlg.open) document.documentElement.classList.remove('travado'); });
gaveta.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#joia/"]'); if (a) { gaveta.close(); if (a.hash === location.hash) rota(); } });
$$('[data-abre]').forEach((b) => b.addEventListener('click', () => abrirGaveta(b.dataset.abre)));
$$('[data-fecha]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }));

/* ================= 3D ================= */
const tela = $('#gl');
let R; try { R = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch { /* ficam as fotos */ }
if (R) iniciar(); else document.documentElement.classList.add('sem-gl');
rota();

function iniciar() {
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.08; R.setClearColor(0, 0); R.autoClear = false;
  criarMateriais(criarEstudio(R));
  const FOV = 26, D = 12, ALT = 2 * D * Math.tan(FOV * Math.PI / 360);
  const vistas = [], px = { x: 0, y: 0, sx: 0, sy: 0 }, corAlvo = new THREE.Color(METAIS.prata);
  function novaVista(el, obj, tipo) {
    const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, .1, 60); cam.position.z = D; cena.add(obj);
    const v = { el, obj, cena, cam, tipo, yaw: 0, vel: 0 }; vistas.push(v); return v;
  }
  $$('[data-gema]').forEach((e, i) => { const g = new THREE.Group(); g.add(joiaCorte(e.dataset.gema)); g.scale.setScalar(ALT / 3.3); const v = novaVista(e, g, 'gema'); v.fase = i * .8; const a = e.closest('a'); a.addEventListener('pointerenter', () => { v.vel = 5; }); });

  /* --- ateliê --- */
  const papel = $('#papel'), grupoA = new THREE.Group(), at = novaVista(papel, grupoA, 'atelie');
  const est = { tracos: [], espelho: true, pedra: 'perola' }; let desenhando = null, demo = null, visto = false;
  const PEDRAS = { perola: () => perola(.24), diamante: () => { const g = cravada('gota', .2); return g; }, agua: () => cravada('gota', .2, M.agua) };
  function limpar(o) { o.traverse((m) => { if (m.geometry && m.geometry.type !== 'ConvexGeometry') m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }); o.clear(); }
  function fioCaligrafico(p, z0) {
    // reamostra, suaviza, e engrossa na descida como a caligrafia do logo
    let q = p.map((a) => a.clone());
    for (let k = 0; k < 3; k++) q = q.map((a, i) => (i && i < q.length - 1) ? a.clone().multiplyScalar(.5).addScaledVector(q[i - 1], .25).addScaledVector(q[i + 1], .25) : a);
    const n = q.length; let pes = q.map((a, i) => { const b = q[Math.min(n - 1, i + 1)], c = q[Math.max(0, i - 1)], L = Math.max(1e-4, Math.hypot(b.x - c.x, b.y - c.y)); return (c.y - b.y) / L; });
    for (let k = 0; k < 6; k++) pes = pes.map((a, i) => (pes[Math.max(0, i - 1)] + a * 2 + pes[Math.min(n - 1, i + 1)]) / 4);
    q.forEach((a, i) => { a.z = z0 + .16 * Math.sin(i / n * 5 + z0 * 9); });
    return fio(q, (u) => { const i = Math.min(n - 1, Math.round(u * (n - 1))); return (.046 + .034 * pes[i]) * (.45 + .55 * Math.min(1, Math.min(u, 1 - u) * 9)); }, { passo: .045, max: 420 });
  }
  function montar() {
    limpar(grupoA);
    const todos = [...est.tracos, ...(desenhando && desenhando.length > 3 ? [desenhando] : [])].filter((t) => t.length > 3);
    papel.classList.toggle('com-traco', !!(todos.length || desenhando));
    $$('[data-precisa]').forEach((b) => { b.disabled = !est.tracos.length; });
    if (!todos.length) return;
    let alto = null, baixo = null;
    todos.forEach((t, k) => {
      const lados = est.espelho ? [1, -1] : [1];
      lados.forEach((s) => grupoA.add(fioCaligrafico(t.map((p) => new THREE.Vector3(p.x * s, p.y, 0)), (k % 3) * .05 + (s < 0 ? .03 : 0))));
      t.forEach((p) => { if (!alto || p.y > alto.y) alto = p; if (!baixo || p.y < baixo.y) baixo = p; });
    });
    if (desenhando) return;
    const lados = est.espelho && Math.abs(baixo.x) > .3 ? [1, -1] : [1];
    lados.forEach((s) => { const j = PEDRAS[est.pedra](), h = est.pedra === 'perola' ? .3 : .4, x = est.espelho && lados.length === 1 ? 0 : baixo.x * s; j.position.set(x, baixo.y - h, .04); if (est.pedra !== 'perola') j.rotation.z = Math.PI; grupoA.add(j); });
    const c = (x0, x1) => { const d = 4 - alto.y; return corrente([new THREE.Vector3(x0, alto.y, 0), new THREE.Vector3(mix(x0, x1, .35), alto.y + d * .4, 0), new THREE.Vector3(x1, 4.2, 0)], .085); };
    const ab = est.espelho && Math.abs(alto.x) > .12;
    grupoA.add(ab ? c(Math.abs(alto.x), Math.abs(alto.x) + .9) : c(est.espelho ? 0 : alto.x, (est.espelho ? 0 : alto.x) + 1.7), ab ? c(-Math.abs(alto.x), -Math.abs(alto.x) - .9) : c(est.espelho ? 0 : alto.x, (est.espelho ? 0 : alto.x) - 1.7));
  }
  const ponto = (e) => { const b = papel.getBoundingClientRect(), u = ALT / b.height; return new THREE.Vector3((e.clientX - b.left - b.width / 2) * u, (b.height / 2 - (e.clientY - b.top)) * u, 0); };
  papel.addEventListener('pointerdown', (e) => {
    if (e.button || (desenhando && !demo)) return; e.preventDefault(); papel.setPointerCapture(e.pointerId);
    if (est.tracos.length >= 10) { dizer('Dez traços é o máximo. Desfaça um para continuar.'); return; }
    if (demo) { demo = null; est.tracos = []; }
    at.yaw = 0; grupoA.rotation.y = 0; desenhando = [ponto(e)]; montar();
  });
  papel.addEventListener('pointermove', (e) => {
    if (!desenhando || demo) return; let novo = false;
    (e.getCoalescedEvents?.() || [e]).forEach((c) => { const p = ponto(c), u = desenhando.at(-1); if (Math.hypot(p.x - u.x, p.y - u.y) > .055 && desenhando.length < 420) { desenhando.push(p); novo = true; } });
    if (novo) at.sujo = true;
  });
  const fim = () => { if (!desenhando || demo) return; const t = desenhando; desenhando = null; if (t.length > 5) est.tracos.push(t); at.solto = performance.now(); montar(); };
  papel.addEventListener('pointerup', fim); papel.addEventListener('pointercancel', fim);
  const denso = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(90);
  const EX = {
    cisne: () => ({ espelho: true, tracos: [denso(TRACOS.corpo.map((p) => new THREE.Vector3((p[0] - 836) * .0088, (430 - p[1]) * .0088, 0)))] }),
    pluma: () => ({ espelho: true, tracos: [denso([[0, 1.5], [.5, .9], [.72, .1], [.45, -.7], [0, -1.35]].map((p) => new THREE.Vector3(...p, 0))), denso([[0, .9], [.24, .4], [.3, -.1], [.12, -.6]].map((p) => new THREE.Vector3(...p, 0)))] }),
    laco: () => ({ espelho: true, tracos: [denso([[0, .1], [.7, 1.05], [1.5, 1.15], [1.65, .4], [1, -.1], [0, .1], [-.5, -.5], [-.75, -1.3]].map((p) => new THREE.Vector3(...p, 0)))] }),
  };
  const exemplo = (n) => { // cabe na folha também no celular
    const e = EX[n](), b = papel.getBoundingClientRect(), meia = ALT * b.width / b.height / 2;
    const k = Math.min(1, meia * .78 / Math.max(...e.tracos.flat().map((p) => Math.abs(p.x))));
    e.tracos.flat().forEach((p) => p.multiplyScalar(k)); return e;
  };
  $$('[data-exemplo]').forEach((b) => b.addEventListener('click', () => { const e = exemplo(b.dataset.exemplo); demo = null; desenhando = null; est.tracos = e.tracos; est.espelho = e.espelho; $('#espelho').checked = e.espelho; at.solto = performance.now(); montar(); }));
  $('#espelho').addEventListener('change', (e) => { est.espelho = e.target.checked; montar(); });
  $$('[name=pedra]').forEach((r) => r.addEventListener('change', () => { est.pedra = r.value; montar(); }));
  $('#desfazer').onclick = () => { est.tracos.pop(); montar(); };
  $('#recomecar').onclick = () => { demo = null; desenhando = null; est.tracos = []; montar(); };
  $('#guardar-minha').onclick = () => { const n = sacola.filter((i) => i.img).length + 1; sacola.push({ id: `desenho-${Date.now()}`, nome: n > 1 ? `Meu desenho ${n}` : 'Meu desenho', img: foto(at, 360, '#48545b').toDataURL('image/webp', .85), qtd: 1 }); guardar(); dizer('Sua joia está na sacola'); };
  $('#baixar').onclick = () => { const c = foto(at, 1200, '#48545b'), a = document.createElement('a'); a.download = 'minha-joia-swan.png'; a.href = c.toDataURL('image/png'); a.click(); };
  montar();


  function foto(v, lado, fundo) {
    const w0 = tela.width, h0 = tela.height, pr = R.getPixelRatio();
    R.setPixelRatio(1); R.setSize(lado, lado, false); R.setScissorTest(false); R.setViewport(0, 0, lado, lado); R.clear();
    v.cam.aspect = 1; v.cam.updateProjectionMatrix(); R.render(v.cena, v.cam);
    const c = el('canvas', { width: lado, height: lado }), g = c.getContext('2d'); g.fillStyle = fundo; g.fillRect(0, 0, lado, lado); g.drawImage(tela, 0, 0);
    R.setPixelRatio(pr); R.setSize(w0 / pr, h0 / pr, false); return c;
  }

  /* --- joia aberta: o mesmo canvas muda para dentro da janela --- */
  const pp = $('#p-palco'), casa = tela.parentNode, jo = novaVista(pp, new THREE.Group(), 'joia'); let aberta = false;
  palco3d = {
    mostrar(id) {
      limpar(jo.obj); const [f, dim] = PECAS[id], o = f(); jo.obj.add(o); jo.dim = dim; jo.yaw0 = o.userData.yaw || 0; jo.pitch = o.userData.pitch || 0; jo.yaw = 0; jo.vel = 0; jo.t0 = performance.now();
      aberta = true; pp.append(tela); pp.classList.add('vivo'); corAlvo.set(METAIS.prata); M.ouro.color.copy(corAlvo); medir();
    },
    esconder() { aberta = false; casa.prepend(tela); corAlvo.set(METAIS.prata); M.ouro.color.copy(corAlvo); limpar(jo.obj); medir(); },
    metal(m) { corAlvo.set(METAIS[m]); },
  };
  let x0 = null;
  pp.addEventListener('pointerdown', (e) => { x0 = e.clientX; pp.setPointerCapture(e.pointerId); });
  pp.addEventListener('pointermove', (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = e.clientX; jo.yaw += dx * .009; jo.vel = dx * .009; });
  const solta = () => { x0 = null; }; pp.addEventListener('pointerup', solta); pp.addEventListener('pointercancel', solta);
  pp.addEventListener('keydown', (e) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); jo.vel += s * .09; } });

  let VW, VH, folga;
  function medir() {
    if (aberta) { const b = pp.getBoundingClientRect(); VW = b.width; VH = b.height; folga = 0; } else { VW = document.documentElement.clientWidth; VH = innerHeight; folga = Math.round(VH * .12); }
    R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(VW, VH + folga * 2, false);
    tela.style.width = `${VW}px`; tela.style.height = `${VH + folga * 2}px`; if (aberta) tela.style.transform = 'none';
  }
  new ResizeObserver(() => { if (aberta) medir(); }).observe(pp);
  addEventListener('resize', medir); medir();
  addEventListener('pointermove', (e) => { px.x = e.clientX / innerWidth * 2 - 1; px.y = e.clientY / innerHeight * 2 - 1; });

  let antes = performance.now();
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min(.05, (agora - antes) / 1000); antes = agora; const t = agora / 1000, parado = calmo.matches, k = 1 - Math.exp(-dt * 4);
    px.sx = mix(px.sx, px.x, k); px.sy = mix(px.sy, px.y, k);
    const g = parado ? 0 : px.sx * .55 + Math.sin(t * .23) * .3; giro.value = g; M.ouro.envMapRotation.y = g; M.perola.envMapRotation.y = g;
    M.ouro.color.lerp(corAlvo, 1 - Math.exp(-dt * 5));
    const H = VH + folga * 2;
    if (!aberta) tela.style.transform = `translate3d(0,${scrollY - folga}px,0)`;
    R.setScissorTest(false); R.setViewport(0, 0, VW, H); R.clear(); R.setScissorTest(true);
    for (const v of vistas) {
      if (aberta !== (v.tipo === 'joia')) continue;
      const b = aberta ? { left: 0, top: 0, bottom: VH, width: VW, height: VH } : v.el.getBoundingClientRect();
      if (b.bottom < -folga || b.top > VH + folga || !b.width) continue;
      const x = b.left, w = b.width, h = b.height, y = H - (b.top + folga) - h;
      if (x + w <= 0 || x >= VW) continue;
      v.cam.aspect = w / h; v.cam.updateProjectionMatrix();
      if (v.tipo === 'gema') {
        v.vel *= Math.exp(-dt * 1.6); v.yaw += v.vel * dt;
        if (v.vel < .4) v.yaw = mix(v.yaw, Math.round(v.yaw / (Math.PI * 2)) * Math.PI * 2, 1 - Math.exp(-dt * 1.4));
        v.obj.rotation.y = v.yaw + (parado ? 0 : Math.sin(t * .6 + v.fase) * .32); v.obj.rotation.x = parado ? 0 : Math.cos(t * .5 + v.fase) * .14;
      } else if (v.tipo === 'joia') {
        const e = parado ? 1 : 1 - Math.pow(1 - lim((agora - v.t0) / 1300, 0, 1), 3);
        v.obj.scale.setScalar(Math.min(ALT * .96 / v.dim[1], ALT * v.cam.aspect * .96 / v.dim[0]));
        if (x0 === null) { v.yaw += v.vel; v.vel *= Math.exp(-dt * 3); }
        v.obj.rotation.set(v.pitch + (parado ? 0 : px.sy * .08), v.yaw0 + v.yaw + (parado ? 0 : Math.sin(t * .45) * .28 - (1 - e) * 1.6), 0);
      } else {
        if (!visto && b.top < VH * .45) { visto = true; if (!est.tracos.length && !desenhando) { demo = { t0: agora, pts: exemplo('cisne').tracos[0] }; if (parado) { est.tracos = [demo.pts]; demo.fim = true; montar(); } } }
        if (demo && !demo.fim) { // na primeira visita, um cisne se desenha sozinho para mostrar como funciona
          const p = suave((agora - demo.t0) / 2200);
          if (p < 1) { desenhando = demo.pts.slice(0, Math.max(2, Math.ceil(p * demo.pts.length))); montar(); } else { desenhando = null; est.tracos = [demo.pts]; demo.fim = true; v.solto = agora; montar(); }
        }
        if (v.sujo) { v.sujo = false; montar(); }
        const s = desenhando || parado ? 0 : suave((agora - (v.solto || 0) - 500) / 1500);
        grupoA.rotation.y = s * Math.sin((agora - (v.solto || 0) - 500) / 1000 * .6) * .6;
      }
      R.setViewport(x, y, w, h); R.setScissor(Math.max(0, x), Math.max(0, y), w, h); R.clearDepth(); R.render(v.cena, v.cam);
    }
  }
  requestAnimationFrame((a) => { document.documentElement.classList.add('gl'); quadro(a); });
}
