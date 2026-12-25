// Cena 3D da geologia: as quatro armadilhas em bloco e as amostras de rocha. Modelos feitos no Blender.
import * as T from '../vendor/three/three.js';
import { semWebGL } from '../perfuracao/cena.js'; export { semWebGL };
const PECA = /^(Oleo|Gas|AreiaCima|Areia|Selo|Geradora|Cobertura|Base|Diapiro|Arenito|Folhelho|Calcario|Halite|Fosseis|TampaS)(?:DF|DT|EF|ET|RF|RT|BF|BT|S)?$/, qual = (n) => { const m = PECA.exec(n)?.[1]; return m === 'Fosseis' ? 'Calcario' : m === 'TampaS' ? 'Cobertura' : m; };
export const BLOCOS = {                                                                  // letreiros de cada bloco: [peça, letreiro, x, y, z]
  Dobra: [['Cobertura', 'Cobertura', -2.9, 1.2, .02], ['Selo', 'Selo', -2.9, -.76, .02], ['AreiaCima', 'Areia de cima', -2.9, -.37, .02], ['Areia', 'Reservatório', -2.6, -1.14, 2.62], ['Geradora', 'Rocha geradora', -2.6, -1.52, 2.62], ['Base', 'Rocha por baixo', -2.6, -2.1, 2.62], ['Oleo', 'Óleo', 0, -.12, 1.12], ['Gas', 'Gás', 0, .34, .25]],
  Falha: [['Cobertura', 'Cobertura', -2.9, 1.2, .02], ['Selo', 'Selo', -2.9, -.67, .02], ['', 'Falha', 1.12, 1.25, .02], ['Areia', 'Reservatório', -2.6, -1.52, 2.62], ['Geradora', 'Rocha geradora', 2.6, -1.9, 2.62], ['Oleo', 'Óleo', -.05, -.2, .5]],
  Bisel: [['Cobertura', 'Cobertura', -2.9, 1.2, .02], ['Selo', 'Selo', -2.9, -.8, .02], ['Areia', 'Reservatório', -2.6, -1.55, 2.62], ['Geradora', 'Rocha geradora', 2.6, -.38, 2.62], ['', 'A areia acaba aqui', 1.5, -.4, .3], ['Oleo', 'Óleo', .35, -.8, 1.7]],
  Sal: [['Cobertura', 'Cobertura', -2.9, 1.2, .02], ['Selo', 'Selo', -2.9, -.76, .02], ['Areia', 'Reservatório', -2.6, -1.1, 2.62], ['Geradora', 'Rocha geradora', -2.6, -1.48, 2.62], ['Diapiro', 'Sal', 0, .95, .95], ['Oleo', 'Óleo', .55, -.18, 1.15]],
};
export async function criarCena(tela, rotulos, nomes, aoTocar) {
  const movel = matchMedia('(max-width: 800px), (pointer: coarse)').matches, cena = new T.Scene(); cena.background = new T.Color('#e6e6e6');
  const r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); let pr = Math.min(devicePixelRatio, 1.5); r.setPixelRatio(pr); r.toneMapping = T.NeutralToneMapping;
  const pm = new T.PMREMGenerator(r); cena.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; cena.environmentIntensity = .45; pm.dispose();
  const cam = new T.PerspectiveCamera(34, 1, .05, 120), ctl = new T.OrbitControls(cam, tela); ctl.enableDamping = true; ctl.enablePan = false; ctl.maxPolarAngle = 1.6;
  const sol = new T.DirectionalLight('#fff', 2.1); sol.position.set(-6, 11, 9); cena.add(sol, new T.HemisphereLight('#fff', '#999', .6));
  if (!movel) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); cena.add(sol.target); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 30 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .02; }
  const carga = new T.GLTFLoader(), [arm, roc] = await Promise.all(['armadilhas', 'rochas'].map(async (n) => (await carga.loadAsync(new URL('../modelos/' + n + '.glb', import.meta.url).href)).scene)), G = { bloco: arm, rochas: roc }, v3 = new T.Vector3(); for (const g of Object.values(G)) { g.visible = false; cena.add(g); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }
  const B = Object.fromEntries(Object.keys(BLOCOS).map((n) => { const g = arm.getObjectByName(n); g.position.x = 0; return [n, g]; })), pecas = (raiz, nome) => { const l = []; raiz.traverse((o) => { if (qual(o.name) === nome) o.traverse((m) => { if (m.isMesh && !l.includes(m)) l.push(m); }); }); return l; };
  const chao = new T.Mesh(new T.BoxGeometry(12.2, .1, 3.4), new T.MeshStandardMaterial({ color: '#f4f4f4', roughness: .8 })); chao.position.y = -.05; chao.receiveShadow = true; roc.add(chao);

  let vista = 'bloco', bl = 'Dobra', alvo = null, dest = null, W = 0, H = 0, nQ = 0, tQ = 0, mA = 0, prA = 0, fixo = false;
  const V = { bloco: { o: [1.6, 6.4, 13.2], a: [0, -.35, .5], w: 1.32 }, rochas: { o: [0, 4.3, 13.6], a: [0, .5, 0], w: 1.45 } };
  const bloco = (n) => { bl = B[n] ? n : 'Dobra'; for (const k in B) B[k].visible = k === bl; if (dest) destacar(null); montaRotulos(); r.shadowMap.needsUpdate = true; };
  function irPara(n, ja) { if (!V[n]) return; if (n !== vista || !G[n].visible) ja = true; vista = n; for (const k in G) G[k].visible = k === n; const v = V[n], f = Math.max(1, v.w / cam.aspect), a = new T.Vector3(...v.a), o = new T.Vector3(...v.o).sub(a).multiplyScalar(f).add(a); ctl.minDistance = 2; ctl.maxDistance = 60; if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { cam.position.copy(o); ctl.target.copy(a); alvo = null; } else alvo = { a, o, t: 0, o0: cam.position.clone(), a0: ctl.target.clone() }; montaRotulos(); r.shadowMap.needsUpdate = true; }
  let rot = []; const novo = (txt, a, cls = 'centro') => { const e = document.createElement('span'); e.className = 'rotulo ' + cls; e.textContent = txt; rotulos.append(e); const o = { e, pos: a.isVector3 ? a : new T.Vector3(...a) }; rot.push(o); return o; };
  function montaRotulos() { rotulos.replaceChildren(); rot = []; if (dest) { novo(dest.txt, dest.pos, 'centro forte'); return; } if (vista === 'bloco') { for (const [p, t, x, y, z] of BLOCOS[bl]) if (!movel || !['AreiaCima', 'Base'].includes(p)) novo(t, [movel && p === 'Geradora' && x < 0 ? -x * .55 : x, y, z], p === 'Oleo' || p === 'Gas' ? 'centro forte' : 'centro'); } else for (const [n, t] of [['Arenito', 'Arenito'], ['Folhelho', 'Folhelho'], ['Calcario', 'Calcário'], ['Halite', 'Sal-gema']]) { const b = new T.Box3(); pecas(roc, n).forEach((m) => b.expandByObject(m)); novo(t, [(b.min.x + b.max.x) / 2, b.max.y + .3, 0]); } }
  const preto = new T.MeshStandardMaterial({ color: '#050505', roughness: .45, metalness: .2 });
  function destacar(nome, txt, foco) {
    if (dest) { for (const [o, m] of dest.l) o.material = m; dest = null; if (!nome) montaRotulos(); } if (!nome) return; const naRocha = vista === 'rochas', raiz = naRocha ? roc : B[bl], ms = pecas(raiz, nome); if (!ms.length) return; const l = [], b = new T.Box3(); for (const o of ms) { b.expandByObject(o); if (!naRocha && nome !== 'Oleo') { l.push([o, o.material]); o.material = preto; } }
    const let1 = BLOCOS[bl].find((x) => x[0] === nome), c = b.getCenter(new T.Vector3()); if (naRocha) c.y = b.max.y + .3; else if (let1) c.set(let1[2], let1[3], let1[4]); dest = { nome, txt, l, pos: c }; montaRotulos();
    if (foco && naRocha) { const a = b.getCenter(new T.Vector3()), d = Math.max(5, b.getSize(v3).length() * 2.1) * Math.max(1, .9 / cam.aspect); alvo = { a, o: a.clone().addScaledVector(new T.Vector3(-.12, .3, 1).normalize(), d), t: 0, o0: cam.position.clone(), a0: ctl.target.clone() }; }
  }
  const raio = new T.Raycaster(); let ini; tela.addEventListener('pointerdown', (e) => { ini = [e.clientX, e.clientY]; alvo = null; });
  tela.addEventListener('pointerup', (e) => { if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6) return; const q = tela.getBoundingClientRect(); raio.setFromCamera(new T.Vector2((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2), cam); let o = raio.intersectObject(vista === 'bloco' ? B[bl] : roc, true)[0]?.object; while (o && !nomes.has(qual(o.name))) o = o.parent; if (o) aoTocar(qual(o.name)); });
  function tamanho() { const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!alvo) irPara(vista, true); } new ResizeObserver(tamanho).observe(tela);
  function quadro(dt) {
    if (!W) tamanho(); if (!W) return;
    if (document.visibilityState === 'visible' && dt < .5) { nQ++; tQ += dt; if (nQ === 45) { const m = tQ / nQ; nQ = tQ = 0; const poeR = (x) => { pr = x; r.setPixelRatio(pr); r.setSize(W, H, false); }; if (mA && m > mA * .88) { poeR(prA); mA = 0; fixo = true; } else if (!fixo && m > .036 && pr > .8) { mA = m; prA = pr; poeR(Math.max(.8, pr * .75)); } else mA = 0; } }
    dt = Math.min(dt, .1); if (alvo) { alvo.t = Math.min(1, alvo.t + dt / 1.1); const e = 1 - (1 - alvo.t) ** 3; cam.position.lerpVectors(alvo.o0, alvo.o, e); ctl.target.lerpVectors(alvo.a0, alvo.a, e); if (alvo.t === 1) alvo = null; }
    ctl.update(); r.render(cena, cam);
    for (const o of rot) { v3.copy(o.pos).project(cam); const ok = v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1; o.e.style.opacity = ok ? 1 : 0; if (ok) o.e.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${Math.max(15, Math.min(H - 15, (1 - v3.y) / 2 * H)).toFixed(1)}px)`; }
  }
  bloco('Dobra'); tamanho();
  return { quadro, irPara, destacar, bloco, info: () => ({ ...r.info.render, pr }), medir(n = 40) { const g = r.getContext(), b = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { r.render(cena, cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); } return (performance.now() - t) / n; }, get vista() { return vista; }, get qualBloco() { return bl; } };
}
