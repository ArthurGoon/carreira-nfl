// O jogador do fecho: sai correndo quando a pergunta passa a ser sobre clientes, e volta com ela.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';

export function criarCorredor(tela, parado) {
  let c, W, H, folha, lugar = 0, de = 0, alvo = 0, t0 = 0, rodando = 0;
  function pintar(agora) {
    const f = parado() ? 1 : Math.min(1, (agora - t0) / 900); lugar = de + (alvo - de) * f * (alvo ? f : 2 - f);
    const anda = f < 1 && de !== alvo, x = W * 0.42 + lugar * W * 0.95; c.clearRect(0, 0, tela.width, tela.height);
    c.fillStyle = 'rgba(20,6,2,.45)'; c.beginPath(); c.ellipse(x, H * 0.95, H * 0.24, H * 0.035, 0, 0, 7); c.fill();
    carimbar(c, folha, anda ? Math.floor(agora / 55) % QUADROS : 1, x, H * 0.95, H * 0.86, anda && alvo === 0);
    return anda;
  }
  function animar() { if (rodando) return; const passo = t => { rodando = pintar(t) ? requestAnimationFrame(passo) : 0; }; rodando = requestAnimationFrame(passo); }
  function medir() {
    const d = Math.min(2, devicePixelRatio || 1); W = tela.clientWidth; H = tela.clientHeight; if (!W) return;
    tela.width = W * d; tela.height = H * d; c = tela.getContext('2d'); c.scale(d, d); folha = criarFolhas(H * 0.86 * d).lado; pintar(performance.now());
  }
  new IntersectionObserver((v, olho) => { if (v[0].isIntersecting) { olho.disconnect(); medir(); } }, { rootMargin: '600px' }).observe(tela);
  addEventListener('resize', () => { if (tela.clientWidth !== W) medir(); });
  return { sair(sim) { de = lugar; alvo = sim ? 1 : 0; t0 = performance.now(); if (folha) animar(); } };
}
