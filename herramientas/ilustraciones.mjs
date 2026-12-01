// Ilustraciones decorativas en estilo grabado (identidad v2: atlas celestial).
// Genera SVG en public/img/ilustraciones/. Si en esa carpeta hay un .webp, .jpg o .png con el
// mismo nombre (por ejemplo, una ilustración pintada), el sitio usa ese archivo en lugar del SVG.
//   node herramientas/ilustraciones.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(RAIZ, 'public/img/ilustraciones');
fs.mkdirSync(SALIDA, { recursive: true });

const C = { oro: '#D4A24A', oroClaro: '#F4C76F', cobre: '#B8773E', cobreOsc: '#854719', azul: '#0F2E47', noche: '#123B5A', perg: '#F5E6C8', crema: '#FFF8E6' };
const f = (n) => +n.toFixed(1);

// Azar con semilla: las ilustraciones salen iguales cada vez que se generan.
function azar(semilla) {
  let s = semilla >>> 0;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296);
}

// Estrella de cuatro puntas.
const estrella = (x, y, r, op = 1) => {
  const k = r * 0.22;
  return `<path d="M${f(x)} ${f(y - r)}L${f(x + k)} ${f(y - k)}L${f(x + r)} ${f(y)}L${f(x + k)} ${f(y + k)}L${f(x)} ${f(y + r)}L${f(x - k)} ${f(y + k)}L${f(x - r)} ${f(y)}L${f(x - k)} ${f(y - k)}Z" fill="url(#oroE)" opacity="${op}"/>`;
};

function cielo(rnd, w, h, { n = 40, hasta = 0.6 } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h * hasta, r = rnd();
    s += r > 0.9 ? estrella(x, y, 6 + rnd() * 6, 0.95) : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.6 + r * 1.3)}" fill="${C.oroClaro}" opacity="${f(0.35 + r * 0.6)}"/>`;
  }
  return s;
}

// Nube grabada: bollos con contorno cobre y líneas concéntricas.
// Cúmulo: una base ancha de bollos y bollos más grandes encima, como una nube de grabado.
// El filtro nubeF les deforma el borde para que parezcan dibujados a mano.
function nube(cx, cy, ancho, rnd) {
  const filas = [];
  const n = Math.max(3, Math.round(ancho / 48));
  const base = [], medio = [], cima = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    base.push([cx - ancho / 2 + t * ancho, cy - 14 - rnd() * 6, ancho / n * 0.75 + rnd() * 8, 16 + rnd() * 6]);
  }
  const m = Math.max(2, n - 2);
  for (let i = 0; i < m; i++) {
    const t = m === 1 ? 0.5 : i / (m - 1);
    const w = ancho * 0.62;
    medio.push([cx - w / 2 + t * w + (rnd() - 0.5) * 10, cy - 34 - rnd() * 8, 26 + rnd() * 12, 22 + rnd() * 8]);
  }
  cima.push([cx + (rnd() - 0.5) * ancho * 0.2, cy - 58 - rnd() * 10, 30 + rnd() * 10, 26 + rnd() * 6]);
  if (ancho > 260) cima.push([cx + ancho * 0.18, cy - 48, 24 + rnd() * 8, 20 + rnd() * 6]);
  filas.push(cima, medio, base);
  let fondo = '', trazos = '';
  for (const fila of filas) for (const [x, y, rx, ry] of fila) {
    fondo += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}"/>`;
    for (let k = 0; k < 4; k++) {
      const a = rx - k * 6, b = ry - k * 5;
      if (a < 8 || b < 5) break;
      trazos += `<path d="M${f(x - a * 0.95)} ${f(y + b * 0.1)}A${f(a)} ${f(b)} 0 0 1 ${f(x + a * 0.7)} ${f(y - b * 0.7)}" stroke-opacity="${f(0.85 - k * 0.17)}"/>`;
    }
  }
  return `<g filter="url(#nubeF)"><g fill="url(#nubeG)" stroke="${C.cobre}" stroke-width=".8" stroke-opacity=".5">${fondo}</g><g fill="none" stroke="${C.oro}" stroke-width="1.1" stroke-linecap="round">${trazos}</g></g>`;
}

const defs = (extra = '') => `<defs>
<linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#081A2A"/><stop offset=".34" stop-color="#0D2840"/><stop offset=".54" stop-color="${C.noche}"/>
  <stop offset=".66" stop-color="#5E5A48"/><stop offset=".77" stop-color="#D9BC86"/><stop offset="1" stop-color="${C.perg}"/>
</linearGradient>
<linearGradient id="bajo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.perg}" stop-opacity="0"/><stop offset=".55" stop-color="${C.perg}" stop-opacity=".85"/><stop offset="1" stop-color="${C.perg}"/></linearGradient>
<filter id="nubeF" x="-10%" y="-40%" width="120%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".03 .07" numOctaves="3" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="16" xChannelSelector="R" yChannelSelector="G"/></filter>
<radialGradient id="oroE" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${C.crema}"/><stop offset=".35" stop-color="${C.oroClaro}"/><stop offset="1" stop-color="${C.oro}"/></radialGradient>
<radialGradient id="oroD" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#FFE9B0"/><stop offset=".45" stop-color="${C.oroClaro}"/><stop offset=".85" stop-color="${C.oro}"/><stop offset="1" stop-color="${C.cobre}"/></radialGradient>
<linearGradient id="nubeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7E7C2"/><stop offset=".6" stop-color="#EBD2A0"/><stop offset="1" stop-color="#E2C48C"/></linearGradient>
<radialGradient id="brillo" cx="50%" cy="78%" r="60%"><stop offset="0" stop-color="${C.oroClaro}" stop-opacity=".45"/><stop offset="1" stop-color="${C.oroClaro}" stop-opacity="0"/></radialGradient>
<filter id="papel" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .4  0 0 0 0 .2  0 0 0 .3 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
${extra}
</defs>`;

// Tarjeta 800×480: cielo azul arriba, nubes doradas y pergamino abajo.
function tarjeta(nombre, semilla, motivo, { extraDefs = '' } = {}) {
  const rnd = azar(semilla);
  const W = 800, H = 480;
  const atras = [nube(70, 384, 260, rnd), nube(730, 378, 250, rnd), nube(330, 404, 230, rnd), nube(520, 400, 230, rnd)].join('');
  const adelante = [nube(170, 448, 300, rnd), nube(620, 452, 320, rnd), nube(400, 466, 260, rnd)].join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
${defs(extraDefs)}
<rect width="${W}" height="${H}" fill="url(#fondo)"/>
<rect width="${W}" height="${H}" fill="url(#brillo)"/>
${cielo(rnd, W, H)}
${motivo}
${atras}
<rect y="372" width="${W}" height="108" fill="url(#bajo)"/>
${adelante}
<rect y="452" width="${W}" height="28" fill="url(#bajo)"/>
<rect width="${W}" height="${H}" filter="url(#papel)" fill="#000"/>
</svg>`;
  fs.writeFileSync(path.join(SALIDA, `${nombre}.svg`), svg);
}

// Sol grabado: disco y rayos alternados rectos y ondulados.
function sol(cx, cy, r, { rayos = 24, largo = 1.9 } = {}) {
  let s = '';
  for (let i = 0; i < rayos; i++) {
    const a = (i / rayos) * Math.PI * 2;
    const L = r * (i % 2 ? largo * 0.72 : largo);
    const ancho = (i % 2 ? 0.07 : 0.1);
    const p = (rr, da) => [cx + rr * Math.cos(a + da), cy + rr * Math.sin(a + da)];
    const [x1, y1] = p(r * 0.92, -ancho), [x2, y2] = p(L, 0), [x3, y3] = p(r * 0.92, ancho);
    if (i % 2) {
      const [mx, my] = p((r + L) / 2, ancho * 0.9);
      s += `<path d="M${f(x1)} ${f(y1)}Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}Q${f(mx)} ${f(my)} ${f(x3)} ${f(y3)}Z" fill="url(#oroD)" stroke="${C.cobre}" stroke-width=".8"/>`;
    } else {
      s += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}Z" fill="url(#oroD)" stroke="${C.cobre}" stroke-width=".8"/>`;
    }
  }
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#oroD)" stroke="${C.cobre}" stroke-width="1.4"/>`;
  for (let k = 1; k <= 4; k++) s += `<circle cx="${cx}" cy="${cy}" r="${f(r - k * r * 0.17)}" fill="none" stroke="${C.cobre}" stroke-opacity="${f(0.5 - k * 0.08)}" stroke-width=".8"/>`;
  return s;
}

// Media luna con cráteres grabados.
function mediaLuna(cx, cy, r, giro = 0, lado = 1) {
  const id = `ml${Math.round(cx)}`;
  let crat = '';
  const rnd = azar(cx * 7 + cy);
  for (let i = 0; i < 9; i++) {
    const a = lado > 0 ? Math.PI * (0.6 + rnd() * 0.8) : Math.PI * (-0.4 + rnd() * 0.8), rr = r * (0.55 + rnd() * 0.35);
    crat += `<circle cx="${f(cx + rr * Math.cos(a))}" cy="${f(cy + rr * Math.sin(a) * 1.0)}" r="${f(2 + rnd() * r * 0.07)}" fill="none" stroke="${C.cobre}" stroke-width=".8" stroke-opacity=".8"/>`;
  }
  return `<defs><mask id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/><circle cx="${f(cx + lado * r * 0.45)}" cy="${f(cy - r * 0.18)}" r="${f(r * 0.86)}" fill="#000"/></mask></defs>
<g transform="rotate(${giro} ${cx} ${cy})"><g mask="url(#${id})"><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#oroD)"/>${crat}</g>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.cobre}" stroke-width="1.2" mask="url(#${id})"/></g>`;
}

// 1. Calendario astral: órbitas elípticas con planetas.
{
  let m = '';
  const cx = 400, cy = 205;
  [[300, 86], [225, 64], [150, 43], [85, 25]].forEach(([rx, ry], i) => {
    m += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${C.oro}" stroke-width="${i ? 1.2 : 1.6}" stroke-opacity=".85" transform="rotate(-7 ${cx} ${cy})"/>`;
  });
  m += `<circle cx="${cx}" cy="${cy}" r="70" fill="url(#brillo)"/>`;
  m += sol(cx, cy, 34, { rayos: 16, largo: 1.6 });
  const planeta = (rx, ry, ang, r) => {
    const a = (ang * Math.PI) / 180, rot = (-7 * Math.PI) / 180;
    const x = rx * Math.cos(a), y = ry * Math.sin(a);
    const px = cx + x * Math.cos(rot) - y * Math.sin(rot), py = cy + x * Math.sin(rot) + y * Math.cos(rot);
    return `<circle cx="${f(px)}" cy="${f(py)}" r="${r}" fill="url(#oroD)" stroke="${C.cobre}" stroke-width="1"/><path d="M${f(px - r * 0.6)} ${f(py - r * 0.2)}A${r} ${r} 0 0 1 ${f(px + r * 0.3)} ${f(py - r * 0.75)}" fill="none" stroke="${C.crema}" stroke-opacity=".7"/>`;
  };
  m += planeta(300, 86, 200, 15) + planeta(225, 64, 330, 11) + planeta(150, 43, 120, 8) + planeta(85, 25, 20, 6) + planeta(300, 86, 20, 9);
  tarjeta('calendario', 11, m);
}

// 2. Compatibilidad: el sol y la luna abrazados.
tarjeta('compatibilidad', 23, `<circle cx="400" cy="200" r="150" fill="url(#brillo)"/>${sol(320, 205, 64, { rayos: 28, largo: 1.75 })}${mediaLuna(500, 195, 96, 12, -1)}`);

// 3. Carta natal: rueda zodiacal decorativa.
{
  const cx = 400, cy = 250, R = 205;
  const G = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
  let m = `<circle cx="${cx}" cy="${cy}" r="${R + 20}" fill="url(#brillo)"/>`;
  [R, R - 6, R - 44, R - 50, R - 110, 40].forEach((r, i) => { m += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.oro}" stroke-width="${i % 2 ? 0.8 : 1.4}"/>`; });
  for (let d = 0; d < 360; d += 5) {
    const a = (d * Math.PI) / 180, l = d % 30 === 0 ? 14 : 6;
    m += `<line x1="${f(cx + (R - 6) * Math.cos(a))}" y1="${f(cy + (R - 6) * Math.sin(a))}" x2="${f(cx + (R - 6 - l) * Math.cos(a))}" y2="${f(cy + (R - 6 - l) * Math.sin(a))}" stroke="${C.oro}" stroke-width=".8"/>`;
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180, b = ((i * 30 + 15) * Math.PI) / 180;
    m += `<line x1="${f(cx + 40 * Math.cos(a))}" y1="${f(cy + 40 * Math.sin(a))}" x2="${f(cx + (R - 50) * Math.cos(a))}" y2="${f(cy + (R - 50) * Math.sin(a))}" stroke="${C.oro}" stroke-width=".9" stroke-opacity=".8"/>`;
    m += `<text x="${f(cx + (R - 27) * Math.cos(b))}" y="${f(cy + (R - 27) * Math.sin(b))}" text-anchor="middle" dominant-baseline="central" font-family="'Apple Symbols','Segoe UI Symbol','Noto Sans Symbols',serif" font-size="22" fill="${C.oroClaro}">${G[(17 - i) % 12]}&#xFE0E;</text>`;
  }
  m += estrella(cx, cy, 26) + `<circle cx="${cx}" cy="${cy}" r="4" fill="${C.crema}"/>`;
  tarjeta('carta-natal', 37, m);
}

// 4. Tarot Lenormand: tres cartas en abanico, corazón en la del medio.
{
  const carta = (x, y, rot, adentro) => `<g transform="translate(${x} ${y}) rotate(${rot})">
<rect x="-62" y="-92" width="124" height="184" rx="8" fill="#F3E2BE" stroke="${C.cobre}" stroke-width="1.6"/>
<rect x="-53" y="-83" width="106" height="166" rx="4" fill="none" stroke="${C.oro}" stroke-width="1.2"/>
<rect x="-48" y="-78" width="96" height="156" rx="3" fill="none" stroke="${C.oro}" stroke-width=".6" stroke-opacity=".7"/>
${adentro}</g>`;
  const corazon = `<path d="M0 34C-34 8-42-8-34-22c8-13 26-12 34 4 8-16 26-17 34-4 8 14 0 30-34 56z" fill="#A8432F" stroke="${C.cobreOsc}" stroke-width="1.2"/><path d="M-22-14c4-6 12-6 16 0" fill="none" stroke="#F3B6A0" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
  const ancla = `<g fill="none" stroke="${C.cobreOsc}" stroke-width="3" stroke-linecap="round"><circle cx="0" cy="-34" r="8"/><path d="M0-26V36M-18-14H18M-32 14c6 20 20 26 32 26s26-6 32-26"/></g>`;
  const estrellaC = estrella(0, 0, 38) + `<circle r="5" fill="${C.cobreOsc}"/>`;
  tarjeta('tarot', 53, `<circle cx="400" cy="210" r="190" fill="url(#brillo)"/>${carta(285, 228, -16, ancla)}${carta(515, 228, 16, estrellaC)}${carta(400, 206, 0, corazon)}`);
}

// 5. Sol de la portada (fondo transparente).
{
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${defs()}${sol(300, 300, 120, { rayos: 32, largo: 2.3 })}</svg>`;
  fs.writeFileSync(path.join(SALIDA, 'sol.svg'), svg);
}

// 6. Nubes de la portada (fondo transparente, banda ancha que se funde con el pergamino).
{
  const rnd = azar(91);
  let atras = '', adelante = '';
  for (let i = 0; i < 8; i++) atras += nube(60 + i * 250 + rnd() * 70, 205 + rnd() * 30, 200 + rnd() * 140, rnd);
  for (let i = 0; i < 7; i++) adelante += nube(170 + i * 280 + rnd() * 60, 262 + rnd() * 14, 300 + rnd() * 120, rnd);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1900 280" width="1900" height="280" preserveAspectRatio="xMidYMax slice">${defs()}
${atras}${adelante}<rect y="230" width="1900" height="50" fill="url(#bajo)"/></svg>`;
  fs.writeFileSync(path.join(SALIDA, 'nubes.svg'), svg);
}

console.log(`Ilustraciones generadas en ${path.relative(RAIZ, SALIDA)}/`);
