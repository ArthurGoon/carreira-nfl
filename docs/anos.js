// Cena 3: o Aalen no gramado. Cada X é uma saída a mais em cada 100 corredores com cinco jogos perdidos a mais, em cada ano de carreira.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';
import { AMARELO, GIZ } from './temporada.js';
import { prende, suave } from './mundo.js';
import { emCena } from './passagem.js';

export function criarAnos(m, no, anos, parado) {
  const $ = s => no.querySelector(s), punho = $('.puxador'), fala = $('.jogada'), ultimo = anos.length;
  let ano = 2, aqui = 2, antes = 0, vista, folhas, alto = 90, cima = 0, base = 0, escala = 1, visto = false, mexeu = false, preso = false;
  const PRIMEIRO = 2; // o acumulado da tese parte de zero no 1º ano
  const degrau = a => anos[a - 1].soma - anos[a - 2].soma, passo = () => m.estreito ? 5 : 10;
  const xDe = a => m.projetar((a - 5) * passo(), zBase)[0]; let zBase = 30, chao = 0;
  const yDe = saidas => chao - saidas * escala; // duas saídas por fileira
  const media = a => { const q = anos[a - 1]; return { valor: q.soma / (q.ano - 1), faixa: q.faixa / (q.ano - 1) }; };

  function medir() {
    const s = m.estreito ? m.W / 50 : m.W / 100, chaoTela = m.H - $('.rodape').offsetHeight - 4; cima = Math.max($('.cabeca').offsetHeight + (m.miudo ? 10 : 14), chaoTela - 50 * s); vista = m.deCima({ s, topo: cima });
    const fundo = Math.min(cima + 50 * s, chaoTela); alto = m.estreito ? 74 : prende((fundo - cima) * 0.2, m.baixo ? 50 : 84, 128);
    base = fundo - (m.estreito ? 70 : m.baixo ? 50 : 78); chao = base - alto - (m.estreito ? 40 : m.baixo ? 34 : 54); escala = (chao - cima - 10) / 19.5; zBase = m.zEm(vista, base); folhas = criarFolhas(Math.ceil(alto * m.dpr)); escrever();
  }
  const naTela = a => vista.sx + (a - 5) * passo() * vista.s * ((vista.h * Math.sin(vista.incl) + (52.5 - vista.cz) * Math.cos(vista.incl)) / (vista.h * Math.sin(vista.incl) + (zBase - vista.cz) * Math.cos(vista.incl)));

  function escrever() { // tudo o que se lê acompanha o jogador, não o destino dele
    const ano = prende(Math.round(aqui), PRIMEIRO, ultimo), x = naTela(aqui); punho.style.transform = `translate(${x}px, ${base + 8}px)`;
    const meia = fala.offsetWidth / 2 + 8; fala.style.transform = `translate(${prende(x, meia, m.W - meia)}px, ${base + (m.baixo ? 26 : 35)}px) translateX(-50%)`;
    punho.setAttribute('aria-valuenow', ano); punho.setAttribute('aria-valuetext', `${ano}º ano: mais ${Math.round(degrau(ano))} saídas em cada 100`);
    fala.textContent = `${ano}º ano de carreira`; $('.vezes').textContent = `+${Math.round(degrau(ano))}`;
    $('.frase').textContent = `saídas a mais em 100 corredores, no ${ano}º\u00a0ano`; const q = media(ano);
    $('.nota').textContent = `Média até aqui: ${Math.round(q.valor)} por ano (margem de ${Math.round(q.valor - q.faixa)} a ${Math.round(q.valor + q.faixa)}).`; m.pedir();
  }
  function por(a) { const novo = prende(Math.round(a), PRIMEIRO, ultimo); if (novo !== ano) { ano = novo; escrever(); } }
  const anoEm = e => 5 + (e.clientX - no.getBoundingClientRect().left - naTela(5)) / (naTela(6) - naTela(5));
  punho.addEventListener('pointerdown', e => { if (e.button) return; mexeu = true; preso = true; punho.setPointerCapture(e.pointerId); });
  punho.addEventListener('pointermove', e => { if (!preso) return; const a = prende(anoEm(e), PRIMEIRO, ultimo); aqui = a; por(a); escrever(); });
  for (const t of ['pointerup', 'pointercancel']) punho.addEventListener(t, () => { preso = false; m.pedir(); });
  punho.addEventListener('keydown', e => {
    const a = { ArrowRight: ano + 1, ArrowUp: ano + 1, ArrowLeft: ano - 1, ArrowDown: ano - 1, Home: PRIMEIRO, End: ultimo }[e.key]; if (a === undefined) return; e.preventDefault(); mexeu = true; por(a);
  });

  function pintar(pos, agora) {
    const forca = suave(1.68, 1.96, pos) * (1 - suave(2.04, 2.3, pos)); if (forca <= 0) { antes = agora; return false; }
    if (pos > 1.97 && !visto && !mexeu) { visto = true; por(5); }
    const dt = Math.min(50, agora - antes); antes = agora; let anda = false;
    if (!preso && Math.abs(ano - aqui) > 0.002) { anda = !parado(); aqui = parado() ? ano : aqui + Math.sign(ano - aqui) * Math.min(Math.abs(ano - aqui), dt * 0.0026); escrever(); }
    const c = m.c, L = xDe(3) - xDe(2); c.save(); c.globalAlpha = forca;
    // a média por ano, com a incerteza dela, que diminui conforme os anos entram
    const ate = aqui, x1 = xDe(1) - L * (m.estreito ? 0.9 : 0.4), x9 = xDe(ultimo) + L * 0.45;
    {
      const a = Math.min(ultimo - 1, Math.floor(ate)), t = prende(ate - a), [p, q] = [media(a), media(a + 1)], v = p.valor + (q.valor - p.valor) * t, f = p.faixa + (q.faixa - p.faixa) * t;
      c.globalAlpha = forca; c.fillStyle = 'rgba(178,236,120,.2)'; c.fillRect(x1, yDe(v + f), x9 - x1, 2 * f * escala);
      c.strokeStyle = GIZ; c.lineWidth = 3; c.setLineDash([14, 9]); c.beginPath(); c.moveTo(x1, yDe(v)); c.lineTo(x9, yDe(v)); c.stroke(); c.setLineDash([]);
      c.fillStyle = GIZ; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const lx = x1 + (m.miudo ? 4 : 10);
      c.font = `700 ${m.miudo ? 14 : 20}px Heros, sans-serif`; c.fillText('média', lx, yDe(v) - 8); c.font = `400 ${m.miudo ? 13.5 : 18}px Heros, sans-serif`; for (const [i, t] of (m.miudo ? ['margem'] : ['margem', 'de erro']).entries()) c.fillText(t, lx, yDe(v) + (m.miudo ? 18 : 24) + i * 20);
    }
    // os anos no chão
    c.globalAlpha = forca; c.strokeStyle = GIZ; c.lineWidth = 5; c.beginPath(); c.moveTo(x1, chao + 3); c.lineTo(x9, chao + 3); c.stroke();
    const corpo = m.miudo ? 17 : 24; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = GIZ;
    for (const { ano: a } of anos.slice(1)) { c.fillStyle = a === Math.round(aqui) ? AMARELO : GIZ; c.globalAlpha = forca * (a < ate + 0.5 ? 1 : 0.6); c.font = `700 ${corpo}px Bonum, serif`; c.fillText(`${a}º`, xDe(a), chao + (m.miudo ? 21 : 28)); }
    // um X por saída, em fileiras de dois, sempre a partir do mesmo chão
    const deita = Math.sin(vista.incl), fileira = escala * 2, lado = Math.min(fileira, L * 0.42), r = lado * 0.34; c.lineCap = 'round';
    for (const { ano: a } of anos.slice(1)) {
      const n = Math.round(degrau(a)), f = prende((aqui - a + 1) * 1.15 - 0.15) * n, x = xDe(a), forte = a === Math.round(aqui);
      for (let i = 0; i < n; i++) {
        const g = prende(f - i); if (g <= 0) break; const px = x + (i % 2 ? 0.5 : -0.5) * lado * (n % 2 && i === n - 1 ? 0 : 1), py = chao - fileira * (Math.floor(i / 2) + 0.5), q = r * (0.5 + 0.5 * g);
        c.globalAlpha = forca * g; c.beginPath(); for (const s of [1, -1]) { c.moveTo(px - q, py - s * q * deita); c.lineTo(px + q, py + s * q * deita); }
        c.strokeStyle = 'rgba(6,26,12,.6)'; c.lineWidth = r * 0.62 + 3; c.stroke(); c.strokeStyle = forte ? AMARELO : '#d9a21f'; c.lineWidth = r * 0.62; c.stroke();
      }
      if (f >= n - 0.01) { c.globalAlpha = forca; c.fillStyle = forte ? AMARELO : GIZ; c.font = `700 ${m.miudo ? 16 : 23}px Bonum, serif`; c.strokeStyle = '#2b6137'; c.lineWidth = 9; c.lineJoin = 'round'; c.strokeText(`+${n}`, x, chao - fileira * Math.ceil(n / 2) - (m.miudo ? 10 : 14)); c.fillText(`+${n}`, x, chao - fileira * Math.ceil(n / 2) - (m.miudo ? 10 : 14)); }
    }
    c.lineCap = 'butt'; const x = xDe(aqui), y = base; c.globalAlpha = forca;
    if (emCena(pos, 2)) { c.save(); c.fillStyle = 'rgba(4,20,9,.5)'; c.beginPath(); c.ellipse(x, y, alto * 0.28, alto * 0.06, 0, 0, 7); c.fill(); c.restore(); }
    if (!emCena(pos, 2)) { c.restore(); return anda; }
    if (anda || preso) carimbar(c, folhas.lado, Math.floor(agora / 55) % QUADROS, x, y - 1, alto, ano < aqui); else carimbar(c, folhas.frente[3], null, x, y - 1, alto);
    c.restore(); return anda;
  }
  return { n: 2, medir, vista: () => vista, pintar, heroi: () => ({ x: naTela(aqui), y: base, alto }) };
}
