// Um jogador só atravessa a página: entre duas cenas, é ele quem corre de um lugar para o outro.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';

export const emCena = (pos, n) => Math.abs(pos - n) <= 0.03;

export function criarPassagem(m, cenas) {
  let folhas;
  return {
    medir() { folhas = criarFolhas(Math.ceil(Math.max(...cenas.map(x => x.heroi().alto)) * 1.4 * m.dpr)); },
    pintar(pos, agora) {
      const i = Math.floor(pos); if (emCena(pos, i) || emCena(pos, i + 1) || !cenas[i + 1]) return false;
      const a = cenas[i].heroi(), b = cenas[i + 1].heroi(), t = (pos - i - 0.03) / 0.94, alto = a.alto * (b.alto / a.alto) ** t * (1 + 0.45 * Math.sin(Math.PI * t)), // chega mais perto no meio do caminho
        x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, c = m.c;
      c.save(); c.fillStyle = 'rgba(4,20,9,.5)'; c.beginPath(); c.ellipse(x, y, alto * 0.28, alto * 0.06, 0, 0, 7); c.fill();
      carimbar(c, folhas.lado, Math.floor(agora / 55) % QUADROS, x, y, alto, b.x < a.x - 4); c.restore(); return true;
    },
  };
}
