// Missões da geologia do petróleo: os casos e a pontuação. Sem ecrã.
import * as S from './sim.js'; export const MAXP = 3;
export const MISSOES = [
  { id: 'furar', nome: 'Onde furar?', resumo: 'O corte mostra as camadas, mas ninguém sabe onde está o óleo. Tens três poços.',
    objetivo: 'Lê os dados, escolhe onde furar e encontra óleo. Depois diz a que profundidade acaba o petróleo e começa a água.',
    casos: [
      { p: { tipo: 'dobra', altura: 200, zk: 5400, grad: .034, toc: .07, idade: 60 }, dica: 'A cozinha esteve muito quente e fez gás. Ele ficou no alto da primeira dobra. O óleo está à volta, mais abaixo, e na segunda dobra.' },
      { p: { tipo: 'falha', salto: 45, altura: 200, toc: .05, idade: 60 }, dica: 'A areia toca-se dos dois lados da falha. Só fica presa a parte que está contra o selo, uma faixa estreita encostada à falha.' },
      { p: { tipo: 'sal', raio: 1.5e-7, toc: .05, idade: 60 }, dica: 'As camadas sobem contra o sal. O óleo fica no canto mais alto, encostado a ele do lado da cozinha.' },
      { p: { tipo: 'bisel', toc: .05, idade: 60 }, dica: 'Não há dobra nenhuma. O óleo sobe até a areia acabar e fica no bico.' },
    ] },
  { id: 'prospetos', nome: 'Qual dos três?', resumo: 'Três sítios para furar e dinheiro para um. Só um deles tem as peças todas.',
    objetivo: 'Vê os dados e a história de cada um. Diz qual presta e o que falha nos outros dois. No fim escolhe onde se fura.' },
];
export const VEREDITOS = [['bom', 'Está bom'], ['fria', 'A cozinha é fria demais'], ['tarde', 'A armadilha chegou tarde'], ['selo', 'O selo é fraco'], ['falha', 'A falha deixa fugir']];
export const PROSPETOS = [
  { v: 'bom', p: { tipo: 'dobra', altura: 220, idade: 65 } }, { v: 'bom', p: { tipo: 'falha', salto: 140, hs: 80, idade: 70 } }, { v: 'bom', p: { tipo: 'bisel', zk: 4300, idade: 62 } },
  { v: 'fria', p: { tipo: 'dobra', altura: 300, zk: 2700, grad: .022, geradora: 'lenta', toc: .08, idade: 70 } }, { v: 'fria', p: { tipo: 'falha', salto: 150, hs: 80, zk: 2600, grad: .023, geradora: 'lenta', idade: 60 } },
  { v: 'tarde', p: { tipo: 'dobra', altura: 320, idade: 9 } }, { v: 'tarde', p: { tipo: 'falha', salto: 150, hs: 90, zk: 4400, idade: 12 } },
  { v: 'selo', p: { tipo: 'dobra', altura: 300, raio: 2e-6, idade: 65 } }, { v: 'selo', p: { tipo: 'bisel', raio: 2.5e-6, idade: 65 } },
  { v: 'falha', p: { tipo: 'falha', salto: 160, hs: 20, idade: 65 } }, { v: 'falha', p: { tipo: 'falha', salto: 130, hs: 15, zk: 4400, idade: 70 } },
];
export function sorteia(r = Math.random) { const um = (l) => l[Math.floor(r() * l.length)], bom = um(PROSPETOS.filter((x) => x.v === 'bom')), a = um(PROSPETOS.filter((x) => x.v !== 'bom')), b = um(PROSPETOS.filter((x) => x.v !== 'bom' && x.v !== a.v)), l = [bom, a, b].map((x) => [r(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); return l.map((x, i) => ({ nome: 'ABC'[i], ...x })); }
const num = (x, d = 0) => x.toFixed(d).replace('.', ','), lim = (x) => Math.min(1, Math.max(0, x)), junta = (itens) => ({ itens, total: itens.reduce((a, i) => a + i.pts, 0) });
/* o que os poços já mostraram: até onde se viu petróleo e a partir de onde se viu água, na mesma acumulação */
export function visto(pocos) { let odt = null, wut = null; for (const w of pocos) { const t = w.gas + w.oleo; if (t) { odt = Math.max(odt ?? 0, w.topo + t); if (w.agua > .5) wut = Math.min(wut ?? 1e9, w.topo + t); } } return { odt, wut }; }
export function pontuarFurar(s, pocos, nivel, dica) {                                                   // nivel: profundidade do contacto com a água, dita pelo aluno, na acumulação do primeiro poço com óleo
  const itens = [], p = (nome, max, f, porque) => itens.push({ nome, max, pts: Math.round(max * lim(f)), porque }), w = pocos.find((x) => x.oleo > 0), g = pocos.find((x) => x.gas > 0), q = w && s.lagos.find((l) => w.i >= l.a && w.i <= l.b);
  p('Encontrar óleo', 55, w ? .6 + .4 * w.oleo / 15 : g ? .3 : 0, w ? `O poço atravessou ${num(w.oleo)} m de óleo. ${w.oleo < 15 ? 'Quinze metros davam a nota toda.' : ''}`.trim() : `${g ? 'Encontraste gás, mas não óleo.' : 'Os poços saíram secos.'} ${dica}`);
  const n = w ? pocos.indexOf(w) : 0; p('Poucos poços', 15, w ? 1 - n * .35 : 0, w ? (n ? `O óleo só apareceu no ${n + 1}.º poço.` : 'O óleo apareceu logo no primeiro poço.') : 'Sem óleo, este ponto não conta.');
  const e = q ? nivel - q.c : 0; p('Onde começa a água', 30, q && nivel ? 1 - (Math.abs(e) - 3) / 22 : 0, !q ? 'Sem óleo, este ponto não conta.' : !nivel ? 'Não disseste a profundidade.' : `Disseste ${num(nivel)} m e era ${num(q.c)} m. Até 3 m de erro dá a nota toda.`); return junta(itens);
}
const PORQUE = {
  bom: (s) => 'Gerou a tempo, a armadilha já lá estava e o selo aguentou.', fria: (s) => `A cozinha só chegou aos ${num(s.L.T)} °C e transformou ${num(s.L.tr * 100)} % da matéria orgânica.`, tarde: (s) => `A armadilha só apareceu há ${num(s.p.idade)} Ma. Quase todo o petróleo já tinha passado.`,
  selo: (s) => 'Os poros do selo são grandes demais. A coluna que aguentam é muito baixa, e o resto fugiu por cima.', falha: (s) => `A falha encostou areia a areia, com só ${num(S.falha(s.p).sgr * 100)} % de argila esmagada.`,
};
export function pontuarProspetos(l, resp, furo) { const itens = l.map((x, i) => { const s = x.s ?? S.correr(S.novo(x.p)), ok = resp[i] === x.v; return { nome: `Prospeto ${x.nome}`, max: 25, pts: ok ? 25 : 0, porque: `${ok ? 'Certo' : resp[i] ? `Disseste «${VEREDITOS.find((v) => v[0] === resp[i])[1].toLowerCase()}», mas era «${VEREDITOS.find((v) => v[0] === x.v)[1].toLowerCase()}»` : 'Sem resposta'}. ${PORQUE[x.v](s)}` }; }), c = l[furo]; itens.push({ nome: 'Onde se fura', max: 25, pts: c?.v === 'bom' ? 25 : 0, porque: !c ? 'Não escolheste onde furar.' : c.v === 'bom' ? 'Escolheste o único com as peças todas.' : `O prospeto ${c.nome} saiu quase vazio.` }); return junta(itens); }
