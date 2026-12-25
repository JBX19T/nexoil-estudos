// Cena 3D: equipamento à superfície e o poço em corte por baixo. Recebe o estado do simulador e desenha-o.
import * as T from '../vendor/three/three.js';
import { trama, semWebGL } from '../perfuracao/cena.js';
import { POCO, TUBOS } from './sim.js'; import { BAR } from './calc.js'; export { semWebGL };
const R = 2.2, YB = -46, FUNDO_Y = -68, yDe = (h) => h < POCO.hBomba ? -2 - h / POCO.hBomba * 44 : YB - (h - POCO.hBomba) / (POCO.h - POCO.hBomba) * 18;   // escala comprimida; os últimos 200 m estão ampliados
const CAMADAS = [[-2, -14, 'topo'], [-14, -25, 'calcario'], [-25, -39, 'argila'], [-39, -48, 'areia'], [-48, -59.5, 'folhelho'], [-59.5, -67, 'gas'], [-67, -76, 'folhelho']];

export async function criarCena(tela, rotulos, nomes, aoTocar) {
  const movel = matchMedia('(max-width: 800px), (pointer: coarse)').matches, cena = new T.Scene(); cena.background = new T.Color('#e6e6e6');
  const r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); let pr = Math.min(devicePixelRatio, 1.5); r.setPixelRatio(pr); r.toneMapping = T.NeutralToneMapping;
  const pm = new T.PMREMGenerator(r); cena.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; cena.environmentIntensity = .55; pm.dispose();
  const cam = new T.PerspectiveCamera(34, 1, .3, 700), ctl = new T.OrbitControls(cam, tela); ctl.enableDamping = true; ctl.enablePan = false; ctl.maxPolarAngle = 1.62;
  const sol = new T.DirectionalLight('#fff', 2.2); sol.position.set(-18, 40, 34); cena.add(sol, new T.HemisphereLight('#fff', '#999', .5));
  if (!movel) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.target.position.set(-5, 0, 0); cena.add(sol.target); Object.assign(sol.shadow.camera, { left: -26, right: 24, top: 18, bottom: -18, near: 5, far: 110 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .04; }
  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .85, ...o }), leve = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o }), sup = new T.Group(), sub = new T.Group(); cena.add(sup, sub);
  const caixa = (g, x0, x1, y0, y1, z0, z1, m) => { const o = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o; };
  const coluna = (x0, x1, z0, z1, m, g = sub) => { const o = new T.Mesh(new T.BoxGeometry(x1 - x0, 1, z1 - z0).translate((x0 + x1) / 2, -.5, (z0 + z1) / 2), m); o.entre = (y1, y0) => { o.visible = y1 - y0 > .01; o.position.y = y1; o.scale.y = Math.max(.01, y1 - y0); }; g.add(o); return o; };
  const X0 = -26, X1 = 17, Z0 = -11; caixa(sup, X0, X1, -2, 0, Z0, 9, leve('#cfcfcf')).receiveShadow = true;
  for (const [y1, y0, t] of CAMADAS) { const tx = trama(t); for (const [a, b] of y1 <= -68 ? [[X0, X1]] : [[X0, -R - .75], [R + .75, X1]]) { const u = tx.clone(); u.needsUpdate = true; u.repeat.set((b - a) / 7, (y1 - y0) / 7); u.offset.set(a / 7, y0 / 7); caixa(sub, a, b, y0, y1, Z0, 0, leve('#fff', { map: u })); } if (y1 < -2) caixa(sub, X0, X1, y1 - .06, y1 + .06, .01, .04, leve('#111')); }
  caixa(sub, -R - .75, R + .75, -76, FUNDO_Y, Z0, 0, leve('#a9a9a9'));
  // revestimento, cimento, tubagem e fluidos: metade de trás e as faces do corte
  const meia = (g, raio, m) => { const o = new T.Mesh(new T.CylinderGeometry(raio, raio, 1, 28, 1, true, Math.PI / 2, Math.PI).translate(0, -.5, 0), m); o.entre = (y1, y0) => { o.position.y = y1; o.scale.y = y1 - y0; }; g.add(o); return o; };
  const cimento = leve('#8d8d8d'), aco = mat('#f4f4f4', { metalness: .35, roughness: .4 }), escuro = leve('#1d1d1d'), claro = leve('#bdbdbd'); for (const s of [-1, 1]) { const a = (x, w, z, m) => caixa(sub, Math.min(s * x, s * (x + w)), Math.max(s * x, s * (x + w)), FUNDO_Y, -2, -.6, z, m); a(R, .3, .1, aco); a(R + .3, .45, .02, cimento); }
  meia(sub, R, leve('#747474', { side: T.BackSide })).entre(-2, FUNDO_Y); caixa(sub, -R - .3, R + .3, FUNDO_Y - .5, FUNDO_Y, -.6, .1, cimento);
  const poco = coluna(-R, R, -1.9, -1.35, escuro), conclusao = coluna(-R, R, -1.88, -1.36, claro), tub = new T.Group(); sub.add(tub);
  const tubTras = meia(tub, 1.1, mat('#d4d4d4', { side: T.DoubleSide, metalness: .3, roughness: .5 })), tubE = coluna(-1.1, -.93, -.3, .14, aco, tub), tubD = coluna(.93, 1.1, -.3, .14, aco, tub), tubLiq = coluna(-.92, .92, -.75, -.6, escuro, tub);
  const packer = [-1, 1].map((s) => caixa(sub, Math.min(s * 1.1, s * R), Math.max(s * 1.1, s * R), -44.9, -43.6, -1.3, .1, mat('#0c0c0c'))), hastes = coluna(-.12, .12, -.24, 0, mat('#ededed', { metalness: .6, roughness: .35 }));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const c = new T.Mesh(new T.CylinderGeometry(.02, .24, 2.6, 10).rotateZ(-s * Math.PI / 2), leve('#0a0a0a')); c.position.set(s * (R + 1.2), -60.6 - i * 1.1, .02); sub.add(c); }
  // partículas
  let sem = 7; const acaso = () => (sem = (sem * 48271) % 2147483647) / 2147483647, O = new T.Object3D(), conta = (g, m, n, pai) => { const i = new T.InstancedMesh(g, m, n); i.frustumCulled = false; i.userData.f = Array.from({ length: n }, () => [acaso(), acaso(), acaso()]); pai.add(i); return i; }, poe = (m, i, x, y, z, e) => { O.position.set(x, y, z); O.scale.setScalar(e); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
  const bolha = new T.MeshBasicMaterial({ color: '#fff' }), bolhas = conta(new T.SphereGeometry(.2, 8, 6), bolha, 340, sub), inj = conta(new T.SphereGeometry(.17, 8, 6), bolha, 130, sub), gotas = conta(new T.IcosahedronGeometry(.17, 1), leve('#050505'), 120, sub), linhaP = conta(new T.IcosahedronGeometry(.14, 1), leve('#0a0a0a'), 70, sup), linhaG = conta(new T.IcosahedronGeometry(.13, 1), bolha, 60, sup);
  // modelos feitos no Blender
  const carga = new T.GLTFLoader(), [jack, arv, inst, fundo] = await Promise.all(['balancim', 'arvore', 'instalacoes', 'fundo'].map(async (n) => (await carga.loadAsync(new URL('../modelos/' + n + '.glb', import.meta.url).href)).scene));
  sup.add(jack, arv, inst); sub.add(fundo); sup.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.castShadow = o.receiveShadow = true; }); const p = (n) => sup.getObjectByName(n) ?? fundo.getObjectByName(n);
  const grupo = (y, ns) => { const g = new T.Group(); g.position.y = y; for (const n of ns) g.add(fundo.getObjectByName(n)); sub.add(g); return g; }, YBCS = YB - 6.4, gBal = grupo(YB, ['CamisaBomba', 'PIV_BolaFixa', 'PIV_Embolo']), gBcs = grupo(YBCS, ['MotorBCS', 'ProtetorBCS', 'AdmissaoBCS', 'CorpoBCS', 'PIV_Rotor', 'CaboBCS']), gGas = grupo(yDe(POCO.hValvula), ['MandrilGas']);
  const cabo = caixa(sub, 1.14, 1.3, YBCS + 12, -2, -.2, .1, mat('#0c0c0c')), liqBaixo = coluna(-.69, .69, -.35, -.3, escuro, gBal), liqCima = coluna(-.69, .69, -.35, -.3, escuro, gBal), [viga, man, biela, caboJ, haste, embolo, bolaF, bolaV, rotor] = ['PIV_Viga', 'PIV_Manivela', 'PIV_Biela', 'PIV_CaboJack', 'PIV_Haste', 'PIV_Embolo', 'PIV_BolaFixa', 'PIV_BolaViagem', 'PIV_Rotor'].map((n) => cena.getObjectByName(n)), yF = bolaF.position.y, yV = bolaV.position.y;
  // caminhos à superfície, em coordenadas do Blender (x, y, z para cima)
  const P3 = (a) => new T.Vector3(a[0], a[2], -a[1]), linha = (pts) => { const v = pts.map(P3), d = [0]; for (let i = 1; i < v.length; i++) d.push(d[i - 1] + v[i].distanceTo(v[i - 1])); return { v, d, L: d.at(-1) }; }, em = (l, u, a) => { const s = u * l.L; let i = 1; while (i < l.d.length - 1 && l.d[i] < s) i++; return a.lerpVectors(l.v[i - 1], l.v[i], (s - l.d[i - 1]) / (l.d[i] - l.d[i - 1])); };
  const resto = [[-7.4, 0, .95], [-7.4, 1.6, .95], [-7.4, 1.6, 2.3], [-8.7, 1.6, 2.3]], cam1 = { arv: linha([[0, 0, .3], [0, 0, 2.26], [-1.75, 0, 2.26], [-1.75, 0, .95], ...resto]), jack: linha([[0, 0, .3], [0, 0, 1.32], [-2.2, 0, 1.32], [-2.2, 0, .95], ...resto]) }, cOleo = linha([[-13.2, 1.6, 1.1], [-13.2, 1.6, .4], [-13.2, -.6, .4], [-16.4, -.6, .4], [-16.4, 1.4, .4], [-17, 1.4, .4]]), cGas = linha([[-13.1, 1.6, 3.1], [-13.1, 1.6, 3.9], [-13.1, 6.2, 3.9], [-22, 6.2, 3.9]]), cInj = linha([[-4.4, 5.3, .5], [-4.4, 3.6, .5], [0, 3.6, .5], [0, .3, .5]]);
  let vista = 'superficie', metodo = '', alvo = null, dest = null, tubo = -1, fluxo = 0, gasF = 0, giro = 0, tS = 0, nQ = 0, tQ = 0, mA = 0, prA = 0, fixo = false, W = 0, H = 0; const v3 = new T.Vector3();
  const V = () => ({
    superficie: { o: [2, 11, 40], a: [-5.5, 2.4, 0], w: 1.75 }, maquina: metodo === 'balancim' ? { o: [-5, 5.6, 19], a: [4.2, 3.5, 0], w: 1.15 } : { o: [-2.8, 3.3, 8.4], a: [-.6, 2, 0], w: .95 }, separador: { o: [-9.6, 3.9, 10.5], a: [-11.4, 1.9, -1.6], w: 1.2 },
    poco: { o: [7, -38, 126], a: [2, -40.5, 0], w: .5 }, bomba: { balancim: { o: [4, -40.5, 21], a: [0, -42.4, 0], w: .62 }, bcs: { o: [5, -44.5, 28], a: [0, -46.4, 0], w: .62 }, gas: { o: [3.5, -41, 17], a: [.2, -42.2, 0], w: .72 }, natural: { o: [3.5, -41, 19], a: [0, -43, 0], w: .72 } }[metodo || 'natural'], fundo: { o: [6, -58, 30], a: [0, -61, 0], w: .95 },
  })[vista];
  function irPara(n, ja) { vista = n; const v = V(), f = Math.max(1, v.w / cam.aspect), a = new T.Vector3(...v.a), o = new T.Vector3(...v.o).sub(a).multiplyScalar(f).add(a); ctl.minDistance = 4; ctl.maxDistance = 260; if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { cam.position.copy(o); ctl.target.copy(a); alvo = null; } else alvo = { a, o, t: 0, o0: cam.position.clone(), a0: ctl.target.clone() }; montaRotulos(); }
  let rot = [], rNivel = null; const novo = (txt, pos, cls = '') => { const e = document.createElement('span'); e.className = 'rotulo ' + cls; e.textContent = txt; rotulos.append(e); const o = { e, pos }; rot.push(o); return o; }, dir = (t, x, y) => novo(t, new T.Vector3(x, y, .1)), esq = (t, x, y) => novo(t, new T.Vector3(x, y, .1), 'esq');
  function montaRotulos() {
    rotulos.replaceChildren(); rot = []; rNivel = null; const bal = metodo === 'balancim', bcs = metodo === 'bcs', bomba = bal || bcs;
    if (vista === 'poco') { esq('Tubagem', -3.4, -12); dir(metodo === 'gas' ? 'Gás no anular' : 'Anular', 3.4, -20); esq(bal ? 'Bomba de fundo' : bcs ? 'Bomba submersível' : 'Packer', -3.4, bomba ? -45 : -44.2); if (metodo === 'gas') dir('Válvula de gas lift', 3.4, yDe(POCO.hValvula)); dir('Rocha selo', 7, -54); dir('Reservatório', 7, -63.2); esq('Perfurações', -5, -63.2); if (bomba) rNivel = esq('Nível do líquido', -3.4, -10); }
    if (vista === 'bomba') {
      if (bal) { dir('Êmbolo', 1.1, YB + 3.4).segue = embolo; esq('Válvula de viagem', -1.1, YB + 2.1).segue = embolo; dir('Válvula fixa', 1.1, YB + 1); esq('Camisa', -1.1, YB + 7.2); dir('Líquido que entra', 1.1, YB - 1.2); }
      else if (bcs) { dir('Andares da bomba', 1.6, YBCS + 9.4); dir('Admissão', 1.6, YBCS + 6.4); dir('Protetor', 1.6, YBCS + 5); dir('Motor', 1.6, YBCS + 2); esq('Líquido passa e arrefece', -1.3, YBCS + 2.8); }
      else { esq(metodo === 'gas' ? 'Gás desce pelo anular' : 'Anular fechado', -1.5, -39.5); if (metodo === 'gas') dir('Válvula de gas lift', 2.4, yDe(POCO.hValvula)); dir('Packer', 2.4, -44.2); }
    }
    if (vista === 'fundo') { dir('Rocha selo', 5.6, -56); dir('Reservatório', 5.6, -64); esq('Perfurações', -5, -60.6); }
    if (vista === 'maquina' && !dest) { const t = (x, a) => novo(x, P3(a), 'centro'); if (bal) { t('Cabeça de cavalo', [-.9, 0, 7.9]); t('Viga', [4.4, 0, 7.2]); t('Contrapesos', [6.5, -1.4, .9]); t('Haste polida', [-1.3, 0, 3.1]); t('Caixa de empanque', [-1.5, 0, 2.3]); } else { t('Manómetro', [0, 0, 4.1]); t('Válvulas mestras', [1.2, 0, 1.5]); t('Válvula lateral', [-.65, 0, 2.75]); t('Estrangulador', [-1.9, 0, 2.75]); } }
    if (vista === 'separador') { const t = (x, a) => novo(x, P3(a), 'centro'); t('Gás', [-11, .7, 2.65]); t('Petróleo', [-10.6, .7, 1.95]); t('Água', [-10.6, .7, 1.48]); t('Vertedouro', [-12.5, .5, 2.45]); }
    if (dest) destacar(dest.nome, dest.txt);
  }
  const preto = mat('#050505', { roughness: .45, metalness: .2 });
  function destacar(nome, txt, foco) {
    if (dest) { for (const [o, m] of dest.l) o.material = m; dest.r?.e.remove(); rot = rot.filter((x) => x !== dest.r); dest = null; r.shadowMap.needsUpdate = true; } if (!nome) return; const g = p(nome); if (!g) return; if (foco && vista === 'maquina') { rotulos.replaceChildren(); rot = []; }
    const l = []; g.traverse((o) => { if (o.isMesh) { l.push([o, o.material]); o.material = preto; } }); const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()); c.y = b.max.y + .35; dest = { nome, txt, l, r: novo(txt, c, 'centro forte') };
    if (foco) { const a = b.getCenter(new T.Vector3()), t = b.getSize(v3).length(), d = Math.max(7, t * 2.1 * Math.max(1, .9 / cam.aspect)), n = new T.Vector3(-.25, .28, 1).normalize(); if (['Compressor', 'QuadroBCS', 'LinhaInjecao'].includes(nome)) n.set(.3, .5, 1).normalize(); alvo = { a, o: a.clone().addScaledVector(n, d), t: 0, o0: cam.position.clone(), a0: ctl.target.clone() }; }
  }
  const raio = new T.Raycaster(); let ini; tela.addEventListener('pointerdown', (e) => { ini = [e.clientX, e.clientY]; alvo = null; });
  tela.addEventListener('pointerup', (e) => { if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6) return; const q = tela.getBoundingClientRect(); raio.setFromCamera(new T.Vector2((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2), cam); const ve = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; let o = raio.intersectObjects([jack, arv, inst], true).find((x) => ve(x.object))?.object; while (o && !nomes.has(o.name)) o = o.parent; if (o) aoTocar(o.name); });
  function tamanho() { const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!alvo) irPara(vista, true); } new ResizeObserver(tamanho).observe(tela);
  function monta(m) {                                                                                 // mostra só o equipamento do método escolhido
    metodo = m; const bal = m === 'balancim', bcs = m === 'bcs', gas = m === 'gas'; jack.visible = gBal.visible = hastes.visible = bal; arv.visible = !bal; gBcs.visible = cabo.visible = bcs; gGas.visible = inj.visible = gas; for (const n of ['Compressor', 'LinhaInjecao']) p(n).visible = gas; p('QuadroBCS').visible = bcs; packer.forEach((x) => x.visible = !bal && !bcs);
    const y0 = bal ? YB + 7.6 : bcs ? YBCS + 12.2 : YB - 2; for (const x of [tubTras, tubE, tubD, tubLiq]) x.entre(-2, y0); tub.y0 = y0; r.shadowMap.needsUpdate = true; irPara(vista, !W);
  }
  function quadro(dt, s, L, q) {                                                                       // q: movimento da bomba de balanço (criarMaquina)
    if (!W) tamanho(); if (!W) return; if (s.metodo !== metodo) monta(s.metodo);
    if (document.visibilityState === 'visible' && dt < .5) { nQ++; tQ += dt; if (nQ === 45) { const m = tQ / nQ; nQ = tQ = 0; const poeR = (x) => { pr = x; r.setPixelRatio(pr); r.setSize(W, H, false); }; if (mA && m > mA * .88) { poeR(prA); mA = 0; fixo = true; } else if (!fixo && m > .036 && pr > .8) { mA = m; prA = pr; poeR(Math.max(.8, pr * .75)); } else mA = 0; } }
    dt = Math.min(dt, .1); const v = L.q * 86400 / 150, bal = metodo === 'balancim', bomba = bal || metodo === 'bcs', aSup = vista === 'superficie' || vista === 'maquina' || vista === 'separador', corre = L.q > 0; if (s.tubo !== tubo) { tubo = s.tubo; const e = [.72, .84, 1, 1.22][tubo]; tub.scale.set(e, 1, e); }
    // líquido no poço: até ao packer, ou até ao nível dinâmico quando há bomba
    const yN = bomba ? Math.min(-3, yDe(corre ? L.nivel ?? 0 : Math.max(0, POCO.h - s.pr / (850 * 9.81)))) : -44.9; poco.entre(yN, FUNDO_Y); conclusao.entre(-2, yN); conclusao.material = metodo === 'natural' ? claro : leveG; if (rNivel) rNivel.pos.y = yN;
    if (bal) {
      viga.rotation.z = q.t; man.rotation.z = q.fi; biela.position.set(q.B[0], q.B[1], 0); biela.rotation.z = Math.atan2(q.E[1] - q.B[1], q.E[0] - q.B[0]) - Math.PI / 2; haste.position.y = 2.75 + q.disp; caboJ.scale.y = BAR.P[1] - haste.position.y;
      const ye = 1.45 + q.disp * 1.05; embolo.position.y = ye; hastes.entre(-.5, YB + ye + 3.3); const k = Math.min(1, dt * 14); bolaF.position.y += ((q.anda && q.sobe ? yF + .22 : yF) - bolaF.position.y) * k; bolaV.position.y += ((q.anda && !q.sobe && q.carga === 0 ? yV + .5 : yV) - bolaV.position.y) * k;
      const curso = q.disp / Math.max(.01, q.frac || 1); liqBaixo.entre(Math.min(ye, 1.45 + q.liq * curso * 1.05), .95); liqCima.entre(7.6, ye + .5);
      if (q.anda && aSup && (tS += dt) > .05) { tS = 0; r.shadowMap.needsUpdate = true; }
    }
    if (metodo === 'bcs' && corre) { giro += dt * s.f * .35; rotor.rotation.y = giro; }
    fluxo += dt * v; gasF += dt * (L.inj > 0 ? 1 : 0);
    // bolhas: aparecem onde o gás já saiu do petróleo e aumentam para cima
    const y0 = tub.y0 ?? YB, alt = -2 - y0, pf = L.perfil, na = (y) => { if (!pf) return 0; const h = (-2 - y) / 44 * POCO.hBomba, i = Math.min(pf.length - 1, Math.max(0, h / POCO.hBomba * (pf.length - 1))), a = Math.floor(i), b = Math.min(pf.length - 1, a + 1); return pf[a].a + (pf[b].a - pf[a].a) * (i - a); }, larg = .78 * tub.scale.x;
    bolhas.userData.f.forEach(([a, b, c], i) => { const y = y0 + ((a * alt + fluxo * 7) % alt), f = corre ? na(y) : 0; poe(bolhas, i, (b * 2 - 1) * larg, y, -.5 + c * .35, c < f * 1.25 ? .45 + f * .95 : 0); }); bolhas.instanceMatrix.needsUpdate = true;
    if (metodo === 'gas') { const yv = yDe(POCO.hValvula), n = L.inj > 0 ? Math.round(25 + Math.min(1, L.inj * 86400 / 80000) * 105) : 0; inj.count = n; for (let i = 0; i < n; i++) { const [a, b, c] = inj.userData.f[i], h = -2 - yv, u = (a * h + gasF * 7) % h, s2 = b < .5 ? -1 : 1; poe(inj, i, s2 * (1.3 * Math.max(1, tub.scale.x) + ((b * 2) % 1) * .55), -2 - u, -.35 + c * .3, .8); } inj.instanceMatrix.needsUpdate = true; }
    gotas.count = corre ? 120 : 0; for (let i = 0; i < gotas.count; i++) { const [a, b, c] = gotas.userData.f[i], s2 = i % 2 ? 1 : -1, u = (a * 9 + fluxo * 1.6) % 9; poe(gotas, i, s2 * (R + .9 + 9 - u), -60.1 - b * 6.4, .1 + c * .08, .35 + (u / 9) * .65); } gotas.instanceMatrix.needsUpdate = true;
    if (aSup) { const l1 = bal ? cam1.jack : cam1.arv, on = corre ? 1 : 0; for (let i = 0; i < 70; i++) { const l = i < 46 ? l1 : cOleo, k = i < 46 ? i / 46 : (i - 46) / 24; em(l, (k + fluxo * 2.2 / l.L) % 1, v3); poe(linhaP, i, v3.x, v3.y, v3.z, on); } linhaP.instanceMatrix.needsUpdate = true; for (let i = 0; i < 60; i++) { const g = i >= 34, l = g ? cInj : cGas; em(l, ((g ? (i - 34) / 26 : i / 34) + (g ? gasF : fluxo) * 2.6 / l.L) % 1, v3); poe(linhaG, i, v3.x, v3.y, v3.z, (g ? L.inj > 0 : corre) ? 1 : 0); } linhaG.instanceMatrix.needsUpdate = true; }
    if (alvo) { alvo.t = Math.min(1, alvo.t + dt / 1.1); const e = 1 - (1 - alvo.t) ** 3; cam.position.lerpVectors(alvo.o0, alvo.o, e); ctl.target.lerpVectors(alvo.a0, alvo.a, e); if (alvo.t === 1) alvo = null; }
    ctl.update(); r.render(cena, cam);
    for (const o of rot) { v3.copy(o.pos); if (o.segue) v3.y += o.segue.position.y - 1.45; v3.project(cam); const ok = v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1; o.e.style.opacity = ok ? 1 : 0; if (ok) o.e.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${Math.max(15, Math.min(H - 15, (1 - v3.y) / 2 * H)).toFixed(1)}px)`; }
  }
  const leveG = leve('#9a9a9a'); r.shadowMap.needsUpdate = true; tamanho();
  return { quadro, irPara, destacar, info: () => ({ ...r.info.render, pr }), medir(n = 40) { const g = r.getContext(), b = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { r.render(cena, cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); } return (performance.now() - t) / n; }, get vista() { return vista; } };
}
