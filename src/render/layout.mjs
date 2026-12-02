// Estructura común de todas las páginas.
import CONFIG from '../../config.mjs';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Variación de texto para que los símbolos del zodíaco no se dibujen como emoji en celulares.
export const g = (s) => `${s}︎`;

const FUENTES = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap';

// Estrella de cuatro puntas con rayos secundarios (marca).
export const ESTRELLA = `<svg class="estrella" viewBox="0 0 64 64" aria-hidden="true"><g fill="#D4A24A"><path d="M32 0L36 28L64 32L36 36L32 64L28 36L0 32L28 28Z"/><path d="M32 14L33.6 30.4L50 32L33.6 33.6L32 50L30.4 33.6L14 32L30.4 30.4Z" transform="rotate(45 32 32)" opacity=".75"/></g><circle cx="32" cy="32" r="3.2" fill="#FFF8E6"/></svg>`;

const NAV = [
  ['index.html', 'Horóscopo', 'inicio'],
  ['luna-hoy.html', 'Luna hoy', 'luna'],
  ['calendario-astral.html', 'Calendario astral', 'calendario'],
  ['compatibilidad.html', 'Compatibilidad', 'compat'],
  ['carta-natal.html', 'Carta natal', 'natal'],
  ['tarot-lenormand.html', 'Tarot', 'tarot'],
];

// Google Analytics: páginas vistas automáticas y un evento por cada clic en un link del sitio,
// con la zona donde estaba (menú, pie, tarjeta de signo, etc.) para saber qué se usa más.
const analytics = (id) => `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
<script>
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('js',new Date());gtag('config','${id}');
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.origin!==location.origin)return;
var s=a.closest('section'),t=s&&s.querySelector('h1,h2');
var z=a.closest('header')?'menu':a.closest('footer')?'pie':a.classList[0]||(t?t.textContent.trim().slice(0,40):'contenido');
gtag('event','clic_interno',{destino:a.pathname,zona:z});});
</script>`;

// Sin cuenta de AdSense no se muestra nada; con `--demo-ads` se ven los espacios reservados.
const verEspacios = typeof process !== 'undefined' && process.argv.includes('--demo-ads');
function adSlot(nombre, clase = '') {
  if (CONFIG.adsenseClient) {
    return `<div class="ad-live ${clase}"><ins class="adsbygoogle" style="display:block" data-ad-client="${CONFIG.adsenseClient}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;
  }
  return verEspacios ? `<div class="ad ${clase}" aria-hidden="true">Espacio publicitario · ${esc(nombre)}</div>` : '';
}
export { adSlot };
// Enlaces que dependen de la fecha (el año del horóscopo anual). Los completa build.mjs.
export const ENLACES = { anio: null };

// Instagram: logo (dibujo simple de la cámara) y bloque para invitar a seguir la cuenta.
export const IG_URL = CONFIG.instagram ? `https://www.instagram.com/${CONFIG.instagram}/` : '';
export const IG_ICONO = `<svg class="ig" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.6" cy="6.4" r="1.25" fill="currentColor" stroke="none"/></svg>`;
export function bloqueInstagram(titulo, texto) {
  if (!IG_URL) return '';
  return `<aside class="ig-cta" aria-label="Instagram">
  <span class="ig-disco">${IG_ICONO}</span>
  <div class="ig-txt"><h2>${titulo}</h2><p>${texto}</p></div>
  <a class="btn" href="${IG_URL}" target="_blank" rel="noopener">Seguir @${CONFIG.instagram}</a>
</aside>`;
}

/**
 * opts: { titulo, descripcion, ruta, base, seccion, contenido, css, fragmento, jsonld }
 * - base: prefijo relativo hasta la raíz ('' o '../')
 * - fragmento: true para la página principal del artifact (sin doctype/html/head/body)
 */
// Secciones que agrupan páginas, para las migas de pan que lee Google.
const PADRES = { 'compatibilidad/': ['Compatibilidad', 'compatibilidad'], 'lenormand/': ['Tarot Lenormand', 'tarot-lenormand'] };

// Datos estructurados: sitio y organización en la portada, migas de pan en el resto.
function datosEstructurados({ ruta, titulo, canonical, jsonld }) {
  const raiz = `${CONFIG.url}/`;
  const org = { '@type': 'Organization', '@id': `${raiz}#org`, name: CONFIG.nombre, url: raiz, ...(IG_URL ? { sameAs: [IG_URL] } : {}) };
  const datos = [];
  if (ruta === 'index.html') {
    datos.push({ '@type': 'WebSite', '@id': `${raiz}#web`, name: CONFIG.nombre, url: raiz, inLanguage: CONFIG.idioma, publisher: { '@id': org['@id'] } }, org);
  } else {
    const padre = Object.entries(PADRES).find(([carpeta]) => ruta.startsWith(carpeta))?.[1];
    const migas = [['Inicio', raiz], ...(padre ? [[padre[0], `${CONFIG.url}/${padre[1]}`]] : []), [titulo.split(' | ')[0].split(':')[0], canonical]];
    datos.push({ '@type': 'BreadcrumbList', itemListElement: migas.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  }
  if (jsonld) datos.push(jsonld);
  return datos.map((d) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...d })}</script>`).join('\n');
}

export function pagina(opts) {
  const { titulo, descripcion, ruta, base = '', seccion, contenido, css, fragmento, jsonld, actualizado } = opts;
  const canonical = `${CONFIG.url}/${ruta.replace(/index\.html$/, '').replace(/\.html$/, '')}`;
  // Imagen para compartir: la del signo en sus páginas, la general en el resto.
  const imagen = `${CONFIG.url}/img/og/${ruta.match(/^horoscopo\/([a-z]+?)(-manana)?\.html$/)?.[1] || 'sitio'}.jpg`;
  const estilos = css ? `<style>${css}</style>` : `<link rel="stylesheet" href="${base}styles.css">`;
  const adsense = CONFIG.adsenseClient
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CONFIG.adsenseClient}" crossorigin="anonymous"></script>` : '';
  // En la demo publicada, la pestaña muestra el nombre del sitio.
  const meta = `<title>${esc(fragmento ? CONFIG.nombre : titulo)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="${esc(descripcion)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(CONFIG.nombre)}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="es_AR">
<meta property="og:image" content="${imagen}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(titulo.split(' | ')[0])}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#0F2E47">${ruta === 'index.html' && CONFIG.verificacionFacebook ? `\n<meta name="facebook-domain-verification" content="${esc(CONFIG.verificacionFacebook)}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FUENTES}">
${estilos}
${datosEstructurados({ ruta, titulo, canonical, jsonld })}
${adsense}
${CONFIG.analytics && !fragmento ? analytics(CONFIG.analytics) : ''}`;

  const cuerpo = `<div class="hoja">
<header class="top"><div class="wrap">
  <a class="brand" href="${base}index.html">${ESTRELLA}<span><b>${esc(CONFIG.nombre)}</b><small>${esc(CONFIG.lema)}</small></span></a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span aria-hidden="true">☰</span> Menú</button>
  <nav class="nav" id="menu" aria-label="Secciones">${NAV.map(([href, txt, id]) => `<a href="${base}${href}"${id === seccion ? ' aria-current="page"' : ''}>${txt}</a>`).join('')}${IG_URL ? `<a class="nav-ig" href="${IG_URL}" target="_blank" rel="noopener" aria-label="Instagram @${CONFIG.instagram}">${IG_ICONO}<span>Instagram</span></a>` : ''}</nav>
</div></header>
<script>(function(){var b=document.querySelector('.menu-btn');b.addEventListener('click',function(){var a=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',a);document.body.classList.toggle('menu-abierto',a);});})();</script>
<main>${ruta === 'index.html' ? '' : `<div class="volver-zona"><a class="btn btn-2 volver" href="${base}index.html"><span aria-hidden="true">‹</span> Volver al inicio</a></div>`}${contenido}</main>
<footer class="foot"><div class="wrap">
  <a class="brand" href="${base}index.html">${ESTRELLA}<span><b>${esc(CONFIG.nombre)}</b><small>${esc(CONFIG.lema)}</small></span></a>
  <nav aria-label="Pie">${NAV.map(([href, txt]) => `<a href="${base}${href}">${txt}</a>`).join('')}${ENLACES.anio ? `<a href="${base}horoscopo-semanal.html">Horóscopo semanal</a><a href="${base}horoscopo-mensual.html">Horóscopo mensual</a><a href="${base}horoscopo-${ENLACES.anio}.html">Horóscopo ${ENLACES.anio}</a>` : ''}<a href="${base}privacidad.html">Privacidad</a></nav>
  ${IG_URL ? `<a class="foot-ig" href="${IG_URL}" target="_blank" rel="noopener">${IG_ICONO}<span>Síguenos en Instagram: <b>@${CONFIG.instagram}</b></span></a>` : ''}
  <p style="margin:0">${esc(CONFIG.nombre)} calcula cada día la posición real del Sol, la Luna y los planetas, y a partir de ese cielo escribe el horóscopo de cada signo. Contenido de entretenimiento.</p>
  <p style="margin:0" class="mono">Actualizado: ${esc(actualizado)} (hora de ${esc(CONFIG.pais)})</p>
</div></footer>
</div>`;

  if (fragmento) return `${meta}\n${cuerpo}\n`;
  return `<!doctype html>
<html lang="${CONFIG.idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${meta}
</head>
<body>
${cuerpo}
<script type="module" src="${base}js/src/cliente/mi-signo.mjs"></script>
</body>
</html>
`;
}
