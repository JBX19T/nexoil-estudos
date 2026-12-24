// Corte geológico: uma bacia com 20 km que se afunda, aquece, gera óleo e gás, e os deixa subir pela camada de areia até ficarem presos ou fugirem.
// Modelo simplificado: a 2D, com 1 km de largura, sem água a correr e com o óleo a andar logo para o ponto mais alto.
import * as C from './calc.js';
export const NX = 400, DX = 50, L = NX * DX, LARG = 1000, INICIO = 100, PASSO = .5, FLUXO = 2e4;                   // 100 Ma de história em passos de meio milhão de anos
export const FLU = { ra: 1050, ro: 750, rg: 250, go: .03, ao: 30, gg: .05, ag: 0 }, XT = { dobra: 12000, dobra2: 16500, falha: 13000, bisel: 13400, sal: 13000, salB: 14600 };
export const ROCHA = { hg: 40, rho: 2400, hi: 500, hu: 150, Vs: .8, Vu: .05, Va: .08, Vc: .6, Sw: .25, retem: .3, perdeKm: .02, gasHi: .25, limSGR: .2 };   // hg: geradora; hu: areia de cima; V: parte de argila
export const BASE = { tipo: 'dobra', altura: 200, salto: 0, hs: 60, raio: 1e-7, hc: 60, zk: 4000, grad: .03, sup: 20, toc: .05, geradora: 'rapida', idade: 60 };
export const SALTO = { dobra: 0, falha: 140, bisel: 0, sal: 0 };
const suave = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, sino = (x, s) => Math.exp(-x * x / (2 * s * s)), IF = (p) => Math.round(XT[p.tipo] / DX) - 1;
export const temFalha = (p) => p.salto > 0 && (p.tipo === 'falha' || p.tipo === 'dobra');
/* forma da camada de areia num certo momento (t em Ma antes de hoje) */
export function forma(p, t) {
  const b = Math.max(.001, 1 - t / INICIO), cres = Math.min(1, Math.max(0, (p.idade - t) / 4)) * Math.min(1, 2 * b), z = new Float64Array(NX), h = new Float64Array(NX), k = IF(p), f = temFalha(p) && cres > 0 ? p.salto * cres : 0;
  for (let i = 0; i < NX; i++) {
    const x = (i + .5) * DX; let v = x < 9000 ? 2000 + (p.zk - 2000) * (1 - suave((x - 3000) / 6000)) : 2000 - 450 * (x - 9000) / 11000, e = p.hc;
    v *= b; if (p.tipo === 'dobra') v -= cres * (p.altura * sino(x - XT.dobra, 900) + .6 * p.altura * sino(x - XT.dobra2, 750));
    if (p.tipo === 'bisel') e = p.hc * Math.min(1, Math.max(0, (XT.bisel - x) / 1500)) * cres + p.hc * (1 - cres);
    if (p.tipo === 'sal') { const d = x < XT.sal ? XT.sal - x : x > XT.salB ? x - XT.salB : 0; v -= cres * 260 * Math.exp(-d / 800); if (!d && cres > 0) e = 0; }
    if (f && i > k) v += f; z[i] = v; h[i] = e < 1 ? 0 : e;
  }
  return { z, h, f, k, b, cres };
}
export function novo(o = {}, dt = PASSO) { const p = { ...BASE, ...o }, s = { p, dt, t: INICIO, tr: new Float64Array(NX), tg: new Float64Array(NX), tti: new Float64Array(NX), g: null, lagos: [], tot: { gerO: 0, gerG: 0, ret: 0, cam: 0, fora: 0, selo: 0, falha: 0 }, hist: [], eventos: [], pts: [] }; s.g = forma(p, INICIO); regista(s); return s; }
export const zGer = (s, i) => s.g.z[i] + s.p.hc + ROCHA.hg / 2, tGer = (s, i) => C.temperatura(zGer(s, i), s.p.grad, s.p.sup);
/* passagem entre colunas vizinhas: a profundidade a que o óleo passa de uma para a outra */
const liga = (g, i) => { if (i < 0 || i >= NX - 1 || !g.h[i] || !g.h[i + 1]) return Infinity; const c = Math.max(g.z[i], g.z[i + 1]); return i !== g.k || !g.f || c < Math.min(g.z[i] + g.h[i], g.z[i + 1] + g.h[i + 1]) - .5 ? c : Infinity; };   // só a falha pode cortar a camada
const cabe = (s, a, b, c) => { let v = 0; const g = s.g; for (let i = a; i <= b; i++) if (c > g.z[i]) v += Math.min(g.h[i], c - g.z[i]); return v * DX * LARG * s.fi * (1 - ROCHA.Sw); };
function sobe(g, i, dir = 0) {                                                                       // segue o topo da areia até ao alto; devolve a coluna, ou NX se saiu pela direita
  for (;;) { let m = i; if (dir >= 0 && isFinite(liga(g, i)) && g.z[i + 1] < g.z[m]) m = i + 1; if (dir <= 0 && isFinite(liga(g, i - 1)) && g.z[i - 1] < g.z[m]) m = i - 1; if (m === i) return i === NX - 1 ? NX : i; i = m; if (i === NX - 1) return NX; }
}
function altos(g) {                                                                                  // o mesmo, para todas as colunas de uma vez
  const v = new Int32Array(NX).fill(-1), pilha = [];
  for (let i = 0; i < NX; i++) { let j = i; pilha.length = 0; while (v[j] < 0) { let m = j; if (isFinite(liga(g, j)) && g.z[j + 1] < g.z[m]) m = j + 1; if (isFinite(liga(g, j - 1)) && g.z[j - 1] < g.z[m]) m = j - 1; if (m === j || m === NX - 1) { v[j] = m === NX - 1 ? NX : j; break; } pilha.push(j); j = m; } for (const q of pilha) v[q] = v[j]; }
  return v;
}
function enche(s, entradas) {                                                                        // entradas: [coluna, óleo, gás] já no alto de cada armadilha
  const L0 = [], fila = [...entradas]; let guarda = 0;
  while (fila.length && guarda++ < 4000) {
    let [i, o, g, de] = fila.shift(); if (o + g < 1e-3) continue; if (i === NX) { s.tot.fora += o + g; s.saiu = true; continue; }
    let q = L0.find((l) => i >= l.a && i <= l.b); if (!q) { q = { a: i, b: i, o: 0, g: 0, cheio: false, c: s.g.z[i], alvo: null }; L0.push(q); } q.o += o; q.g += g;
    if (q.cheio && de && q.alvo === de && de.cheio && de.alvo === q) { q.a = Math.min(q.a, de.a); q.b = Math.max(q.b, de.b); q.o += de.o; q.g += de.g; q.cheio = false; L0.splice(L0.indexOf(de), 1); for (const l of L0) if (l.alvo === de) l.alvo = q; for (const f of fila) if (f[3] === de) f[3] = q; }
    for (let n = 0; n < 2 * NX; n++) {
      const c1 = liga(s.g, q.a - 1), c2 = q.b === NX - 1 ? s.g.z[NX - 1] : liga(s.g, q.b), c = Math.min(c1, c2), v = q.o + q.g; if (!isFinite(c) || cabe(s, q.a, q.b, c) >= v) { q.cheio = false; q.lim = c; break; }
      const j = c1 < c2 ? q.a - 1 : q.b + 1; if (j < NX && s.g.z[j] >= c - 1e-9) { const outro = L0.find((l) => l !== q && j >= l.a && j <= l.b); if (!outro) { q.a = Math.min(q.a, j); q.b = Math.max(q.b, j); continue; } }
      let x = v - cabe(s, q.a, q.b, c); q.cheio = true; q.lim = c; q.esc = j; const so = Math.min(q.o, x), sg = x - so; q.o -= so; q.g -= sg; if (so + sg < 1e-3) break; s.fuga = { x: Math.min(NX - 1, j), c };      // sai primeiro o que está em baixo: o óleo
      const m = j === NX ? NX : sobe(s.g, j, j > q.b ? 1 : -1), d = m === NX ? null : L0.find((l) => m >= l.a && m <= l.b); if (d === q) break; q.alvo = d ?? null; fila.push([m, so, sg, q]); if (m !== NX && !d) { const w = { a: m, b: m, o: 0, g: 0, cheio: false, c: s.g.z[m], alvo: null }; L0.push(w); q.alvo = w; } break;
    }
  }
  return L0.filter((l) => l.o + l.g > 1);
}
const nivel = (s, a, b, v) => { let x = Infinity, y = 0; for (let i = a; i <= b; i++) { x = Math.min(x, s.g.z[i]); y = Math.max(y, s.g.z[i] + s.g.h[i]); } for (let n = 0; n < 34; n++) { const m = (x + y) / 2; if (cabe(s, a, b, m) < v) x = m; else y = m; } return (x + y) / 2; };
function mede(s, q) { let m = q.a; for (let i = q.a; i <= q.b; i++) if (s.g.h[i] && s.g.z[i] < s.g.z[m]) m = i; q.i = m; q.z = s.g.z[m]; q.c = nivel(s, q.a, q.b, q.o + q.g); q.cg = q.g > 1 ? nivel(s, q.a, q.b, q.g) : q.z; q.po = C.impulso(q.c - q.cg, FLU.ra, FLU.ro); q.p = q.po + C.impulso(q.cg - q.z, FLU.ra, FLU.rg); return q; }
export const limites = (p) => ({ oleo: C.entrada(p.raio, FLU.go, FLU.ao), gas: C.entrada(p.raio, FLU.gg, FLU.ag) });
/* a falha: o que ficou encostado ao topo da areia do bloco alto, e quanta argila foi esmagada nela */
export function falha(p, f = p.salto) {
  if (!f || !temFalha(p)) return null; const R = ROCHA, cam = [[p.hs, R.Vs], [R.hu, R.Vu], [1e4, R.Vc]], arg = C.sgr(cam, f), frente = f <= p.hs ? 'selo' : f <= p.hs + R.hu ? 'areia' : 'cobertura', foge = frente === 'areia' && arg < R.limSGR;
  return { f, sgr: arg, frente, foge, comunica: f < p.hc };
}
function fugas(s, lagos) {
  const lim = limites(s.p), F = falha(s.p, s.g.f); s.foge = null;
  for (const q of lagos) {
    if (F?.foge && s.g.k >= q.a && s.g.k <= q.b) { mede(s, q); const zf = s.g.z[s.g.k]; if (q.c > zf + .5) { const x = q.o + q.g - cabe(s, q.a, q.b, zf); let g = q.cg > zf ? Math.min(q.g, x) : 0, o = Math.min(q.o, x - g); g = Math.min(q.g, x - o); q.o -= o; q.g -= g; s.tot.falha += o + g; if (o + g > 100) s.foge = { por: 'falha', i: s.g.k }; } }
    mede(s, q); const mau = (g) => g ? q.p > lim.gas : q.po > lim.oleo;
    for (const k of ['g', 'o']) { if (q[k] <= 1 || !mau(k === 'g')) continue; const v0 = q[k]; let a = 0, b = v0; for (let n = 0; n < 22; n++) { q[k] = (a + b) / 2; mede(s, q); if (mau(k === 'g')) b = q[k]; else a = q[k]; } q[k] = a; if (k === 'g' && a < 1) q.g = 0; const d = v0 - q[k]; s.tot.selo += d; mede(s, q); if (d > 100) s.foge = { por: 'selo', i: q.i }; }
  }
  return lagos.filter((q) => q.o + q.g > 1);
}
const nota = (s, k, txt) => { if (!s.eventos.some((e) => e.k === k)) s.eventos.push({ k, t: s.t, txt }); };
const regista = (s) => { const c = 60, o = s.lagos.reduce((a, q) => a + q.o, 0), g = s.lagos.reduce((a, q) => a + q.g, 0); s.L = { oleo: o, gas: g, T: tGer(s, c), z: zGer(s, c), tr: s.tr[c], tti: s.tti[c] }; s.hist.push([s.t, s.L.z, s.L.T, s.L.tr, o, g, s.tot.gerO + s.tot.gerG, s.tot.fora + s.tot.selo + s.tot.falha]); };
export function passo(s) {
  if (s.t <= 0) return false; const p = s.p, R = ROCHA, dt = Math.min(s.dt, s.t), g0 = s.g, cin = C.CINET[p.geradora], T0 = new Float64Array(NX); for (let i = 0; i < NX; i++) T0[i] = tGer(s, i);
  s.t = Math.max(0, s.t - dt); s.g = forma(p, s.t); s.fi = C.poros(s.g.z[Math.round(XT[p.tipo] / DX)] ?? 1500, C.COMPACTA.arenito); s.saiu = false; s.fuga = null;
  if (s.g.cres > 0) nota(s, 'arm', p.tipo === 'dobra' ? 'As dobras começam a formar-se.' : p.tipo === 'falha' ? 'A falha começa a mexer-se.' : p.tipo === 'sal' ? 'O sal começa a subir.' : 'A areia passa a acabar em argila.');
  const ent = new Map(), poe = (i, o, g) => { const e = ent.get(i) ?? [0, 0]; e[0] += o; e[1] += g; ent.set(i, e); }, s1 = s.tot; for (const q of s.lagos) { const m = sobe(s.g, s.g.h[q.i] ? q.i : Math.max(0, q.i - 1)); poe(m, q.o, q.g); } let novoO = 0, novoG = 0; s.fontes = []; const alto = altos(s.g);
  for (let i = 0; i < NX; i++) {
    if (!s.g.h[i] && p.tipo === 'sal') continue; const T1 = tGer(s, i), Tm = (T0[i] + T1) / 2, a = s.tr[i], c = s.tg[i]; s.tti[i] += C.tti(T0[i], T1, dt); s.tr[i] = C.avanca(a, Tm, dt, cin); s.tg[i] = C.avanca(c, Tm, dt, C.CINET.gas); const m = C.gerado(DX * LARG, R.hg, R.rho, p.toc, R.hi, 1), o = m * (s.tr[i] - a) / FLU.ro, g = m * R.gasHi * (s.tg[i] - c) / FLU.rg; if (o + g < 1e-3) continue; s1.gerO += o; s1.gerG += g; novoO += o; novoG += g; s1.ret += (o + g) * R.retem;
    const j0 = s.g.h[i] ? i : null, eo = o * (1 - R.retem), eg = g * (1 - R.retem); if (j0 === null) { s1.ret += eo + eg; continue; } const j = alto[i], f = (1 - R.perdeKm) ** (Math.abs(Math.min(j, NX - 1) - i) * DX / 1000); s1.cam += (eo + eg) * (1 - f); poe(j, eo * f, eg * f); if (i % 8 === 0) s.fontes.push([i, j, o + g]);
  }
  s.novo = novoO + novoG; const f0 = s1.fora; let l = fugas(s, enche(s, [...ent].map(([i, [o, g]]) => [i, o, g]))); s.lagos = l; const c = 60;
  if (s.tr[c] > .01) nota(s, 'ini', 'A cozinha começa a gerar óleo.'); if (s.tr[c] > .5) nota(s, 'meio', 'Metade do óleo da cozinha já saiu da matéria orgânica.'); if (s.tg[c] > .01) nota(s, 'gas', 'A cozinha está tão quente que já gera gás.'); if (l.some((q) => q.o > 1e5 && q.i * DX > 9000)) nota(s, 'prende', 'O petróleo começa a juntar-se na armadilha.'); if (s1.fora - f0 > 5e4) nota(s, 'fora', l.some((q) => q.cheio) ? 'A armadilha encheu até ao ponto de fuga. O que sobra segue para cima.' : 'Sem nada que o prenda, o petróleo segue para a superfície.'); if (s.foge) nota(s, s.foge.por, s.foge.por === 'selo' ? 'A coluna ficou alta demais. O selo deixa passar.' : 'A falha encostou areia a areia, com pouca argila esmagada. O petróleo foge por ela.');
  regista(s); return s.t > 0;
}
export function correr(s) { while (passo(s)); return s; }
/* a história toda em imagens, para se poder andar para trás e para a frente no tempo */
const foto = (s) => ({ p: s.p, t: s.t, g: s.g, fi: s.fi, lagos: s.lagos.map((q) => ({ ...q, alvo: null })), tot: { ...s.tot }, L: s.L, fontes: s.fontes ?? [], foge: s.foge, fuga: s.fuga, saiu: s.saiu, novo: s.novo ?? 0, eventos: s.eventos.slice(), hist: s.hist });
export function filme(o, dt = 1) { const s = novo(o, dt), f = [foto(s)]; for (;;) { const m = passo(s); f.push(foto(s)); if (!m) return f; } }
/* só a cozinha: quando começou, chegou a meio e acabou de gerar */
export function cronica(o) {
  const p = { ...BASE, ...o }, mais = p.hc + ROCHA.hg / 2, r = { curva: [], ini: null, meio: null, fim: null, gasI: null, gasF: null }; let tr = 0, tg = 0, x = 0, Ta = p.sup;
  for (let t = INICIO; t >= 0; t -= .5) { const z = p.zk * Math.max(.001, 1 - t / INICIO) + mais, T = C.temperatura(z, p.grad, p.sup), m = (T + Ta) / 2; if (t < INICIO) { tr = C.avanca(tr, m, .5, C.CINET[p.geradora]); tg = C.avanca(tg, m, .5, C.CINET.gas); x += C.tti(Ta, T, .5); } Ta = T; r.curva.push([t, z, T, tr, tg, x]); if (tr > .01) r.ini ??= t; if (tr > .5) r.meio ??= t; if (tr > .99) r.fim ??= t; if (tg > .01) r.gasI ??= t; if (tg > .99) r.gasF ??= t; }
  return { ...r, T: Ta, tr, tg, tti: x };
}
/* que rocha há neste ponto do corte */
export function rocha(s, x, z) {
  const i = Math.min(NX - 1, Math.max(0, Math.floor(x / DX))), a = s.g.z[i], h = s.g.h[i], p = s.p, d = z - a, q = s.lagos.find((l) => i >= l.a && i <= l.b); if (z < 0) return 'ar'; if (p.tipo === 'sal' && s.g.cres > 0 && x > XT.sal && x < XT.salB && z > a - 380 * s.g.cres) return 'sal';
  if (d < -p.hs - ROCHA.hu) return 'cobertura'; if (d < -p.hs) return 'areiaCima'; if (d < 0) return 'selo'; if (d < h) return q && q.g > 1 && z < q.cg ? 'gas' : q && z < q.c ? 'oleo' : 'areia'; return d < h + ROCHA.hg ? 'geradora' : 'base';
}
/* furar um poço: o que se encontra */
export function furo(s, x) {
  const i = Math.min(NX - 1, Math.max(0, Math.floor(x / DX))), z = s.g.z[i], h = s.g.h[i], q = s.lagos.find((l) => i >= l.a && i <= l.b && l.c > z), gas = q ? Math.min(h, Math.max(0, q.cg - z)) : 0, tot = q ? Math.min(h, Math.max(0, q.c - z)) : 0;
  return { x: (i + .5) * DX, i, topo: z, h, gas: gas < 1 ? 0 : gas, oleo: tot - gas < 1 ? 0 : tot - gas, agua: Math.max(0, h - tot), T: C.temperatura(z, s.p.grad, s.p.sup), sal: s.p.tipo === 'sal' && x > XT.sal && x < XT.salB && s.g.cres > 0 };
}
export const fecho = (s) => { const i = Math.round(XT[s.p.tipo] / DX) - 1; let m = i; for (let k = i - 40; k <= (s.p.tipo === 'dobra' ? i + 40 : i); k++) if (s.g.h[k] && s.g.z[k] < s.g.z[m]) m = k; const l = enche({ ...s, tot: { fora: 0, selo: 0, falha: 0 } }, [[m, 1e12, 0]]).find((q) => m >= q.a && m <= q.b); return l && isFinite(l.lim) ? { i: m, z: s.g.z[m], c: l.lim, h: l.lim - s.g.z[m], v: l.o } : { i: m, z: s.g.z[m], c: Infinity, h: Infinity, v: Infinity }; };
