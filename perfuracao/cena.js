// Cena 3D: a sonda à superfície e o poço em corte por baixo. Recebe o estado do simulador e desenha-o.
import * as T from '../vendor/three/three.js';
import { CAMADAS } from './sim.js';
import { fmt } from '../nucleo/unidades.js';
const R = 1.6, yDe = (h) => h < 1500 ? -2 - h / 1500 * 16 : -18 - (h - 1500) / 1500 * 60;          // escala vertical comprimida, sobretudo no troço já revestido
export const semWebGL = () => { try { const c = document.createElement('canvas'); return !(c.getContext('webgl2')); } catch { return true; } };

export function trama(tipo) {                                                                             // símbolos geológicos usuais, a preto e branco
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), f = { argila: '#c9c9c9', areia: '#ececec', calcario: '#dcdcdc', folhelho: '#a9a9a9', gas: '#fafafa', topo: '#bdbdbd' }[tipo];
  g.fillStyle = f; g.fillRect(0, 0, 256, 256); g.strokeStyle = g.fillStyle = '#4a4a4a'; g.lineWidth = 3;
  if (tipo === 'areia' || tipo === 'gas') { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) { g.beginPath(); g.arc(r() * 256, r() * 256, 1.6 + r() * 1.6, 0, 7); g.fill(); } }
  else if (tipo === 'calcario') for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 64 + 1); g.lineTo(256, i * 64 + 1); for (let k = 0; k < 2; k++) { const x = k * 128 + (i % 2) * 64 + 2; g.moveTo(x, i * 64); g.lineTo(x, i * 64 + 64); } g.stroke(); }
  else { const d = tipo === 'folhelho' ? 22 : 42; for (let i = 0; i * d < 256; i++) for (let k = 0; k < 4; k++) { g.beginPath(); const x = k * 64 + (i % 2) * 32; g.moveTo(x, i * d + 6); g.lineTo(x + (tipo === 'folhelho' ? 50 : 24), i * d + 6); g.stroke(); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const TRAMA = ['argila', 'areia', 'calcario', 'folhelho', 'gas', 'folhelho'];

export async function criarCena(tela, rotulos, aoTocar) {
  const movel = matchMedia('(max-width: 800px), (pointer: coarse)').matches, cena = new T.Scene(), FUNDO = '#e6e6e6'; cena.background = new T.Color(FUNDO);
  const r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); let pr = Math.min(devicePixelRatio, 1.5); r.setPixelRatio(pr); r.toneMapping = T.NeutralToneMapping; r.localClippingEnabled = true;
  const pm = new T.PMREMGenerator(r); cena.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; cena.environmentIntensity = .55; pm.dispose();
  const cam = new T.PerspectiveCamera(34, 1, .3, 700), ctl = new T.OrbitControls(cam, tela); ctl.enableDamping = true; ctl.enablePan = false; ctl.maxPolarAngle = 1.62;
  const sol = new T.DirectionalLight('#fff', 2.2); sol.position.set(-40, 80, 55); cena.add(sol, new T.HemisphereLight('#fff', '#999', .5));
  if (!movel) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -45, right: 45, top: 55, bottom: -30, near: 10, far: 200 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; }
  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .85, ...o }), leve = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o }), superficie = new T.Group(), sub = new T.Group(), gBop = new T.Group(); cena.add(superficie, sub, gBop); gBop.visible = false;
  const caixa = (g, x0, x1, y0, y1, z0, z1, m) => { const o = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o; };
  const X0 = -17, X1 = 34, Z0 = -13; const chao = caixa(superficie, X0, X1, -2, 0, Z0, 21, leve('#cfcfcf')); chao.receiveShadow = true;
  // rocha: dois blocos por camada e um tampão ao centro que desaparece à medida que se perfura
  const corte = new T.Plane(new T.Vector3(0, -1, 0), 0), fatia = [{ topo: 0, base: 1500, t: 'topo' }, ...CAMADAS.map((c, i) => ({ ...c, t: TRAMA[i] }))];
  for (const c of fatia) {
    const y1 = yDe(c.topo), y0 = yDe(c.base), tx = trama(c.t);
    for (const [a, b, m] of [[X0, -R, leve('#fff')], [R, X1, leve('#fff')], [-R, R, leve('#fff', { clippingPlanes: [corte] })]]) {
      const t = tx.clone(); t.needsUpdate = true; t.repeat.set((b - a) / 7, (y1 - y0) / 7); t.offset.set(a / 7, y0 / 7); m.map = t; if (a === -R && c.topo === 0) continue; caixa(sub, a, b, y0, y1, Z0, 0, m);
    }
    caixa(sub, X0, X1, y1 - .06, y1 + .06, .01, .04, leve('#111')).visible = c.topo > 0;
  }
  const cil = (r0, r1, h, m, o = {}) => { const g = new T.CylinderGeometry(r0, r1, h, 24, 1, !!o.aberto, o.a0 ?? 0, o.a ?? Math.PI * 2); g.translate(0, -h / 2, 0); const x = new T.Mesh(g, m); sub.add(x); return x; };
  const parede = cil(R, R, 1, leve('#5b5b5b', { side: T.BackSide }), { aberto: true, a0: Math.PI / 2, a: Math.PI }), tubos = [-1, 1].map((s) => caixa(sub, s * R - (s > 0 ? .28 : 0), s * R + (s < 0 ? .28 : 0), yDe(1500), -2, -.5, .12, mat('#f8f8f8', { metalness: .3, roughness: .4 })));
  for (const s of [-1, 1]) { const sap = cil(.45, 0, 1.1, mat('#111')); sap.geometry = new T.CylinderGeometry(.5, .02, 1.1, 3); sap.position.set(s * (R + .25), yDe(1500) + .5, .05); sap.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; }
  const aco = mat('#d9d9d9', { metalness: .85, roughness: .32 }), coluna = cil(.55, .55, 1, aco), comando = cil(.86, .86, 5, mat('#a8a8a8', { metalness: .85, roughness: .35 })), marca = caixa(sub, .53, .6, -1, 0, -.07, .07, mat('#111')); marca.geometry.translate(0, 0, 0);
  const broca = new T.Group(); sub.add(broca);
  // partículas
  const conta = (g, m, n) => { const i = new T.InstancedMesh(g, m, n); i.frustumCulled = false; i.userData.f = Array.from({ length: n }, (_, k) => [((k * .618034) % 1), ((k * .754877) % 1), ((k * .569840) % 1)]); return i; }, O = new T.Object3D();
  const lama = conta(new T.IcosahedronGeometry(.14, 0), leve('#c4c4c4'), 200), detr = conta(new T.BoxGeometry(.3, .22, .26), leve('#1c1c1c'), 90), gas = conta(new T.SphereGeometry(.32, 10, 8), new T.MeshBasicMaterial({ color: '#fff' }), 130), volta = conta(new T.SphereGeometry(.3, 8, 6), leve('#111'), 110); sub.add(lama, detr, gas); superficie.add(volta);
  // modelos feitos no Blender
  const carga = new T.GLTFLoader(), abre = async (n) => (await carga.loadAsync(new URL('../modelos/' + n + '.glb', import.meta.url).href)).scene, [torre, mb, mbop] = await Promise.all(['torre', 'broca', 'bop'].map(abre));
  superficie.add(torre); broca.add(mb); mb.scale.setScalar(R * 1.9); mb.position.y = .12; gBop.add(mbop); torre.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const p = (n) => torre.getObjectByName(n) ?? mb.getObjectByName(n) ?? mbop.getObjectByName(n), bloco = p('PIV_Bloco'), rot = p('PIV_Coluna'), cabos = p('PIV_Cabos'), cones = [1, 2, 3].map((i) => p('PIV_Cone' + i)), q0 = cones.map((c) => c.quaternion.clone()), gav = ['PIV_GavetaTuboE', 'PIV_GavetaTuboD'].map(p), borr = p('PIV_Borracha'), pist = p('PIV_Pistao'), gx = gav.map((g) => g.position.x), py = pist.position.y;
  const Y = new T.Vector3(0, 1, 0), DQ = O.quaternion.clone(); r.shadowMap.needsUpdate = true;

  // caminho da lama à superfície (coordenadas do modelo no Blender: x, y, z para cima)
  const P3 = (a) => new T.Vector3(a[0], a[2], -a[1]), linha = (pts) => { const v = pts.map(P3), d = [0]; for (let i = 1; i < v.length; i++) d.push(d[i - 1] + v[i].distanceTo(v[i - 1])); return { v, d, L: d.at(-1) }; }, em = (l, u, alvo) => { const s = u * l.L; let i = 1; while (i < l.d.length - 1 && l.d[i] < s) i++; return alvo.lerpVectors(l.v[i - 1], l.v[i], (s - l.d[i - 1]) / (l.d[i] - l.d[i - 1])); };
  const regresso = linha([[.6, 0, .2], [.6, 0, 6.9], [3, 4.2, 6.7], [6.8, 9, 5.4], [11.2, 9, 4.1], [13.6, 9, 3.8], [15.6, 9, 2.1]]);
  let zb = 30, ida, vista = 'torre', alvo = null, fechoA = 0, fechoG = 0, dest = null, giro = 0, sobe = 0, fluxo = 0, circ = 0, ultimaSombra = 30, tSombra = 0, nQ = 0, tQ = 0, mAntes = 0, prAntes = 0, fixo = false;
  const V = {
    torre: { o: [70, 34, 84], a: [6, 24.5, 0], w: .95 }, piso: { o: [15, 15, 24], a: [0, 9.5, 0], w: 1.2 }, lama: { o: [36, 17, 24], a: [11, 4, -4.5], w: 1.5 },
    poco: { o: [7, -46, 108], a: [2, -48.5, 0], w: .5 }, broca: { o: [4, 3, 15], a: [0, 1.5, 0], w: .8, segue: true }, bop: { o: [2.6, 3.4, 8.6], a: [0, 2.35, 0], w: 1 },
  };
  function posVista(n, h) { const v = V[n], f = Math.max(1, v.w / cam.aspect), a = new T.Vector3(...v.a), o = new T.Vector3(...v.o); if (v.segue) { a.y += yDe(h); o.y += yDe(h); } return { a, o: o.sub(a).multiplyScalar(f).add(a) }; }
  let hAtual = 1500;
  function irPara(n, ja) { vista = n; const v = posVista(n, hAtual); gBop.visible = n === 'bop'; superficie.visible = sub.visible = n !== 'bop'; ctl.minDistance = n === 'bop' ? 4 : n === 'broca' ? 7 : 12; ctl.maxDistance = 260; if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { cam.position.copy(v.o); ctl.target.copy(v.a); alvo = null; } else alvo = { ...v, t: 0, o0: cam.position.clone(), a0: ctl.target.clone() }; montaRotulos(); }
  // rótulos em HTML por cima da cena
  let rot2 = []; const novoRot = (txt, pos, cls = '') => { const e = document.createElement('span'); e.className = 'rotulo ' + cls; e.textContent = txt; rotulos.append(e); const o = { e, pos }; rot2.push(o); return o; };
  let rBroca, mistério = false;
  function montaRotulos() {
    rotulos.replaceChildren(); rot2 = []; rBroca = null;
    if (vista === 'poco') { for (const c of CAMADAS) novoRot(c.nome, new T.Vector3(4.2, yDe((c.topo + c.base) / 2), .1)).c = c; novoRot('Troço já revestido', new T.Vector3(4.2, yDe(800), .1)); novoRot('Sapata, ' + fmt('prof', 1500), new T.Vector3(-3.2, yDe(1500), .1), 'esq'); rBroca = novoRot('', new T.Vector3(), 'esq forte'); }
    if (vista === 'bop') { for (const [t, x, y] of [['Anular', 1.05, 4], ['Gavetas de corte', 2.35, 2.46], ['Gavetas de tubo', 2.35, 1.38], ['Cabeça do poço', .85, .4]]) novoRot(t, new T.Vector3(x, y, 0)); }
    if (vista === 'lama') for (const [t, a] of [['1 Tanques', [24, 9, 3.4]], ['2 Bombas', [17, 1.4, 3]], ['3 Tubo de subida', [5.8, 3.6, 6]], ['5 Linha de retorno', [6.8, 9, 6]], ['6 Peneiras', [12.7, 9, 4.8]]]) novoRot(t, P3(a), 'centro');
    if (dest && vista !== 'bop') poeDestaque(dest.nome, dest.txt);
  }
  function focar(b) {                                                                                // leva a câmara até à peça, sem mudar muito de direção
    const c = b.getCenter(new T.Vector3()), t = b.getSize(new T.Vector3()).length(), d = Math.max(9, t * 1.75 * Math.max(1, .9 / cam.aspect)), v = cam.position.clone().sub(ctl.target).normalize(); v.y = c.y < 7 ? .1 : Math.min(.42, Math.max(.12, v.y)); v.normalize();
    alvo = { a: c, o: c.clone().addScaledVector(v, d), t: 0, o0: cam.position.clone(), a0: ctl.target.clone() }; if (vista !== 'lama') vista = 'piso';
  }
  const preto = mat('#050505', { roughness: .45, metalness: .2 });
  function poeDestaque(nome, txt, foco) {
    if (dest) { for (const [o, m] of dest.l) o.material = m; dest.r?.e.remove(); rot2 = rot2.filter((x) => x !== dest.r); dest = null; } if (!nome) return;
    const g = p(nome); if (!g) return; const l = []; g.traverse((o) => { if (o.isMesh) { l.push([o, o.material]); o.material = preto; } }); const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()); c.y = Math.min(b.max.y, 49) + .6; dest = { nome, txt, l, r: novoRot(txt, c, 'centro forte') }; if (foco) focar(nome === 'ColunaPerfuracao' ? new T.Box3(new T.Vector3(-2, 8, -2), new T.Vector3(2, 26, 2)) : b);
  }
  const raio = new T.Raycaster(); let ini; tela.addEventListener('pointerdown', (e) => { ini = [e.clientX, e.clientY]; alvo = null; });
  tela.addEventListener('pointerup', (e) => { if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6 || !superficie.visible) return; const q = tela.getBoundingClientRect(); raio.setFromCamera(new T.Vector2((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2), cam); let o = raio.intersectObject(torre, true)[0]?.object; while (o && o.parent && !/^[A-Z][a-z]+[A-Z]?[a-zA-Z]*$/.test(o.name)) o = o.parent; if (o?.name && o !== torre) { let n = o; while (n.parent && n.parent !== torre && !n.parent.name.startsWith('PIV_')) n = n.parent; aoTocar(n.name); } });
  let W = 0, H = 0; function tamanho() { const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h || (w === W && h === H)) return; const antes = W; W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!antes || !alvo) irPara(vista, true); }
  new ResizeObserver(tamanho).observe(tela);

  function quadro(dt, s, L, op) {                                                                   // op: { fecho: 'aberto'|'anular'|'gavetas', txtProf, so conhecido }
    if (!W) tamanho(); if (!W) return; if (document.visibilityState === 'visible' && dt < .5) { nQ++; tQ += dt; if (nQ === 45) { const m = tQ / nQ; nQ = tQ = 0; const poe = (x) => { pr = x; r.setPixelRatio(pr); r.setSize(W, H, false); }; if (mAntes && m > mAntes * .88) { poe(prAntes); mAntes = 0; fixo = true; } else if (!fixo && m > .036 && pr > .8) { mAntes = m; prAntes = pr; poe(Math.max(.8, pr * .75)); } else mAntes = 0; } } // aparelho lento: menos pontos; se não ajudar, volta ao que era
    dt = Math.min(dt, .1); hAtual = s.h; const yb = yDe(s.h), roda = (s.perfura && L.q ? s.rpm : 0) / 60 * Math.PI * 2 * .35, ligado = L.q > 0;
    // superfície
    const f = (s.h % 28) / 28, z = 42 - f * 28; zb += (z - zb) * Math.min(1, dt * 3); bloco.position.y = zb; cabos.scale.y = Math.max(1, 50 - zb - 1.7); giro += roda * dt; rot.rotation.y = -giro;
    tSombra += dt; if (Math.abs(zb - ultimaSombra) > 2 && tSombra > 1.5 && superficie.visible && vista !== 'poco' && vista !== 'broca') { tSombra = 0; ultimaSombra = zb; r.shadowMap.needsUpdate = true; }
    // poço
    corte.constant = yb; parede.position.y = -2; parede.scale.y = Math.max(.1, -2 - yb); const base = yb + R * 1.9 * 1.75; coluna.position.y = -2; coluna.scale.y = Math.max(.1, -2 - (base + 4.6)); comando.position.y = base + 5; marca.position.set(.565 * Math.cos(giro), (yb - 2) / 2, .565 * Math.sin(giro)); marca.scale.y = (-2 - base) / 1; marca.position.y = (-2 + base + 5) / 2; marca.scale.y = -2 - base - 5; marca.rotation.y = -giro; broca.position.y = yb; broca.rotation.y = -giro;
    cones.forEach((c, i) => c.quaternion.copy(q0[i]).multiply(DQ.setFromAxisAngle(Y, giro * 1.6)));
    // partículas do anular
    fluxo += dt * L.q * 60000 / 2000 * 7; const topo = -2.2, alt = topo - yb, lado = (u) => (u < .5 ? -1 : 1);
    const nG = s.ganho > 0 ? Math.min(130, Math.round(18 + s.ganho * 28)) : 0, yg = yDe(Math.max(0, L.topoGas)); sobe += dt * (s.bop ? .8 : 3 + (L.q ? 3 : 0));
    lama.userData.f.forEach(([a, b, c], i) => { const y = yb + ((a * alt + fluxo) % alt), x = lado(b) * (.95 + ((b * 2) % 1) * .52); O.position.set(x, y, -.15 - c * .5); O.scale.setScalar(alt > 0 ? 1 : 0); O.rotation.set(0, 0, 0); O.updateMatrix(); lama.setMatrixAt(i, O.matrix); }); lama.instanceMatrix.needsUpdate = true;
    const nD = s.perfura || L.conc > 0 ? Math.min(90, Math.round(L.conc * 100 * 22)) : 0; detr.count = nD;
    for (let i = 0; i < nD; i++) { const [a, b, c] = detr.userData.f[i]; O.position.set(lado(c) * (.95 + ((c * 2) % 1) * .5), yb + ((b * alt + fluxo * .85) % alt), -.05 - a * .4); O.rotation.set(a * 6 + fluxo * .2, b * 6, c * 6); O.scale.setScalar(1); O.updateMatrix(); detr.setMatrixAt(i, O.matrix); } detr.instanceMatrix.needsUpdate = true;
    gas.count = nG; const ag = Math.max(3.4, yg - yb); for (let i = 0; i < nG; i++) { const [a, b, c] = gas.userData.f[i]; O.position.set(lado(b) * (.98 + ((b * 2) % 1) * .42), yb + ((a * ag + sobe) % ag), .05 + c * .2); O.rotation.set(0, 0, 0); O.scale.setScalar(vista === 'poco' ? 1 + c * .6 : .5 + c * .5); O.updateMatrix(); gas.setMatrixAt(i, O.matrix); } gas.instanceMatrix.needsUpdate = true;
    // circuito à superfície
    circ += ligado ? dt * L.q * 60000 / 2000 * 5 : 0; volta.visible = vista === 'lama' || vista === 'torre' || vista === 'piso'; if (volta.visible) { ida = linha([[21, 9, 2.4], [21, 6.6, 1], [18, 4.4, 1.2], [12.6, 4.4, .7], [12.6, 3.6, .7], [6.6, 3.6, .7], [5.4, 3.6, 8.4], [4.55, 4.15, 9], [3.05, 2.65, 27], [2.4, 2.4, 27.6], [.3, .9, zb - 1.5], [.25, 0, zb - 3], [.25, 0, .2]]); const n = 110, k = 74; for (let i = 0; i < n; i++) { const l = i < k ? ida : regresso, m = i < k ? i / k : (i - k) / (n - k); em(l, (m + circ / l.L) % 1, O.position); O.rotation.set(0, 0, 0); O.scale.setScalar(vista === 'lama' ? 1 : .62); O.updateMatrix(); volta.setMatrixAt(i, O.matrix); } volta.instanceMatrix.needsUpdate = true; }
    // preventor
    const kA = Math.min(1, dt * 3); fechoA += ((op.fecho === 'anular' ? 1 : 0) - fechoA) * kA; fechoG += ((op.fecho === 'gavetas' ? 1 : 0) - fechoG) * kA; gav.forEach((g, i) => g.position.x = gx[i] * (1 - fechoG)); borr.scale.set(1 - fechoA * .52, 1, 1 - fechoA * .52); pist.position.y = py + fechoA * .36;
    // câmara
    if (alvo) { alvo.t = Math.min(1, alvo.t + dt / 1.1); const e = 1 - (1 - alvo.t) ** 3; cam.position.lerpVectors(alvo.o0, alvo.o, e); ctl.target.lerpVectors(alvo.a0, alvo.a, e); if (alvo.t === 1) alvo = null; }
    else if (vista === 'broca') { const d = yb + 1.5 - ctl.target.y; ctl.target.y += d; cam.position.y += d; }
    ctl.update(); r.render(cena, cam);
    if (rBroca) { rBroca.e.textContent = op.txtProf; rBroca.pos.set(-R - .5, yb + .8, .1); }
    for (const o of rot2) { if (o.c && op.oculto) { const v = o.c.topo > s.h ? 'Por conhecer' : o.c.nome; if (o.e.textContent !== v) o.e.textContent = v; } const q = o.pos.clone().project(cam), v = q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1; o.e.style.opacity = v ? 1 : 0; if (v) o.e.style.transform = `translate(${((q.x + 1) / 2 * W).toFixed(1)}px, ${Math.max(15, Math.min(H - 15, (1 - q.y) / 2 * H)).toFixed(1)}px)`; }
  }
  irPara('torre', true); tamanho();
  return { quadro, irPara, destacar: poeDestaque, info: () => ({ ...r.info.render, pr }), medir(n = 40) { const g = r.getContext(), b = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { r.render(cena, cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); } return (performance.now() - t) / n; }, get vista() { return vista; }, pecas: torre };
}
