// O campo da primeira cena: 100 jogadores, os que saem correm para o túnel e deixam um X na vaga.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';

// Mesma câmera de arte/gramado.py, na imagem de 2400 x 1350.
const LARGURA = 2400, ALTURA = 1350, HORIZONTE = 300, FOCO = 2300, ALTO = 13, BEIRA = 678, TUNEL = 80.5;
const JOGADOR = 2.05; // altura em jardas, com capacete e ombreira
const CORRIDA = 950;

function embaralhar(n, semente) {
  const v = Array.from({ length: n }, (_, i) => i); let s = semente;
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
  return v;
}

export function criarCampo(palco, tela, bola, parado) {
  const c = tela.getContext('2d'), ordem = embaralhar(100, 41);
  let W, H, k, estreito = false, menor = 1, topo, dpr, folhas, jogadores = [], saem = 0, rodando = 0;
  const projetar = (x, z) => [W / 2 + k * FOCO * x / z, topo + k * (HORIZONTE + FOCO * ALTO / z), k * FOCO / z];

  function medir() {
    W = palco.clientWidth; H = palco.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
    estreito = W < 760; const beira = Math.round(H * (estreito ? 0.475 : 0.5));
    k = Math.max(W / LARGURA, (H - beira) / (ALTURA - BEIRA), beira / BEIRA); topo = beira - BEIRA * k;
    palco.style.backgroundSize = `${LARGURA * k}px ${ALTURA * k}px`;
    palco.style.backgroundPosition = `${W / 2 - LARGURA * k / 2}px ${topo}px`;
    tela.width = W * dpr; tela.height = H * dpr;
    const colunas = estreito ? 10 : 20; menor = estreito ? 0.66 : 1;
    const linhas = 100 / colunas, perto = estreito ? 46.5 : 49, longe = estreito ? 77 : 74;
    const largura = estreito ? Math.min(0.88 * W, 400) / (k * FOCO / perto) : Math.min(0.94 * W, 1500) / (k * FOCO / perto);
    const antes = jogadores;
    jogadores = Array.from({ length: 100 }, (_, i) => {
      const l = Math.floor(i / colunas), a = (i % colunas) + (l % 2 ? 0.25 : -0.25), t = l / (linhas - 1);
      const y = 1 / longe + (1 / perto - 1 / longe) * t ** 1.12; // linhas a distâncias parecidas na tela
      return { x: ((a + 0.5) / colunas - 0.5) * largura, z: 1 / y, vez: ordem.indexOf(i), fora: antes[i]?.fora ?? 0, de: antes[i]?.de ?? 0, t0: antes[i]?.t0 ?? -1e9 };
    });
    folhas = criarFolhas(Math.ceil(k * FOCO / perto * JOGADOR * dpr));
    // a bola fica logo abaixo da última fila e a costura sempre cabe na tela
    const yBola = projetar(0, perto)[1] + (estreito ? 10 : 2), sobra = H - yBola;
    const larguraBola = estreito ? (Math.min(W, 520) - 92) / 0.5514 : Math.min(0.88 * W, 1500, sobra / 0.22);
    const alturaBola = larguraBola * 0.34;
    bola.style.cssText = `width:${larguraBola}px;height:${sobra}px;top:${yBola}px;left:${(W - larguraBola) / 2}px;--h:${alturaBola}px`;
    pintar(performance.now());
    return { largura: larguraBola, altura: alturaBola };
  }

  function situacao(j, agora) { // 0 no campo, 1 no túnel
    const t = Math.min(1, Math.max(0, (agora - j.t0) / CORRIDA));
    return { f: j.de + (j.fora - j.de) * t, andando: t < 1 && j.de !== j.fora };
  }

  function marca(j, forca) { // em pé, na altura do peito de quem saiu, para a fila da frente não cobrir
    const [sx, chao, e] = projetar(j.x, j.z), l = e * 0.46 * menor, a = l * 0.86, sy = chao - e * 0.86 * menor;
    c.globalAlpha = forca; c.lineCap = 'round'; c.beginPath();
    for (const s of [1, -1]) { c.moveTo(sx - l, sy - s * a); c.lineTo(sx + l, sy + s * a); }
    const traco = Math.max(2.5, e * 0.17 * menor); c.strokeStyle = 'rgba(6,26,12,.6)'; c.lineWidth = traco + 3; c.stroke(); c.strokeStyle = '#f7c52d'; c.lineWidth = traco; c.stroke(); c.globalAlpha = 1;
  }

  function pintar(agora) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    let vivos = false; const fila = [];
    for (const j of jogadores) {
      const { f, andando } = situacao(j, agora); vivos ||= andando || agora < j.t0;
      if (f > 0) fila.push([j.z, 0, f, false, j, true]);
      if (f < 1) { const z = j.z + (TUNEL - j.z) * f, x = j.x * (1 - f); fila.push([z, x, f, andando, j]); }
    }
    fila.sort((a, b) => b[0] - a[0]);
    c.fillStyle = 'rgba(4,14,7,.5)'; c.beginPath();
    for (const [z, x, , , , vaga] of fila) { if (vaga) continue; const [sx, sy, e] = projetar(x, z); c.moveTo(sx + e * 0.62 * menor, sy); c.ellipse(sx + e * 0.12 * menor, sy, e * 0.5 * menor, e * 0.13 * menor, 0, 0, 7); }
    c.fill();
    for (const [z, x, f, andando, j, vaga] of fila) {
      if (vaga) { marca(j, Math.min(1, Math.max(0, f - 0.08) * 6)); continue; }
      const [sx, sy, e] = projetar(x, z), sai = j.fora > j.de;
      const quadro = andando ? Math.floor(agora / 48 + j.vez) % QUADROS : null;
      if (f > 0.86) c.globalAlpha = (1 - f) / 0.14;
      carimbar(c, (andando && sai ? folhas.costas : folhas.frente)[z > 58 ? 0 : 1 + j.vez % (folhas.frente.length - 1)], quadro, sx, sy, e * JOGADOR * menor);
      c.globalAlpha = 1;
    }
    return vivos;
  }

  function animar() {
    if (rodando) return;
    const passo = agora => { rodando = pintar(agora) ? requestAnimationFrame(passo) : 0; };
    rodando = requestAnimationFrame(passo);
  }

  function mudar(n) {
    if (n === saem) return; const agora = performance.now(), sobe = n > saem; let fila = 0;
    const mudam = jogadores.filter(j => (j.vez < n ? 1 : 0) !== j.fora).sort((a, b) => sobe ? a.vez - b.vez : b.vez - a.vez);
    for (const j of mudam) { j.de = situacao(j, agora).f; j.fora = j.vez < n ? 1 : 0; j.t0 = parado() ? -1e9 : agora + fila++ * 9; }
    saem = n; parado() ? pintar(agora) : animar();
  }
  return { medir, mudar };
}
