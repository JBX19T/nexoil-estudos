// Fórmulas da geologia do petróleo. Tudo em SI, menos o tempo (milhões de anos, Ma) e a temperatura (°C). Sem ecrã.
export const MA_H = 1e6 * 365.25 * 24, RCAL = 1.987204e-3, G0 = 9.80665;                            // horas num milhão de anos; constante dos gases em kcal/(mol·K)
/* calor e tempo */
export const temperatura = (z, grad, sup = 20) => sup + grad * z;                                    // grad em °C/m
export const fatorTTI = (T) => 2 ** (T / 10 - 10.5);                                                // dobra a cada 10 °C e vale 1 entre 100 e 110 °C, em média
export function tti(T1, T2, dt) { return Math.abs(T2 - T1) < 1e-6 ? dt * fatorTTI(T1) : 10 * dt / (T2 - T1) / Math.LN2 * (fatorTTI(T2) - fatorTTI(T1)); }   // dt em Ma, aquecimento a direito
export const LIMTTI = [15, 75, 160];                                                                 // começo, máximo e fim da geração de óleo
export const CINET = {                                                                               // energia de ativação (kcal/mol) e fator de frequência (1/h), medidos com água quente no laboratório
  rapida: { nome: 'Mississípico do Oklahoma', E: 41.87, A: 4.16e13 }, lenta: { nome: 'Woodford', E: 52.16, A: 6.51e16 }, gas: { nome: 'ilustrativa', E: 57, A: 6.51e16 },
};
export const ritmo = (T, c) => c.A * MA_H * Math.exp(-c.E / (RCAL * (T + 273.15)));                 // parte do que falta que se transforma por Ma
export const avanca = (X, T, dt, c) => 1 - (1 - X) * Math.exp(-ritmo(T, c) * dt);
/* quanto se gera */
export const gerado = (area, h, rho, toc, hi, tr) => area * h * rho * toc * hi / 1000 * tr;          // kg; hi em mg de hidrocarboneto por g de carbono
/* o selo */
export const entrada = (r, gama = .03, ang = 30) => 2 * gama * Math.cos(ang * Math.PI / 180) / r;    // pressão para entrar num poro de raio r
export const impulso = (h, ra, rh) => (ra - rh) * G0 * h;                                             // pressão a mais no topo da coluna
export const colunaMax = (pe, ra, rh) => pe / ((ra - rh) * G0);
/* a falha */
export const sgr = (camadas, salto) => { let f = salto, s = 0; for (const [h, v] of camadas) { const d = Math.min(h, f); s += d * v; f -= d; if (f <= 0) break; } return s / (salto - Math.max(0, f)); };   // camadas: [espessura, parte de argila], a contar do ponto
/* a rocha a afundar-se */
export const COMPACTA = { arenito: { f0: .47, c: .29e-3 }, argila: { f0: .49, c: .59e-3 } };
export const poros = (z, r) => r.f0 * Math.exp(-r.c * z);
/* a probabilidade de haver alguma coisa */
export const sucesso = (...p) => p.reduce((a, x) => a * x, 1);
export const semente = (n) => () => (n = n * 48271 % 2147483647) / 2147483647;
