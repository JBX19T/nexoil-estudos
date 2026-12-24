// Conversão e escrita de grandezas. Por dentro é tudo SI; aqui decide-se o que o aluno vê.
const K = {
  prof: { m: ['m', 1, 0], c: ['ft', 0.3048, 0] }, rho: { m: ['kg/m³', 1, 0], c: ['ppg', 119.8264, 1] }, p: { m: ['bar', 1e5, 1], c: ['psi', 6894.757, 0] },
  q: { m: ['l/min', 1 / 60000, 0], c: ['gpm', 6.30902e-5, 0] }, peso: { m: ['t', 9806.65, 1], c: ['klbf', 4448.222, 1] }, rop: { m: ['m/h', 1, 1], c: ['ft/h', 0.3048, 0] },
  vol: { m: ['m³', 1, 2], c: ['bbl', 0.1589873, 1] }, v: { m: ['m/min', 1 / 60, 1], c: ['ft/min', 0.3048 / 60, 0] }, diam: { m: ['mm', 0.001, 1], c: ['pol', 0.0254, 3] },
  pv: { m: ['mPa·s', 0.001, 0], c: ['cP', 0.001, 0] }, yp: { m: ['Pa', 1, 1], c: ['lbf/100 ft²', 0.4788, 0] }, rpm: { m: ['rpm', 1, 0], c: ['rpm', 1, 0] },
  // produção
  qd: { m: ['m³/d', 1 / 86400, 1], c: ['bbl/d', 0.1589873 / 86400, 0] }, qg: { m: ['mil m³/d', 1000 / 86400, 1], c: ['mil scf/d', 28.3168 / 86400, 0] }, gor: { m: ['m³/m³', 1, 0], c: ['scf/bbl', 0.0283168 / 0.1589873, 0] }, ip: { m: ['m³/d/bar', 1 / 86400e5, 2], c: ['bbl/d/psi', 0.1589873 / 86400 / 6894.757, 2] },
  curso: { m: ['m', 1, 2], c: ['pol', 0.0254, 0] }, comp: { m: ['m', 1, 0], c: ['ft', 0.3048, 0] }, spm: { m: ['ciclos/min', 1, 1], c: ['ciclos/min', 1, 1] }, freq: { m: ['Hz', 1, 0], c: ['Hz', 1, 0] }, pc: { m: ['%', 0.01, 0], c: ['%', 0.01, 0] }, pot: { m: ['kW', 1000, 0], c: ['hp', 745.7, 0] },
  // instrumentação
  ma: { m: ['mA', 1, 2], c: ['mA', 1, 2] }, pct: { m: ['%', 1, 1], c: ['%', 1, 1] }, pct0: { m: ['%', 1, 0], c: ['%', 1, 0] }, dp: { m: ['mbar', 100, 1], c: ['inH₂O', 249.089, 1] }, alt: { m: ['m', 1, 2], c: ['ft', 0.3048, 2] }, seg: { m: ['s', 1, 0], c: ['s', 1, 0] }, min: { m: ['min', 60, 0], c: ['min', 60, 0] }, kv: { m: ['', 1, 1], c: ['', 0.865, 1] }, dec2: { m: ['', 1, 2], c: ['', 1, 2] }, ki: { m: ['%/s por %', 1, 4], c: ['%/s por %', 1, 4] }, qh: { m: ['m³/h', 1 / 3600, 1], c: ['gpm', 6.30902e-5, 0] },
  // geologia
  temp: { m: ['°C', 1, 0], c: ['°F', 5 / 9, 0, 32] }, grad: { m: ['°C/km', .001, 0], c: ['°F/100 ft', 5 / 9 / 30.48, 1] }, idade: { m: ['Ma', 1, 0], c: ['Ma', 1, 0] }, mic: { m: ['µm', 1e-6, 2], c: ['µm', 1e-6, 2] }, hi: { m: ['mg/g', 1, 0], c: ['mg/g', 1, 0] }, massa: { m: ['milhões de t', 1e9, 2], c: ['milhões de t', 1e9, 2] }, tens: { m: ['mN/m', .001, 0], c: ['mN/m', .001, 0] }, ang: { m: ['°', 1, 0], c: ['°', 1, 0] }, km: { m: ['km', 1000, 1], c: ['mi', 1609.344, 1] },
  // jazidas
  ohm: { m: ['Ω·m', 1, 1], c: ['Ω·m', 1, 1] }, gr: { m: ['API', 1, 0], c: ['API', 1, 0] }, dens: { m: ['g/cm³', 1000, 2], c: ['g/cm³', 1000, 2] }, pcd: { m: ['%', 0.01, 1], c: ['%', 0.01, 1] }, area: { m: ['km²', 1e6, 2], c: ['acres', 4046.856, 0] }, am: { m: ['m²', 1, 1], c: ['ft²', 0.09290304, 0] }, cm: { m: ['cm', 0.01, 1], c: ['cm', 0.01, 1] }, litro: { m: ['litros', 0.001, 0], c: ['litros', 0.001, 0] }, ccm: { m: ['cm³/min', 1e-6 / 60, 1], c: ['cm³/min', 1e-6 / 60, 1] }, ano: { m: ['anos', 365.25, 1], c: ['anos', 365.25, 1] },
  rochv: { m: ['milhões de m³', 1e6, 2], c: ['acre-pé', 1233.4818375, 0] }, kel: { m: ['K', 1, 0], c: ['K', 1, 0] }, volg: { m: ['milhões de\u00a0m³', 1e6, 2], c: ['milhões de\u00a0bbl', 0.1589873e6, 1] }, gasv: { m: ['milhões de m³', 1e6, 0], c: ['mil milhões de scf', 28316846.6, 1] }, bg: { m: ['', 1, 5], c: ['', 1, 5] }, cr: { m: ['×10⁻⁶ /bar', 1e-11, 0], c: ['×10⁻⁶ /psi', 1e-6 / 6894.757, 1] },
  // aulas práticas
  gramas: { m: ['g', .001, 2], c: ['g', .001, 2] }, mmf: { m: ['mm', .001, 0], c: ['pol', .0254, 2] }, seg1: { m: ['s', 1, 1], c: ['s', 1, 1] }, m3: { m: ['m³', 1, 1], c: ['bbl', .1589873, 0] },
  estr: { m: ['mm', 0.001, 1], c: ['/64 pol', 0.0254 / 64, 0] }, dia: { m: ['dias', 1, 0], c: ['dias', 1, 0] }, perm: { m: ['mD', 9.869233e-16, 0], c: ['mD', 9.869233e-16, 0] }, visc: { m: ['mPa·s', 0.001, 2], c: ['cP', 0.001, 2] }, volo: { m: ['m³', 1, 0], c: ['bbl', 0.1589873, 0] }, nivel: { m: ['', 1, 0], c: ['', 1, 0] }, dec: { m: ['', 1, 1], c: ['', 1, 1] }, taxa: { m: ['%/mês', 0.01, 1], c: ['%/mês', 0.01, 1] }, mes: { m: ['meses', 1, 0], c: ['meses', 1, 0] }, un: { m: ['', 1, 2], c: ['', 1, 2] },
};
export let sistema = 'm';
export const mudar = (s) => { sistema = s === 'c' ? 'c' : 'm'; };
export const un = (k) => K[k][sistema][0];
export const para = (k, si) => si / K[k][sistema][1] + (K[k][sistema][3] ?? 0);
export const de = (k, x) => (x - (K[k][sistema][3] ?? 0)) * K[k][sistema][1];
export const casas = (k) => K[k][sistema][2];
export const num = (x, d = 0) => { if (!isFinite(x)) return '—'; let [i, f] = Math.abs(x).toFixed(d).split('.'); i = i.replace(/\B(?=(\d{3})+$)/g, '\u202f'); return (x < 0 && Number(x.toFixed(d)) !== 0 ? '−' : '') + i + (f ? ',' + f : ''); };
export const val = (k, si, d = casas(k)) => num(para(k, si), d);
export const fmt = (k, si, d) => val(k, si, d) + (un(k) ? (un(k)[0] === '/' ? '' : '\u00a0') + un(k) : '');
// Aceita «1.234,5», «1234,5», «1 234.5». Um só separador seguido de 3 algarismos é ambíguo: vale como decimal, exceto se o número esperado for muito maior.
export function ler(txt, esperado) {
  let t = String(txt).replace(/[\s\u202f\u00a0]/g, '').replace('−', '-'); if (!t) return NaN;
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (/^-?\d{1,3}([.,]\d{3})+$/.test(t) && esperado !== undefined && Math.abs(Number(t.replace(/[.,]/g, '')) - esperado) < Math.abs(Number(t.replace(',', '.')) - esperado)) t = t.replace(/[.,]/g, '');
  else t = t.replace(',', '.');
  return t === '' ? NaN : Number(t);
}
