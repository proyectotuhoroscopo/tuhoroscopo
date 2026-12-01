// Genera las imágenes para compartir (1200×630) de public/img/og con la identidad de la marca.
// No corre en el build: se usa a mano cuando cambia el diseño. Necesita Google Chrome instalado (macOS).
//   node herramientas/imagenes-og.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SIGNOS } from '../src/data/signos.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = path.join(RAIZ, 'public/img/og');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Paleta del manual de identidad (Medianoche dorada).
const C = { noche: '#101D2C', profundo: '#203247', marfil: '#F5EFE4', dorado: '#C9A66B', gris: '#A9BACB', linea: '#43566A' };
const ELEMENTO = { fuego: '#D68B73', tierra: '#A6B77B', aire: '#A7BFD4', agua: '#76B5B4' };
const VS = '︎';
const orden = Object.keys(SIGNOS);

// Estrellas fijas (pseudoaleatorias, siempre iguales), pocas y tenues.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const estrellas = Array.from({ length: 70 }, () => `<circle cx="${(rnd() * 1200).toFixed(0)}" cy="${(rnd() * 630).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="${C.marfil}" opacity="${(rnd() * 0.4 + 0.12).toFixed(2)}"/>`).join('');

const rueda = (destacado) => orden.map((id, i) => {
  const a = (i / 12) * 2 * Math.PI - Math.PI / 2;
  const x = Math.cos(a) * 205, y = Math.sin(a) * 205;
  const on = id === destacado || !destacado;
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="${id === destacado ? 46 : 34}" fill="${on ? ELEMENTO[SIGNOS[id].elemento] : C.linea}">${SIGNOS[id].simbolo}${VS}</text>`;
}).join('');

// Marcas finas de los 360°, como en un atlas antiguo.
const marcas = Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * 2 * Math.PI, r1 = 250, r2 = i % 6 === 0 ? 238 : 244;
  return `<line x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(Math.sin(a) * r2).toFixed(1)}" stroke="${C.dorado}" stroke-opacity=".45" stroke-width="1"/>`;
}).join('');

function pagina({ titulo, sub, glifo, color, destacado }) {
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Manrope:wght@400;700&display=block" rel="stylesheet">
<style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:${C.noche}}
.b{position:absolute;inset:0}
.txt{position:absolute;left:72px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center;gap:18px;color:${C.marfil}}
.eb{font:700 21px/1 Manrope,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:${C.dorado}}
h1{font:600 88px/1 'Cormorant Garamond',Georgia,serif;margin:0;text-wrap:balance}
p{font:400 28px/1.4 Manrope,sans-serif;color:${C.gris};margin:0;max-width:20em}
.pie{position:absolute;left:72px;bottom:46px;font:600 30px/1 'Cormorant Garamond',Georgia,serif;color:${C.marfil}}
.pie span{color:${C.dorado}}
.pie i{font:400 20px/1 Manrope,sans-serif;font-style:normal;color:${C.gris};margin-left:16px;letter-spacing:.02em}
.g{font-family:'Apple Symbols','Segoe UI Symbol','Noto Sans Symbols',serif}
</style></head><body>
<svg class="b" width="1200" height="630" viewBox="0 0 1200 630">
${estrellas}
<g transform="translate(905 315)" class="g">
<circle r="250" fill="none" stroke="${C.dorado}" stroke-opacity=".55" stroke-width="1.5"/>
${marcas}
<circle r="160" fill="none" stroke="${C.linea}" stroke-width="1.5"/>
${rueda(destacado)}
${glifo ? `<text y="8" text-anchor="middle" dominant-baseline="central" font-size="170" fill="${color}">${glifo}${VS}</text>` : `<text y="0" text-anchor="middle" dominant-baseline="central" font-size="120" fill="${C.dorado}">✦${VS}</text>`}
</g></svg>
<div class="txt"><div class="eb">${sub[0]}</div><h1>${titulo}</h1><p>${sub[1]}</p></div>
<div class="pie">Tu Horóscopo <span>✦</span><i>tuhoroscopo.com.ar</i></div>
</body></html>`;
}

const piezas = [['sitio', pagina({ titulo: 'Horóscopo de hoy', sub: ['Los 12 signos · cada día', 'Amor, dinero y salud según la posición real de la Luna y los planetas.'] })]];
for (const id of orden) {
  const s = SIGNOS[id];
  piezas.push([id, pagina({ titulo: `Horóscopo de ${s.nombre} hoy`, sub: [s.fechas, 'Amor, dinero y salud, calculado con el cielo de cada día.'], glifo: s.simbolo, color: ELEMENTO[s.elemento], destacado: id })]);
}
for (const [nombre, html] of piezas) {
  const f = path.join(TMP, `${nombre}.html`), png = path.join(TMP, `${nombre}.png`);
  fs.writeFileSync(f, html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1200,630', '--virtual-time-budget=5000', `--user-data-dir=${path.join(TMP, 'perfil')}`, `--screenshot=${png}`, `file://${f}`], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', path.join(DESTINO, `${nombre}.jpg`)], { stdio: 'ignore' });
}
fs.rmSync(TMP, { recursive: true, force: true });
console.log(`Listo: ${piezas.length} imágenes en public/img/og`);
