import * as N from './nucleo/unidades.js'; import { ver, por } from './nucleo/guardar.js';
const $ = (s) => document.querySelector(s), main = $('#conteudo'); let mod = null;
N.mudar(ver('unid', 'm'));
const MODULOS = [['perfuracao', 'Perfuração', 'A sonda, a lama, a pressão e o que fazer quando o gás entra.'], ['producao', 'Produção', 'Do fundo do poço ao separador, e como elevar o petróleo.'], ['instrumentacao', 'Instrumentação', 'Medir pressão, caudal e nível, e regular com controladores.'], ['geologia', 'Geologia do petróleo', 'Rocha geradora, reservatório, selo e armadilha.'], ['jazidas', 'Estudo de jazidas', 'Perfis de poço, volumes no lugar e escoamento na rocha.'], ['pratica', 'Aulas práticas', 'Exercícios de bancada e de campo, com folha de registo.']];
const ATIVOS = { perfuracao: 8, producao: 9, instrumentacao: 10, jazidas: 11, geologia: 12, pratica: 11 }; let qual = null, pedido = 0;
function marcas() { document.querySelectorAll('[data-un]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.un === N.sistema)); const a = document.body.classList.contains('aula'); $('#aula').setAttribute('aria-pressed', a); $('#aula').textContent = a ? 'Sair do modo aula' : matchMedia('(max-width:860px)').matches ? 'Aula' : 'Modo aula'; }
function inicio() {
  document.title = 'NEXOIL ESTUDOS'; const estado = (id) => { const k = id === 'perfuracao' ? '' : id + '.', f = ver(k + 'licoes', []).length, e = Object.keys(ver(k + 'certos', {})).length; return f || e ? `Continuar: ${f} de ${ATIVOS[id]} lições vistas, ${e} ${e === 1 ? 'tipo de exercício certo' : 'tipos de exercício certos'}` : 'Começar'; };
  main.innerHTML = `<section class="inicio"><h1>Aprende petróleo sem partir nada.</h1><p class="entrada">Lições curtas, poços para experimentar, contas passo a passo e missões. Em casa ou na sala de aula, com ou sem internet.</p>
  <ol class="modulos">${MODULOS.map(([id, t, d]) => !ATIVOS[id] ? `<li class="espera"><h2>${t}</h2><p>${d}</p><span>Em preparação</span></li>` : `<li class="ativo"><a href="#/${id}/entender"><h2>${t}</h2><p>${d}</p><span>${estado(id)}</span></a></li>`).join('')}</ol></section>`;
}
async function rota() {
  const [m, aba] = location.hash.replace(/^#\/?/, '').split('/'); 
  const vez = ++pedido; if (mod && qual !== m) { mod.parar(); main.querySelector('#cena')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); mod = null; } if (!ATIVOS[m]) { document.body.classList.remove('modulo'); return inicio(); }
  document.body.classList.add('modulo'); document.title = MODULOS.find((x) => x[0] === m)[1] + ' — NEXOIL ESTUDOS';
  if (!mod) { main.innerHTML = '<p class="carrega" role="status">A preparar o módulo…</p>'; const { montar } = await import(`./${m}/ui.js`); if (vez !== pedido) return; main.removeAttribute('data-aba'); mod = montar(main); qual = m; }
  mod.abrir(aba || 'entender');
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-un]'); if (b) { N.mudar(b.dataset.un); por('unid', N.sistema); marcas(); mod?.refazer(); } });
$('#aula').onclick = async () => { const on = document.body.classList.toggle('aula'); marcas(); try { if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen(); if (!on && document.fullscreenElement) await document.exitFullscreen(); } catch { /* alguns telemóveis não têm ecrã inteiro */ } mod?.refazer(); };
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('aula')) { document.body.classList.remove('aula'); marcas(); mod?.refazer(); } });
addEventListener('resize', marcas); addEventListener('hashchange', () => { rota(); scrollTo(0, 0); }); marcas(); rota();
const rede = () => { $('#estado-rede').textContent = navigator.onLine ? '' : 'Sem internet. A app continua a funcionar.'; }; addEventListener('online', rede); addEventListener('offline', rede); rede();
if ('serviceWorker' in navigator && !/[?&]semsw/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(() => {});
