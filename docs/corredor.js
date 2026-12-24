// As figuras do fecho: o jogador sai correndo quando a pergunta passa a ser sobre clientes, e o cliente entra.
import { criarFolhas, folhaDoCliente, carimbar, QUADROS } from './jogador.js';

export function criarCorredor(tela, parado) {
  let c, W, H, folhas, lugar = 0, de = 0, alvo = 0, t0 = -1e9, rodando = 0;
  function figura(folha, quadro, x, espelho) {
    const luz = c.createRadialGradient(0, 0, 0, 0, 0, 1); luz.addColorStop(0, 'rgba(255,196,110,.42)'); luz.addColorStop(1, 'rgba(255,196,110,0)');
    c.save(); c.translate(x, H * 0.93); c.scale(H * 0.52, H * 0.07); c.fillStyle = luz; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
    c.fillStyle = 'rgba(20,6,2,.45)'; c.beginPath(); c.ellipse(x, H * 0.95, H * 0.24, H * 0.035, 0, 0, 7); c.fill();
    carimbar(c, folha, quadro, x, H * 0.95, H * 0.86, espelho);
  }
  function pintar(agora) { // lugar vai de 0 (jogador em cena) a 1 (cliente em cena)
    const f = parado() ? 1 : Math.min(1, (agora - t0) / 1100); lugar = de + (alvo - de) * f;
    const anda = f < 1 && de !== alvo, passo = Math.floor(agora / 60) % QUADROS, meio = W * 0.5, fora = meio + H * 0.4;
    c.clearRect(0, 0, W, H);
    const j = Math.min(1, lugar / 0.55), k = Math.max(0, (lugar - 0.45) / 0.55);
    if (j < 1) figura(folhas.lado, anda ? passo : 1, meio + j * j * fora, anda && alvo === 0);
    if (k > 0) figura(folhas.cliente, k < 1 ? passo : null, meio + (1 - k) ** 2 * fora, true);
    return anda;
  }
  function animar() { if (rodando) return; const quadro = t => { rodando = pintar(t) ? requestAnimationFrame(quadro) : 0; }; rodando = requestAnimationFrame(quadro); }
  function medir() {
    const d = Math.min(2, devicePixelRatio || 1); W = tela.clientWidth; H = tela.clientHeight; if (!W) return;
    tela.width = W * d; tela.height = H * d; c = tela.getContext('2d'); c.scale(d, d);
    folhas = { lado: criarFolhas(H * 0.86 * d).lado, cliente: folhaDoCliente(H * 0.86 * d) }; pintar(performance.now());
  }
  new IntersectionObserver((v, olho) => { if (v[0].isIntersecting) { olho.disconnect(); medir(); } }, { rootMargin: '600px' }).observe(tela);
  addEventListener('resize', () => { if (tela.clientWidth !== W) medir(); });
  return { trocar(sim) { de = lugar; alvo = sim ? 1 : 0; t0 = performance.now(); if (folhas) animar(); } };
}
