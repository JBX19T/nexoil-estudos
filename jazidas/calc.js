// Fórmulas do estudo de jazidas. Tudo em SI, sem ecrã.
export const MD = 9.869233e-16, BBL = .1589873, BAR = 1e5, DIA = 86400;
export const PCUBICO = 1 - Math.PI / 6, PROMBO = 1 - Math.PI / (3 * Math.SQRT2);                    // porosidade de esferas iguais: arranjo cúbico e o mais apertado
/* perfis */
export const porDensidade = (rb, rma = 2650, rf = 1000) => (rma - rb) / (rma - rf);
export const densRocha = (fi, rma = 2650, rf = 1000) => (1 - fi) * rma + fi * rf;
export const vsh = (gr, limpo, argila) => Math.min(1, Math.max(0, (gr - limpo) / (argila - limpo)));  // resposta linear
export const archie = (Rw, fi, Rt, a = 1, m = 2, n = 2) => (a * Rw / (fi ** m * Rt)) ** (1 / n);
export const archieRt = (Rw, fi, Sw, a = 1, m = 2, n = 2) => a * Rw / (fi ** m * Sw ** n);
/* volumes */
export const oleoLugar = (A, h, fi, Sw, Bo) => A * h * fi * (1 - Sw) / Bo;
export const gasLugar = (A, h, fi, Sw, Bg) => A * h * fi * (1 - Sw) / Bg;
export const fatorGas = (p, T, Z) => 101325 * T * Z / (p * 288.15);                                 // condições padrão: 15 °C e 1 atm
/* escoamento */
export const darcy = (k, A, dp, mu, L) => k * A * dp / (mu * L);
export const darcyRadial = (k, h, dp, mu, B, re, rw, s = 0) => 2 * Math.PI * k * h * dp / (mu * B * (Math.log(re / rw) + s));
export const ROCHA = { Swc: .22, Sor: .22, krw0: .35, kro0: .9, nw: 2.5, no: 2.2 };
const norma = (S, R) => Math.min(1, Math.max(0, (S - R.Swc) / (1 - R.Swc - R.Sor)));
export const krw = (S, R = ROCHA) => R.krw0 * norma(S, R) ** R.nw;
export const kro = (S, R = ROCHA) => R.kro0 * (1 - norma(S, R)) ** R.no;
export const fw = (S, muw, muo, R = ROCHA) => { const w = krw(S, R) / muw, o = kro(S, R) / muo; return w + o ? w / (w + o) : 0; };
export function welge(muw, muo, R = ROCHA, f = (S) => fw(S, muw, muo, R)) {                          // tangente à curva a partir da água inicial: frente, fração na frente e média atrás dela
  let m = 0, Sf = 1; for (let S = R.Swc + 1e-3; S <= 1 - R.Sor + 1e-9; S += 5e-4) { const x = f(S) / (S - R.Swc); if (x > m) { m = x; Sf = S; } } return { Sf, ff: f(Sf), med: R.Swc + 1 / m, m };
}
/* balanço de materiais, óleo acima do ponto de bolha */
export const compEf = (co, cw, cf, Sw) => (co * (1 - Sw) + cw * Sw + cf) / (1 - Sw);
export const balanco = (Np, Bo, Boi, ce, dp, We = 0, Wp = 0) => (Np * Bo + Wp - We) / (Boi * ce * dp);
/* incerteza: sorteia triângulos (mínimo, provável, máximo) e devolve os volumes por ordem crescente */
export const triangulo = ([a, c, b], u) => b === a ? a : u < (c - a) / (b - a) ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c));
export function sorteio(d, n, r) { const v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = oleoLugar(triangulo(d.A, r()), triangulo(d.h, r()), triangulo(d.fi, r()), triangulo(d.Sw, r()), triangulo(d.Bo, r())); return v.sort(); }
export const quantil = (v, q) => { const x = q * (v.length - 1), i = Math.floor(x); return v[i] + (v[Math.min(v.length - 1, i + 1)] - v[i]) * (x - i); };
export const p90p50p10 = (v) => [quantil(v, .1), quantil(v, .5), quantil(v, .9)];                    // P90: 90 % de probabilidade de haver pelo menos isto
export const semente = (n) => () => (n = n * 48271 % 2147483647) / 2147483647;
