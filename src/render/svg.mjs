// Gráficos generados a partir del cielo real: rueda zodiacal y fase lunar.
import { SIGNOS_ORDEN } from '../astro.mjs';
import { SIGNOS, PLANETA_SIMBOLO, PLANETA_NOMBRE } from '../data/signos.mjs';
import { g } from './layout.mjs';

const rad = (d) => (d * Math.PI) / 180;
// Aries a la izquierda (ascendente) y los signos avanzan en sentido antihorario, como en una carta astral.
const puntoBase = (cx, cy, r, lon) => [cx - r * Math.cos(rad(lon)), cy + r * Math.sin(rad(lon))];
const f = (n) => n.toFixed(1);

// asc: en una carta natal, la rueda gira para que el Ascendente quede a la izquierda.
export function ruedaZodiacal(posiciones, { asc = null, etiqueta = 'Rueda zodiacal con la posición actual de los planetas' } = {}) {
  const cx = 160, cy = 160, R = 150, r1 = 118, r2 = 100;
  const giro = asc ?? 0;
  const punto = (cx, cy, r, lon) => puntoBase(cx, cy, r, lon - giro);
  let s = `<svg class="wheel" viewBox="0 0 320 320" role="img" aria-label="${etiqueta}">`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r1}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r2}" fill="none" stroke="currentColor" stroke-opacity=".12"/>`;
  SIGNOS_ORDEN.forEach((id, i) => {
    const [x1, y1] = punto(cx, cy, r1, i * 30);
    const [x2, y2] = punto(cx, cy, R, i * 30);
    s += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="currentColor" stroke-opacity=".25"/>`;
    const [gx, gy] = punto(cx, cy, (R + r1) / 2, i * 30 + 15);
    s += `<text x="${f(gx)}" y="${f(gy)}" text-anchor="middle" dominant-baseline="central" font-size="17" class="glyph" fill="var(--${SIGNOS[id].elemento})">${g(SIGNOS[id].simbolo)}</text>`;
  });
  // Marcas cada 10°
  for (let d = 0; d < 360; d += 10) {
    if (d % 30 === 0) continue;
    const [a, b] = punto(cx, cy, r1, d); const [c, e] = punto(cx, cy, r1 - 5, d);
    s += `<line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(e)}" stroke="currentColor" stroke-opacity=".3"/>`;
  }
  // Planetas: si quedan muy juntos se escalonan hacia adentro.
  const orden = [...posiciones].sort((a, b) => a.lon - b.lon);
  const niveles = [];
  orden.forEach((p, i) => {
    const prev = orden[i - 1];
    niveles[i] = prev && p.lon - prev.lon < 9 ? (niveles[i - 1] + 1) % 3 : 0;
  });
  orden.forEach((p, i) => {
    const rp = 84 - niveles[i] * 20;
    const [tx, ty] = punto(cx, cy, r1, p.lon);
    const [ux, uy] = punto(cx, cy, r1 - 9, p.lon);
    const [px, py] = punto(cx, cy, rp, p.lon);
    const color = p.body === 'Sun' || p.body === 'Moon' ? 'var(--accent)' : 'currentColor';
    s += `<line x1="${f(tx)}" y1="${f(ty)}" x2="${f(ux)}" y2="${f(uy)}" stroke="${color}" stroke-width="2"/>`;
    s += `<text x="${f(px)}" y="${f(py)}" text-anchor="middle" dominant-baseline="central" font-size="${p.body === 'Sun' || p.body === 'Moon' ? 19 : 15}" class="glyph" fill="${color}"><title>${PLANETA_NOMBRE[p.body]} en ${SIGNOS[p.signo].nombre}${p.retro ? ' (retrógrado)' : ''}</title>${g(PLANETA_SIMBOLO[p.body])}</text>`;
  });
  if (asc !== null) {
    const [ax, ay] = punto(cx, cy, R + 2, asc); const [bx, by] = punto(cx, cy, r2 - 14, asc);
    s += `<line x1="${f(ax)}" y1="${f(ay)}" x2="${f(bx)}" y2="${f(by)}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    const [lx, ly] = punto(cx, cy, r2 - 4, asc - 8);
    s += `<text x="${f(lx)}" y="${f(ly)}" text-anchor="middle" dominant-baseline="central" font-size="10" font-family="var(--font-data)" fill="var(--accent)">AC</text>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="3" fill="var(--accent)"/>`;
  return s + '</svg>';
}

// Rueda grande de la portada, estilo astrolabio: anillos decorativos y, adentro, los planetas
// en su posición real de hoy (Aries a la izquierda, como en la rueda de siempre).
export function ruedaAstral(posiciones) {
  const c = 260;
  const P = (r, lon) => puntoBase(c, c, r, lon);
  const anillo = (r1, r2, relleno, extra = '') => `<path d="M${c - r1} ${c}a${r1} ${r1} 0 1 0 ${2 * r1} 0a${r1} ${r1} 0 1 0 ${-2 * r1} 0ZM${c - r2} ${c}a${r2} ${r2} 0 1 1 ${2 * r2} 0a${r2} ${r2} 0 1 1 ${-2 * r2} 0Z" fill="${relleno}" fill-rule="evenodd"${extra}/>`;
  const linea = (r1, r2, lon, color, w = 1, op = 1) => { const [a, b] = P(r1, lon); const [x, y] = P(r2, lon); return `<line x1="${f(a)}" y1="${f(b)}" x2="${f(x)}" y2="${f(y)}" stroke="${color}" stroke-width="${w}" stroke-opacity="${op}"/>`; };
  let s = `<svg class="rueda-astral" viewBox="0 0 520 520" role="img" aria-label="Rueda zodiacal con la posición real de los planetas hoy">
<defs>
<radialGradient id="ra-oro" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#FFE9B0"/><stop offset=".5" stop-color="#F4C76F"/><stop offset="1" stop-color="#B8773E"/></radialGradient>
<radialGradient id="ra-azul" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#1D4E73"/><stop offset="1" stop-color="#0B2337"/></radialGradient>
<radialGradient id="ra-perg" cx="50%" cy="50%" r="50%"><stop offset=".55" stop-color="#FFF8E6"/><stop offset="1" stop-color="#EBD3A3"/></radialGradient>
</defs>
<circle cx="${c}" cy="${c}" r="258" fill="#0B2337" stroke="#D4A24A" stroke-width="2"/>`;
  // Anillo exterior azul con marcas de grados.
  for (let d = 0; d < 360; d += 2) s += linea(256, d % 10 ? 250 : 244, d, '#D4A24A', d % 10 ? 0.7 : 1.1, 0.85);
  s += anillo(238, 230, 'url(#ra-oro)');
  // Signos en pergamino.
  s += anillo(230, 192, 'url(#ra-perg)');
  SIGNOS_ORDEN.forEach((id, i) => {
    s += linea(230, 192, i * 30, '#B8773E', 1.2);
    const [gx, gy] = P(211, i * 30 + 15);
    s += `<text x="${f(gx)}" y="${f(gy)}" text-anchor="middle" dominant-baseline="central" font-size="21" class="glyph" fill="#5A2E12">${g(SIGNOS[id].simbolo)}</text>`;
  });
  s += `<circle cx="${c}" cy="${c}" r="192" fill="none" stroke="#B8773E" stroke-width="1.5"/>`;
  // Anillo cobre con medallones.
  s += anillo(192, 162, '#9C6232');
  for (let i = 0; i < 12; i++) {
    const [mx, my] = P(177, i * 30);
    s += `<circle cx="${f(mx)}" cy="${f(my)}" r="10.5" fill="${i % 2 ? 'url(#ra-perg)' : 'url(#ra-azul)'}" stroke="#D4A24A" stroke-width="1.5"/>`;
    if (!(i % 2)) s += `<circle cx="${f(mx)}" cy="${f(my)}" r="1.8" fill="#F4C76F"/>`;
  }
  s += `<circle cx="${c}" cy="${c}" r="162" fill="url(#ra-perg)" stroke="#D4A24A" stroke-width="2"/>`;
  for (let d = 0; d < 360; d += 5) s += linea(162, d % 30 ? 156 : 150, d, '#9C6232', d % 30 ? 0.7 : 1.2);
  for (let i = 0; i < 12; i++) s += linea(150, 74, i * 30, '#B8773E', 0.7, 0.55);
  [128, 100].forEach((r) => { s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#B8773E" stroke-opacity=".4"/>`; });
  // Planetas reales: si quedan muy juntos se escalonan hacia adentro.
  const orden = [...posiciones].sort((a, b) => a.lon - b.lon);
  const niveles = [];
  orden.forEach((p, i) => { const prev = orden[i - 1]; niveles[i] = prev && p.lon - prev.lon < 9 ? (niveles[i - 1] + 1) % 3 : 0; });
  orden.forEach((p, i) => {
    const luz = p.body === 'Sun' || p.body === 'Moon';
    const [px, py] = P(138 - niveles[i] * 24, p.lon);
    s += linea(162, 150, p.lon, '#0F2E47', 2.2);
    s += `<text x="${f(px)}" y="${f(py)}" text-anchor="middle" dominant-baseline="central" font-size="${luz ? 22 : 17}" class="glyph" fill="${luz ? '#854719' : '#0F2E47'}"><title>${PLANETA_NOMBRE[p.body]} en ${SIGNOS[p.signo].nombre}${p.retro ? ' (retrógrado)' : ''}</title>${g(PLANETA_SIMBOLO[p.body])}</text>`;
  });
  // Centro azul y dorado.
  s += `<circle cx="${c}" cy="${c}" r="74" fill="url(#ra-azul)" stroke="#D4A24A" stroke-width="3"/>`;
  for (let i = 0; i < 24; i++) s += linea(72, 44, i * 15, '#D4A24A', i % 2 ? 0.6 : 1.1, 0.8);
  s += `<circle cx="${c}" cy="${c}" r="42" fill="url(#ra-oro)" stroke="#9C6232" stroke-width="1.5"/>
<circle cx="${c}" cy="${c}" r="30" fill="none" stroke="#9C6232" stroke-width="3" stroke-dasharray="2 4"/>
<circle cx="${c}" cy="${c}" r="20" fill="#FFF8E6" stroke="#B8773E"/>
<circle cx="${c}" cy="${c}" r="4" fill="#0F2E47"/>`;
  return s + '</svg>';
}

// Luna dibujada con su iluminación real. En el hemisferio sur la parte iluminada se ve invertida.
export function dibujoLuna(luna, { size = 120, hemisferioSur = true, clase = '' } = {}) {
  const r = 46, cx = 50, cy = 50;
  const k = luna.iluminacion;
  const creciente = luna.angulo < 180;
  const derecha = creciente !== hemisferioSur;
  const rx = Math.abs(1 - 2 * k) * r;
  const sweep = k < 0.5 ? 0 : 1;
  const lit = `M${cx},${cy - r} A${r},${r} 0 0 1 ${cx},${cy + r} A${f(rx)},${r} 0 0 ${sweep} ${cx},${cy - r} Z`;
  return `<svg class="${clase}" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${luna.fase.nombre}, ${Math.round(k * 100)}% iluminada">
<defs><radialGradient id="lg" cx="40%" cy="38%" r="70%"><stop offset="0" stop-color="#FFF8E6"/><stop offset="1" stop-color="#F4C76F"/></radialGradient></defs>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="#123B5A"/>
<g transform="${derecha ? '' : `translate(100,0) scale(-1,1)`}"><path d="${lit}" fill="url(#lg)"/></g>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#D4A24A" stroke-opacity=".5"/>
</svg>`;
}
