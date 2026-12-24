// Gerador de exercícios. Os números nascem redondos no sistema de unidades do aluno; a conta é feita em calc.js.
import * as C from './calc.js';
import { sistema, un, para, de, num, casas } from '../nucleo/unidades.js';
const { G } = C, entre = (r, a, b, p) => Math.round((a + r() * (b - a)) / p) * p, m = () => sistema === 'm';
const rhoU = (r, a = 1080, b = 1500) => m() ? entre(r, a, b, 10) : entre(r, a / 119.8, b / 119.8, 0.1);
const hU = (r, a = 1500, b = 3800) => m() ? entre(r, a, b, 50) : entre(r, a / .3048, b / .3048, 100);
const pU = (r, a, b) => m() ? entre(r, a, b, 1) : entre(r, a * 14.5, b * 14.5, 10);
const n = (k, x, d = casas(k)) => num(x, d), nu = (k, x, d) => n(k, x, d) + ' ' + un(k);
const kH = () => m() ? '0,0000981' : '0,052';          // constante da coluna de lama nas unidades mostradas
const FH = () => `P = ${kH()} × densidade × profundidade`;
const T = {
  hidrostatica: { nome: 'Pressão no fundo', f(r) { const a = rhoU(r), h = hU(r), v = C.hidrostatica(de('rho', a), de('prof', h));
    return { k: 'p', v, q: `O poço tem ${nu('prof', h)} de profundidade vertical e está cheio de lama com ${nu('rho', a)}. Que pressão faz a lama no fundo, com as bombas paradas?`, dica: `${FH()}. Conta sempre a profundidade vertical, não o comprimento do poço.`, passos: [FH(), `P = ${kH()} × ${n('rho', a)} × ${n('prof', h)}`] }; } },
  densidadePrecisa: { nome: 'Densidade para equilibrar', f(r) { const h = hU(r), P = pU(r, 0.112 * para0(h), 0.145 * para0(h)), v = C.densidadeEquivalente(de('p', P), de('prof', h));
    return { k: 'rho', v, q: `A rocha a ${nu('prof', h)} tem uma pressão de ${nu('p', P)}. Que densidade de lama faz exatamente a mesma pressão?`, dica: 'É a conta da pressão no fundo, ao contrário: divide a pressão pela profundidade.', passos: [`densidade = P ÷ (${kH()} × profundidade)`, `densidade = ${n('p', P)} ÷ (${kH()} × ${n('prof', h)})`] }; } },
  ecd: { nome: 'Densidade em circulação (ECD)', f(r) { const a = rhoU(r), h = hU(r), P = pU(r, 6, 22), v = C.ecd(de('rho', a), de('p', P), de('prof', h));
    return { k: 'rho', v, q: `Lama de ${nu('rho', a)}, poço com ${nu('prof', h)}. Com as bombas ligadas, o atrito no anular custa ${nu('p', P)}. Qual é a densidade equivalente em circulação?`, dica: 'O atrito no anular soma-se à pressão da lama. Transforma-o em densidade e junta.', passos: [`ECD = densidade + atrito ÷ (${kH()} × profundidade)`, `ECD = ${n('rho', a)} + ${n('p', P)} ÷ (${kH()} × ${n('prof', h)})`] }; } },
  kmw: { nome: 'Lama de matar o poço', f(r) { const a = rhoU(r, 1100, 1400), h = hU(r), P = pU(r, 8, 40), v = C.lamaDeMatar(de('rho', a), de('p', P), de('prof', h));
    return { k: 'rho', v, q: `Houve entrada de fluido e o poço foi fechado. Lama no poço: ${nu('rho', a)}. Profundidade: ${nu('prof', h)}. Pressão na coluna fechada (SIDPP): ${nu('p', P)}. Que densidade equilibra a rocha?`, dica: 'O que falta à lama é exatamente a pressão que lês na coluna (SIDPP), nunca a do anular.', passos: [`KMW = densidade + SIDPP ÷ (${kH()} × profundidade)`, `KMW = ${n('rho', a)} + ${n('p', P)} ÷ (${kH()} × ${n('prof', h)})`, 'No trabalho real arredonda-se sempre para cima.'] }; } },
  icp: { nome: 'Pressão inicial de circulação', f(r) { const a = pU(r, 20, 60), b = pU(r, 8, 40);
    return { k: 'p', v: C.icp(de('p', a), de('p', b)), q: `À velocidade lenta, a bomba marcava ${nu('p', a)}. Com o poço fechado, a coluna marca ${nu('p', b)}. Com que pressão se começa a circular para matar o poço?`, dica: 'Tens de vencer o atrito e ainda segurar a rocha.', passos: ['ICP = pressão à velocidade lenta + SIDPP', `ICP = ${n('p', a)} + ${n('p', b)}`] }; } },
  fcp: { nome: 'Pressão final de circulação', f(r) { const a = pU(r, 20, 60), o = rhoU(r, 1100, 1350), k = o + (m() ? entre(r, 40, 180, 10) : entre(r, .4, 1.5, .1));
    return { k: 'p', v: C.fcp(de('p', a), k, o), q: `À velocidade lenta a bomba marcava ${nu('p', a)} com lama de ${nu('rho', o)}. A lama de matar tem ${nu('rho', k)}. Que pressão deve marcar quando a lama nova chega à broca?`, dica: 'O atrito cresce na mesma proporção que a densidade.', passos: ['FCP = pressão à velocidade lenta × lama nova ÷ lama antiga', `FCP = ${n('p', a)} × ${n('rho', k)} ÷ ${n('rho', o)}`] }; } },
  va: { nome: 'Velocidade no anular', f(r) { const [dh, dp] = [[12.25, 5], [8.5, 5], [6, 3.5]][Math.floor(r() * 3)], q = m() ? entre(r, 1000, 2800, 50) : entre(r, 260, 740, 10), v = C.velocidadeAnular(de('q', q), dh * .0254, dp * .0254);
    const D = m() ? n('diam', dh * 25.4) : n('diam', dh), d = m() ? n('diam', dp * 25.4) : n('diam', dp), F = m() ? 'v = 1273,2 × Q ÷ (D² − d²)' : 'v = 24,5 × Q ÷ (D² − d²)';
    return { k: 'v', v, q: `Poço de ${D} ${un('diam')}, tubos de ${d} ${un('diam')}, bombas a ${nu('q', q)}. A que velocidade sobe a lama entre o tubo e a parede?`, dica: 'Divide o caudal pela área do espaço anular. Os diâmetros estão ao quadrado.', passos: [F, `v = ${m() ? '1273,2' : '24,5'} × ${n('q', q)} ÷ (${D}² − ${d}²)`] }; } },
  maasp: { nome: 'Pressão máxima no anular (MAASP)', f(r) { const h = hU(r, 900, 2200), a = rhoU(r, 1100, 1350), x = a + (m() ? entre(r, 150, 450, 10) : entre(r, 1.3, 3.8, .1));
    return { k: 'p', v: C.maasp(de('rho', x), de('rho', a), de('prof', h)), q: `A rocha na sapata do revestimento, a ${nu('prof', h)}, aguenta uma lama de ${nu('rho', x)}. A lama no poço tem ${nu('rho', a)}. Que pressão máxima podes ter no anular à superfície, com o poço fechado?`, dica: 'É a folga entre o que a rocha aguenta e o que a lama já faz, à profundidade da sapata.', passos: [`MAASP = ${kH()} × (densidade máxima − densidade) × profundidade da sapata`, `MAASP = ${kH()} × (${n('rho', x)} − ${n('rho', a)}) × ${n('prof', h)}`] }; } },
};
function para0(h) { return m() ? h : h * 0.3048; }     // metros, para escolher uma pressão credível em bar
export const TIPOS = Object.entries(T).map(([id, t]) => ({ id, nome: t.nome }));
export function gerar(id, r = Math.random) { const e = T[id].f(r); return { id, nome: T[id].nome, ...e, passos: [...e.passos, `= ${nu(e.k, para(e.k, e.v))}`] }; }
// Certo se estiver a menos de 1 %, ou dentro do arredondamento mostrado.
export const certo = (e, x) => isFinite(x) && Math.abs(x - para(e.k, e.v)) <= Math.max(Math.abs(para(e.k, e.v)) * 0.01, 0.6 * 10 ** -casas(e.k));

export const PERGUNTAS = [
  { q: 'Paraste as bombas e o poço continua a deitar lama. O que é mais provável?', o: ['Está a entrar fluido da rocha', 'A bomba demora a parar', 'A lama está pesada demais'], c: 0, e: 'Com as bombas paradas nada devia sair, depois de escoar o que ficou nas linhas. Poço a correr sozinho é o sinal mais claro de entrada de fluido.' },
  { q: 'Porque é que o gás entra muitas vezes quando se param as bombas?', o: ['Porque a broca arrefece', 'Porque se perde o atrito no anular, que ajudava a segurar a rocha', 'Porque a lama fica mais leve'], c: 1, e: 'Em circulação, o atrito soma pressão no fundo (é a ECD). Ao parar, fica só o peso da lama.' },
  { q: 'Que pressão usas para calcular a lama de matar o poço?', o: ['A do anular (SICP)', 'A da bomba', 'A da coluna (SIDPP)'], c: 2, e: 'Na coluna há só lama limpa, por isso a pressão mostra exatamente o que falta. No anular há fluido da rocha misturado, de densidade desconhecida.' },
  { q: 'A saída de lama é menor do que a entrada e o tanque baixa. O que se passa?', o: ['A lama está a perder-se na rocha', 'Está a entrar gás', 'As peneiras estão limpas'], c: 0, e: 'A pressão da lama passou o que a rocha aguenta, ou encontraste fraturas. É perda de circulação.' },
  { q: 'Aumentaste a densidade da lama sem precisar. O que acontece à velocidade de avanço?', o: ['Sobe', 'Desce', 'Fica igual'], c: 1, e: 'Mais pressão sobre o fundo segura os detritos contra a rocha e endurece-a. A broca avança mais devagar.' },
  { q: 'De repente a broca avança muito mais depressa. O que fazes?', o: ['Aproveitas e continuas', 'Aumentas o peso na broca', 'Paras e verificas se o poço corre sozinho'], c: 2, e: 'Pode ser só rocha mais mole, mas também é o primeiro aviso de uma zona com pressão. Verificar custa minutos.' },
  { q: 'Para que serve o preventor (BOP)?', o: ['Para fechar o poço à superfície', 'Para rodar a coluna', 'Para limpar a lama'], c: 0, e: 'Fecha o espaço à volta do tubo, ou o poço todo. Fechar cedo dá um problema pequeno e controlável.' },
  { q: 'O limite de cima da janela da lama é…', o: ['A pressão da rocha', 'A pressão que abre fraturas na rocha', 'A pressão máxima da bomba'], c: 1, e: 'Abaixo da janela a rocha entra no poço; acima, o poço entra na rocha.' },
];
