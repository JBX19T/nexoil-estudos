// Contas das aulas práticas. SI por dentro (kg, m³, Pa, s). Fontes em referencias/FONTES.md, Nota 10.
import { hidrostatica, lamaDeMatar, arredondaCima, G } from '../perfuracao/calc.js'; export { hidrostatica, lamaDeMatar, arredondaCima, G };
import { erroSpan, sinal } from '../instrumentacao/calc.js'; export { erroSpan, sinal };
export const LBF = .4788, QUARTO = 946e-6, FUNIL = 1500e-6;                          // 1 lbf/100 ft² em Pa; um quarto de galão; funil cheio até à rede

/* ---------- medir e repetir ---------- */
export const media = (l) => l.reduce((a, x) => a + x, 0) / l.length;
export const desvio = (l) => { const m = media(l); return Math.sqrt(l.reduce((a, x) => a + (x - m) ** 2, 0) / (l.length - 1)); };   // desvio-padrão experimental, com n − 1
export const incMedia = (l) => desvio(l) / Math.sqrt(l.length);                      // incerteza-padrão da média (tipo A)
export const incResolucao = (d) => d / 2 / Math.sqrt(3);                             // tipo B, distribuição retangular de meia largura d/2

/* ---------- lama ---------- */
export const plastica = (t600, t300) => (t600 - t300) / 1000;                        // cP → Pa·s
export const cedencia = (t600, t300) => (2 * t300 - t600) * LBF;                     // θ300 − PV, em lbf/100 ft² → Pa
export const aparente = (t600) => t600 / 2 / 1000;
export const mostrador = (rpm, pv, yp) => rpm <= 0 ? 0 : yp / LBF + pv * 1000 * rpm / 300;   // fluido de Bingham no viscosímetro
// Funil Marsh: μ = ρ·(t − 25), com ρ em g/cm³, t em s e μ em cP. É uma aproximação.
export const efetiva = (t, rho) => rho / 1000 * (t - 25) / 1000;
export const tempoFunil = (mu, rho) => 25 + mu * 1000 / (rho / 1000);
const E = 2 / 3, V0 = FUNIL ** E, V1 = (FUNIL - QUARTO) ** E;                        // cone com caudal proporcional à altura do líquido
export const escorrido = (t, T) => { const x = V0 - (V0 - V1) * t / T; return FUNIL - (x > 0 ? x ** 1.5 : 0); };

/* ---------- testemunho pesado três vezes ---------- */
export const volTotal = (sat, mer, rl) => (sat - mer) / rl;
export const volPoros = (seco, sat, rl) => (sat - seco) / rl;
export const porosidade = (seco, sat, mer) => (sat - seco) / (sat - mer);
export const densGrao = (seco, mer, rl) => seco / (seco - mer) * rl;
