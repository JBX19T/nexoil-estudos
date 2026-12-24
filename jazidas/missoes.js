// Missões do estudo de jazidas: como começam, quanto duram e como se pontuam. Sem ecrã.
import * as S from './sim.js'; import { MD } from './calc.js';
export const ANO = 365.25, MAXP = 6;
export const MISSOES = [
  { id: 'canhoneio', nome: 'Onde abrir o poço?', resumo: 'O poço atravessou três areias. Uma tem óleo, outra tem água e a terceira engana.',
    objetivo: 'Lê o perfil e escolhe o intervalo a canhonear, que é abrir furos no tubo para o óleo entrar. Apanha o óleo e fica longe da água. Depois diz quantos metros úteis de óleo há.' },
  { id: 'campo', nome: 'Desenvolver a jazida', resumo: 'Uma jazida acabada de descobrir, um mapa que ainda se engana e dinheiro para mais cinco poços.',
    objetivo: 'Fura poços no mapa, estima o óleo no lugar e depois produz durante 15 anos. Tira o máximo que conseguires.', anos: 15, casos: [{ tipo: 'uniforme', sem: 7, owc: 2500, alvo: .32 }, { tipo: 'canal', sem: 11, owc: 2497, alvo: .28 }, { tipo: 'falha', sem: 23, owc: 2502, alvo: .26 }] },
];
export function comecaCampo(m, r = Math.random) { const c = m.casos[Math.floor(r() * m.casos.length)], s = S.novo(c); s.caso = c; let n = 0; for (let i = 0; i < S.N; i++) if (s.g.sis[i] < s.g.sis[n]) n = i; S.furar(s, n, 'P'); s.estim = 0; s.produz = false; return s; }
export const acabou = (m, s) => s.t >= m.anos * ANO - 1e-6;
export function contactoVisto(s) { let odt = -Infinity, wut = Infinity; for (const w of s.pocos) { const t = w.log ??= S.interpretar(S.perfil(s.g, w.n)); if (t.odt) odt = Math.max(odt, t.odt); if (t.wut) wut = Math.min(wut, t.wut); } return { odt, wut, z: isFinite(wut) ? (isFinite(odt) ? (odt + wut) / 2 : wut) : odt }; }
const num = (x, d = 1) => x.toFixed(d).replace('.', ','), lim = (x) => Math.min(1, Math.max(0, x));
export function pontuarCanhoneio(q, zi, zf, util) {                                                     // q: poço; zi–zf: intervalo escolhido; util: metros que o aluno diz haver
  const itens = [], p = (nome, max, f, porque) => itens.push({ nome, max, pts: Math.round(max * lim(f)), porque }), dz = .25, d = q.p.filter((x) => x.z >= zi && x.z <= zf), tot = q.p.filter((x) => x.real.oleo).length * dz, apanha = d.filter((x) => x.real.oleo).length * dz, fora = d.length * dz - apanha, c = q.zona.cont, folga = c - zf, tem = apanha > 0, nm = { argila: 'argila', agua: 'a areia com água', apertada: 'a areia apertada', oleo: 'água por baixo do óleo' }, que = [...new Set(d.filter((x) => !x.real.oleo).map((x) => nm[x.real.tipo]))];
  p('Óleo apanhado', 45, tem ? (apanha / tot - .15) / .5 : 0, tem ? `O intervalo apanha ${num(apanha)} dos ${num(tot)} m de óleo. Dois terços dão a nota toda.` : `O intervalo não toca no óleo, que estava entre ${num(q.zona.z0)} e ${num(c)} m.`);
  p('Longe da água', 35, tem ? (folga - .5) / 2 * (1 - lim((fora - 1) / 6)) : 0, !tem ? 'Sem óleo no intervalo, este ponto não conta.' : folga <= 0 ? `O intervalo entra na água, que começa aos ${num(c)} m.` : `O fundo do intervalo ficou ${num(folga)} m acima da água. ${folga < 2.5 ? 'Convém deixar pelo menos 2,5 m.' : 'É uma boa folga.'}${fora > 1 ? ` Também apanhou ${que.join(' e ')}.` : ''}`);
  p('Metros úteis', 20, util > 0 ? 1 - (Math.abs(util - tot) - .75) / 3 : 0, util > 0 ? `Disseste ${num(util)} m e havia ${num(tot)} m.` : 'Não disseste quantos metros havia.'); return { itens, total: itens.reduce((a, i) => a + i.pts, 0) };
}
export function pontuarCampo(m, s) {
  const itens = [], p = (nome, max, f, porque) => itens.push({ nome, max, pts: Math.round(max * lim(f)), porque }), fr = s.L.fr, secos = s.pocos.filter((w) => w.seco).length, novos = s.pocos.length - 1, e = s.estim / s.N0 - 1;
  p('Óleo recuperado', 55, (fr - .06) / (s.caso.alvo - .06), `Tiraste ${num(fr * 100)} % do óleo que lá estava. Nesta jazida, ${num(s.caso.alvo * 100, 0)} % dá a nota toda.`);
  p('Volume estimado', 25, s.estim ? 1 - (Math.abs(e) - .12) / .4 : 0, s.estim ? `Disseste ${num(s.estim / 1e6)} milhões de m³ e havia ${num(s.N0 / 1e6)}: ${num(Math.abs(e) * 100, 0)} % ${e > 0 ? 'a mais' : 'a menos'}. Até 12 % dá a nota toda.` : 'Não fizeste a estimativa.');
  p('Poços bem postos', 20, novos ? 1 - secos * .5 : 0, novos ? (secos ? `${secos === 1 ? 'Um poço produtor caiu' : secos + ' poços produtores caíram'} fora do óleo.` : 'Nenhum poço produtor caiu fora do óleo.') : 'Não furaste nenhum poço novo.'); return { itens, total: itens.reduce((a, i) => a + i.pts, 0) };
}
