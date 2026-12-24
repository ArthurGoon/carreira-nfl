// Cena 1: 100 jogadores no campo. Os que jogam no máximo mais uma temporada correm para o túnel e deixam um X na vaga.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';
import { FOCO, prende, suave } from './mundo.js';
import { emCena } from './passagem.js';

const JOGADOR = 2.05, CORRIDA = 950, TUNEL = 80.5; // altura em jardas, duração em ms, z do túnel

function embaralhar(n, semente) {
  const v = Array.from({ length: n }, (_, i) => i); let s = semente;
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
  return v;
}

export function criarRisco(m, bola, parado) {
  const c = m.c, ordem = embaralhar(100, 41); let menor = 1, folhas, jogadores = [], heroi, saem = 0;

  function medir() {
    const { W, H, k, estreito } = m, colunas = estreito ? 10 : 20; menor = estreito ? 0.66 : 1;
    const linhas = 100 / colunas, perto = estreito ? 46.5 : 49, longe = estreito ? 77 : 74;
    const largura = (estreito ? Math.min(0.88 * W, 400) : Math.min(0.94 * W, 1500)) / (k * FOCO / perto), antes = jogadores;
    jogadores = Array.from({ length: 100 }, (_, i) => {
      const l = Math.floor(i / colunas), a = (i % colunas) + (l % 2 ? 0.25 : -0.25), t = l / (linhas - 1);
      const y = 1 / longe + (1 / perto - 1 / longe) * t ** 1.12; // linhas a distâncias parecidas na tela
      return { x: ((a + 0.5) / colunas - 0.5) * largura, z: 1 / y, vez: ordem.indexOf(i), fora: antes[i]?.fora ?? 0, de: antes[i]?.de ?? 0, t0: antes[i]?.t0 ?? -1e9 };
    });
    heroi = jogadores.filter(j => j.z < perto + 0.5 && Math.abs(j.x) < largura / 4).sort((a, b) => b.vez - a.vez)[0]; // o último a sair atravessa a página
    folhas = criarFolhas(Math.ceil(k * FOCO / perto * JOGADOR * m.dpr));
    // a bola fica logo abaixo da última fila e a costura sempre cabe na tela
    const yBola = m.topo + k * (300 + FOCO * 13 / perto) + (estreito ? 10 : 2), sobra = H - yBola;
    const L = estreito ? (Math.min(W, 520) - 92) / 0.5514 : Math.min(0.88 * W, 1500, sobra / 0.22);
    bola.style.cssText = `width:${L}px;height:${sobra}px;top:${yBola}px;left:${(W - L) / 2}px;--h:${L * 0.34}px`;
  }

  function situacao(j, agora) { // 0 no campo, 1 no túnel
    const t = prende((agora - j.t0) / CORRIDA); return { f: j.de + (j.fora - j.de) * t, andando: t < 1 && j.de !== j.fora };
  }

  function marca(j, forca) { // em pé, na altura do peito de quem saiu, para a fila da frente não cobrir
    const [sx, chao, e] = m.projetar(j.x, j.z), l = e * 0.46 * menor, a = l * 0.86, sy = chao - e * 0.86 * menor, traco = Math.max(2.5, e * 0.17 * menor);
    c.globalAlpha *= forca; c.lineCap = 'round'; c.beginPath();
    for (const s of [1, -1]) { c.moveTo(sx - l, sy - s * a); c.lineTo(sx + l, sy + s * a); }
    c.strokeStyle = 'rgba(6,26,12,.6)'; c.lineWidth = traco + 3; c.stroke(); c.strokeStyle = '#f7c52d'; c.lineWidth = traco; c.stroke();
  }

  function pintar(pos, agora) {
    bola.style.transform = `translateY(${suave(0, 0.45, pos) * 105}%)`; bola.style.visibility = pos > 0.5 ? 'hidden' : 'visible';
    const some = 1 - suave(0.12, 0.5, pos); if (some <= 0) return false;
    let vivos = false; const fila = [];
    for (const j of jogadores) {
      if (j === heroi && !emCena(pos, 0)) continue;
      const { f, andando } = situacao(j, agora); vivos ||= andando || agora < j.t0;
      if (f > 0) fila.push([j.z, 0, f, false, j, true]);
      if (f < 1) { const z = j.z + (TUNEL - j.z) * f, x = j.x * (1 - f); fila.push([z, x, f, andando, j]); }
    }
    fila.sort((a, b) => (a[5] ? 1 : 0) - (b[5] ? 1 : 0) || b[0] - a[0]); // os X por último, para nenhum ficar escondido c.globalAlpha = some ** 3;
    c.fillStyle = 'rgba(4,14,7,.5)'; c.beginPath();
    for (const [z, x, , , , vaga] of fila) { if (vaga) continue; const [sx, sy, e] = m.projetar(x, z); c.moveTo(sx + e * 0.62 * menor, sy); c.ellipse(sx + e * 0.12 * menor, sy, e * 0.5 * menor, e * 0.13 * menor, 0, 0, 7); }
    c.fill();
    for (const [z, x, f, andando, j, vaga] of fila) {
      c.globalAlpha = some; if (vaga) { marca(j, prende((f - 0.08) * 6)); continue; }
      const [sx, sy, e] = m.projetar(x, z), sai = j.fora > j.de, quadro = andando ? Math.floor(agora / 48 + j.vez) % QUADROS : null;
      if (f > 0.86) c.globalAlpha = some * (1 - f) / 0.14;
      carimbar(c, (andando && sai ? folhas.costas : folhas.frente)[z > 58 ? 0 : 1 + j.vez % (folhas.frente.length - 1)], quadro, sx, sy, e * JOGADOR * menor * (0.95 + j.vez % 7 * 0.016));
    }
    c.globalAlpha = 1; return vivos;
  }

  function mudar(n) {
    if (n === saem) return; const agora = performance.now(), sobe = n > saem; let fila = 0;
    const mudam = jogadores.filter(j => (j.vez < n ? 1 : 0) !== j.fora).sort((a, b) => sobe ? a.vez - b.vez : b.vez - a.vez);
    for (const j of mudam) { j.de = situacao(j, agora).f; j.fora = j.vez < n ? 1 : 0; j.t0 = parado() ? -1e9 : agora + fila++ * 9; }
    saem = n; m.pedir();
  }
  return { medir, pintar, mudar, heroi: () => { const [x, y, e] = m.naVista(m.vistaDe(0), heroi.x, heroi.z); return { x, y, alto: e * JOGADOR * menor }; } };
}
