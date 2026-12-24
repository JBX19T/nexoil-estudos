// Simulador de poço: estado + passo no tempo. Sem ecrã, para se poder testar. MODELO SIMPLIFICADO para estudo.
import * as C from './calc.js';
const { U, G } = C;
export const POCO = { alvo: 3000, sapata: 1500, dh: 8.5 * U.pol, dp: 5 * U.pol, dpi: 4.276 * U.pol, dc: 6.5 * U.pol, Lc: 150, pv: 0.018, yp: 5, rhoGas: 200, rhoRocha: 2600,
  pRef: 180e5, qRef: 2000 * U.lpm, rhoRef: 1200, qLento: 800 * U.lpm, tanque: 60 };
// Coluna geológica INVENTADA para estudo. poros/frat em kg/m³ equivalentes; flui = rocha permeável.
export const CAMADAS = [
  { nome: 'Argila', ing: 'claystone', topo: 1500, base: 1800, poros: [1030, 1030], frat: [1620, 1640], rop: 22, flui: false },
  { nome: 'Arenito com água', ing: 'sandstone', topo: 1800, base: 2100, poros: [1030, 1040], frat: [1600, 1620], rop: 28, flui: true },
  { nome: 'Calcário fraturado', ing: 'fractured limestone', topo: 2100, base: 2300, poros: [1040, 1050], frat: [1450, 1450], rop: 12, flui: true },
  { nome: 'Folhelho', ing: 'shale', topo: 2300, base: 2600, poros: [1060, 1340], frat: [1650, 1700], rop: 16, flui: false },
  { nome: 'Arenito com gás', ing: 'gas sand', topo: 2600, base: 2800, poros: [1340, 1340], frat: [1690, 1710], rop: 26, flui: true },
  { nome: 'Folhelho duro', ing: 'hard shale', topo: 2800, base: 3000, poros: [1340, 1340], frat: [1720, 1750], rop: 10, flui: false },
];
const em = (c, k, z) => c[k][0] + (c[k][1] - c[k][0]) * Math.min(1, Math.max(0, (z - c.topo) / (c.base - c.topo)));
export const camadaEm = (z) => CAMADAS.find((c) => z < c.base) ?? CAMADAS.at(-1);
export const porosEm = (z) => em(camadaEm(z), 'poros', z), fraturaEm = (z) => em(camadaEm(z), 'frat', z);

export function novo(ini = {}) {
  return { h: 1500, t: 0, rho: 1150, rhoAlvo: 1150, wob: 12 * U.t, rpm: 100, q: 2000 * U.lpm, bombas: false, perfura: false, bop: false,
    ganho: 0, perdido: 0, entrada: 0, saida: 0, zona: null, sidpp: 0, sicp: 0, matar: null, fim: null, registo: [], ...ini };
}
const capAnular = C.areaAnular(POCO.dh, POCO.dp), capDC = C.areaAnular(POCO.dh, POCO.dc), capDP = Math.PI / 4 * POCO.dpi ** 2;
export function alturaGas(s) { const vdc = capDC * POCO.Lc; return Math.min(s.h, s.ganho <= vdc ? s.ganho / capDC : POCO.Lc + (s.ganho - vdc) / capAnular); }

// Tudo o que os mostradores precisam, calculado a partir do estado.
export function leitura(s) {
  const q = s.matar ? POCO.qLento : s.bombas && !s.bop ? s.q : 0, base = { q, rho: s.rho, pv: POCO.pv, yp: POCO.yp, dh: POCO.dh };
  const a = C.perdaAnular({ ...base, dp: POCO.dp, L: s.h - POCO.Lc }), b = C.perdaAnular({ ...base, dp: POCO.dc, L: POCO.Lc });
  const cam = camadaEm(s.h); let conc = 0, av = { rop: 0 }, rhoAn = s.rho;
  if (s.perfura && q > 0) for (let i = 0; i < 4; i++) {                       // avanço ⇄ detritos ⇄ pressão: converge depressa
    rhoAn = s.rho * (1 - conc) + POCO.rhoRocha * conc;
    const circ = C.ecd(rhoAn, a.dp + b.dp, s.h);
    av = C.avanco({ base: cam.rop, wob: s.wob, rpm: s.rpm, dBroca: POCO.dh, h: s.h, rhoPoros: porosEm(s.h), rhoCirc: circ });
    conc = C.detritos({ rop: av.rop / 3600, dBroca: POCO.dh, q, v: a.v });
  }
  const hg = alturaGas(s), topoGas = s.h - hg, sup = s.bop && !s.matar ? s.sicp : 0;
  const pressao = (z) => sup + rhoAn * G * Math.min(z, topoGas) + POCO.rhoGas * G * Math.max(0, z - topoGas) + a.dp * Math.min(1, z / (s.h - POCO.Lc)) + b.dp * Math.max(0, (z - s.h + POCO.Lc) / POCO.Lc);
  const pf = pressao(s.h);
  let fraco = null, forte = null;                                              // pior ponto do poço aberto, para cada lado
  for (let z = POCO.sapata; ; z = Math.min(s.h, z + 10)) {
    const p = pressao(z), f = fraturaEm(z) * G * z - p; if (!fraco || f < fraco.folga) fraco = { z, folga: f, p };
    if (camadaEm(z).flui) { const k = p - porosEm(z) * G * z; if (!forte || k < forte.folga) forte = { z, folga: k, p }; }
    if (z >= s.h) break;
  }
  const spp = q ? C.pressaoBomba(POCO.pRef, q, POCO.qRef, s.rho, POCO.rhoRef) : 0;
  return { q, pf, ecd: C.densidadeEquivalente(pf, s.h), estatica: C.hidrostatica(s.rho, s.h), perda: a.dp + b.dp, v: a.v, regime: a.regime, rop: av.rop, av, conc, rhoAn, fraco, forte, spp, hg, topoGas, camada: cam, pressao };
}
const nota = (s, tipo, txt) => { s.registo.push({ t: s.t, h: s.h, tipo, txt }); };

export function passo(s, dt) {                                                 // dt em segundos simulados
  if (s.fim) return leitura(s);
  const L = leitura(s); s.t += dt;
  if (s.matar) return passoMatar(s, dt, L);
  // a densidade nova só chega a todo o poço depois de circular
  if (L.q) { const vol = (capDP + capAnular) * s.h; s.rho += (s.rhoAlvo - s.rho) * (1 - Math.exp(-2.5 * L.q * dt / vol)); if (Math.abs(s.rho - s.rhoAlvo) < 0.5) s.rho = s.rhoAlvo; }
  if (s.perfura && L.rop > 0) { s.h = Math.min(POCO.alvo, s.h + L.rop / 3600 * dt); if (s.h >= POCO.alvo) { s.perfura = false; nota(s, 'ok', 'Profundidade final atingida.'); } }
  s.entrada = 0; let perda = 0;
  if (s.bop) {                                                                 // fechado: a pressão sobe até igualar a da rocha
    if (s.zona) {
      const P = porosEm(s.zona) * G * s.zona, alvoD = Math.max(0, P - s.rho * G * s.zona), alvoC = Math.max(0, P - (L.pressao(s.zona) - s.sicp)), k = 1 - Math.exp(-dt / 180);
      s.sidpp += (alvoD - s.sidpp) * k; s.sicp += (alvoC - s.sicp) * k;
    }
  } else if (L.forte && L.forte.folga < 0) {                                   // rocha empurra mais do que a lama
    const exposta = Math.min(1, 0.25 + (s.h - camadaEm(L.forte.z).topo) / 25);
    s.entrada = 10 * U.lpm * (-L.forte.folga / U.bar) * exposta; s.ganho += s.entrada * dt; s.zona = Math.min(s.h, camadaEm(L.forte.z).base); // o ponto mais fundo da rocha exposta é o que exige mais pressão
    if (s.ganho > 12) s.fim = { tipo: 'mau', titulo: 'O gás chegou à superfície', txt: 'O poço ficou aberto tempo demais. Num poço real, isto é um descontrolo (blowout).' };
  }
  if (L.fraco.folga < 0) { perda = Math.min(L.q || 400 * U.lpm, 15 * U.lpm * (-L.fraco.folga / U.bar)); s.perdido += perda * dt; if (s.perdido > POCO.tanque * 0.6) s.fim = { tipo: 'mau', titulo: 'Ficaste sem lama', txt: 'A rocha abriu fraturas e engoliu mais de metade do tanque.' }; }
  s.saida = Math.max(0, L.q + s.entrada - perda); s.perdaAgora = perda;
  return leitura(s);
}
// Matar o poço pelo método «esperar e pesar», com o estrangulador (choke) regulado automaticamente.
export function comecarMatar(s, kmw) {
  if (!s.bop || !s.zona) return false;
  const scr = C.pressaoBomba(POCO.pRef, POCO.qLento, POCO.qRef, s.rho, POCO.rhoRef);
  s.matar = { kmw, vol: 0, vCol: capDP * s.h, vTot: capDP * s.h + capAnular * s.h, icp: C.icp(scr, s.sidpp), fcp: C.fcp(scr, kmw, s.rho), scr, dp: C.icp(scr, s.sidpp) }; return true;
}
function passoMatar(s, dt, L) {
  const m = s.matar; m.vol += POCO.qLento * dt; const f = Math.min(1, m.vol / m.vCol); m.dp = m.icp + (m.fcp - m.icp) * f; m.frac = Math.min(1, m.vol / m.vTot);
  if (m.vol >= m.vTot) {
    const P = porosEm(s.zona) * G * s.zona; s.rho = s.rhoAlvo = m.kmw; s.ganho = 0; s.matar = null; s.sidpp = s.sicp = Math.max(0, P - m.kmw * G * s.zona);
    if (s.sidpp > 0.2e5) nota(s, 'mau', 'A lama nova ainda é leve: continua a haver pressão no poço fechado.');
    else { s.sidpp = s.sicp = 0; s.zona = null; s.morto = true; nota(s, 'ok', 'Poço controlado: pressões a zero.'); }
  }
  return leitura(s);
}
export const kmwCerta = (s) => C.arredondaCima(C.lamaDeMatar(s.rho, Math.max(0, porosEm(s.zona) * G * s.zona - s.rho * G * s.zona), s.zona));
