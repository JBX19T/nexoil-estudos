// Missões: o estado inicial, quanto duram (em segundos) e como se pontuam. Sem ecrã.
import { avariar, REPARAR } from './sim.js';
export const MISSOES = [
  { id: 'danca', nome: 'O nível que não pára quieto', resumo: 'Os poços mandam golfadas e alguém mexeu na afinação. O nível sobe e desce sem parar, e a válvula anda atrás dele.',
    objetivo: 'Acalma a malha de nível, sem gastar a válvula. Tens 20 minutos de separador, e os primeiros 8 não contam para a nota.', ini: { lic: { Kc: 1, Ti: 5 } }, dur: 1200, vel: 5, golfadas: 30 },
  { id: 'mente', nome: 'Alguém está a mentir', resumo: 'Um aparelho deste separador vai avariar, e nenhum alarme te diz qual. O ecrã mostra uma coisa, o visor pode mostrar outra.',
    objetivo: 'Descobre a avaria, segura o separador e manda reparar o aparelho certo. Tens 20 minutos de separador.', ini: {}, dur: 1200, vel: 5, manut: true, casos: ['tomada', 'zero', 'presa'] },
];
export const acabou = (m, s) => s.t >= m.dur - 1e-6;
export function comeca(m, s, r = Math.random) { if (m.casos) { s.caso = m.casos[Math.floor(r() * m.casos.length)]; s.quando = 60 + r() * 60; } }
export function vigia(m, s) {                                                        // o que acontece durante a missão
  if (m.casos && !s.posta && s.t >= s.quando) { s.posta = s.t; avariar(s, s.caso, true); s.passoQ = s.t + 45; }
  if (m.casos && s.passoQ && s.t >= s.passoQ) { s.passoQ = 0; s.q0 *= 1.22; }         // a produção muda e o engano começa a notar-se
  if (m.golfadas && !s.posta && s.t >= m.golfadas) { s.posta = s.t; avariar(s, 'golfadas', true); } if (s.rep && !s.primeira) s.primeira = s.rep.que; if (s.ultRep?.certo && !s.resolvida) s.resolvida = s.t;
  const n = s.h / 1.2 * 100; s.fora = (s.fora ?? 0) + (n < 30 || n > 70 ? .5 : 0); if (s.t <= 480) s.curso0 = s.curso; else { s.somaE = (s.somaE ?? 0) + Math.abs(n - 50); s.nE = (s.nE ?? 0) + 1; }
}
const QUE = { tomada: ['LT', 'a tomada do transmissor de nível entupiu e o sinal ficou parado'], zero: ['LT', 'o transmissor de nível foi perdendo o zero e lia a mais'], presa: ['LV', 'a válvula de nível ficou presa na mesma posição'] };
export function pontuar(m, s) {
  const itens = [], p = (nome, max, f, porque) => itens.push({ nome, max, pts: Math.round(max * Math.min(1, Math.max(0, f))), porque }), par = s.paragens ? `A segurança parou a entrada ${s.paragens === 1 ? 'uma vez' : s.paragens + ' vezes'}.` : 'Nunca foi preciso parar.', num = (x) => x.toFixed(1).replace('.', ',');
  if (m.id === 'danca') { const e = (s.somaE ?? 0) / (s.nE || 1), c = s.curso - (s.curso0 ?? 0); p('Nível calmo', 50, 1 - (e - 2.5) / 3, `Depois dos primeiros 8 minutos, o nível andou em média a ${num(e)} % do meio. Até 2,5 % dá a nota toda.`); p('Produção sem paragens', 30, s.paragens ? .0 : 1, par); p('Válvula poupada', 20, 1 - (c - 550) / 200, `A haste andou ${Math.round(c)} % de curso, somando todos os movimentos. Até 550 dá a nota toda.`); }
  else { const [certo, txt] = QUE[s.caso], ok = s.primeira === certo; p('Diagnóstico', 45, ok ? 1 : s.resolvida ? .4 : 0, `Neste caso, ${txt}. ${!s.primeira ? 'Não chamaste a manutenção.' : ok ? 'Mandaste ver o aparelho certo à primeira.' : `Mandaste ver primeiro: ${REPARAR[s.primeira].toLowerCase()}.`}`); p('Produção sem paragens', 30, s.paragens ? 0 : 1, par); p('Nível seguro', 25, 1 - ((s.fora ?? 0) - 60) / 300, `O nível verdadeiro esteve ${Math.round(s.fora ?? 0)} s fora da faixa de 30 a 70 %. Até 60 s dá a nota toda.`); }
  return { itens, total: itens.reduce((a, i) => a + i.pts, 0) };
}
