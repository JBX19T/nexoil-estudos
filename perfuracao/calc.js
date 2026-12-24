// Contas de perfuração. Tudo em SI por dentro (Pa, m, kg/m³, m³/s); as conversões estão aqui e em mais lado nenhum.
export const G = 9.80665;
export const U = { ppg: 119.8264, psi: 6894.757, ft: 0.3048, pol: 0.0254, gpm: 6.30902e-5, bar: 1e5, klbf: 4448.222, t: 9806.65, lpm: 1 / 60000 };

export const hidrostatica = (rho, h) => rho * G * h;                              // IADC n.º 6 (0,0981 em kg/l, bar, m)
export const densidadeEquivalente = (p, h) => p / (G * h);                        // IADC n.º 10
export const ecd = (rho, perdaAnular, h) => rho + perdaAnular / (G * h);          // IADC n.º 11
export const lamaDeMatar = (rho, sidpp, h) => rho + sidpp / (G * h);              // IADC n.º 12
export const arredondaCima = (rho) => Math.ceil(rho / 10 - 1e-9) * 10;            // regra IADC: 0,01 kg/l para cima
export const icp = (scr, sidpp) => scr + sidpp;                                   // IADC n.º 13
export const fcp = (scr, kmw, rho) => scr * kmw / rho;                            // IADC n.º 14
export const maasp = (rhoMax, rho, hSapata) => (rhoMax - rho) * G * hSapata;      // IADC n.º 18
export const pressaoBomba = (pRef, q, qRef, rho, rhoRef) => pRef * (q / qRef) ** 2 * (rho / rhoRef); // IADC n.º 15 e 16 (aproximadas)

export const areaAnular = (dh, dp) => Math.PI / 4 * (dh * dh - dp * dp);
export const velocidadeAnular = (q, dh, dp) => q / areaAnular(dh, dp);

// Perda de carga anular, plástico de Bingham. pv em Pa·s, yp em Pa.
// Laminar: fenda estreita, 48·µ·v/(Dh−Dp)² + 6·τ/(Dh−Dp), igual a PV·v/60000De² + YP/200De em unidades de campo.
// Turbulento e velocidade crítica: Allawi (2023), Pipe and Annular Pressure Losses, em unidades de campo.
export function perdaAnular({ q, dh, dp, L, rho, pv, yp }) {
  if (q <= 0 || L <= 0) return { dp: 0, regime: 'parado', v: 0, vc: 0 };
  const v = velocidadeAnular(q, dh, dp), de = dh - dp;
  const PV = pv * 1000, YP = yp / 0.4788, R = rho / U.ppg, De = de / U.pol, Q = q / U.gpm;
  const vc = (97 * PV + 97 * Math.sqrt(PV * PV + 6.2 * R * De * De * YP)) / (R * De) * U.ft / 60;
  if (v <= vc) return { dp: L * (48 * pv * v / (de * de) + 6 * yp / de), regime: 'laminar', v, vc };
  const psi = 8.91e-5 * R ** 0.8 * Q ** 1.8 * PV ** 0.2 * (L / U.ft) / ((De ** 3) * ((dh + dp) / U.pol) ** 1.8);
  return { dp: psi * U.psi, regime: 'turbulento', v, vc };
}

// Velocidade de avanço: fatores f4 (sobrepressão), f5 (peso) e f6 (rotação) de Bourgoyne e Young (1974).
// Expoentes dentro das gamas publicadas (a4 1e-6–1e-4, a5 0,5–2, a6 0,4–1); valores ILUSTRATIVOS, não calibrados num poço real.
export const BY = { a4: 2e-5, a5: 1, a6: 0.6, limiar: 0.5, saturacao: 5.5 };
export function avanco({ base, wob, rpm, dBroca, h, rhoPoros, rhoCirc }) {
  const wd = wob / U.klbf / (dBroca / U.pol), util = Math.min(wd, BY.saturacao);
  if (util <= BY.limiar || rpm <= 0) return { rop: 0, wd, f4: 1, f5: 0, f6: 0, saturado: false };
  const f4 = Math.exp(2.303 * BY.a4 * (h / U.ft) * (rhoPoros - rhoCirc) / U.ppg);
  const f5 = ((util - BY.limiar) / (4 - BY.limiar)) ** BY.a5, f6 = (rpm / 60) ** BY.a6;
  return { rop: base * f4 * f5 * f6, wd, f4, f5, f6, saturado: wd > BY.saturacao };
}

// Fração de detritos no anular: volume cortado a dividir pelo que a lama leva para cima.
export function detritos({ rop, dBroca, q, v, escorrega = 0.12 }) {
  if (rop <= 0) return 0; if (q <= 0 || v <= escorrega) return 0.2;
  return Math.min(0.2, Math.PI / 4 * dBroca ** 2 * rop / (q * (1 - escorrega / v)));
}
