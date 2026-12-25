// Cena 3D: o separador com os instrumentos. Recebe o estado do simulador e desenha-o.
import * as T from '../vendor/three/three.js';
import { semWebGL } from '../perfuracao/cena.js'; import { VASO } from './sim.js'; import { largura } from './calc.js'; export { semWebGL };
const Y0 = 1.6, XL = 4.7, YL = .62;                                                  // fundo do vaso; eixo da válvula de nível

export async function criarCena(tela, rotulos, nomes, aoTocar) {
  const movel = matchMedia('(max-width: 800px), (pointer: coarse)').matches, cena = new T.Scene(); cena.background = new T.Color('#e6e6e6');
  const r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); let pr = Math.min(devicePixelRatio, 1.5); r.setPixelRatio(pr); r.toneMapping = T.NeutralToneMapping;
  const pm = new T.PMREMGenerator(r); cena.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; cena.environmentIntensity = .55; pm.dispose();
  const cam = new T.PerspectiveCamera(34, 1, .05, 120), ctl = new T.OrbitControls(cam, tela); ctl.enableDamping = true; ctl.enablePan = false; ctl.maxPolarAngle = 1.6;
  const sol = new T.DirectionalLight('#fff', 2.1); sol.position.set(-4, 9, 8); cena.add(sol, new T.HemisphereLight('#fff', '#999', .55));
  if (!movel) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.target.position.set(1, 1.5, 0); cena.add(sol.target); Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 26 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .015; }
  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .8, ...o }), leve = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o }), caixa = (l, a, p, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(l, a, p), m); o.position.set(x, y, z); cena.add(o); return o; };
  const chao = caixa(60, .1, 40, 1, -.05, 0, leve('#d9d9d9')); chao.receiveShadow = true;
  const carga = new T.GLTFLoader(), [sep, val] = await Promise.all(['separador', 'valvula'].map(async (n) => (await carga.loadAsync(new URL('../modelos/' + n + '.glb', import.meta.url).href)).scene));
  val.name = 'ValvulaNivel'; val.position.set(XL, YL, 0); cena.add(sep, val); for (const g of [sep, val]) g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const p = (n) => cena.getObjectByName(n), [haste, mola, hGas, pont, sdv] = ['PIV_Haste', 'PIV_Mola', 'PIV_HasteGas', 'PIV_Ponteiro', 'PIV_SDV'].map(p), yG = hGas.position.y;
  // líquido no vaso: a secção é o segmento de círculo exato para cada nível
  const N = 18, liqG = new T.BoxGeometry(3.98, 1, 1, 1, N, 1), pos = liqG.attributes.position, base = Float32Array.from(pos.array), liq = new T.Mesh(liqG, mat('#161616', { roughness: .22, metalness: .1 })), topo = caixa(3.98, .012, 1, 0, 0, 0, mat('#4a4a4a', { roughness: .15 })); liq.position.y = Y0; cena.add(liq); liq.receiveShadow = true; let hAnt = -1;
  function enche(h) { if (Math.abs(h - hAnt) < 4e-4) return; hAnt = h; liq.visible = topo.visible = h > .004; for (let i = 0; i < pos.count; i++) { const y = (base[3 * i + 1] + .5) * h, w = largura(y, VASO.D) / 2 * .992; pos.setXYZ(i, base[3 * i], y, Math.sign(base[3 * i + 2]) * w); } pos.needsUpdate = true; liqG.computeVertexNormals(); topo.position.y = Y0 + h; topo.scale.z = Math.max(.02, largura(h, VASO.D) * .985); }
  const vidro = caixa(.05, 1.2, .012, 2.75, Y0 + .6, .112, leve('#fafafa')), col = new T.Mesh(new T.BoxGeometry(.05, 1, .012).translate(0, .5, 0), leve('#101010')); col.position.set(2.75, Y0, .116); cena.add(col);
  // partículas
  let sem = 7; const acaso = () => (sem = sem * 48271 % 2147483647) / 2147483647, O = new T.Object3D(), conta = (raio, m, n) => { const i = new T.InstancedMesh(new T.SphereGeometry(raio, 8, 6), m, n); i.frustumCulled = false; i.userData.f = Array.from({ length: n }, () => [acaso(), acaso(), acaso()]); cena.add(i); return i; }, poe = (m, i, v, e) => { O.position.copy(v); O.scale.setScalar(e); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
  const escuro = leve('#0a0a0a'), branco = new T.MeshBasicMaterial({ color: '#fff' }), gotas = conta(.02, escuro, 70), gas = conta(.018, branco, 90), corte = conta(.012, escuro, 90), saidaG = conta(.03, branco, 40);
  const linha = (pts) => { const v = pts.map((a) => new T.Vector3(...a)), d = [0]; for (let i = 1; i < v.length; i++) d.push(d[i - 1] + v[i].distanceTo(v[i - 1])); return { v, d, L: d.at(-1) }; }, em = (l, u, a) => { const s = u * l.L; let i = 1; while (i < l.d.length - 1 && l.d[i] < s) i++; return a.lerpVectors(l.v[i - 1], l.v[i], (s - l.d[i - 1]) / (l.d[i] - l.d[i - 1])); };
  const cPlaca = [[2.31, YL], [2.52, YL], [2.6, YL], [2.68, YL], [2.89, YL]], cValv = [[-.35, 0], [-.17, -.02], [-.08, -.08], [0, -.05], [0, .03], [.09, .08], [.17, .02], [.35, 0]].map(([x, y]) => [XL + x, YL + y]);
  // vistas
  let vista = 'geral', alvo = null, dest = null, W = 0, H = 0, tl = 0, tg = 0, nQ = 0, tQ = 0, mA = 0, prA = 0, fixo = false, sdvR = 0, ant = {}; const v3 = new T.Vector3();
  const V = { geral: { o: [.7, 3.9, 14.6], a: [.75, 2.35, 0], w: 1.72 }, nivel: { o: [3.7, 2.7, 5.2], a: [2.75, 2.2, 0], w: .95 }, gas: { o: [1.6, 4.3, 9], a: [1.75, 3.5, 0], w: 1.7 }, caudal: { o: [2.15, 1.45, 2.5], a: [2.62, .95, 0], w: .95 }, valvula: { o: [5.05, 1.6, 3.3], a: [4.76, 1.24, 0], w: .72 } };
  function irPara(n, ja) { if (!V[n]) return; vista = n; const v = V[n], f = Math.max(1, v.w / cam.aspect), a = new T.Vector3(...v.a), o = new T.Vector3(...v.o).sub(a).multiplyScalar(f).add(a); ctl.minDistance = 1; ctl.maxDistance = 45; if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { cam.position.copy(o); ctl.target.copy(a); alvo = null; } else alvo = { a, o, t: 0, o0: cam.position.clone(), a0: ctl.target.clone() }; montaRotulos(); }
  let rot = []; const novo = (txt, a, cls = 'centro') => { const e = document.createElement('span'); e.className = 'rotulo ' + cls; e.textContent = txt; rotulos.append(e); const o = { e, pos: a.isVector3 ? a : new T.Vector3(...a) }; rot.push(o); return o; };
  function montaRotulos() {
    rotulos.replaceChildren(); rot = []; if (vista === 'geral' && !dest) { novo('Entrada', [-4, 3.72, 0]); novo('Gás', [5.4, 4.02, 0]); novo('Líquido', [5.7, .95, 0]); novo('Nível', [2.75, 3.22, 0]); novo('Pressão', [.2, 3.78, 0]); }
    if (vista === 'nivel') { for (const [t, y] of [['100 %', 1.2], ['50 %', .6], ['0 %', 0]]) novo(t, [2.56, Y0 + y, .1], 'esq'); novo('Visor', [2.75, 3.16, 0]); novo('Transmissor', [3.35, 1.98, 0]); novo('Lado do gás', [3.74, 2.4, 0], ''); novo('Lado do líquido', [2.38, 1.24, 0], 'esq'); }
    if (vista === 'gas' && !dest) { novo('Segurança', [-.55, 3.86, 0], 'esq'); novo('Transmissor', [.2, 3.72, 0]); novo('Manómetro', [.72, 3.1, 0], ''); novo('Válvula de pressão', [4.3, 5, 0]); }
    if (vista === 'caudal' && !dest) { novo('Antes: mais pressão', [2.38, .34, .1]); novo('Depois: menos', [2.86, .34, .1]); novo('Placa com furo', [2.6, .92, .1], ''); novo('Transmissor', [2.78, 1.3, .1], ''); }
    if (vista === 'valvula' && !dest) { novo('Mola', [XL + .13, YL + 1.17, .05], ''); novo('Membrana', [XL - .33, YL + 1.0, .05], 'esq'); novo('Posicionador', [XL + .36, YL + .64, .1], ''); novo('Haste', [XL - .15, YL + .5, .05], 'esq'); novo('Obturador', [XL + .24, YL + .16, .05], ''); novo('Sede', [XL - .24, YL - .16, .05], 'esq'); }
    if (dest) destacar(dest.nome, dest.txt);
  }
  const preto = mat('#050505', { roughness: .45, metalness: .2 });
  function destacar(nome, txt, foco) {
    if (dest) { for (const [o, m] of dest.l) o.material = m; dest.r?.e.remove(); rot = rot.filter((x) => x !== dest.r); dest = null; r.shadowMap.needsUpdate = true; } if (!nome) { return; } const g = p(nome); if (!g) return; if (foco) { rotulos.replaceChildren(); rot = []; }
    const l = []; g.traverse((o) => { if (o.isMesh) { l.push([o, o.material]); o.material = preto; } }); const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()); c.y = b.max.y + .12; dest = { nome, txt, l, r: novo(txt, c, 'centro forte') };
    if (foco) { const a = b.getCenter(new T.Vector3()), t = b.getSize(v3).length(), d = Math.max(3.2, t * 2 * Math.max(1, .9 / cam.aspect)); alvo = { a, o: a.clone().addScaledVector(new T.Vector3(-.12, .25, 1).normalize(), d), t: 0, o0: cam.position.clone(), a0: ctl.target.clone() }; }
  }
  const raio = new T.Raycaster(); let ini; tela.addEventListener('pointerdown', (e) => { ini = [e.clientX, e.clientY]; alvo = null; });
  tela.addEventListener('pointerup', (e) => { if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6) return; const q = tela.getBoundingClientRect(); raio.setFromCamera(new T.Vector2((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2), cam); let o = raio.intersectObjects([sep, val], true)[0]?.object; while (o && !nomes.has(o.name)) o = o.parent; if (o) aoTocar(o.name); });
  function tamanho() { const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!alvo) irPara(vista, true); } new ResizeObserver(tamanho).observe(tela);
  function quadro(dt, s, L, vel = 1) {
    if (!W) tamanho(); if (!W) return;
    if (document.visibilityState === 'visible' && dt < .5) { nQ++; tQ += dt; if (nQ === 45) { const m = tQ / nQ; nQ = tQ = 0; const poeR = (x) => { pr = x; r.setPixelRatio(pr); r.setSize(W, H, false); }; if (mA && m > mA * .88) { poeR(prA); mA = 0; fixo = true; } else if (!fixo && m > .036 && pr > .8) { mA = m; prA = pr; poeR(Math.max(.8, pr * .75)); } else mA = 0; } }
    dt = Math.min(dt, .1); const anda = vel ? 1 : 0, ab = s.lv / 100, k = (x) => Math.min(1.8, x); enche(s.h); col.scale.y = Math.max(.001, Math.min(VASO.D, s.h));
    haste.position.y = ab * .07; mola.scale.y = 1 - ab * .07 / .245; hGas.position.y = yG + s.pv / 100 * .07; pont.rotation.z = (225 - 270 * Math.min(1.05, s.p / 25e5) - 90) * Math.PI / 180; const a = s.sdv ? 0 : Math.PI / 2; sdvR += (a - sdvR) * Math.min(1, dt * 5); sdv.rotation.y = sdvR;
    const m = [Math.round(s.lv), Math.round(s.pv), s.sdv].join(); ant.q = (ant.q ?? 0) + 1; if (m !== ant.m && ant.q % 6 === 0) { r.shadowMap.needsUpdate = true; ant.m = m; }
    const ve = k(L.qe / VASO.q), vs = k((L.qs ?? 0) / VASO.q), vg = k((L.qg ?? 0) / VASO.g); tl += dt * ve * anda; ant.s = (ant.s ?? 0) + dt * vs * anda; tg += dt * vg * anda;
    // entrada: o líquido cai da chapa; o gás segue por cima até à saída
    gotas.userData.f.forEach(([x, b, c], i) => { const u = (x + tl * .8) % 1, y1 = Y0 + s.h, y0 = 2.47; v3.set(-1.5 + (b * 2 - 1) * (.24 + u * .1), y0 - (y0 - y1) * u * u, .3 - c * .5); poe(gotas, i, v3, L.qe > 0 && y1 < y0 && Math.abs(v3.z) < largura(v3.y - Y0, VASO.D) / 2 ? 1 : 0); }); gotas.instanceMatrix.needsUpdate = true;
    gas.userData.f.forEach(([x, b, c], i) => { const u = (x + tg * .22) % 1, y1 = Y0 + s.h + .05, y = Math.max(y1, 2.72 - b * (2.72 - y1) * Math.sin(Math.PI * Math.min(1, u * 1.15))); v3.set(-1.25 + u * 2.15, Math.min(2.72, y), .28 - c * .45); poe(gas, i, v3, y1 < 2.7 && vg > .02 ? .5 + .5 * c : 0); }); gas.instanceMatrix.needsUpdate = true;
    // nos cortes da placa e da válvula vê-se o líquido passar e apertar
    corte.userData.f.forEach(([x, b, c], i) => { const pl = i < 45, l = pl ? lP : lV, u = (x + ant.s * (pl ? .55 : .42)) % 1, e = pl ? 1 - .5 * Math.exp(-(((u - .55) / .17) ** 2)) : 1 - .72 * Math.exp(-(((u - .5) / .16) ** 2)); em(l, u, v3); v3.y += (b * 2 - 1) * .06 * e; v3.z += (c - .5) * .03; poe(corte, i, v3, vs > .01 && (pl || ab > .01) ? 1 : 0); }); corte.instanceMatrix.needsUpdate = true;
    saidaG.count = s.psv ? 40 : 0; if (s.psv) { saidaG.userData.f.forEach(([x, b, c], i) => { const u = (x + performance.now() / 700) % 1; v3.set(-.77 + (b - .5) * .5 * u, 4.7 + u * 1.3, (c - .5) * .5 * u); poe(saidaG, i, v3, .7 + u * 2); }); saidaG.instanceMatrix.needsUpdate = true; }
    if (alvo) { alvo.t = Math.min(1, alvo.t + dt / 1.1); const e = 1 - (1 - alvo.t) ** 3; cam.position.lerpVectors(alvo.o0, alvo.o, e); ctl.target.lerpVectors(alvo.a0, alvo.a, e); if (alvo.t === 1) alvo = null; }
    ctl.update(); r.render(cena, cam);
    for (const o of rot) { v3.copy(o.pos).project(cam); const ok = v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1; o.e.style.opacity = ok ? 1 : 0; if (ok) o.e.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${Math.max(15, Math.min(H - 15, (1 - v3.y) / 2 * H)).toFixed(1)}px)`; }
  }
  const lP = linha(cPlaca.map(([x, y]) => [x, y, .02])), lV = linha(cValv.map(([x, y]) => [x, y, .03])); r.shadowMap.needsUpdate = true; tamanho();
  return { quadro, irPara, destacar, info: () => ({ ...r.info.render, pr }), medir(n = 40) { const g = r.getContext(), b = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { r.render(cena, cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); } return (performance.now() - t) / n; }, get vista() { return vista; } };
}
