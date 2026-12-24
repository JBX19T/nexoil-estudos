// Contas de instrumentação e controlo. SI por dentro (Pa, m, kg/m³, m³/s); sinais em mA e percentagens de 0 a 100.
export const G = 9.80665, BAR = 1e5, H = 3600;

/* ---------- sinal de 4 a 20 mA ---------- */
export const sinal = (v, lo, hi) => 4 + 16 * (v - lo) / (hi - lo);
export const valor = (mA, lo, hi) => lo + (mA - 4) / 16 * (hi - lo);
// NAMUR NE 43: mede-se entre 3,8 e 20,5 mA; 3,6 mA ou menos e 21 mA ou mais querem dizer avaria.
export const estadoSinal = (mA) => mA <= 3.6 || mA >= 21 ? 'avaria' : mA < 3.8 || mA > 20.5 ? 'indefinido' : mA < 4 || mA > 20 ? 'limite' : 'bom';
export const saturado = (mA) => Math.min(20.5, Math.max(3.8, mA));
export const erroSpan = (lido, certo) => (lido - certo) / 16 * 100;                 // erro em % da gama, com os dois valores em mA

/* ---------- medir nível e caudal ---------- */
export const dpNivel = (rho, h) => rho * G * h;
export const nivelDp = (dp, rho) => dp / (rho * G);
// Placa de orifício, líquido (ε = 1). ISO 5167: qv = C / √(1 − β⁴) · π/4 · d² · √(2·Δp/ρ)
export const kPlaca = ({ C = .61, D, beta }) => C / Math.sqrt(1 - beta ** 4) * Math.PI / 4 * (beta * D) ** 2;
export const qPlaca = (o, dp, rho) => kPlaca(o) * Math.sqrt(2 * Math.max(0, dp) / rho);
export const dpPlaca = (o, q, rho) => rho / 2 * (q / kPlaca(o)) ** 2;
export const raiz = (x) => Math.sqrt(Math.max(0, x));                               // fração do caudal a partir da fração do Δp

/* ---------- válvula de controlo ---------- */
export const RANG = 50;
export const passa = (x, tipo = 'lin') => x <= 0 ? 0 : tipo === 'ip' ? RANG ** (x - 1) : x;   // fração do Kv para uma abertura x de 0 a 1
export const qLiquido = (Kv, dp, rho) => Kv * Math.sqrt(Math.max(0, dp) / BAR / (rho / 1000)) / H;
export const kvLiquido = (q, dp, rho) => q * H / Math.sqrt(dp / BAR / (rho / 1000));
// Gás, com pressões absolutas e caudal normal (0 °C, 1013 mbar): as duas fórmulas do Kv, abaixo e acima do caudal crítico.
export function qGas(Kv, p1, p2, rhoN, T) { const a = p1 / BAR, b = p2 / BAR; if (Kv <= 0 || a <= b) return 0; return (b > a / 2 ? Kv / .0019 * Math.sqrt(b * (a - b) / (rhoN * T)) : Kv * a / (.0039 * Math.sqrt(rhoN * T))) / H; }

/* ---------- controlador ---------- */
// Forma padrão: saída = base + Kc·(e + (1/Ti)·∫e dt + Td·de/dt), em % da gama. Ação direta: a medida sobe, a saída sobe.
export function pid(c, pv, dt) {
  const e = pv - c.sp, d = c.pv0 === undefined ? 0 : (pv - c.pv0) / dt; c.pv0 = pv; c.df = (c.df ?? 0) + (d - (c.df ?? 0)) * Math.min(1, dt / Math.max(dt, (c.Td ?? 0) / 8 + .5));
  if (!c.auto) { c.I = c.out - c.Kc * e; return c.out; }                              // em manual, a parte integral acompanha: ao voltar a automático não há salto
  const pd = c.Kc * (e + (c.Td ?? 0) * c.df); if (isFinite(c.Ti)) c.I = (c.I ?? c.out) + c.Kc * e * dt / c.Ti; else c.I ??= c.out;
  const u = pd + c.I; c.out = Math.min(100, Math.max(0, u)); if (isFinite(c.Ti) && u !== c.out) c.I = Math.min(100, Math.max(0, c.out - pd)); return c.out;   // não acumula quando a válvula já está no fim do curso
}
// Afinação lambda para um processo integrador com tempo morto (Beall, ISA InTech 2016). Kp em %/s por %.
export const lambda = (Kp, Tm, L) => { const Ti = 2 * L + Tm; return { Ti, Kc: Ti / (Kp * (L + Tm) ** 2) }; };
export const amortecimento = (Kc, Ti, Kp) => .5 * Math.sqrt(Kc * Ti * Kp);          // abaixo de 1, o nível oscila antes de assentar

/* ---------- vaso deitado ---------- */
export const largura = (h, D) => 2 * Math.sqrt(Math.max(0, h * (D - h)));
export const areaSeg = (h, D) => { const r = D / 2; h = Math.min(D, Math.max(0, h)); return r * r * Math.acos((r - h) / r) - (r - h) * Math.sqrt(Math.max(0, 2 * r * h - h * h)); };
