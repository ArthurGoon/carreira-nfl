// Um campo só, do começo ao fim. A câmera começa na lateral, na altura da arquibancada, e sobe conforme a página rola.
// O chão é o plano y = 0, em jardas: x é o comprimento do campo e z é a largura, da câmera para o fundo.
const TW = 2700, TH = 1296, E = 18, X0 = 75, Z1 = 84; // docs/plano.webp, feito por arte/plano.py
export const LARGURA = 2400, ALTURA = 1350, HORIZONTE = 300, FOCO = 2300, ALTO = 13, BEIRA = 678; // docs/estadio.webp, de arte/gramado.py
const MEIO = 52.5, INCLINA = 70 * Math.PI / 180, LONGE = 420;

export const entre = (a, b, t) => a + (b - a) * t;
export const prende = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const suave = (a, b, t) => { const f = prende((t - a) / (b - a)); return f * f * (3 - 2 * f); };

// os mesmos cortes do CSS: celular em pé, e janela deitada e baixa (zoom de 200% num notebook)
const PEQUENA = matchMedia('(max-width: 639.9px), (max-width: 759px) and (max-aspect-ratio: 13/10), (max-width: 1000px) and (orientation: portrait)');
const BAIXA = matchMedia('(min-width: 640px) and (max-height: 520px) and (min-aspect-ratio: 13/10)');

export function criarMundo(palco, { chao, estadio, grama, tela }) {
  const c = tela.getContext('2d'), m = { c, W: 0, H: 0, k: 1, topo: 0, estreito: PEQUENA.matches, baixo: BAIXA.matches, cam: null };
  let dpr = 1, vistas = [], sujo = true, rodando = 0; const cenas = [];

  function medir() {
    const W = m.W = palco.clientWidth, H = m.H = palco.clientHeight; m.estreito = PEQUENA.matches; m.baixo = BAIXA.matches; m.miudo = m.estreito || m.baixo; dpr = Math.min(2, devicePixelRatio || 1);
    const beira = Math.round(H * (m.estreito ? 0.475 : 0.5));
    const k = m.k = Math.max(W / LARGURA, (H - beira) / (ALTURA - BEIRA), beira / BEIRA); m.topo = beira - BEIRA * k; m.beira = beira;
    tela.width = W * dpr; tela.height = H * dpr; m.dpr = dpr;
    for (const [el, y, h] of [[estadio, m.topo, beira - m.topo], [grama, beira, H - beira]]) {
      el.style.cssText = `left:${W / 2 - LARGURA * k / 2}px;top:${y}px;width:${LARGURA * k}px;height:${h}px;background-size:${LARGURA * k}px ${ALTURA * k}px;background-position:0 ${el === grama ? -BEIRA * k : 0}px`;
    }
    const lateral = { h: ALTO, incl: 0, cz: 0, cx: 0, s: k * FOCO / MEIO, sx: W / 2, sy: m.topo + k * (HORIZONTE + FOCO * ALTO / MEIO) };
    vistas = [lateral]; for (const cena of cenas) { cena.medir?.(); if (cena.vista) vistas[cena.n] = cena.vista(); }
    sujo = true; pedir();
  }

  // de cima, com lente longa: as linhas de jarda ficam retas e as distâncias, comparáveis
  m.deCima = ({ s, x = 0, sx = m.W / 2, topo }) => ({ h: LONGE * Math.sin(INCLINA), incl: INCLINA, cz: MEIO - LONGE * Math.cos(INCLINA), cx: x, s, sx, sy: topo + 26.5 * s * Math.sin(INCLINA) });

  function camera(a, b, t) {
    const v = { h: Math.exp(entre(Math.log(a.h), Math.log(b.h), t)), s: Math.exp(entre(Math.log(a.s), Math.log(b.s), t)) };
    for (const q of ['incl', 'cz', 'cx', 'sx', 'sy']) v[q] = entre(a[q], b[q], t);
    const sen = Math.sin(v.incl), cos = Math.cos(v.incl), d = v.h * sen + (MEIO - v.cz) * cos; v.sen = sen; v.cos = cos; v.f = v.s * d;
    v.py = v.sy + v.f * (-v.h * cos + (MEIO - v.cz) * sen) / d; return v;
  }
  // devolve [x na tela, y na tela, pixels por jarda] de um ponto do chão
  m.projetar = (x, z, v = m.cam) => { const w = z - v.cz, d = v.h * v.sen + w * v.cos; return [v.sx + v.f * (x - v.cx) / d, v.py - v.f * (w * v.sen - v.h * v.cos) / d, v.f / d]; };
  m.naVista = (vista, x, z) => m.projetar(x, z, camera(vista, vista, 0));
  m.vistaDe = n => vistas[n];
  // refaz uma cena só, quando o cabeçalho dela muda de altura
  m.refazer = n => { const cena = cenas.find(q => q.n === n); cena.medir(); vistas[n] = cena.vista(); sujo = true; pedir(); };
  // z do chão que aparece na altura Y da tela, na vista de uma cena
  m.zEm = (vista, Y) => { const v = camera(vista, vista, 0), q = (v.py - Y) / v.f; return v.cz + (v.h * v.cos + q * v.h * v.sen) / (v.sen - q * v.cos); };

  function vestir(p) { // o chão de cima é uma imagem só, inclinada pela mesma câmera
    const v = m.cam, [a, b, cc, f] = [v.sen, v.cos, v.h, v.f];
    const col = (dx, dz, um) => { const d = um * cc * a + dz * b, alt = dz * a - um * cc * b; return [v.sx * d + f * dx, v.py * d - f * alt, 0, d]; };
    const n = [...col(1 / E, 0, 0), ...col(0, -1 / E, 0), 0, 0, 1, 0, ...col(-X0 - v.cx, Z1 - v.cz, 1)];
    chao.style.transform = `matrix3d(${n.map((q, i) => (i > 7 && i < 12 ? q : q / n[15]).toFixed(9)).join()})`;
    chao.style.visibility = p > 0 ? 'visible' : 'hidden';
    grama.style.opacity = 1 - suave(0, 0.1, p);
    const fundo = m.projetar(0, 82), antes = m.k * FOCO / 82;
    const aumento = prende(fundo[2] / antes, m.W / (LARGURA * m.k), 3), sobra = Math.max(0, LARGURA * m.k * aumento - m.W) / 2;
    estadio.style.transform = `translate(${prende(v.sx - m.W / 2, -sobra, sobra)}px, ${fundo[1] - (m.topo + m.k * (HORIZONTE + FOCO * ALTO / 82))}px) scale(${aumento})`;
    estadio.style.transformOrigin = '50% 100%'; estadio.style.opacity = 1 - 0.3 * suave(0.35, 0.9, p); // continua atrás do cabeçalho, mais escura
  }

  let onde = 0;
  m.ir = pos => { if (pos !== onde || !m.cam) { onde = pos; sujo = true; pedir(); } };
  m.pos = () => onde;
  m.pedir = pedir;
  function pedir() { if (!rodando) rodando = requestAnimationFrame(quadro); }
  function quadro(agora) {
    rodando = 0; const i = Math.min(vistas.length - 1, Math.floor(onde)), u = onde - i, t = suave(0.36, 0.86, u);
    const a = vistas[i], b = vistas[Math.min(vistas.length - 1, i + 1)];
    if (sujo) { m.cam = camera(a, b, i === 0 ? suave(0.08, 1, t) : t); vestir(i === 0 ? t : 1); sujo = false; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, m.W, m.H);
    let vivo = false; for (const cena of cenas) vivo = cena.pintar(i + t, agora) || vivo; // cada cena decide se aparece
    if (vivo) pedir();
  }
  m.entrar = cena => { cenas.push(cena); };
  m.medir = medir;
  m.mesmaForma = () => m.estreito === PEQUENA.matches && m.baixo === BAIXA.matches;
  return m;
}
