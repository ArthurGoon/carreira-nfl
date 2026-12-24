// Cena 3: o Aalen no gramado. Cada degrau é quanto cinco jogos perdidos a mais somam ao risco daquele ano de carreira.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';
import { AMARELO, GIZ } from './temporada.js';
import { prende, suave } from './mundo.js';
import { emCena } from './passagem.js';

export function criarAnos(m, no, anos, parado) {
  const $ = s => no.querySelector(s), punho = $('.puxador'), fala = $('.jogada'), ultimo = anos.length;
  let ano = 1, aqui = 1, antes = 0, vista, folhas, alto = 90, cima = 0, base = 0, escala = 1, visto = false, mexeu = false, preso = false;
  const degrau = a => anos[a - 1].soma - (a > 1 ? anos[a - 2].soma : 0), passo = () => m.estreito ? 5 : 10;
  const xDe = a => m.projetar((a - 5) * passo(), zBase)[0]; let zBase = 30;
  const yDe = soma => base - soma * escala;
  const somaEm = a => { const i = Math.min(ultimo - 1, Math.floor(a)), t = a - i; return anos[i - 1].soma + (anos[i].soma - anos[i - 1].soma) * t; };

  function medir() {
    cima = $('.cabeca').offsetHeight + (m.estreito ? 10 : 14); vista = m.deCima({ s: m.estreito ? m.W / 47 : m.W / 100, topo: cima });
    const fundo = Math.min(cima + 50 * vista.s, m.H - $('.rodape').offsetHeight - 4); alto = m.estreito ? 74 : prende((fundo - cima) * 0.2, 84, 128);
    base = fundo - (m.estreito ? 70 : 78); escala = (base - cima - alto - 16) / anos[ultimo - 1].soma; zBase = m.zEm(vista, base); folhas = criarFolhas(Math.ceil(alto * m.dpr)); escrever();
  }
  const naTela = a => vista.sx + (a - 5) * passo() * vista.s * ((vista.h * Math.sin(vista.incl) + (52.5 - vista.cz) * Math.cos(vista.incl)) / (vista.h * Math.sin(vista.incl) + (zBase - vista.cz) * Math.cos(vista.incl)));

  function escrever() { // tudo o que se lê acompanha o jogador, não o destino dele
    const ano = prende(Math.round(aqui), 1, ultimo), x = naTela(aqui); punho.style.transform = `translate(${x}px, ${base + 8}px)`;
    const meia = fala.offsetWidth / 2 + 8; fala.style.transform = `translate(${prende(x, meia, m.W - meia)}px, ${base + 35}px) translateX(-50%)`;
    punho.setAttribute('aria-valuenow', ano); punho.setAttribute('aria-valuetext', `${ano}º ano: ${ano > 1 ? `mais ${Math.round(degrau(ano))} pontos` : 'ponto de partida'}`);
    fala.textContent = `${ano}º ano de carreira`; $('.vezes').textContent = ano > 1 ? `+${Math.round(degrau(ano))}` : '0';
    $('.frase').textContent = ano > 1 ? `pontos no risco de sair, no ${ano}º ano` : 'pontos no ano de estreia';
    $('.nota').textContent = ano > 1 ? `Do 2º ano até aqui, ${Math.round(anos[ano - 1].soma)}.` : 'A conta começa no 2º ano.'; m.pedir();
  }
  function por(a) { const novo = prende(Math.round(a), 1, ultimo); if (novo !== ano) { ano = novo; escrever(); } }
  const anoEm = e => 5 + (e.clientX - no.getBoundingClientRect().left - naTela(5)) / (naTela(6) - naTela(5));
  punho.addEventListener('pointerdown', e => { if (e.button) return; mexeu = true; preso = true; punho.setPointerCapture(e.pointerId); });
  punho.addEventListener('pointermove', e => { if (!preso) return; const a = prende(anoEm(e), 1, ultimo); aqui = a; por(a); escrever(); });
  for (const t of ['pointerup', 'pointercancel']) punho.addEventListener(t, () => { preso = false; m.pedir(); });
  punho.addEventListener('keydown', e => {
    const a = { ArrowRight: ano + 1, ArrowUp: ano + 1, ArrowLeft: ano - 1, ArrowDown: ano - 1, Home: 1, End: ultimo }[e.key]; if (a === undefined) return; e.preventDefault(); mexeu = true; por(a);
  });

  function pintar(pos, agora) {
    const forca = suave(1.68, 1.96, pos) * (1 - suave(2.04, 2.3, pos)); if (forca <= 0) { antes = agora; return false; }
    if (pos > 1.97 && !visto && !mexeu) { visto = true; por(5); }
    const dt = Math.min(50, agora - antes); antes = agora; let anda = false;
    if (!preso && Math.abs(ano - aqui) > 0.002) { anda = !parado(); aqui = parado() ? ano : aqui + Math.sign(ano - aqui) * Math.min(Math.abs(ano - aqui), dt * 0.0026); escrever(); }
    const c = m.c, L = xDe(3) - xDe(2); c.save(); c.globalAlpha = forca;
    // a incerteza da soma, só até onde a pessoa chegou
    const ate = Math.max(1, aqui), pontos = [...anos.filter(q => q.ano < ate).map(q => [q.ano, q.soma, q.faixa]), [ate, somaEm(ate), anos[Math.round(ate) - 1].faixa]];
    c.save(); c.beginPath(); c.rect(0, cima, m.W, m.H); c.clip(); c.fillStyle = 'rgba(251,240,220,.2)'; c.beginPath(); pontos.forEach(([a, s, f], i) => c[i ? 'lineTo' : 'moveTo'](xDe(a), yDe(s + f))); [...pontos].reverse().forEach(([a, s, f]) => c.lineTo(xDe(a), yDe(s - f))); c.fill(); c.restore();
    // a linha de quem perde o número médio de jogos, e os anos no chão
    c.strokeStyle = GIZ; c.lineWidth = 5; c.beginPath(); c.moveTo(xDe(1), base); c.lineTo(xDe(ultimo) + L * 0.4, base); c.stroke();
    const corpo = m.estreito ? 17 : 24; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = GIZ;
    for (const { ano: a } of anos) { if (Math.abs(a - aqui) < 0.6) continue; c.globalAlpha = forca * (a < ate ? 0.95 : 0.6); c.font = `700 ${corpo}px Bonum, serif`; c.fillText(`${a}º`, xDe(a), base + (m.estreito ? 22 : 27)); }
    // um degrau por ano, cada um começa onde o anterior parou
    for (const { ano: a, soma } of anos) {
      if (a === 1) continue; const f = prende(aqui - a + 1); if (f <= 0) continue; const d = degrau(a), y0 = yDe(soma - d), y1 = yDe(soma - d + d * f), x = xDe(a), meia = L * 0.34;
      c.globalAlpha = forca; c.fillStyle = 'rgba(6,26,12,.5)'; c.fillRect(x - meia - 3, y1 - 3, meia * 2 + 6, y0 - y1 + 6); c.fillStyle = a === Math.round(aqui) ? AMARELO : '#cf9a1c'; c.fillRect(x - meia, y1, meia * 2, y0 - y1);
      c.strokeStyle = 'rgba(247,197,45,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - meia - L * 0.32, y0); c.lineTo(x - meia, y0); c.stroke();
      if (f > 0.9 && y0 - y1 > 17) { c.fillStyle = '#2a120a'; c.font = `700 ${Math.min(m.estreito ? 16 : 24, (y0 - y1) * 0.72)}px Heros, sans-serif`; c.fillText(`+${Math.round(d)}`, x, (y0 + y1) / 2); }
      else if (f > 0.9 && a !== Math.round(aqui)) { c.fillStyle = AMARELO; c.font = `700 ${m.estreito ? 16 : 21}px Heros, sans-serif`; c.fillText(`+${Math.round(d)}`, x, y1 - 14); }
    }
    const x = xDe(aqui), y = yDe(somaEm(ate)); c.globalAlpha = forca;
    if (!emCena(pos, 2)) { c.restore(); return anda; }
    if (anda || preso) carimbar(c, folhas.lado, Math.floor(agora / 55) % QUADROS, x, y - 1, alto, ano < aqui); else carimbar(c, folhas.frente[3], null, x, y - 1, alto);
    c.restore(); return anda;
  }
  return { n: 2, medir, vista: () => vista, pintar, heroi: () => ({ x: naTela(aqui), y: yDe(somaEm(Math.max(1, aqui))) - 1, alto }) };
}
