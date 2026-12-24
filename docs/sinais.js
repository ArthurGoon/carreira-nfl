// Cena 2: o campo é a escala. O meio é um jogador igual sem o sinal e cada jarda vale 1% de risco.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';

const TEXTOS = {
  RB: 'Em média, risco 55% maior que o de um corredor igual em todo o resto.',
  QB: 'Nota de passe 106 (vai até 158), contra 85 da média: risco 35% menor.',
  WR: 'Com 25% dos passes do time em vez de 20%, cerca de metade do risco, em\u00a0média.',
};
const LINHAS = ['RB', 'QB', 'WR'];

export function criarSinais(caixa, tela, sinais, parado) {
  const c = tela.getContext('2d'), destino = { RB: sinais.RB, QB: sinais.QB, WR: -50 };
  const estado = Object.fromEntries(LINHAS.map(p => [p, { t0: null }]));
  let MEIA = 63, W, H, dpr, folhas, fundo, rodando = 0;
  const xDe = v => W / 2 + v * (W / 2) / MEIA;

  function gramado() {
    fundo = document.createElement('canvas'); fundo.width = W * dpr; fundo.height = H * dpr;
    const g = fundo.getContext('2d'); g.scale(dpr, dpr);
    for (let v = -75; v < 75; v += 5) { g.fillStyle = Math.abs(v / 5) % 2 ? '#22663b' : '#1d5a33'; g.fillRect(xDe(v), 0, W / MEIA * 2.5 + 1, H); }
    g.fillStyle = '#17452a'; g.fillRect(0, 0, xDe(-50), H); g.fillStyle = '#7c3218'; g.fillRect(xDe(50), 0, W - xDe(50), H);
    let s = 5; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < W * H / 26; i++) { g.fillStyle = sorte() > 0.5 ? 'rgba(255,255,220,.045)' : 'rgba(0,20,5,.09)'; g.fillRect(sorte() * W, sorte() * H, 1.5, 3.5); }
    const l = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.hypot(W, H) * 0.56); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(0,10,4,.5)');
    g.fillStyle = l; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(251,240,220,.26)';
    for (let v = -50; v <= 50; v += 10) g.fillRect(xDe(v) - (v ? 1 : 3), 0, v ? 2 : 6, H);
    g.fillStyle = 'rgba(251,240,220,.5)';
    for (let i = 0; i <= 3; i++) for (let v = -50; v <= 50; v++) g.fillRect(xDe(v) - 1, Math.min(H - 8, Math.max(0, H / 3 * i - 4)), 2, 8);
    g.fillStyle = '#fbf0dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const largo = W - xDe(50), corpo = Math.min(largo * 0.5, 46);
    if (W >= 760) for (const [v, texto, giro, alto] of [[-55, 'MENOS RISCO', -1, 0.34], [55, 'MAIS RISCO', 1, 0.67]]) {
      g.save(); g.translate(xDe(v), H * alto); g.rotate(giro * Math.PI / 2); g.font = `700 ${corpo}px Bonum, serif`; g.fillText(texto, 0, 0); g.restore();
    }
  }

  function medir() {
    W = caixa.clientWidth; MEIA = W < 760 ? 70 : 63; H = caixa.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); tela.width = W * dpr; tela.height = H * dpr;
    folhas = criarFolhas(Math.ceil(alturaJogador() * dpr)); gramado(); pintar(performance.now());
  }
  const alturaJogador = () => Math.min(H / 3 * (W < 760 ? 0.38 : 0.66), 118);

  function pintar(agora) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fundo, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); let vivos = false;
    LINHAS.forEach((p, i) => {
      const e = estado[p], a = alturaJogador(), base = H / 3 * (i + 1) - (W < 760 ? 22 : (H / 3 - a) / 2 - 4), fim = destino[p], dura = 500 + Math.abs(fim) * 15;
      const f = e.t0 === null ? 0 : parado() ? 1 : Math.min(1, Math.max(0, (agora - e.t0) / dura)), anda = f > 0 && f < 1; vivos ||= e.t0 !== null && f < 1;
      const v = fim * (1 - (1 - f) ** 1.7), x = xDe(v), cor = fim > 0 ? '#f7c52d' : '#fbf0dc';
      if (f > 0) {
        c.strokeStyle = cor; c.lineWidth = 5; c.setLineDash([16, 11]); c.beginPath(); c.moveTo(xDe(0), base + 3); c.lineTo(x, base + 3); c.stroke(); c.setLineDash([]);
        c.beginPath(); c.arc(xDe(0), base + 3, 8, 0, 7); c.fillStyle = cor; c.fill();
      }
      c.fillStyle = 'rgba(4,20,9,.5)'; c.beginPath(); c.ellipse(x + a * 0.05, base + 1, a * 0.27, a * 0.06, 0, 0, 7); c.fill();
      carimbar(c, folhas.lado, anda ? Math.floor(agora / 52) % QUADROS : f === 1 ? 1 : null, x, base + 2, a, fim < 0);
      if (f > 0) {
        const corpo = Math.min(W * 0.075, 50), lado = fim > 0 ? -1 : 1; c.font = `700 ${corpo}px Bonum, serif`; c.textAlign = lado > 0 ? 'left' : 'right'; c.textBaseline = 'alphabetic';
        const texto = (fim > 0 ? '+' : '\u2212') + Math.abs(Math.round(v)) + '%'; c.fillStyle = cor; c.shadowColor = 'rgba(8,30,14,.9)'; c.shadowBlur = 8;
        c.fillText(texto, x + lado * (a * 0.36 + (W < 760 ? 8 : 16)), base - (W < 760 ? 14 : a * 0.18)); c.shadowBlur = 0;
      }
    });
    return vivos;
  }

  function correr(p) {
    estado[p].t0 = performance.now(); const b = caixa.querySelector(`[data-sinal=${p}]`); b.classList.add('foi');
    b.querySelector('em').textContent = TEXTOS[p];
    if (rodando) return; const passo = t => { rodando = pintar(t) ? requestAnimationFrame(passo) : 0; }; rodando = requestAnimationFrame(passo);
  }
  for (const b of caixa.querySelectorAll('[data-sinal]')) b.addEventListener('click', () => correr(b.dataset.sinal));
  document.fonts.ready.then(medir); let largura = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; medir(); } });
  // o primeiro corre sozinho quando a cena aparece, e os outros dois ficam para a pessoa
  const olho = new IntersectionObserver(v => { if (v[0].isIntersecting) { olho.disconnect(); if (estado.RB.t0 === null) correr('RB'); } }, { threshold: 0.6 }); olho.observe(caixa);
}
