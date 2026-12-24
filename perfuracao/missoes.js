// Missões: o estado inicial, quando acabam e como se pontuam. Sem ecrã.
import { U, G } from './calc.js';
import { porosEm, kmwCerta } from './sim.js';
export const MISSOES = [
  { id: 'gas', nome: 'Gás a 2 600 metros', resumo: 'Estás a chegar a um arenito que ninguém mediu bem. Descobre a tempo, fecha o poço, faz a conta e volta a perfurar.',
    objetivo: 'Controla a entrada de gás e chega aos 2 640 m.', ini: { h: 2590, rho: 1240, rhoAlvo: 1240 }, meta: 2640, dt: 60 },
  { id: 'perda', nome: 'O calcário que bebe lama', resumo: 'A lama está pesada para o calcário fraturado que vem aí. Escolhe a densidade certa antes de lá chegares.',
    objetivo: 'Atravessa o calcário e chega aos 2 320 m sem perder mais de 2 m³ de lama.', ini: { h: 2085, rho: 1430, rhoAlvo: 1430 }, meta: 2320, dt: 300 },
];
export const acabou = (m, s) => !!s.fim || (s.h >= m.meta && !s.bop && !s.matar);
// conta: { ganhoMax, tentativasKmw, fechou }
export function pontuar(m, s, c) {
  const mau = s.fim?.tipo === 'mau', itens = [], p = (nome, max, frac, porque) => itens.push({ nome, max, pts: Math.round(max * Math.min(1, Math.max(0, frac))), porque: mau && itens.length ? 'Só conta quando a missão não acaba mal.' : porque });
  p('Chegaste à meta', 30, !mau && s.h >= m.meta ? 1 : 0, mau ? s.fim.titulo + '.' : 'O poço chegou à profundidade pedida.');
  if (m.id === 'gas') {
    p('Fechaste cedo', 30, mau ? 0 : c.fechou ? (6 - c.ganhoMax) / 4.5 : s.h >= m.meta ? 1 : 0, c.fechou ? `Entraram ${c.ganhoMax.toFixed(1).replace('.', ',')} m³ antes de fechares. Até 1,5 m³ dá a nota toda.` : 'Não houve entrada de gás: preparaste a lama antes de lá chegar.');
    p('Conta da lama certa', 25, !c.fechou ? (mau ? 0 : 1) : c.tentativasKmw ? 1.4 - 0.4 * c.tentativasKmw : 0, !c.fechou ? 'Não foi precisa.' : c.tentativasKmw === 1 ? 'Acertaste à primeira.' : c.tentativasKmw ? `Precisaste de ${c.tentativasKmw} tentativas.` : 'Não chegaste a fazer a conta.');
    p('Sem perdas de lama', 15, mau ? 0 : 1 - s.perdido / 3, s.perdido > 0.05 ? `Perdeste ${s.perdido.toFixed(1).replace('.', ',')} m³ para a rocha.` : 'A rocha não abriu.');
  } else {
    p('Pouca lama perdida', 40, mau ? 0 : 1 - Math.max(0, s.perdido - 0.2) / 3.6, `Perdeste ${s.perdido.toFixed(1).replace('.', ',')} m³ para a rocha.`);
    p('Sem entrada de fluido', 30, mau ? 0 : 1 - c.ganhoMax / 2, c.ganhoMax > 0.05 ? 'Aliviaste demais: a rocha entrou no poço.' : 'A lama nunca ficou leve demais.');
  }
  return { itens, total: itens.reduce((a, i) => a + i.pts, 0) };
}
// Verifica a densidade escrita pelo aluno (SI). Precisa de segurar a rocha sem abrir fraturas.
export function verKmw(s, rho) { const k = kmwCerta(s), min = porosEm(s.zona); return rho < min - 1 ? 'leve' : rho > k + 45 ? 'pesada' : 'certa'; }
