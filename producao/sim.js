// Poço a produzir: estado, ponto de equilíbrio e passo no tempo. Sem ecrã. MODELO SIMPLIFICADO para estudo.
import * as C from './calc.js';
const { U, G, DIA } = C;
// Poço INVENTADO para estudo.
export const POCO = { h: 2400, hBomba: 2200, hValvula: 2000, Drev: 0.1571, pri: 235e5, pb: 180e5, T0: 313, T1: 363, api: 32, gg: 0.75, k: 60 * U.mD, esp: 9, re: 250, rw: 0.108, mu: 1.1e-3, pSep: 10e5, pInj: 95e5, pAnel: 5e5,
  kappa: 1e5 / 2600, kAgua: 1 / 170000, obra: 5 };
export const temp = (h) => POCO.T0 + (POCO.T1 - POCO.T0) * h / POCO.h;
const RSB = C.rsStanding(POCO.pb, POCO.T1, POCO.api, POCO.gg); export const FL = C.fluido({ api: POCO.api, gg: POCO.gg, rsb: RSB }); export const RGO = RSB;
export const J0 = C.indiceDarcy({ k: POCO.k, h: POCO.esp, mu: POCO.mu, B: FL.em(POCO.pb, POCO.T1).bo, re: POCO.re, rw: POCO.rw });
const ln = Math.log(POCO.re / POCO.rw) - 0.75; export const J = (dano) => J0 * ln / (ln + dano);
export const TUBOS = [{ D: 0.0507, m: '51 mm', c: '2 3/8 pol' }, { D: 0.062, m: '62 mm', c: '2 7/8 pol' }, { D: 0.076, m: '76 mm', c: '3 1/2 pol' }, { D: 0.1005, m: '101 mm', c: '4 1/2 pol' }];
export const EMBOLOS = [{ D: 1.5 * U.pol, m: '38 mm', c: '1 1/2 pol' }, { D: 2.25 * U.pol, m: '57 mm', c: '2 1/4 pol' }, { D: 2.75 * U.pol, m: '70 mm', c: '2 3/4 pol' }];
export const METODOS = { natural: 'Surgente', gas: 'Gas lift', balancim: 'Bomba de balanço', bcs: 'Bomba submersível' };
// Curva ILUSTRATIVA de uma bomba centrífuga submersível: altura a caudal zero e caudal máximo a 50 Hz.
export const BCS = { f0: 50, H0: 1500, q0: 330 * U.m3d, rend: 0.58, min: 0.4, max: 0.78, sep: 0.7 };
export const BAL = { rendV: 0.9, sep: 0.8, pMin: 7e5, ench: 0.6 };

export function novo(ini = {}) { return { t: 0, metodo: 'natural', pr: POCO.pri, wc: 0, dano: 0, tubo: 1, pwh: 18e5, qInj: 30000 / DIA, S: 1.8, N: 8, embolo: 1, f: 50, np: 0, wp: 0, obra: 0, fechado: false, desgaste: 0, fim: null, parados: 0, vazios: 0, hist: [], registo: [], ...ini }; }
export const iprDe = (s) => C.ipr({ pr: s.pr, pb: POCO.pb, J: J(s.dano) });
const abaixo = (s, q, pwf, h) => C.percorre(FL, pwf, POCO.h, h, temp, { q, wc: s.wc, gor: RGO, D: POCO.Drev }).p;                           // pressão no revestimento, a subir das perfurações
const acima = (s, q, h, o = {}, perfil) => C.percorre(FL, s.pwh, 0, h, temp, { q, wc: s.wc, gor: RGO, D: TUBOS[s.tubo].D, ...o }, perfil); // a descer da cabeça
const livre = (e, q, wc) => q * (1 - wc) * Math.max(0, RGO - e.rs) * e.bg, liquido = (e, q, wc) => q * (1 - wc) * e.bo + q * wc;

// Pressão no fundo que a coluna pede para levar q até à cabeça (sem bomba).
export function vlp(s, q, inj = 0) { const o = inj ? { inj, hInj: POCO.hValvula } : {}; const a = acima(s, q, POCO.hBomba, o); return C.percorre(FL, a.p, POCO.hBomba, POCO.h, temp, { q, wc: s.wc, gor: RGO, D: POCO.Drev }).p; }
function raiz(f, a, b, n = 28, it = 14) {                                                        // cruzamento mais à direita (o estável)
  let q1 = b, y1 = f(b); if (y1 >= 0) return b;
  for (let i = n - 1; i >= 0; i--) { const q0 = a + (b - a) * i / n, y0 = f(q0); if (y0 >= 0) { let l = q0, r = q1; for (let k = 0; k < it; k++) { const m = (l + r) / 2; if (f(m) >= 0) l = m; else r = m; } return (l + r) / 2; } q1 = q0; y1 = y0; }
  return null;
}
export function pressaoGasNaValvula(p0 = POCO.pInj) { const T = (temp(0) + temp(POCO.hValvula)) / 2; let p = p0; for (let i = 0; i < 3; i++) p = p0 * Math.exp(0.0289647 * POCO.gg * G * POCO.hValvula / (8.314 * T * FL.em((p + p0) / 2, T).z)); return p; }

export function bcs(f, qLoc, frGas) {                                                             // altura em metros; o gás livre tira força à bomba (ilustrativo)
  const a = C.afinidade(f, BCS.f0), x = qLoc / (BCS.q0 * a.q), gas = Math.max(0, 1 - 1.6 * Math.max(0, frGas - 0.1));
  return { x, H: BCS.H0 * a.H * (1 - 0.2 * x - 0.8 * x * x) * gas, rend: Math.max(0.05, BCS.rend * (1 - ((x - 0.6) / 0.6) ** 2)) };
}
export function leitura(s) {
  const I = iprDe(s), nada = (o = {}) => ({ I, q: 0, qo: 0, qw: 0, qg: 0, pwf: s.pr, inj: 0, surge: false, perfil: null, ...o }); if (s.obra > 0 || s.fechado) return nada({ parado: true });
  const m = s.metodo, min = 0.01 * I.qmax, max = I.qmax * 0.995; let q = null, x = {};
  if (m === 'natural' || m === 'gas') {
    let inj = m === 'gas' ? s.qInj : 0; const acha = (g) => raiz((v) => I.pwf(v) - vlp(s, v, g), min, max); q = acha(inj);
    if (inj) { const pc = pressaoGasNaValvula(), pt = q ? acima(s, q, POCO.hValvula, { inj, hInj: POCO.hValvula }).p : 1e9; x = { pc, pt, entra: pt < pc - 3e5 }; if (!x.entra) { q = acha(0); inj = 0; } } x.inj = inj;
  } else {
    const no = (v) => { const pwf = I.pwf(v), pi = abaixo(s, v, pwf, POCO.hBomba), e = FL.em(pi, temp(POCO.hBomba)), sep = m === 'bcs' ? BCS.sep : BAL.sep, gl = livre(e, v, s.wc) * (1 - sep), li = liquido(e, v, s.wc); return { pwf, pi, e, gl, li, gor: e.rs >= RGO ? RGO : e.rs + (RGO - e.rs) * (1 - sep) }; };
    if (m === 'bcs') {
      const rl = (n) => n.e.rhoO * (1 - s.wc) + FL.rhoW * s.wc, d = (v) => { const n = no(v), b = bcs(s.f, n.li + n.gl, n.gl / (n.gl + n.li)); return { ...n, ...b, dp: rl(n) * G * b.H, frGas: n.gl / (n.gl + n.li), pd: acima(s, v, POCO.hBomba, { gor: n.gor }).p }; };
      q = raiz((v) => { const k = d(v); return k.pi < 6e5 ? -1 : k.pi + k.dp - k.pd; }, min, max); if (q) { x = d(q); x.kW = x.dp * (x.li + x.gl) / x.rend / 1000; x.seca = x.pi < 9e5; }
    } else {
      const pd = C.deslocamento(EMBOLOS[s.embolo].D, s.S, s.N), cap = pd * BAL.rendV, f = (v) => { const n = no(v); return { ...n, tot: n.li + n.gl }; };
      let lo = 0, hi = max; for (let i = 0; i < 18; i++) { const c = (lo + hi) / 2, n = f(c); if (n.pi > BAL.pMin && n.tot < cap) lo = c; else hi = c; } q = s.N > 0 && s.S > 0 ? lo : null;
      if (q) { const n = f(q); x = { ...n, desl: pd, ench: Math.min(1, n.li / cap), vazia: n.li / cap < BAL.ench, pd: acima(s, q, POCO.hBomba, { gor: n.gor }).p }; x.carga = C.cargaFluido(Math.max(0, x.pd - x.pi), EMBOLOS[s.embolo].D); x.surgeSo = x.pd < x.pi; }
    }
    if (q) x.nivel = Math.max(0, POCO.hBomba - (x.pi - POCO.pAnel) / (FL.rhoO * 0.92 * G));                                                    // nível dinâmico no anular
  }
  if (!q) return nada({ ...x, q: 0 });
  const perfil = []; if (m === 'natural' || m === 'gas') { const a = acima(s, q, POCO.hBomba, x.inj ? { inj: x.inj, hInj: POCO.hValvula } : {}, perfil); x.peso = a.peso; x.atrito = a.atrito; } else acima(s, q, POCO.hBomba, { gor: x.gor }, perfil);
  const qo = q * (1 - s.wc); return { I, ...x, q, qo, qw: q * s.wc, qg: qo * RGO, inj: x.inj ?? 0, pwf: I.pwf(q), surge: true, perfil, estr: C.gilbertS(q, (qo * RGO + (x.inj ?? 0)) / q, s.pwh), critico: s.pwh > 1.7 * POCO.pSep };
}
export const nota = (s, tipo, txt) => s.registo.push({ t: s.t, tipo, txt });
// O que estraga o equipamento, e em quantos dias (prazos ilustrativos).
export function risco(s, L) {
  if (s.obra > 0 || s.fechado) return {};
  if (s.metodo === 'balancim' && (L.vazia || (!L.q && s.N > 0))) return { tipo: 'vazia', dias: 45, fim: { titulo: 'As hastes partiram', txt: 'A bomba andou semanas a bater em vazio. Cada pancada sacode a coluna de hastes, até uma partir.' } };
  if (s.metodo === 'bcs' && !L.q) return { tipo: 'semcaudal', dias: 12, fim: { titulo: 'O motor queimou', txt: 'A bomba girou sem levantar caudal. O motor arrefece com o líquido que passa: sem ele, sobreaquece.' } };
  if (s.metodo === 'bcs' && L.seca) return { tipo: 'seca', dias: 30, fim: { titulo: 'A bomba ficou sem líquido', txt: 'A pressão à entrada caiu demais. A bomba encheu-se de gás e o motor sobreaqueceu.' } };
  if (s.metodo === 'bcs' && L.x < BCS.min) return { tipo: 'pouco', dias: 90, fim: { titulo: 'A bomba gastou-se', txt: 'Trabalhou meses abaixo do caudal para que foi feita. Os impulsores roçam para baixo e o motor aquece.' } };
  if (s.metodo === 'bcs' && L.x > BCS.max) return { tipo: 'muito', dias: 90, fim: { titulo: 'A bomba gastou-se', txt: 'Trabalhou meses acima do caudal para que foi feita. Os impulsores roçam para cima.' } }; return {};
}
// Trocar método, tubagem ou êmbolo obriga a parar o poço com uma sonda de intervenção.
export function intervir(s, o) { if (Object.entries(o).every(([k, v]) => s[k] === v)) return false; const mexe = o.metodo ?? s.metodo; Object.assign(s, o); s.obra = POCO.obra; s.desgaste = 0; nota(s, '', `Poço parado ${POCO.obra} dias para intervenção: ${METODOS[mexe].toLowerCase()}, tubagem de ${TUBOS[s.tubo].m}.`); return true; }
// Um passo de dias: a rocha perde pressão com o que se tira e a água vai chegando (regras ilustrativas).
export function passo(s, dias, L = leitura(s)) {
  const d = Math.min(dias, s.obra > 0 ? s.obra : dias); s.t += d; if (s.obra > 0) { s.obra -= d; if (s.obra < 1e-6) { s.obra = 0; nota(s, 'ok', 'Intervenção terminada: ' + METODOS[s.metodo] + '.'); } }
  else { const vo = L.qo * d * DIA, vl = L.q * d * DIA; s.np += vo; s.wp += vl - vo; s.pr = Math.max(20e5, s.pr - POCO.kappa * vl); s.wc = Math.min(0.97, s.wc + (1 - s.wc) * vl * POCO.kAgua * (s.wc > 0.01 || s.np > 4000 ? 1 : 0)); }
  if (L.q) s.corria = true; else if (s.corria && !s.fechado && !(s.obra > 0) && (s.metodo === 'natural' || s.metodo === 'gas')) nota(s, 'mau', 'O poço deixou de correr.'); if (!L.q) s.corria = false;
  s.parados += L.q ? 0 : d; const r = risco(s, L); if (r.tipo) { s.vazios += d; s.desgaste += d / r.dias; if (s.desgaste >= 1 && !s.fim) { s.fim = { tipo: 'mau', ...r.fim }; nota(s, 'mau', r.fim.titulo + '.'); } } else s.desgaste = Math.max(0, s.desgaste - d / 200);
  const u = s.hist.at(-1); if (!u || s.t - u.t >= 1) s.hist.push({ t: s.t, qo: L.qo, q: L.q }); if (s.hist.length > 1500) s.hist = s.hist.filter((_, i) => i % 2 === 0); return leitura(s);
}
// Curvas para o gráfico: o que a rocha dá e o que a coluna pede.
export function curvas(s, n = 26) {
  const I = iprDe(s), qx = I.qmax, a = [], b = []; for (let i = 0; i <= n; i++) { const q = qx * i / n; a.push([q, I.pwf(q)]); }
  if (s.metodo === 'natural' || s.metodo === 'gas') { const inj = s.metodo === 'gas' ? s.qInj : 0; for (let i = 0; i <= n; i++) { const q = Math.max(0.004, i / n) * qx; b.push([q, vlp(s, q, inj)]); } } return { ipr: a, vlp: b, qx };
}
export const curvaGas = (s, n = 16, max = 120000 / DIA) => Array.from({ length: n + 1 }, (_, i) => { const g = max * i / n, L = leitura({ ...s, metodo: i ? 'gas' : 'natural', qInj: g }); return [g, L.qo]; });
// Movimento da bomba de balanço em tempo real: posição da haste, líquido na camisa e carga. Serve a cena 3D e o diagrama de cargas.
export function criarMaquina() {
  let fi = -Math.PI / 2, S = 0, m = null; const o = { disp: 0, frac: 0, sobe: true, liq: 0, carga: 0, bate: false };
  o.passo = (dt, s, L) => {
    if (s.S !== S) { S = s.S; m = C.manivelaPara(S); } const anda = s.metodo === 'balancim' && !s.obra && !s.fechado && !s.fim && s.N > 0; if (anda) fi += dt * s.N / 60 * 2 * Math.PI;
    const b = C.balanco(fi, m.r), d = C.balanco(fi + .01, m.r).s > b.s, e = L.ench ?? 1; Object.assign(o, { fi, r: m.r, t: b.t, B: b.B, E: b.E, disp: b.s - m.s0 }); o.frac = o.disp / S; o.bate = !d && o.sobe === false && o.fr0 > e && o.frac <= e && e < BAL.ench; o.fr0 = o.frac; o.sobe = d;
    o.liq = d ? o.frac * e : Math.min(o.frac, e); o.carga = d ? 1 : o.frac > e ? 1 : 0; o.anda = anda; return o;
  }; return o;
}
