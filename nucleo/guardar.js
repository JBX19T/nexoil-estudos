// Progresso no próprio aparelho. Sem conta, sem servidor.
const C = 'nexoil-estudos:1'; let d = {};
try { d = JSON.parse(localStorage.getItem(C)) ?? {}; } catch { d = {}; }
export const ver = (k, base) => d[k] ?? base;
export const por = (k, v) => { d[k] = v; try { localStorage.setItem(C, JSON.stringify(d)); } catch { /* modo privado: funciona na mesma, só não guarda */ } };
export const limpar = () => { d = {}; try { localStorage.removeItem(C); } catch { /* idem */ } };
