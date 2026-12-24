// Separador com duas malhas de controlo. Modelo simplificado, para estudo: um líquido só, gás ideal, temperatura constante e entrada que não depende da pressão do vaso.
import * as C from './calc.js';
const { BAR, H } = C, DIA = 86400;
export const VASO = { D: 1.2, L: 4, rho: 880, T: 313, rhoN: .95, pLiq: 4 * BAR, pGas: 6 * BAR, patm: 1.01325 * BAR, q: 1200 / DIA, g: 33600 / DIA };
export const LT = { lo: 0, hi: VASO.D }, PT = { lo: 0, hi: 25 * BAR }, FT = { lo: 0, hi: 2400 / DIA }, PLACA = { C: .61, D: .1541, beta: .55 };
export const LV = { kvs: 36 }, PV = { kvs: 13 };
export const DPF = C.dpPlaca(PLACA, FT.hi, VASO.rho);                                // Δp da placa no máximo da escala
export const AL = { LL: 10, L: 25, H: 75, HH: 90, pLL: 4 * BAR, pL: 8 * BAR, pH: 15 * BAR, pHH: 18 * BAR, psv: 20 * BAR };
export const APOIO = 9 * BAR;                                                          // regulador de gás de apoio: segura uma pressão mínima para o líquido poder sair
export const AVARIAS = {
  fio: ['Fio do transmissor de nível partido', 'LT'], tomada: ['Tomada do transmissor de nível entupida', 'LT'], zero: ['Transmissor de nível a perder o zero', 'LT'], presa: ['Válvula de nível presa', 'LV'], ptubo: ['Tomada de pressão entupida', 'PT'], ar: ['Falta de ar de instrumentos', 'AR'], golfadas: ['Golfadas na entrada', null],
};
export const REPARAR = { LT: 'Transmissor de nível', LV: 'Válvula de nível', PT: 'Transmissor de pressão', AR: 'Ar de instrumentos' }, TREP = 180;
export const PADRAO = { lic: { Kc: 4, Ti: 120, Td: 0 }, pic: { Kc: 4, Ti: 40, Td: 0 } };
// Ganho integrador das malhas à volta do ponto de trabalho, em % da medida por segundo por cada % da válvula.
export const ganhoNivel = (h = .6, p = 12 * BAR) => C.qLiquido(LV.kvs, p - VASO.pLiq, VASO.rho) / 100 / (VASO.L * C.largura(h, VASO.D)) / LT.hi * 100;
export const TMORTO = 3;                                                              // atrasos somados do transmissor e da válvula, em segundos

export function novo(o = {}) {
  const s = { t: 0, h: .6, p: 12 * BAR, q0: VASO.q, g0: VASO.g, rho: VASO.rho, car: 'lin', sem: 11, av: {}, zero: 0, sdv: 1, disparo: null, by: 0, paragens: 0, tParado: 0, tAlarme: 0, tPsv: 0, curso: 0, erro: 0, nErro: 0, rep: null, hist: [], registo: [], ultH: -9, golf: 0, psv: false,
    lic: { auto: true, sp: 50, out: 46, ...PADRAO.lic }, pic: { auto: true, sp: 48, out: 50, ...PADRAO.pic } };
  const { lic, pic, av, ...r } = o; Object.assign(s, r); Object.assign(s.lic, lic); Object.assign(s.pic, pic); for (const k of Object.keys(av ?? {})) s.av[k] = true;
  s.lv = o.lv ?? abre(s, 'lic'); s.pv = o.pv ?? abre(s, 'pic'); if (o.lv === undefined) { s.lic.out = s.lv = equilibrioLiq(s); } if (o.pv === undefined) { s.pic.out = s.pv = equilibrioGas(s); } s.lic.I = s.lic.out - s.lic.Kc * (s.h / LT.hi * 100 - s.lic.sp); s.pic.I = s.pic.out - s.pic.Kc * (s.p / PT.hi * 100 - s.pic.sp);
  s.ltF = s.h / LT.hi * 100; s.ptF = s.p / PT.hi * 100; s.qs = s.q0; s.ftF = s.q0 / FT.hi * 100; return s;
}
const abre = (s, m) => s[m].out;
const inversa = (f, tipo) => 100 * Math.min(1, Math.max(0, tipo === 'ip' ? 1 + Math.log(Math.max(f, 1e-6)) / Math.log(C.RANG) : f));
export const equilibrioLiq = (s) => inversa(s.q0 / C.qLiquido(LV.kvs, s.p - VASO.pLiq, s.rho), s.car);
export const equilibrioGas = (s) => inversa(s.g0 / C.qGas(PV.kvs, s.p + VASO.patm, VASO.pGas + VASO.patm, VASO.rhoN, VASO.T), 'lin');
export const nota = (s, tipo, txt) => s.registo.push({ t: s.t, tipo, txt });
const acaso = (s) => (s.sem = s.sem * 48271 % 2147483647) / 2147483647 - .5;

export function entrada(s, t = s.t) {                                                 // o que chega dos poços: ondula sempre um pouco; com golfadas, vem às pancadas
  if (!s.sdv) return { q: 0, g: 0 }; const f = 1 + .03 * Math.sin(t / 47) + .02 * Math.sin(t / 19 + 1); if (!s.av.golfadas) return { q: s.q0 * f, g: s.g0 * (2 - f) };
  const c = (t - (s.golf ?? 0)) % 200; return c < 40 ? { q: s.q0 * 1.7, g: s.g0 * .7 } : { q: s.q0 * .825 * f, g: s.g0 * 1.075 };
}
export function passo(s, dt) {
  const d = .1; for (let r = dt; r > 1e-9; r -= d) um(s, Math.min(d, r)); return leitura(s);
}
function um(s, dt) {
  s.t += dt; if (s.by > 0) s.by -= dt; const { D, L } = VASO;
  if (s.rep) { s.rep.falta -= dt; if (s.rep.falta <= 0) { const k = Object.keys(s.av).filter((a) => s.av[a] && AVARIAS[a][1] === s.rep.que); for (const a of k) { delete s.av[a]; if (a === 'zero') s.zero = 0; } nota(s, '', k.length ? `${REPARAR[s.rep.que]}: avaria encontrada e reparada.` : `${REPARAR[s.rep.que]}: visto e testado. Estava em bom estado.`); s.rep.certo = k.length > 0; s.ultRep = s.rep; s.rep = null; } }
  // válvulas: o posicionador leva uns segundos; sem ar, a mola manda (nível fecha, gás abre)
  const alvoL = s.av.ar ? 0 : s.disparo === 'LL' ? 0 : s.lic.out, alvoP = s.av.ar ? 100 : s.pic.out, mv = (x, a, v) => x + Math.sign(a - x) * Math.min(Math.abs(a - x), Math.min(v * dt, Math.abs(a - x) * dt / 1.2 + .02)); const l0 = s.lv;
  if (!s.av.presa) s.lv = mv(s.lv, alvoL, 20); s.pv = mv(s.pv, alvoP, 25); s.curso += Math.abs(s.lv - l0);
  // balanços de líquido e de gás
  const e = entrada(s), ql = C.qLiquido(LV.kvs * C.passa(s.lv / 100, s.car), s.p - VASO.pLiq, s.rho), larg = Math.max(.12, C.largura(s.h, D)); let fuga = 0, qs = ql;
  if (s.h < .03) { qs = Math.min(ql, e.q); fuga = (1 - qs / Math.max(ql, 1e-9)) * C.qGas(LV.kvs * C.passa(s.lv / 100, s.car), s.p + VASO.patm, VASO.pLiq + VASO.patm, VASO.rhoN, VASO.T); }
  s.qs = qs; s.fuga = fuga; const Vg = Math.max(.25, (Math.PI / 4 * D * D - C.areaSeg(s.h, D)) * L), pa = s.p + VASO.patm; s.h = Math.min(D, Math.max(0, s.h + (e.q - qs) / (L * larg) * dt));
  if (!s.psv && s.p >= AL.psv) { s.psv = true; nota(s, 'mau', 'A válvula de segurança abriu.'); } else if (s.psv && s.p < AL.psv * .9) s.psv = false; if (s.psv) s.tPsv += dt;
  s.qg = C.qGas(PV.kvs * s.pv / 100, pa, VASO.pGas + VASO.patm, VASO.rhoN, VASO.T); s.apoio = Math.min(.4 * VASO.g, Math.max(0, APOIO - s.p) / BAR * .6 * VASO.g); const alivio = s.psv ? C.qGas(18, pa, VASO.patm, VASO.rhoN, VASO.T) : 0;
  s.p = Math.max(0, s.p + ((e.g + s.apoio - s.qg - fuga - alivio) * 101325 * VASO.T / 273.15 + pa * (e.q - qs)) / Vg * dt);
  // transmissores: atraso de 1 s, um pouco de ruído e as avarias
  if (s.av.zero) s.zero = Math.min(28, s.zero + dt * .055); const f = Math.min(1, dt / 1), hv = s.h / LT.hi * 100 * s.rho / VASO.rho;
  if (!s.av.tomada) s.ltF += (hv - s.ltF) * f; if (!s.av.ptubo) s.ptF += (s.p / PT.hi * 100 - s.ptF) * f; s.ftF += (qs / FT.hi * 100 - s.ftF) * f;
  const nz = s.av.tomada ? 0 : acaso(s) * .35; s.lt = s.av.fio ? 0 : C.saturado(4 + .16 * (s.ltF + s.zero + nz)); s.pt = C.saturado(4 + .16 * (s.ptF + (s.av.ptubo ? 0 : acaso(s) * .3))); s.ft = C.saturado(4 + .16 * Math.max(0, s.ftF + acaso(s) * .4));
  // controladores: sem sinal válido, a malha de nível passa a manual e segura a última saída
  if (C.estadoSinal(s.lt) === 'avaria') { if (s.lic.auto) { s.lic.auto = false; nota(s, 'mau', 'LT-101 sem sinal. O controlador de nível passou a manual.'); } } else C.pid(s.lic, (s.lt - 4) / .16, dt); C.pid(s.pic, (s.pt - 4) / .16, dt);
  // interruptores de segurança: independentes dos transmissores do controlo
  const n = s.h / LT.hi * 100; if (!s.disparo) { const c = n >= AL.HH ? 'HH' : s.p >= AL.pHH ? 'pHH' : s.by > 0 ? null : n <= AL.LL ? 'LL' : s.p <= AL.pLL ? 'pLL' : null; if (c) { s.disparo = c; s.sdv = 0; s.paragens++; nota(s, 'mau', `Paragem de segurança: ${CAUSA[c]}.`); } }
  if (s.disparo) s.tParado += dt; if (n <= AL.L || n >= AL.H || s.p <= AL.pL || s.p >= AL.pH) s.tAlarme += dt; s.erro += Math.abs(n - s.lic.sp) * dt; s.nErro += dt;
  if (s.t - s.ultH >= 1) { s.ultH = s.t; s.hist.push([s.t, (s.lt - 4) / .16, s.lic.sp, s.lic.out, (s.pt - 4) / .16, s.pic.sp, s.pic.out, n]); if (s.hist.length > 1500) s.hist.shift(); }
}
export const CAUSA = { HH: 'nível muito alto', LL: 'nível muito baixo', pHH: 'pressão muito alta', pLL: 'pressão muito baixa' };
export const podeRearmar = (s) => !!s.disparo && (s.disparo === 'HH' ? s.h / LT.hi * 100 < AL.HH - 10 : s.disparo === 'pHH' ? s.p < AL.pHH - 2 * BAR : true);
export function rearmar(s) { if (!podeRearmar(s)) return false; s.disparo = null; s.sdv = 1; s.by = 120; nota(s, '', 'Paragem rearmada. A entrada abriu; os disparos de nível e pressão baixos ficam suspensos 2 minutos.'); return true; }
export function reparar(s, que) { if (s.rep) return false; s.rep = { que, falta: TREP }; nota(s, '', `Manutenção chamada: ${REPARAR[que].toLowerCase()}.`); return true; }
export function avariar(s, k, on = !s.av[k]) { if (on) { s.av[k] = true; if (k === 'golfadas') s.golf = s.t; if (k === 'zero') s.zero = 0; } else { delete s.av[k]; if (k === 'zero') s.zero = 0; } }
// O que a sala de controlo vê (sinais) e o que se lê no local (visor e manómetro).
export function leitura(s) {
  const lt = s.lt ?? 4 + .16 * s.ltF, pt = s.pt ?? 4 + .16 * s.ptF, ft = s.ft ?? 4 + .16 * s.ftF, pc = (m) => (m - 4) / .16, est = C.estadoSinal(lt), nivel = pc(lt), pressao = C.valor(pt, PT.lo, PT.hi), al = [];
  if (est === 'avaria') al.push(['mau', 'LT', 'LT-101 sem sinal']); else if (nivel >= AL.H) al.push(['mau', 'LAH', 'Nível alto']); else if (nivel <= AL.L) al.push(['mau', 'LAL', 'Nível baixo']); if (pressao >= AL.pH) al.push(['mau', 'PAH', 'Pressão alta']); else if (pressao <= AL.pL) al.push(['mau', 'PAL', 'Pressão baixa']);
  const e = entrada(s); return { lt, pt, ft, est, nivel, pressao, caudal: C.valor(ft, FT.lo, FT.hi), visor: s.h / LT.hi * 100, al, qe: e.q, ge: e.g, qs: s.qs, qg: s.qg ?? s.g0 };
}
// Ensaio rápido de uma afinação de nível: devolve [t, nível, saída] depois de a entrada subir de repente.
export function ensaio({ Kc, Ti, Td = 0, salto = .2, dur = 900, car = 'lin' }) { const s = novo({ car, lic: { Kc, Ti, Td } }), p = []; let t = 0; s.q0 *= 1; for (; t < dur; t += 1) { if (t === 30) s.q0 *= 1 + salto; p.push([t, s.h / LT.hi * 100, s.lic.out, s.lic.sp]); for (let i = 0; i < 5; i++) um(s, .2); if (s.disparo) break; } return { p, disparo: s.disparo, s }; }
