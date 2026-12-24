// Jazida simulada: geologia, perfis de poço, mapas e escoamento de óleo e água em planta. SI por dentro, tempo em dias. Sem ecrã.
import * as C from './calc.js'; const { MD, BAR, DIA } = C;
export const NX = 32, NY = 22, DX = 100, N = NX * NY, AREA = DX * DX, em = (i, j) => j * NX + i;
export const FLU = { muw: 5e-4, Bo: 1.25, pi: 250 * BAR, pb: 150 * BAR, pinj: 340 * BAR, co: 1.5e-9, cw: 4.5e-10, cr: 5e-10, rw: .1, Rw: .05 };
export const LOG = { limpo: 25, argila: 120, rma: 2650, rf: 1000, rtArg: 3, corte: { fi: .10, sw: .60, v: .40 } };
export const BASE = { fi: .22, k: 200 * MD, h: 20, Swc: .22, owc: 2500, muo: 2e-3, tipo: 'uniforme', aq: 0, sem: 7, cx: .46, cy: .5, util: .8 };
/* ---------- geologia ---------- */
export function campo(o = {}) {
  const g = { ...BASE, ...o }, r = C.semente(g.sem * 7919 + 13), f = Array.from({ length: 8 }, () => r() * 6.283), top = new Float64Array(N), fi = new Float64Array(N), k = new Float64Array(N), erro = new Float64Array(N), falha = new Uint8Array(N);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = (i + .5) / NX, y = (j + .5) / NY, n = em(i, j), a = (x - g.cx) / .43, b = (y - g.cy) / .46, a2 = a * .94 + b * .3, b2 = b * .94 - a * .3, ond = Math.sin(x * 7 + f[0]) * Math.cos(y * 6 + f[1]);
    top[n] = 2440 + 78 * (1 - Math.exp(-1.25 * (a2 * a2 + b2 * b2 * 1.15))) + 4 * ond + 3 * Math.sin(x * 13 + f[2]) * Math.sin(y * 9 + f[3]); if (g.tipo === 'falha' && i >= Math.round(NX * .55 + (j - NY / 2) * .25)) { top[n] += 9; falha[n] = 1; }
    const v = Math.sin(x * 9 + f[4]) * Math.cos(y * 8 + f[5]) + .6 * Math.sin(x * 17 + f[6] + y * 5); fi[n] = g.fi * (1 + .07 * v); const canal = g.tipo === 'canal' && Math.abs(y - (.5 + .17 * Math.sin(x * 6.6 + .4))) < .085; k[n] = g.k * 10 ** ((fi[n] - g.fi) * 14) * (g.tipo === 'canal' ? (canal ? 5 : .55) : 1);
    erro[n] = 9 * Math.sin(x * 2.6 + f[7]) + 7 * Math.cos(y * 2.3 + f[2]) + 3 * Math.sin(x * 6 + f[1] + y * 5);                                  // o mapa sísmico engana-se nesta medida
  }
  g.top = top; g.fi0 = fi; g.kk = k; g.falha = falha; g.sis = top.map((t, n) => t + erro[n]); return g;
}
export const coluna = (g, n, top = g.top, owc = g.owc, h = g.h) => Math.min(h, Math.max(0, owc - top[n]));   // altura de óleo dentro da camada
export function volumes(g) { let rocha = 0, N0 = 0, area = 0; for (let n = 0; n < N; n++) { const c = coluna(g, n); if (c > 0) area += AREA; rocha += c * AREA; N0 += c * AREA * g.util * g.fi0[n] * (1 - g.Swc) / FLU.Bo; } return { rocha, N: N0, area }; }
/* ---------- perfis ---------- */
export function perfil(g, n) {
  const top = g.top[n], z0 = top - 12, dz = .25, M = Math.round((g.h + 24) / dz), r = C.semente(n * 131 + g.sem * 17 + 5), cru = [], nl = Math.max(3, Math.round(g.h / 5)), arg = (1 - g.util) * g.h / (nl - 1);
  for (let i = 0; i < M; i++) { const z = z0 + i * dz, d = z - top, dentro = d >= 0 && d < g.h, passo = (g.h - 0) / (nl - 1), u = ((d + passo / 2 + arg / 2) % passo), int = dentro && nl > 1 && Math.abs(((d % passo) + passo) % passo - passo / 2) < arg / 2, are = dentro && !int, v = are ? .06 : .94, fi = are ? g.fi0[n] : .07, sw = are ? (z < g.owc ? g.Swc : 1) : 1; cru.push({ z, are, v, fi, sw, rt: are ? C.archieRt(FLU.Rw, fi, sw) : LOG.rtArg }); }
  return sonda(cru, r);
}
function sonda(cru, r) {                                                                                // a ferramenta lê a média de um bocado de rocha, com algum ruído
  const M = cru.length, W = 2, med = (i, f) => { let s = 0, q = 0; for (let k = -W; k <= W; k++) { const c = cru[Math.min(M - 1, Math.max(0, i + k))], w = 1 - Math.abs(k) / (W + 1); s += f(c) * w; q += w; } return s / q; }, tre = () => r() + r() - 1;
  return cru.map((c, i) => { const v = med(i, (x) => x.v), fi = med(i, (x) => x.fi); return { z: c.z, gr: LOG.limpo + v * (LOG.argila - LOG.limpo) + 5 * tre(), rb: C.densRocha(fi, LOG.rma, LOG.rf) + 14 * tre(), nf: fi + .22 * v + .01 * tre(), rt: Math.exp(med(i, (x) => Math.log(x.rt)) + .06 * tre()), real: c }; });
}
export function pocoAula() {                                                                            // as mesmas camadas do modelo 3D da sonda: 10 m por unidade
  const l = [['argila', 12.5], ['oleo', 17, .23, .22], ['argila', 3.5], ['agua', 15, .24, 1], ['argila', 12]], cru = []; let z = 2400; for (const [t, e, f, w] of l) { const fim = z + e; for (; z < fim - 1e-9; z += .25) { const are = t !== 'argila', fi = are ? f : .07, sw = are ? w : 1; cru.push({ z, are, v: are ? .06 : .94, fi, sw, oleo: t === 'oleo', tipo: t, rt: are ? C.archieRt(FLU.Rw, fi, sw) : LOG.rtArg }); } } return { p: sonda(cru, C.semente(41)) };
}
/* poço da missão: várias areias, e só uma vale a pena */
export function pocoMisterio(r = Math.random) {
  const ent = (a, b) => a + r() * (b - a), arg = () => ({ e: ent(5, 8), t: 'argila' }), topo = Math.round(ent(1800, 2600)), util = { e: ent(13, 17), t: 'oleo', fi: ent(.2, .25), sw: ent(.2, .28), ag: ent(5, 8) }, outras = [{ e: ent(8, 11), t: 'agua', fi: ent(.21, .26) }, { e: ent(7, 10), t: 'apertada', fi: ent(.045, .06) }]; if (r() < .5) outras.reverse();
  const l = [arg()], onde = Math.floor(r() * 3); outras.splice(onde, 0, util); for (const x of outras) l.push(x, arg()); const cru = [], dz = .25; let z = topo;
  for (const c of l) { const fim = z + c.e; c.z0 = z; for (; z < fim; z += dz) { const are = c.t !== 'argila', oleo = c.t === 'oleo' && z < fim - c.ag, fi = are ? c.fi : .07, sw = are ? (oleo ? c.sw : c.t === 'apertada' ? .75 : 1) : 1; cru.push({ z, are, v: are ? .06 : .94, fi, sw, oleo, tipo: c.t, rt: are ? C.archieRt(FLU.Rw, fi, sw) : LOG.rtArg }); } c.z1 = z; if (c.t === 'oleo') c.cont = fim - c.ag; }
  return { p: sonda(cru, r), camadas: l, zona: l.find((c) => c.t === 'oleo') };
}
export function interpretar(p, co = LOG.corte) {                                                       // aplica os cortes e soma a espessura útil
  const dz = p[1].z - p[0].z; let res = 0, util = 0, sf = 0, ss = 0, odt = null, wut = null;
  const l = p.map((x) => { const v = C.vsh(x.gr, LOG.limpo, LOG.argila), fi = Math.max(.001, C.porDensidade(x.rb, LOG.rma, LOG.rf)), sw = Math.min(1, C.archie(FLU.Rw, fi, x.rt)), are = v <= co.v && fi >= co.fi, oleo = are && sw <= co.sw; if (are) res += dz; if (oleo) { util += dz; sf += fi * dz; ss += fi * (1 - sw) * dz; odt = x.z; } else if (are && sw > .8 && wut === null) wut = x.z; return { z: x.z, v, fi, sw, are, oleo }; });
  return { l, res, util, fi: util ? sf / util : 0, sw: util ? 1 - ss / sf : 1, odt, wut };
}
/* ---------- mapa a partir dos poços ---------- */
export function mapaTopo(g, pocos) {                                                                    // sísmica corrigida pelos poços, com o inverso da distância ao quadrado
  if (!pocos.length) return g.sis.slice(); return g.sis.map((t, n) => { const i = n % NX, j = (n / NX) | 0; let a = 0, b = 0; for (const q of pocos) { const d2 = (i - q % NX) ** 2 + (j - ((q / NX) | 0)) ** 2; if (!d2) return g.top[q]; const w = 1 / d2; a += w * (g.top[q] - g.sis[q]); b += w; } return t + a / b; });
}
export function areaRocha(top, owc, h) { let area = 0, vol = 0; for (let n = 0; n < N; n++) { const c = Math.min(h, Math.max(0, owc - top[n])); if (c > 0) { area += AREA; vol += c * AREA; } } return { area, vol }; }
/* ---------- escoamento: pressão implícita, saturação explícita ---------- */
export function novo(o = {}) {
  const g = campo(o), R = { ...C.ROCHA, Swc: g.Swc }, h = g.h * g.util, V = g.fi0.map((f) => f * h * AREA), Mo = new Float64Array(N), Mw = new Float64Array(N), Sw = new Float64Array(N), Tx = new Float64Array(N), Ty = new Float64Array(N), T = (a, b) => g.falha[a] !== g.falha[b] ? 0 : 2 * h / (1 / g.kk[a] + 1 / g.kk[b]);
  for (let n = 0; n < N; n++) { const So = (1 - g.Swc) * coluna(g, n) / g.h; Mo[n] = V[n] * So; Mw[n] = V[n] * (1 - So); Sw[n] = 1 - So; const i = n % NX, j = (n / NX) | 0; if (i < NX - 1) Tx[n] = T(n, n + 1); if (j < NY - 1) Ty[n] = T(n, n + NX); }
  const s = { g, R, h, V, Mo, Mw, Sw, Sw0: Sw.slice(), Tx, Ty, p: new Float64Array(N).fill(FLU.pi), t: 0, pocos: [], N0: 0, Np: 0, Wp: 0, Wi: 0, We: 0, hist: [], registo: [], anos: 0 }; s.N0 = Mo.reduce((a, b) => a + b, 0) / FLU.Bo; s.L = leitura(s); s.hist.push(linha(s)); return s;
}
export const nota = (s, tipo, txt) => s.registo.push({ t: s.t, tipo, txt });
export function furar(s, n, tipo, q = tipo === 'P' ? 400 / DIA : 500 / DIA) { const w = { n, tipo, q, nome: `${tipo}${s.pocos.filter((x) => x.tipo === tipo).length + 1}`, qo: 0, qw: 0, bhp: FLU.pi, modo: 'q', agua: false, fechado: false }; if (tipo === 'P' && s.Sw[n] > 1 - s.R.Sor) w.seco = true; s.pocos.push(w); nota(s, w.seco ? 'mau' : '', w.seco ? `${w.nome} furado: só encontrou água.` : `${w.nome} furado.`); return w; }
const mob = (s, S) => [C.krw(S, s.R) / FLU.muw, C.kro(S, s.R) / s.g.muo], b = new Float64Array(N), D = new Float64Array(N), r = new Float64Array(N), z = new Float64Array(N), d = new Float64Array(N), Ad = new Float64Array(N), lw = new Float64Array(N), lo = new Float64Array(N), gx = new Float64Array(N), gy = new Float64Array(N);
const wi = (s, n) => 2 * Math.PI * s.g.kk[n] * s.h / Math.log(.1985 * DX / FLU.rw);                    // Peaceman, bloco quadrado
export function passo(s, dtMax = 15) {                                                                   // um passo; devolve os dias que andou
  const { p, Mo, Mw, V, Tx, Ty, Sw } = s, dp = (n) => p[n] - FLU.pi, borda = (n) => { const i = n % NX, j = (n / NX) | 0; return (i === 0) + (i === NX - 1) + (j === 0) + (j === NY - 1); };
  for (let n = 0; n < N; n++) [lw[n], lo[n]] = mob(s, Sw[n]);
  for (let n = 0; n < N; n++) { if (Tx[n]) { const u = p[n] >= p[n + 1] ? n : n + 1; gx[n] = Tx[n] * (lw[u] + lo[u]); } else gx[n] = 0; if (Ty[n]) { const u = p[n] >= p[n + NX] ? n : n + NX; gy[n] = Ty[n] * (lw[u] + lo[u]); } else gy[n] = 0; }
  const act = s.pocos.filter((w) => !w.fechado); let dt = dtMax * DIA;
  const resolve = () => {
    for (let n = 0; n < N; n++) { const Vp = V[n] * (1 + FLU.cr * dp(n)), vo = Mo[n] * (1 - FLU.co * dp(n)), vw = Mw[n] * (1 - FLU.cw * dp(n)), c = (V[n] * FLU.cr + Mo[n] * FLU.co + Mw[n] * FLU.cw) / dt; D[n] = c; b[n] = c * p[n] + (vo + vw - Vp) / dt; const J = s.g.aq * borda(n) * s.g.kk[n] * s.h * 2 * C.krw(1, s.R) / FLU.muw; D[n] += J; b[n] += J * FLU.pi; if (gx[n]) { D[n] += gx[n]; } }
    for (let n = 0; n < N; n++) { if (n % NX) D[n] += gx[n - 1]; if (gy[n]) D[n] += gy[n]; if (n >= NX) D[n] += gy[n - NX]; }
    for (const w of act) { const l = lw[w.n] + lo[w.n], W = wi(s, w.n) * (w.tipo === 'P' ? l : Math.max(l, C.krw(1 - s.R.Sor, s.R) / FLU.muw)); w.W = W; if (w.modo === 'q') b[w.n] += (w.tipo === 'P' ? -1 : 1) * w.q; else { D[w.n] += W; b[w.n] += W * (w.tipo === 'P' ? FLU.pb : FLU.pinj); } }
    // gradiente conjugado com pré-condicionador diagonal
    const x = s.pn ??= p.slice(); x.set(p); const A = (v, o) => { for (let n = 0; n < N; n++) { let a = D[n] * v[n]; const i = n % NX; if (i < NX - 1) a -= gx[n] * v[n + 1]; if (i) a -= gx[n - 1] * v[n - 1]; if (n < N - NX) a -= gy[n] * v[n + NX]; if (n >= NX) a -= gy[n - NX] * v[n - NX]; o[n] = a; } };
    A(x, Ad); let rz = 0, nb = 0; for (let n = 0; n < N; n++) { r[n] = b[n] - Ad[n]; z[n] = r[n] / D[n]; d[n] = z[n]; rz += r[n] * z[n]; nb += b[n] * b[n] / D[n]; }
    for (let it = 0; it < 900 && rz > 1e-20 * nb; it++) { A(d, Ad); let q = 0; for (let n = 0; n < N; n++) q += d[n] * Ad[n]; const al = rz / q; let r2 = 0; for (let n = 0; n < N; n++) { x[n] += al * d[n]; r[n] -= al * Ad[n]; z[n] = r[n] / D[n]; r2 += r[n] * z[n]; } const be = r2 / rz; rz = r2; for (let n = 0; n < N; n++) d[n] = z[n] + be * d[n]; }
    return x;
  };
  let x; for (let k = 0; k < 6; k++) { x = resolve(); let muda = false; for (const w of act) { const P = w.tipo === 'P', lim = P ? FLU.pb : FLU.pinj; if (w.modo === 'q') { w.bhp = x[w.n] + (P ? -1 : 1) * w.q / w.W; w.Q = w.q; if (P ? w.bhp < lim : w.bhp > lim) { w.modo = 'p'; muda = true; } } else { w.bhp = lim; w.Q = Math.max(0, (P ? 1 : -1) * w.W * (x[w.n] - lim)); if (w.Q > w.q * 1.0001) { w.modo = 'q'; muda = true; } } } if (!muda) break; }
  // caudais nas faces com a pressão nova e a mobilidade de montante
  const Fw = s.Fw ??= new Float64Array(N), Fo = s.Fo ??= new Float64Array(N), sai = s.sai ??= new Float64Array(N); Fw.fill(0); Fo.fill(0); sai.fill(0); let We = 0;
  const face = (a, c, g) => { if (!g) return; const q = g * (x[a] - x[c]), u = p[a] >= p[c] ? a : c, f = lw[u] / (lw[u] + lo[u]); Fw[a] -= q * f; Fw[c] += q * f; Fo[a] -= q * (1 - f); Fo[c] += q * (1 - f); sai[q > 0 ? a : c] += Math.abs(q); };
  for (let n = 0; n < N; n++) { face(n, n + 1, gx[n]); face(n, n + NX, gy[n]); if (s.g.aq) { const J = s.g.aq * borda(n) * s.g.kk[n] * s.h * 2 * C.krw(1, s.R) / FLU.muw, q = J * (FLU.pi - x[n]); Fw[n] += q; We += q; } }
  for (const w of act) { if (w.tipo === 'P') { const f = lw[w.n] / (lw[w.n] + lo[w.n]); w.qw = w.Q * f; w.qo = w.Q * (1 - f); Fw[w.n] -= w.qw; Fo[w.n] -= w.qo; sai[w.n] += w.Q; } else { w.qw = w.Q; Fw[w.n] += w.Q; } }
  let lim = dt; for (let n = 0; n < N; n++) if (sai[n] > 0 && Sw[n] < 1 - s.R.Sor) lim = Math.min(lim, .16 * V[n] * (1 - s.R.Swc - s.R.Sor) / sai[n]); dt = lim;        // passo limitado para a saturação não saltar mais do que uma célula
  for (let n = 0; n < N; n++) { Mo[n] = Math.max(0, Mo[n] + dt * Fo[n]); Mw[n] += dt * Fw[n]; p[n] += (x[n] - p[n]) * dt / (dtMax * DIA); const vo = Mo[n] * (1 - FLU.co * dp(n)), vw = Mw[n] * (1 - FLU.cw * dp(n)); Sw[n] = vw / (vo + vw); }
  s.t += dt / DIA; s.We += We * dt; for (const w of s.pocos) { if (w.fechado) { w.qo = w.qw = 0; continue; } if (w.tipo === 'P') { s.Np += w.qo * dt / FLU.Bo; s.Wp += w.qw * dt; const c = w.qw / (w.qw + w.qo || 1); if (!w.agua && !w.seco && c > .1) { w.agua = true; nota(s, 'mau', `A água chegou ao ${w.nome}.`); } } else s.Wi += w.qw * dt; }
  s.L = leitura(s); if (s.t - s.hist.at(-1)[0] >= 30) s.hist.push(linha(s)); return dt / DIA;
}
export function andar(s, dias, dtMax = 15) { let q = dias; while (q > 1e-6) q -= passo(s, Math.min(dtMax, q)); }
export function leitura(s) { let qo = 0, qw = 0, qi = 0, pv = 0, v = 0; for (const w of s.pocos) if (w.tipo === 'P') { qo += w.qo / FLU.Bo; qw += w.qw; } else qi += w.qw; for (let n = 0; n < N; n++) if (s.Sw0[n] < .95) { pv += s.p[n] * s.V[n]; v += s.V[n]; } return { qo, qw, qi, corte: qw / (qw + qo || 1), p: v ? pv / v : FLU.pi, fr: s.N0 ? s.Np / s.N0 : 0 }; }
const linha = (s) => [s.t, s.L.qo, s.L.qw, s.L.qi, s.L.corte, s.L.p, s.L.fr, s.Np];
