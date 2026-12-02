// Páginas del horóscopo semanal, mensual y anual (por signo y la página general de cada período).
import CONFIG from '../../config.mjs';
import { SIGNOS_ORDEN } from '../astro.mjs';
import { SIGNOS, PLANETA_NOMBRE, CASA_TEMA } from '../data/signos.mjs';
import { pagina, adSlot, esc, bloqueInstagram } from './layout.mjs';
import { medallon, fmt, rangoSigno, estrellas, pestanasSigno, textoEvento } from './pages.mjs';

const N = (id) => SIGNOS[id].nombre;
const diaLargo = (d) => { const t = fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
const diaCorto = (d) => fmt(d, { weekday: 'short', day: 'numeric', month: 'short' });
const mes = (d) => fmt(d, { month: 'long' });
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const primeraOracion = (t) => t.split(/(?<=\.)\s/)[0];
const lista = (xs) => xs.join(', ').replace(/, ([^,]*)$/, ' y $1');

// Rutas de cada período.
export const rutaPeriodo = (ctx, tipo, id) => {
  const sufijo = tipo === 'semana' ? 'semanal' : tipo === 'mes' ? 'mensual' : String(ctx.anual.anio);
  return id ? `horoscopo/${id}-${sufijo}.html` : `horoscopo-${sufijo}.html`;
};
const datosDe = (ctx, tipo) => (tipo === 'semana' ? ctx.semana : tipo === 'mes' ? ctx.mes : ctx.anual);

// Nombres para títulos: "Horóscopo semanal", "Horóscopo mensual", "Horóscopo 2027".
const nombre = (ctx, tipo) => (tipo === 'semana' ? 'Horóscopo semanal' : tipo === 'mes' ? 'Horóscopo mensual' : `Horóscopo ${ctx.anual.anio}`);

// ---------- Bloques ----------
function diasDestacados(d, tipo) {
  const palabra = tipo === 'semana' ? 'de la semana' : 'del mes';
  return `<section class="section dias-sec">
    <h2>Días destacados ${palabra}</h2>
    <ul class="dias">${d.mejores.map((x) => `<li class="dia bueno"><b>${diaLargo(x.fecha)}</b><span>${esc(x.motivo[0].toUpperCase() + x.motivo.slice(1))}.</span></li>`).join('')}</ul>
    <p class="dias-calma"><b>Para ir con calma:</b> ${lista(d.calma.map((x) => diaLargo(x.fecha).toLowerCase()))}.</p>
  </section>`;
}

function cieloDelPeriodo(d, tipo, nombreSigno) {
  if (!d.eventos.length) return '';
  return `<section class="section">
    <h2>El cielo ${tipo === 'semana' ? 'de la semana' : 'del mes'} para ${nombreSigno}</h2>
    <div class="table-wrap"><table><tbody>${d.eventos.map((e) => `<tr><td class="num">${diaCorto(e.fecha)}</td><td>${esc(e.texto)}</td></tr>`).join('')}</tbody></table></div>
  </section>`;
}

function clavesDelAnio(ctx, d) {
  const A = ctx.anual.datos;
  const filas = [
    ...d.jupiter.map((t) => ['Júpiter, crecimiento', `En ${N(t.signo)}, tu casa ${t.casa} (${CASA_TEMA[t.casa]}), ${A.rango(t)}.`]),
    ...d.saturno.map((t) => ['Saturno, compromiso', `En ${N(t.signo)}, tu casa ${t.casa} (${CASA_TEMA[t.casa]}), ${A.rango(t)}.`]),
    ...d.eclipses.map((e) => [`Eclipse ${e.tipo}`, `${diaLargo(e.fecha)}, en ${N(e.signo)}: tu casa ${e.casa} (${CASA_TEMA[e.casa]}).`]),
    ...A.mercurioRetro.map((r) => ['Mercurio retrógrado', `${A.rango(r)[0].toUpperCase()}${A.rango(r).slice(1)}, en ${N(r.signo)}.`]),
    ...A.venusRetro.map((r) => ['Venus retrógrado', `${A.rango(r)[0].toUpperCase()}${A.rango(r).slice(1)}, en ${N(r.signo)}.`]),
    ...A.marteRetro.map((r) => ['Marte retrógrado', `${A.rango(r)[0].toUpperCase()}${A.rango(r).slice(1)}, en ${N(r.signo)}.`]),
    ['Mejores meses para el amor', d.mesesAmor.length ? `${cap(lista(d.mesesAmor.map(mes)))}.` : 'Sin meses que se destaquen: el amor se construye con constancia todo el año.'],
    ['Meses con empuje en el trabajo', d.mesesTrabajo.length ? `${cap(lista(d.mesesTrabajo.map(mes)))}.` : 'Sin meses que se destaquen: avanza paso a paso.'],
    ['Tu temporada', `Del ${fmt(d.temporada.inicio, { day: 'numeric', month: 'long' })} al ${fmt(new Date(d.temporada.fin.getTime() - 864e5), { day: 'numeric', month: 'long' })}.`],
  ];
  return `<section class="section">
    <h2>Claves de tu ${ctx.anual.anio}</h2>
    <div class="table-wrap"><table class="claves"><tbody>${filas.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>
  </section>`;
}

// ---------- Página de un signo ----------
export function paginaSignoPeriodo(ctx, id, tipo) {
  const P = datosDe(ctx, tipo);
  const s = SIGNOS[id];
  const h = P.textos[id];
  const d = P.datos.signos[id];
  const titulo = tipo === 'semana' ? `Horóscopo semanal de ${s.nombre}` : tipo === 'mes' ? `Horóscopo mensual de ${s.nombre}` : `Horóscopo ${P.anio} de ${s.nombre}`;
  const sufijo = rutaPeriodo(ctx, tipo, id).split('/')[1];

  const contenido = `
<div class="wrap narrow">
  <section class="sign-hero">
    <div class="crumbs"><a href="../index.html">Horóscopo</a> › <a href="../${rutaPeriodo(ctx, tipo)}">${nombre(ctx, tipo)}</a> › ${s.nombre}</div>
    <div class="head">${medallon(id, 'grande')}
      <div><h1>${titulo}</h1><p class="date">${esc(P.etiqueta)} · ${rangoSigno(ctx, id)}</p></div></div>
    ${pestanasSigno(ctx, id, tipo)}
    <p class="verdict">${esc(h.titular)}</p>
    <div class="prose"><p>${esc(h.general)}</p></div>
    ${d.puntajes ? `<div class="scores">
      <div class="score"><div class="l">Amor</div>${estrellas(d.puntajes.amor)}</div>
      <div class="score"><div class="l">Dinero</div>${estrellas(d.puntajes.dinero)}</div>
      <div class="score"><div class="l">Salud</div>${estrellas(d.puntajes.salud)}</div>
    </div>` : ''}
  </section>

  <div class="areas"${d.puntajes ? '' : ' style="margin-top:28px"'}>
    <div class="area"><h2>Amor</h2><p>${esc(h.amor)}</p></div>
    <div class="area"><h2>Dinero y trabajo</h2><p>${esc(h.dinero)}</p></div>
    ${adSlot(`dentro del horóscopo ${tipo}`)}
    <div class="area"><h2>Salud y bienestar</h2><p>${esc(h.salud)}</p></div>
  </div>

  <p class="advice" style="margin-top:28px">${esc(h.consejo)}</p>

  ${tipo === 'anio' ? clavesDelAnio(ctx, d) : `${diasDestacados(d, tipo)}${cieloDelPeriodo(d, tipo, s.nombre)}`}

  ${bloqueInstagram(`${s.nombre} en Instagram`, 'Recibe cada día tu mensaje y lo que trae el cielo. Síguenos y compártelo con quien quieras.')}

  <section class="section">
    <h2>${nombre(ctx, tipo)} de los otros signos</h2>
    <ul class="medallones chicos">${SIGNOS_ORDEN.map((o) => `<li><a class="medallon" href="${o}-${sufijo.split('-').slice(1).join('-')}"${o === id ? ' aria-current="page"' : ''}>${medallon(o)}<span class="n">${N(o)}</span></a></li>`).join('')}</ul>
  </section>
</div>`;

  const cuando = tipo === 'semana' ? P.etiquetaCorta : tipo === 'mes' ? P.etiquetaCorta : String(P.anio);
  return pagina({
    titulo: tipo === 'anio'
      ? `${titulo}: amor, dinero y salud | ${CONFIG.nombre}`
      : `${titulo}: ${cuando} | ${CONFIG.nombre}`,
    descripcion: `${titulo} (${P.etiqueta.toLowerCase()}): amor, dinero, salud${tipo === 'anio' ? ', mejores meses y fechas clave' : ' y días destacados'}, según el cielo real. ${h.titular}.`,
    ruta: rutaPeriodo(ctx, tipo, id), base: '../', seccion: 'inicio', contenido, actualizado: ctx.actualizado,
    jsonld: {
      '@type': 'Article', headline: titulo, description: h.titular,
      datePublished: P.publicado, dateModified: P.publicado, inLanguage: CONFIG.idioma,
      image: `${CONFIG.url}/img/og/${id}.jpg`,
      mainEntityOfPage: `${CONFIG.url}/${rutaPeriodo(ctx, tipo, id).replace(/\.html$/, '')}`,
      author: { '@id': `${CONFIG.url}/#org` }, publisher: { '@type': 'Organization', '@id': `${CONFIG.url}/#org`, name: CONFIG.nombre, url: `${CONFIG.url}/` },
    },
  });
}

// ---------- Página general del período ----------
const INTRO = {
  semana: (P) => `Las predicciones de la ${P.etiqueta.toLowerCase()} para los 12 signos: cómo te van a ir el amor, el dinero y la salud, y qué días aprovechar. Están calculadas con la posición real de la Luna y los planetas, y se renuevan cada lunes.`,
  mes: (P) => `El horóscopo de ${P.etiqueta.toLowerCase()} para los 12 signos: el clima del mes en el amor, el trabajo y la salud, los días destacados y las fases de la Luna. Se calcula con el cielo real y se renueva el primer día de cada mes.`,
  anio: (P) => `Qué trae ${P.anio} para cada signo: por dónde pasan Júpiter y Saturno, cuándo caen los eclipses y los retrógrados, y cuáles son los mejores meses para el amor y el trabajo. Todo calculado con las efemérides reales del año.`,
};

function cieloGeneralAnio(ctx) {
  const A = ctx.anual.datos;
  const filas = [
    ...A.jupiter.map((t) => ['Júpiter', `En ${N(t.signo)}, ${A.rango(t)}.`]),
    ...A.saturno.map((t) => ['Saturno', `En ${N(t.signo)}, ${A.rango(t)}.`]),
    ...A.eclipses.map((e) => [`Eclipse ${e.tipo} ${e.detalle}`, `${diaLargo(e.fecha)}, en ${N(e.signo)}.`]),
    ...A.mercurioRetro.map((r) => ['Mercurio retrógrado', `${cap(A.rango(r))}, en ${N(r.signo)}.`]),
    ...A.venusRetro.map((r) => ['Venus retrógrado', `${cap(A.rango(r))}, en ${N(r.signo)}.`]),
    ...A.marteRetro.map((r) => ['Marte retrógrado', `${cap(A.rango(r))}, en ${N(r.signo)}.`]),
  ];
  return `<section class="section"><h2>Las fechas clave de ${ctx.anual.anio}</h2>
    <div class="table-wrap"><table class="claves"><tbody>${filas.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

export function paginaPeriodoIndice(ctx, tipo) {
  const P = datosDe(ctx, tipo);
  const titulo = nombre(ctx, tipo);
  const otros = ['semana', 'mes', 'anio'].filter((t) => t !== tipo);

  const contenido = `
<section class="section"><div class="wrap">
  <div class="eyebrow">${esc(P.etiqueta)}</div>
  <h1 style="font:600 clamp(2.3rem,4.8vw,3.2rem)/1.04 var(--font-display);margin:8px 0 10px">${titulo}${tipo === 'anio' ? '' : `: ${esc(P.etiquetaCorta)}`}</h1>
  <p class="lead">${esc(INTRO[tipo](P))}</p>
  <nav class="chips periodos" aria-label="Período"><a href="index.html">Hoy</a>${['semana', 'mes', 'anio'].map((t) => `<a href="${rutaPeriodo(ctx, t)}"${t === tipo ? ' aria-current="page"' : ''}>${nombre(ctx, t)}</a>`).join('')}</nav>
  <div class="signs" style="margin-top:22px">
  ${SIGNOS_ORDEN.map((id) => {
    const h = P.textos[id];
    return `<a class="sign-card ${SIGNOS[id].elemento}" data-signo="${id}" href="${rutaPeriodo(ctx, tipo, id)}">
      ${medallon(id, 'g')}<h3>${N(id)}</h3><span class="d">${rangoSigno(ctx, id)}</span>
      <p class="t">${esc(h.titular)}</p><p class="s">${esc(primeraOracion(h.general))}</p></a>`;
  }).join('')}
  </div>
  ${adSlot(`horóscopo ${tipo}`, 'ad-wide')}
  ${tipo === 'anio' ? cieloGeneralAnio(ctx) : P.datos.eventos.length ? `<section class="section"><h2>El cielo ${tipo === 'semana' ? 'de la semana' : 'del mes'}</h2>
    <div class="table-wrap"><table><tbody>${P.datos.eventos.map((e) => `<tr><td class="num">${diaCorto(e.fecha)}</td><td>${esc(textoEvento(e))}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
  ${bloqueInstagram('Síguenos en Instagram', 'Cada día publicamos el cielo, la Luna y los mensajes para los 12 signos. Súmate a la comunidad.')}
  <p class="lead" style="margin-top:28px">También puedes leer el ${otros.map((t) => `<a href="${rutaPeriodo(ctx, t)}">${nombre(ctx, t).toLowerCase()}</a>`).join(' y el ')}.</p>
</div></section>`;

  return pagina({
    titulo: tipo === 'anio'
      ? `${titulo}: predicciones para todos los signos | ${CONFIG.nombre}`
      : `${titulo} ${P.etiquetaCorta}: todos los signos | ${CONFIG.nombre}`,
    descripcion: tipo === 'anio'
      ? `${titulo} para los 12 signos: amor, dinero, salud, mejores meses, eclipses y retrógrados del año, calculados con el cielo real.`
      : `${titulo} (${P.etiqueta.toLowerCase()}) para los 12 signos: amor, dinero, salud y días destacados según la posición real de la Luna y los planetas.`,
    ruta: rutaPeriodo(ctx, tipo), seccion: 'inicio', contenido, actualizado: ctx.actualizado,
  });
}
