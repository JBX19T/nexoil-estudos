// Contas de produção. Tudo em SI por dentro (Pa, m, kg, s, K); as fórmulas de campo convertem-se à entrada e à saída.
export const G = 9.80665, DIA = 86400;
export const U = { bar: 1e5, psi: 6894.757, ft: 0.3048, pol: 0.0254, bbl: 0.1589873, m3d: 1 / DIA, bpd: 0.1589873 / DIA, scfbbl: 0.0283168 / 0.1589873, mD: 9.869233e-16, cP: 1e-3 };
const F = (K) => K * 1.8 - 459.67;                                                // kelvin → °F
export const PSC = 101325, TSC = 288.71;                                           // condições padrão, 60 °F

/* ---------- o que a rocha dá (IPR) ---------- */
// Escoamento radial pseudo-permanente (Darcy). dano = skin.
export const indiceDarcy = ({ k, h, mu, B, re, rw, dano = 0 }) => 2 * Math.PI * k * h / (mu * B * (Math.log(re / rw) - 0.75 + dano));
export const vogel = (qmax, pwf, pr) => qmax * (1 - 0.2 * (pwf / pr) - 0.8 * (pwf / pr) ** 2);
export const vogelMax = (q, pwf, pr) => q / (1 - 0.2 * (pwf / pr) - 0.8 * (pwf / pr) ** 2);
// Reta acima do ponto de bolha, Vogel abaixo. Com pr < pb o reservatório já está saturado.
export function ipr({ pr, pb, J }) {
  const p = Math.min(pb, pr), qb = J * (pr - p), dv = J * p / 1.8, qmax = qb + dv;
  return { qb, qmax, pb: p, q: (pwf) => pwf >= p ? J * (pr - pwf) : qb + vogel(dv, Math.max(0, pwf), p),
    pwf: (q) => q <= qb ? pr - q / J : p * Math.max(0, (-0.2 + Math.sqrt(0.04 + 3.2 * Math.max(0, 1 - (q - qb) / dv))) / 1.6) };
}

/* ---------- fluido ---------- */
export const rsStanding = (p, T, api, gg) => gg * ((p / U.psi / 18.2 + 1.4) * 10 ** (0.0125 * api - 0.00091 * F(T))) ** 1.2048 * U.scfbbl;     // m³ de gás por m³ de óleo
export const boStanding = (rs, T, go, gg) => 0.9759 + 0.00012 * (rs / U.scfbbl * Math.sqrt(gg / go) + 1.25 * F(T)) ** 1.2;
export const pseudo = (gg) => ({ ppc: (756.8 - 131.07 * gg - 3.6 * gg * gg) * U.psi, tpc: (169.2 + 349.5 * gg - 74 * gg * gg) / 1.8 });          // Sutton (1985)
export const zPapay = (ppr, tpr) => 1 - 3.52 * ppr / 10 ** (0.9813 * tpr) + 0.274 * ppr * ppr / 10 ** (0.8157 * tpr);
export function fluido({ api = 32, gg = 0.75, rsb, rhoW = 1050, muO = 2e-3, muW = 0.5e-3 }) {
  const go = 141.5 / (api + 131.5), rhoO = go * 999, rhoG = gg * 1.225, { ppc, tpc } = pseudo(gg);
  return { api, gg, go, rhoO, rhoG, rsb, rhoW, muO, muW, em(p, T) {
    p = Math.max(p, PSC); const rs = Math.min(rsb, rsStanding(p, T, api, gg)), bo = boStanding(rs, T, go, gg), z = Math.max(0.3, zPapay(p / ppc, T / tpc)), bg = PSC / p * z * T / TSC;
    return { rs, bo, z, bg, rhoG: rhoG / bg, rhoO: (rhoO + rhoG * rs) / bo }; } };
}

/* ---------- o que a tubagem pede (VLP) ---------- */
export const haaland = (Re, rug) => Re < 2300 ? 64 / Math.max(Re, 1) : (-1.8 * Math.log10((rug / 3.7) ** 1.11 + 6.9 / Re)) ** -2;
// Fração de gás com deslizamento: o gás sobe mais depressa do que o líquido (C0 = 1,2; bolha de Taylor 0,35).
export const fracaoGas = (vsg, vsl, D, rl, rg) => vsg <= 0 ? 0 : Math.min(0.98, vsg / (1.2 * (vsg + vsl) + 0.35 * Math.sqrt(G * D * (rl - rg) / rl)));
// q: líquido em condições de tanque; gas: gás total que passa (padrão) = dissolvido + livre, sem contar o injetado; inj: gás injetado.
export function gradiente(fl, p, T, { q, wc, gor, inj = 0, D, rug = 4.6e-5 }) {
  const e = fl.em(p, T), qo = q * (1 - wc), rs = Math.min(e.rs, gor), A = Math.PI / 4 * D * D, vsl = (qo * e.bo + q * wc) / A, vsg = (Math.max(0, qo * (gor - rs)) + inj) * e.bg / A;
  const xw = q > 0 ? q * wc / (qo * e.bo + q * wc) : wc, rl = e.rhoO * (1 - xw) + fl.rhoW * xw, mu = fl.muO * (1 - xw) + fl.muW * xw, a = fracaoGas(vsg, vsl, D, rl, e.rhoG);
  const rm = rl * (1 - a) + e.rhoG * a, vm = vsl + vsg, f = vm > 0 ? haaland(rm * vm * D / (mu * (1 - a) + 1.5e-5 * a), rug / D) : 0;
  return { peso: rm * G, atrito: f * rm * vm * vm / (2 * D), a, rm, vm, rl };
}
// Percorre a coluna de h0 até h1 (para baixo ou para cima) e devolve a pressão no fim.
export function percorre(fl, p, h0, h1, temp, o, perfil) {
  const n = Math.max(6, Math.ceil(Math.abs(h1 - h0) / 65)), dh = (h1 - h0) / n; let ap = 0, aa = 0;
  for (let i = 0; i < n; i++) {
    const h = h0 + i * dh, inj = o.inj && h + dh / 2 < (o.hInj ?? 1e9) ? o.inj : 0, a = gradiente(fl, p, temp(h), { ...o, inj }), pm = Math.max(PSC, p + (a.peso + a.atrito) * dh / 2), b = gradiente(fl, pm, temp(h + dh / 2), { ...o, inj });
    if (perfil) perfil.push({ h, p, a: a.a }); p = Math.max(PSC, p + (b.peso + b.atrito) * dh); ap += b.peso * dh; aa += b.atrito * dh;
  }
  if (perfil) perfil.push({ h: h1, p, a: gradiente(fl, p, temp(h1), { ...o, inj: 0 }).a }); return { p, peso: ap, atrito: aa };
}

/* ---------- estrangulador, bombas, declínio ---------- */
// Gilbert (1954), escoamento crítico: p[psig] = 10·RGL^0,546·q/S^1,89, com RGL em scf/bbl, q em bbl/d e S em 1/64 de polegada (435 se a RGL vier em milhares de scf/bbl).
export const KGIL = 10;
export const gilbertP = (q, rgl, S) => KGIL * (rgl / U.scfbbl) ** 0.546 * (q / U.bpd) / (S / (U.pol / 64)) ** 1.89 * U.psi;
export const gilbertS = (q, rgl, p) => (KGIL * (rgl / U.scfbbl) ** 0.546 * (q / U.bpd) / (p / U.psi)) ** (1 / 1.89) * U.pol / 64;
export const deslocamento = (Dp, S, N) => Math.PI / 4 * Dp * Dp * S * N / 60;       // N em ciclos por minuto; em campo, 0,1166·D²·S·N
// Mecanismo da bomba de balanço (4 barras). Plano da máquina: poço em x = 0. P apoio da viga, O eixo da manivela, r manivela, L biela, C braço de trás, R raio da cabeça.
export const BAR = { P: [3.2, 6.4], O: [6.5, 2.5], L: 3.85, C: 3, R: 3.2 };
export function balanco(fi, r) {                                                      // devolve a inclinação da viga e quanto subiu a haste
  const { P, O, L, C, R } = BAR, B = [O[0] + r * Math.cos(fi), O[1] + r * Math.sin(fi)], dx = B[0] - P[0], dy = B[1] - P[1], d = Math.hypot(dx, dy), a = Math.acos(Math.max(-1, Math.min(1, (C * C + d * d - L * L) / (2 * C * d))));
  const t = Math.atan2(dy, dx) + a, E = [P[0] + C * Math.cos(t), P[1] + C * Math.sin(t)]; return { t, B, E, s: -R * t };
}
const cursoDe = (r) => { let a = 1e9, b = -1e9; for (let i = 0; i < 120; i++) { const s = balanco(i / 120 * 2 * Math.PI, r).s; a = Math.min(a, s); b = Math.max(b, s); } return [b - a, a]; };
export function manivelaPara(S) { let a = 0.05, b = 1.6; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (cursoDe(m)[0] < S) a = m; else b = m; } return { r: a, s0: cursoDe(a)[1] }; }
export const cargaFluido = (dp, Dp) => dp * Math.PI / 4 * Dp * Dp;                    // força nas hastes, em N
export const afinidade = (f, f0) => ({ q: f / f0, H: (f / f0) ** 2, P: (f / f0) ** 3 });
export function arps(qi, D, b, t) { return b < 1e-6 ? qi * Math.exp(-D * t) : qi / (1 + b * D * t) ** (1 / b); }
export function arpsNp(qi, D, b, t) { const q = arps(qi, D, b, t); return b < 1e-6 ? (qi - q) / D : Math.abs(b - 1) < 1e-6 ? qi / D * Math.log(qi / q) : qi ** b / ((1 - b) * D) * (qi ** (1 - b) - q ** (1 - b)); }
export const tempoAte = (qi, q, D) => Math.log(qi / q) / D;                              // declínio exponencial
