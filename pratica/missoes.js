// Provas práticas: as mesmas bancadas, sem ajuda, e com uma decisão no fim.
import * as C from './calc.js'; import { PRATICAS as P, criar, avaliar, lamaDe, sorte } from './sim.js'; import { fmt } from '../nucleo/unidades.js';
export const MISSOES = [
  { id: 'lama', nome: 'Lama desconhecida', bancadas: ['balanca', 'visco'], resumo: 'Chegou uma lama sem etiqueta. Diz o que ela é e se serve para este poço.', objetivo: 'Mede a densidade, a viscosidade plástica e o ponto de cedência. Depois diz se esta lama, parada, trava a formação.', dica: 'A balança estava desviada, e o desvio chegava para mudar a decisão. Era para isso que servia a água.' },
  { id: 'transmissor', nome: 'O transmissor que mente', bancadas: ['transmissor'], resumo: 'A sala de controlo desconfia de um valor. Descobre quanto ele mente e se ainda tem conserto.', objetivo: 'Anota como ele está, ajusta-o e decide. No fim, diz que pressão havia de verdade quando a sala lia um certo valor.', dica: 'Os valores anotados antes do ajuste servem para corrigir o que já ficou registado na sala.' },
];
const junta = (l) => [...new Set(l.flatMap((t) => t.split(/(?<=\.)\s+(?=[A-ZÀ-Ý])/)))].join(' ');                       // cada frase uma só vez
const it = (nome, max, ok, porque, meio = 0) => ({ nome, max, pts: ok ? max : meio, porque });
export function preparar(id, semente = Math.floor(Math.random() * 1e9)) {
  const r = sorte(semente + 5); for (let i = 0; i < 6; i++) r();
  if (id === 'lama') {
    const lama = lamaDe(r), B = { balanca: criar('balanca', semente, { lama }), visco: criar('visco', semente + 1, { lama }) }, d = r() < .5 ? -40 : 40, h = 2000 + Math.round(r() * 20) * 100;
    B.balanca.desvio = d; return { id, B, d, h, form: C.hidrostatica(lama.rho + d / 2, h), resp: {} };                       // a formação fica a meio entre o que a lama faz e o que a balança desviada diz
  }
  const s = criar('transmissor', semente), q = .5 + Math.round(r() * 8) / 20; return { id, B: { transmissor: s }, z0: s.z, g0: s.g, lido: q, resp: {} };
}
export const trava = (m) => C.hidrostatica(m.B.balanca.rho, m.h) > m.form;
export const verdadeira = (m) => { const k = .12 * (m.g0 - 1); return (m.lido - m.z0 - k) / m.g0 * m.B.transmissor.R; };
export function pontuar(m) {
  const peso = (b, f) => { const a = avaliar(m.B[b]); return { a, pts: Math.round(a.total * f), max: Math.round(100 * f) }; };
  if (m.id === 'lama') {
    const a = peso('balanca', .35), b = peso('visco', .35), p = C.hidrostatica(m.B.balanca.rho, m.h), v = m.resp.p, t = trava(m), res = (q, n) => ({ nome: n, max: q.max, pts: q.pts, porque: junta(q.a.itens.filter((x) => x.pts < x.max).map((x) => x.porque)) || 'Tudo bem feito.' }), pc = v > 0 && Math.abs(v - p) <= p * .012, dc = m.resp.trava === (t ? 'sim' : 'nao');
    const itens = [res(a, 'Densidade'), res(b, 'Viscosidade'), it('Pressão da lama no fundo', 15, pc, `São ${fmt('p', p)}.${v > 0 ? ` Escreveste ${fmt('p', v)}.` : ' Não respondeste.'}`), it('Decisão', 15, dc && pc, (t ? `Trava. A formação tem ${fmt('p', m.form)}.` : `Não trava. A formação tem ${fmt('p', m.form)} e o poço ia começar a correr.`) + (dc && !pc ? ' Acertaste, mas sem a pressão certa foi sorte.' : ''), dc ? 4 : 0)];
    return { itens, total: itens.reduce((x, i) => x + i.pts, 0) };
  }
  const a = avaliar(m.B.transmissor), R = m.B.transmissor.R, w = verdadeira(m), v = m.resp.p, itens = [...a.itens.map((x) => ({ ...x, max: Math.round(x.max * .8), pts: Math.round(x.pts * .8) })), it('Pressão verdadeira', 20, v >= 0 && Math.abs(v - w) <= R * .013, `Eram ${fmt('p', w)}, e a sala lia ${fmt('p', m.lido * R)}.${v >= 0 ? ` Escreveste ${fmt('p', v)}.` : ' Não respondeste.'}`)];
  return { itens, total: itens.reduce((x, i) => x + i.pts, 0) };
}
