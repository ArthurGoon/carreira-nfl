// Cena 5: o C de Harrell como avanço no campo. A linha de 50 é o cara ou coroa e a linha do gol é acertar todos os pares.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';
import { AMARELO, GIZ } from './temporada.js';
import { prende, suave } from './mundo.js';
import { emCena } from './passagem.js';

const CORRIDAS = [ // de onde até onde cada um acerta a ordem, em pares por 100
  { de: 50, ate: 50, nome: 'cara ou coroa', valor: '50' },
  { de: 56, ate: 62, nome: 'só com os anos de carreira', curto: 'só anos de carreira', valor: '56 a 62' },
  { de: 70, ate: 70, nome: 'o modelo, com a temporada inteira', curto: 'o modelo', valor: '70', forte: true },
];

export function criarFecho(m, no, parado) {
  const $ = s => no.querySelector(s); let vista, folhas, alto = 90, linhas = [], zN = 0, t0 = 0, foi = 50;
  const xDe = v => v - 50;
  function medir() {
    const cima = $('.cabeca').offsetHeight + (m.estreito ? 12 : 16), s = m.estreito ? m.W * 0.82 / 50 : m.W * 0.76 / 50; vista = m.deCima({ s, topo: cima }); vista.sx = m.W * (m.estreito ? 0.09 : 0.1);
    const fundo = Math.min(cima + 50 * s, m.H - $('.rodape').offsetHeight - 18), tira = m.estreito ? 30 : 56, cada = (fundo - cima - tira) / 3; zN = m.zEm(vista, cima + tira * 0.6);
    alto = prende(cada * 0.86, 58, 132); folhas = criarFolhas(Math.ceil(alto * m.dpr)); linhas = CORRIDAS.map((_, i) => m.zEm(vista, cima + tira + cada * (i + 1) - 10));
  }
  function pintar(pos, agora) {
    const forca = suave(3.66, 3.96, pos); if (forca <= 0) { t0 = 0; foi = 50; return false; }
    if (emCena(pos, 4) && !t0) t0 = agora; const c = m.c; c.save(); c.globalAlpha = forca; c.textBaseline = 'middle'; c.textAlign = 'center'; let vivo = false;
    const [, , e] = m.projetar(0, zN), corpo = prende(e * 2.3, 21, 46); c.fillStyle = GIZ;
    for (const v of [50, 60, 70, 80, 90, 100]) { const [x, y] = m.projetar(xDe(v), zN); c.globalAlpha = forca * 0.85; c.font = `700 ${corpo}px Bonum, serif`; c.fillText(v, x, y); }
    CORRIDAS.forEach((q, i) => {
      const f = !t0 ? 0 : parado() ? 1 : prende((agora - t0 - 250 - i * 500) / (300 + (q.ate - 50) * 55)); vivo ||= t0 && f < 1;
      const z = linhas[i], [x0, y] = m.projetar(0, z), [x] = m.projetar(xDe(50 + (q.ate - 50) * f), z), [xa] = m.projetar(xDe(q.de), z);
      c.globalAlpha = forca; c.strokeStyle = q.forte ? AMARELO : GIZ; c.lineWidth = q.forte ? 9 : 6; c.beginPath(); c.moveTo(x0, y + 3); c.lineTo(x, y + 3); c.stroke();
      if (q.de !== q.ate && x > xa) { c.globalAlpha = forca * 0.35; c.fillStyle = GIZ; c.fillRect(xa, y - alto * 0.9, x - xa, alto * 0.9 + 3); }
      c.globalAlpha = forca; const anda = f > 0 && f < 1; if (q.forte) foi = 50 + 20 * f; if (!q.forte || emCena(pos, 4)) carimbar(c, anda ? folhas.lado : folhas.frente[i + 1], anda ? Math.floor(agora / 55) % QUADROS : null, x, y + 2, alto);
      c.globalAlpha = forca * suave(0.85, 1, f); c.textAlign = 'left'; const px = x + alto * 0.42, g = m.estreito ? 19 : q.forte ? 34 : 26, sombra = () => { c.shadowColor = 'rgba(4,20,9,.9)'; c.shadowBlur = 7; };
      sombra(); c.fillStyle = q.forte ? AMARELO : GIZ; c.font = `700 ${g * 1.25}px Bonum, serif`; c.fillText(q.valor, px, y - alto * 0.62); c.fillStyle = GIZ; c.font = `700 ${m.estreito ? 16 : 22}px Heros, sans-serif`; c.fillText(m.estreito && q.curto || q.nome, px, y - alto * 0.62 + g * 1.05); c.shadowBlur = 0; c.textAlign = 'center';
    });
    c.restore(); return vivo;
  }
  return { n: 4, medir, vista: () => vista, pintar, heroi: () => { const [x, y] = m.naVista(vista, xDe(foi), linhas[2]); return { x, y: y + 2, alto }; } };
}
