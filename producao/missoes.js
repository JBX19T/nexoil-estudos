// Missões: o estado inicial, quanto duram e como se pontuam. Sem ecrã.
import { U } from './calc.js';
export const MISSOES = [
  { id: 'apagar', nome: 'O poço que se está a apagar', resumo: 'A pressão caiu e a água aumentou. Sem ajuda, este poço pára em poucos meses. Tens um ano para tirar dele o mais que puderes.',
    objetivo: 'Produz o máximo de petróleo em 365 dias, sem estragar o equipamento.', ini: { metodo: 'natural', pr: 211e5, wc: .2, tubo: 1, pwh: 18e5 }, dias: 365, vel: 5 },
  { id: 'bate', nome: 'A bomba que bate', resumo: 'Alguém pôs a bomba de balanço a trabalhar depressa demais para um poço fraco. As hastes não aguentam muitas semanas.',
    objetivo: 'Salva as hastes e mantém a produção durante 120 dias.', ini: { metodo: 'balancim', pr: 95e5, dano: 10, wc: .5, embolo: 2, S: 3, N: 14, pwh: 12e5, tubo: 1 }, dias: 120, vel: 1, fixo: true },
];
export const acabou = (m, s) => !!s.fim || s.t >= m.dias - 1e-6;
export function pontuar(m, s) {
  const mau = s.fim?.tipo === 'mau', itens = [], n0 = (x) => Math.round(x).toString().replace(/\B(?=(\d{3})+$)/g, '\u202f'), p = (nome, max, f, porque) => itens.push({ nome, max, pts: Math.round(max * Math.min(1, Math.max(0, f))), porque });
  if (m.id === 'apagar') {
    p('Petróleo produzido', 60, (s.np - 15000) / 25000, `Tiraste ${n0(s.np)} m³. A partir de 40\u202f000 m³ é a nota toda.`);
    p('Equipamento intacto', 20, mau ? 0 : 1 - s.vazios / 80, mau ? s.fim.titulo + '.' : s.vazios > 1.5 ? `Trabalhou ${n0(s.vazios)} dias em mau regime.` : 'Trabalhou sempre em bom regime.');
    p('Poço a produzir', 20, mau ? 0 : 1 - Math.max(0, s.parados - 5) / 40, s.parados ? `Esteve parado ${n0(s.parados)} dias. Uma intervenção leva 5.` : 'Nunca parou.');
  } else {
    p('Hastes inteiras', 30, mau ? 0 : 1, mau ? s.fim.titulo + '.' : 'Chegaram inteiras ao fim.'); p('Reagiste depressa', 35, mau ? 0 : 1 - Math.max(0, s.vazios - 5) / 30, `A bomba bateu em vazio durante ${n0(s.vazios)} dias. Até 5 dá a nota toda.`);
    p('Petróleo mantido', 35, (s.np - 1900) / 900, `Tiraste ${n0(s.np)} m³. A partir de 2\u202f800 m³ é a nota toda.`);
  }
  return { itens, total: itens.reduce((a, i) => a + i.pts, 0) };
}
