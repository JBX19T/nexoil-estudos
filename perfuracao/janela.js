// Gráfico da janela da lama: profundidade para baixo, densidade equivalente para a direita. Zonas por trama e rótulo, sem depender de cor.
import { CAMADAS, POCO, porosEm, fraturaEm } from './sim.js';
import { fmt, val, un } from '../nucleo/unidades.js';
export function criarJanela(tela, leg) {
  const g = tela.getContext('2d'); let W = 0, H = 0, D = 1, cur = null, ult = null; const A = 1000, B = 1800, h0 = 1500, h1 = 3000, M = { l: 46, r: 10, t: 26, b: 8 };
  const X = (d) => M.l + (d - A) / (B - A) * (W - M.l - M.r), Y = (h) => M.t + (h - h0) / (h1 - h0) * (H - M.t - M.b);
  const zona = (f, lado, ate) => { g.beginPath(); g.moveTo(X(lado), Y(h0)); for (const c of CAMADAS) { if (c.topo >= ate) break; const b = Math.min(c.base, ate) - .01; g.lineTo(X(f(c.topo)), Y(c.topo)); g.lineTo(X(f(b)), Y(b)); } g.lineTo(X(lado), Y(ate)); g.closePath(); };
  const risca = (ang) => { g.save(); g.clip(); g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8a8a8a'; g.lineWidth = 1; g.beginPath(); for (let i = -H; i < W + H; i += 7) { g.moveTo(i, 0); g.lineTo(i + ang * H, H); } g.stroke(); g.restore(); };
  function etiqueta(t, x, y, al = 'left') { g.font = '600 11.5px "Space Grotesk", sans-serif'; g.textAlign = al; const w = g.measureText(t).width; g.fillStyle = '#fff'; g.fillRect(al === 'left' ? x - 4 : x - w - 4, y - 11, w + 8, 16); g.fillStyle = '#0a0a0a'; g.fillText(t, x, y + 1); }
  function desenhar(s, L, o = {}) {                                                                // o.oculto: só se mostra a rocha já perfurada
    ult = [s, L, o]; const w = tela.clientWidth, h = tela.clientHeight, d = Math.min(devicePixelRatio, 2); if (!w) return; if (w !== W || h !== H || d !== D) { W = w; H = h; D = d; tela.width = w * d; tela.height = h * d; } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const ate = o.oculto ? Math.max(1510, s.h) : h1;
    zona(porosEm, A, ate); risca(1); zona(fraturaEm, B, ate); risca(-1);
    g.lineWidth = 1.5; g.strokeStyle = '#0a0a0a'; for (const f of [porosEm, fraturaEm]) { g.beginPath(); for (const c of CAMADAS) { if (c.topo >= ate) break; const b = Math.min(c.base, ate) - .01; g[c.topo === h0 ? 'moveTo' : 'lineTo'](X(f(c.topo)), Y(c.topo)); g.lineTo(X(f(b)), Y(b)); } g.stroke(); }
    if (ate < h1) { g.fillStyle = '#f7f7f7'; g.fillRect(M.l, Y(ate), W - M.l - M.r, Y(h1) - Y(ate)); if (Y(h1) - Y(ate) > 34) { g.fillStyle = '#555'; g.font = '12px "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.fillText('Rocha por conhecer', (M.l + W - M.r) / 2, (Y(ate) + Y(h1)) / 2 + 4); } }
    g.fillStyle = '#555'; g.font = '10.5px "JetBrains Mono", monospace'; g.textAlign = 'right'; for (const z of [1500, 2000, 2500, 3000]) { g.fillText(val('prof', z), M.l - 5, Math.min(H - 3, Y(z) + 4)); g.fillRect(M.l, Y(z), W - M.l - M.r, .5); }
    g.textAlign = 'center'; for (const x of [1000, 1200, 1400, 1600, 1800]) g.fillText(val('rho', x), Math.min(W - 16, Math.max(M.l + 8, X(x))), 16);
    // lama
    const lim = (x) => Math.max(M.l + 1, Math.min(W - M.r - 1, X(x)));
    g.setLineDash([5, 4]); g.lineWidth = 2; g.strokeStyle = '#0a0a0a'; g.beginPath(); g.moveTo(lim(s.rho), Y(h0)); g.lineTo(lim(s.rho), Y(o.tudo ? h1 : s.h)); g.stroke(); g.setLineDash([]);
    if (L && !o.tudo) { g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 40; i++) { const z = h0 + (s.h - h0) * i / 40; g[i ? 'lineTo' : 'moveTo'](lim(L.pressao(z) / (9.80665 * z)), Y(z)); } g.stroke(); g.beginPath(); g.arc(lim(L.ecd), Y(s.h), 5.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.stroke(); }
    if (ate > 1750) { etiqueta('Entra fluido', M.l + 8, Y(1580)); etiqueta('Perde-se lama', W - M.r - 8, Y(1580), 'right'); }
    if (cur !== null) { const y = Y(cur); g.lineWidth = 1; g.strokeStyle = '#0a0a0a'; g.beginPath(); g.moveTo(M.l, y); g.lineTo(W - M.r, y); g.stroke(); const cam = CAMADAS.find((c) => cur < c.base) ?? CAMADAS.at(-1); leg.textContent = cur > ate ? `A ${fmt('prof', cur)}: ainda por conhecer.` : `A ${fmt('prof', cur)}, ${cam.nome.toLowerCase()}: segura com ${val('rho', porosEm(cur))}, abre com ${fmt('rho', fraturaEm(cur))}.`; }
    else leg.textContent = o.tudo ? `Linha tracejada: densidade da lama, em ${un('rho')}. Toca no gráfico para ler os limites.` : `Tracejado: lama parada. Linha cheia: pressão real no poço. Em ${un('rho')}.`;
  }
  const mexe = (e) => { const q = tela.getBoundingClientRect(), y = e.clientY - q.top; cur = Math.round(Math.min(h1, Math.max(h0, h0 + (y - M.t) / (H - M.t - M.b) * (h1 - h0))) / 10) * 10; if (ult) desenhar(...ult); };
  tela.addEventListener('pointermove', mexe); tela.addEventListener('pointerdown', mexe); tela.addEventListener('pointerleave', () => { cur = null; if (ult) desenhar(...ult); });
  return { desenhar };
}
export const tabelaJanela = () => `<table><thead><tr><th>Rocha</th><th>Topo (${un('prof')})</th><th>Segura (${un('rho')})</th><th>Abre (${un('rho')})</th></tr></thead><tbody>${CAMADAS.map((c) => `<tr><td>${c.nome}</td><td>${val('prof', c.topo)}</td><td>${val('rho', c.poros[0])}${c.poros[1] !== c.poros[0] ? '–' + val('rho', c.poros[1]) : ''}</td><td>${val('rho', c.frat[0])}${c.frat[1] !== c.frat[0] ? '–' + val('rho', c.frat[1]) : ''}</td></tr>`).join('')}</tbody></table>`;
