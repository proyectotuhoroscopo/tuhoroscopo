// Horóscopo semanal, mensual y anual. Todo sale del cielo real del período:
// fases lunares, ingresos, retrógrados y eclipses, vistos desde cada signo (casas solares).
// Acá se arma un borrador por reglas; después la IA lo reescribe (ver reescribirPeriodo en ia.mjs).
import CONFIG from '../config.mjs';
import {
  SIGNOS_ORDEN, casaSolar, cieloDelDia, posiciones, proximasFasesLunares, proximosEclipses, eventosPlanetarios, temporadas,
} from './astro.mjs';
import { horoscopoDelDia } from './textgen.mjs';
import { SIGNOS, PLANETA_NOMBRE, CASA_TEMA } from './data/signos.mjs';
import * as T from './data/textos.mjs';

const DIA = 864e5;
const tz = CONFIG.zonaHoraria;
const fmt = (d, o) => new Intl.DateTimeFormat('es-AR', { timeZone: tz, ...o }).format(d);
const diaMes = (d) => fmt(d, { day: 'numeric', month: 'long' });
const diaSemana = (d) => fmt(d, { weekday: 'long', day: 'numeric' });
const mesNombre = (d) => fmt(d, { month: 'long' });
const N = (id) => SIGNOS[id].nombre;

// ---------- Fechas en la zona horaria del sitio ----------
export const claveLocal = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
export function mediodiaLocal(clave) {
  const [y, m, d] = clave.split('-').map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d, 12));
  const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', hour12: false }).format(guess));
  return new Date(guess.getTime() - (h - 12) * 3600000);
}
// Suma días a una clave AAAA-MM-DD sin pasar por la hora local.
const sumarDias = (clave, n) => {
  const [y, m, d] = clave.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const inicioDia = (clave) => new Date(mediodiaLocal(clave).getTime() - 12 * 3600000);

/** Semana de lunes a domingo que contiene la fecha. */
export function semanaDe(clave) {
  const [y, m, d] = clave.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
  const lunes = sumarDias(clave, -((dow + 6) % 7));
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  return { tipo: 'semana', clave: lunes, dias, inicio: inicioDia(lunes), fin: inicioDia(sumarDias(lunes, 7)) };
}

/** Mes calendario que contiene la fecha. */
export function mesDe(clave) {
  const [y, m] = clave.split('-').map(Number);
  const primero = `${y}-${String(m).padStart(2, '0')}-01`;
  const ultimo = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const dias = Array.from({ length: ultimo }, (_, i) => sumarDias(primero, i));
  return { tipo: 'mes', clave: primero.slice(0, 7), dias, inicio: inicioDia(primero), fin: inicioDia(sumarDias(primero, ultimo)) };
}

/** Año del horóscopo anual: desde noviembre ya se muestra el año siguiente, que es lo que la gente busca. */
export function anioObjetivo(clave) {
  const [y, m] = clave.split('-').map(Number);
  return m >= 11 ? y + 1 : y;
}

// ---------- Datos del cielo en el período ----------
function eventosDelPeriodo(inicio, fin) {
  const fases = proximasFasesLunares(new Date(inicio.getTime() - DIA), 20).filter((f) => f.fecha >= inicio && f.fecha < fin);
  const eclipses = proximosEclipses(inicio, fin);
  const planetas = eventosPlanetarios(inicio, fin);
  return { fases, eclipses, planetas };
}

// Puntajes de cada día (los mismos del horóscopo diario) para elegir los días destacados.
function diasConPuntaje(dias) {
  return dias.map((clave) => {
    const cielo = cieloDelDia(mediodiaLocal(clave));
    return { clave, fecha: mediodiaLocal(clave), cielo };
  });
}

const PERSONALES = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

// Texto de un evento visto desde un signo.
function eventoParaSigno(e, signo) {
  const c = casaSolar(signo, e.signo);
  const casa = `tu casa ${c} (${CASA_TEMA[c]})`;
  if (e.tipo === 'fase') return `${e.nombre} en ${N(e.signo)}, en ${casa}`;
  if (e.tipo === 'eclipse') return `Eclipse ${e.clase} ${e.detalle} en ${N(e.signo)}, en ${casa}`;
  const P = PLANETA_NOMBRE[e.body];
  if (e.tipo === 'retro') return `${P} se vuelve retrógrado en ${N(e.signo)}, en ${casa}`;
  if (e.tipo === 'directo') return `${P} retoma la marcha directa en ${N(e.signo)}, en ${casa}`;
  if (e.body === 'Sun') return `El Sol entra en ${N(e.signo)} y empieza a iluminar ${casa}`;
  return `${P} entra en ${N(e.signo)}, ${casa}`;
}

// Lista de eventos del período, ordenada, para la tabla de la página y los datos de la IA.
function listaEventos({ fases, eclipses, planetas }) {
  return [
    ...fases.map((f) => ({ fecha: f.fecha, tipo: 'fase', nombre: f.nombre, id: f.id, signo: f.signo })),
    ...eclipses.map((e) => ({ fecha: e.fecha, tipo: 'eclipse', clase: e.tipo, detalle: e.detalle, signo: e.signo })),
    ...planetas.filter((e) => e.body === 'Sun' || PERSONALES.includes(e.body) || e.tipo !== 'ingreso'),
  ].sort((a, b) => a.fecha - b.fecha);
}

// PRNG determinístico (mismo período y signo = mismo borrador).
function semilla(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const elegir = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];

const TITULARES = {
  alta: ['La energía está de tu lado', 'Momento de avanzar', 'El cielo te acompaña', 'Viento a favor', 'Tiempo de cosechar'],
  media: ['Paso a paso', 'Tiempo de ordenar', 'Equilibrio y ajustes', 'Constancia ante todo', 'Escucha antes de actuar'],
  baja: ['Ir despacio también es avanzar', 'Paciencia y descanso', 'Mirar hacia adentro', 'Cuida tu energía', 'Menos es más'],
};
const SALUD = {
  alta: ['Tu energía acompaña: es un buen período para sumar movimiento y sostener un hábito nuevo.', 'Te sientes con ánimo y vitalidad. Aprovecha, pero no descuides el descanso.'],
  media: ['Energía pareja: respeta tus horarios de sueño y comida y no te exijas de más.', 'Un poco de aire libre y pausas sin pantallas te ayudan a mantener el equilibrio.'],
  baja: ['Puede haber cansancio acumulado: prioriza el descanso y baja el ritmo cuando lo necesites.', 'Cuida el estrés: respirar, estirarte y dormir bien hacen la diferencia en estos días.'],
};
const FASE_PERIODO = {
  nueva: 'buen momento para sembrar intenciones y empezar algo',
  'cuarto-creciente': 'pide acción para destrabar lo que se frenó',
  llena: 'ilumina resultados y emociones, y puede traer definiciones',
  'cuarto-menguante': 'favorece soltar, ordenar y cerrar pendientes',
};
const FASE_ARTICULO = { nueva: 'La Luna nueva', 'cuarto-creciente': 'El cuarto creciente', llena: 'La Luna llena', 'cuarto-menguante': 'El cuarto menguante' };
const nivelDe = (p) => (p >= 3.8 ? 'alta' : p >= 2.8 ? 'media' : 'baja');
const promedio = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

// ---------- Semana y mes ----------
/**
 * Arma los datos y el borrador por reglas de cada signo para una semana o un mes.
 * Devuelve { periodo, eventos, signos: { id: { borrador, puntajes, mejores, calma, datos, eventos } } }
 */
export function horoscopoPeriodo(periodo, hoy = periodo.dias[0]) {
  const { inicio, fin, dias, tipo } = periodo;
  const sky = diasConPuntaje(dias);
  const ev = eventosDelPeriodo(inicio, fin);
  const eventos = listaEventos(ev);
  const medio = sky[Math.floor(sky.length / 2)].cielo;
  const pos = Object.fromEntries(medio.posiciones.map((p) => [p.body, p]));
  const retros = medio.posiciones.filter((p) => p.retro && ['Mercury', 'Venus', 'Mars'].includes(p.body));
  const palabra = tipo === 'semana' ? 'esta semana' : 'este mes';

  const signos = {};
  for (const id of SIGNOS_ORDEN) {
    const rnd = semilla(`${tipo}:${periodo.clave}:${id}`);
    const diarios = sky.map((d) => ({ ...d, h: horoscopoDelDia(id, d.cielo, d.clave) }));
    const total = (h) => h.puntajes.amor + h.puntajes.dinero + h.puntajes.salud;
    // Los días destacados se eligen entre los que todavía no pasaron.
    const futuros = diarios.filter((d) => d.clave >= hoy);
    const orden = [...(futuros.length >= 3 ? futuros : diarios)].sort((a, b) => total(b.h) - total(a.h) || a.fecha - b.fecha);
    const cuantos = tipo === 'semana' ? 2 : 4;
    const mejores = orden.slice(0, cuantos).sort((a, b) => a.fecha - b.fecha)
      .map((d) => ({ fecha: d.fecha, motivo: `la Luna pasa por ${N(d.cielo.luna.signo)}, tu casa ${d.h.claves.lunaCasa}: ${CASA_TEMA[d.h.claves.lunaCasa]}` }));
    const calma = orden.slice(-Math.max(1, cuantos - 1)).sort((a, b) => a.fecha - b.fecha)
      .map((d) => ({ fecha: d.fecha, motivo: `la Luna pasa por tu casa ${d.h.claves.lunaCasa}: ${CASA_TEMA[d.h.claves.lunaCasa]}` }));
    const puntajes = Object.fromEntries(['amor', 'dinero', 'salud'].map((k) => [k, Math.max(2, Math.min(5, Math.round(promedio(diarios.map((d) => d.h.puntajes[k])))))]));
    const nivel = nivelDe((puntajes.amor + puntajes.dinero + puntajes.salud) / 3);

    const casa = (body) => casaSolar(id, pos[body].signo);
    const cSol = casa('Sun'), cVenus = casa('Venus'), cMarte = casa('Mars'), cJup = casa('Jupiter'), cMerc = casa('Mercury');

    const general = [`${palabra[0].toUpperCase()}${palabra.slice(1)} el Sol recorre tu casa ${cSol}, así que el foco está puesto en ${CASA_TEMA[cSol]}.`];
    for (const f of ev.fases) {
      const c = casaSolar(id, f.signo);
      general.push(`${FASE_ARTICULO[f.id]} del ${diaMes(f.fecha)} cae en tu casa ${c}, la de ${CASA_TEMA[c]}: ${FASE_PERIODO[f.id]}.`);
      if (tipo === 'semana' && general.length > 3) break;
    }
    for (const e of ev.eclipses) general.push(`El eclipse ${e.tipo} del ${diaMes(e.fecha)} mueve tu casa ${casaSolar(id, e.signo)}: cambios en ${CASA_TEMA[casaSolar(id, e.signo)]}.`);
    if (pos.Sun.signo === id) general.push(`Además es tu temporada: con el Sol en ${N(id)}, recargas energía y es buen momento para fijar metas.`);

    const amor = [elegir(rnd, T.AMOR[cVenus])];
    if (pos.Venus.retro) amor.push(T.RETRO.Venus);
    const dinero = [elegir(rnd, T.DINERO[cMarte])];
    if ([2, 6, 10].includes(cJup)) dinero.push(T.JUPITER_BONUS[cJup]);
    if (pos.Mercury.retro) dinero.push(T.RETRO.Mercury);
    if (pos.Mars.retro) dinero.push(T.RETRO.Mars);

    const datos = [
      `Sol en ${N(pos.Sun.signo)}, casa ${cSol} (${CASA_TEMA[cSol]})`,
      `Venus en ${N(pos.Venus.signo)}, casa ${cVenus} (${CASA_TEMA[cVenus]})${pos.Venus.retro ? ', retrógrado' : ''}`,
      `Marte en ${N(pos.Mars.signo)}, casa ${cMarte} (${CASA_TEMA[cMarte]})${pos.Mars.retro ? ', retrógrado' : ''}`,
      `Mercurio en ${N(pos.Mercury.signo)}, casa ${cMerc} (${CASA_TEMA[cMerc]})${pos.Mercury.retro ? ', retrógrado' : ''}`,
      `Júpiter en casa ${cJup} (${CASA_TEMA[cJup]})`,
      ...eventos.map((e) => `${diaMes(e.fecha)}: ${eventoParaSigno(e, id)}`),
      `Mejores días: ${mejores.map((d) => `${diaSemana(d.fecha)} (${d.motivo})`).join('; ')}`,
      `Días para ir con calma: ${calma.map((d) => diaSemana(d.fecha)).join(', ')}`,
    ];

    signos[id] = {
      borrador: {
        titular: elegir(rnd, TITULARES[nivel]),
        general: general.join(' '),
        amor: amor.join(' '),
        dinero: dinero.join(' '),
        salud: elegir(rnd, SALUD[nivelDe(puntajes.salud)]),
        consejo: elegir(rnd, T.CONSEJOS.filter((c) => !/hoy/i.test(c))),
      },
      puntajes, mejores, calma, datos,
      eventos: eventos.map((e) => ({ fecha: e.fecha, texto: eventoParaSigno(e, id), tipo: e.tipo })),
    };
  }
  return { periodo, eventos, cielo: medio, retros, signos };
}

// ---------- Año ----------
// Tramos de un planeta lento a lo largo del año: en qué signo está y desde/hasta cuándo.
function tramos(body, inicio, fin, eventos) {
  const out = [];
  let signo = posiciones(inicio).find((p) => p.body === body).signo;
  let desde = inicio;
  for (const e of eventos.filter((x) => x.body === body && x.tipo === 'ingreso')) {
    out.push({ signo, desde, hasta: e.fecha });
    signo = e.signo; desde = e.fecha;
  }
  out.push({ signo, desde, hasta: fin });
  return out.filter((t) => t.hasta - t.desde > 3 * DIA);
}

// Períodos retrógrados de un planeta en el año.
function retrogrados(body, inicio, fin, eventos) {
  const out = [];
  let abierto = posiciones(inicio).find((p) => p.body === body).retro ? { desde: inicio, signo: posiciones(inicio).find((p) => p.body === body).signo } : null;
  for (const e of eventos.filter((x) => x.body === body && (x.tipo === 'retro' || x.tipo === 'directo'))) {
    if (e.tipo === 'retro') abierto = { desde: e.fecha, signo: e.signo };
    else if (abierto) { out.push({ ...abierto, hasta: e.fecha }); abierto = null; }
  }
  if (abierto) out.push({ ...abierto, hasta: fin });
  return out;
}

const AMOR_MESES = [1, 5, 7];
const TRABAJO_MESES = [10, 1, 2, 6];

/** Horóscopo anual: datos reales del año y borrador por reglas de cada signo. */
export function horoscopoAnual(anio) {
  const inicio = inicioDia(`${anio}-01-01`);
  const fin = inicioDia(`${anio + 1}-01-01`);
  const planetas = eventosPlanetarios(inicio, fin);
  const eclipses = proximosEclipses(inicio, fin);
  const jupiter = tramos('Jupiter', inicio, fin, planetas);
  const saturno = tramos('Saturn', inicio, fin, planetas);
  const mercurioRetro = retrogrados('Mercury', inicio, fin, planetas);
  const venusRetro = retrogrados('Venus', inicio, fin, planetas);
  const marteRetro = retrogrados('Mars', inicio, fin, planetas);
  const temps = temporadas(mediodiaLocal(`${anio}-01-15`));
  // Cielo a mitad de cada mes, para ver por dónde pasan Venus y Marte.
  const meses = Array.from({ length: 12 }, (_, i) => {
    const fecha = mediodiaLocal(`${anio}-${String(i + 1).padStart(2, '0')}-15`);
    return { fecha, pos: Object.fromEntries(posiciones(fecha).map((p) => [p.body, p])) };
  });

  const rango = (t) => (t.desde <= inicio && t.hasta >= fin ? 'todo el año'
    : `${t.desde <= inicio ? 'desde el comienzo del año' : `desde el ${diaMes(t.desde)}`} ${t.hasta >= fin ? 'hasta fin de año' : `hasta el ${diaMes(t.hasta)}`}`);
  const signos = {};
  for (const id of SIGNOS_ORDEN) {
    const rnd = semilla(`anio:${anio}:${id}`);
    const casa = (signo) => casaSolar(id, signo);
    const jup = jupiter.map((t) => ({ ...t, casa: casa(t.signo) }));
    const sat = saturno.map((t) => ({ ...t, casa: casa(t.signo) }));
    const ecl = eclipses.map((e) => ({ ...e, casa: casa(e.signo) }));
    const mesesAmor = meses.filter((m) => AMOR_MESES.includes(casa(m.pos.Venus.signo)) && !m.pos.Venus.retro).map((m) => m.fecha);
    const mesesTrabajo = meses.filter((m) => TRABAJO_MESES.includes(casa(m.pos.Mars.signo)) && !m.pos.Mars.retro).map((m) => m.fecha);
    const temporada = temps[id];

    const tramoTxt = (t) => `tu casa ${t.casa} (${CASA_TEMA[t.casa]})`;
    const general = [];
    if (jup.length === 1) general.push(`En ${anio}, Júpiter recorre ${tramoTxt(jup[0])} todo el año: ahí está tu zona de crecimiento y buena suerte.`);
    else general.push(`En ${anio}, Júpiter pasa por ${tramoTxt(jup[0])} hasta el ${diaMes(jup[0].hasta)} y después por ${jup.slice(1).map(tramoTxt).join(' y ')}: son las áreas donde la vida te trae crecimiento.`);
    general.push(`Saturno, el planeta de la constancia, te pide compromiso en ${CASA_TEMA[sat[sat.length - 1].casa]}.`);
    const casasEcl = [...new Set(ecl.map((e) => e.casa))];
    if (casasEcl.length) general.push(`Los eclipses del año activan ${casasEcl.map((c) => CASA_TEMA[c]).join(', ').replace(/, ([^,]*)$/, ' y $1')}: ahí llegan los cambios más fuertes.`);
    general.push(`Tu temporada va del ${diaMes(temporada.inicio)} al ${diaMes(new Date(temporada.fin.getTime() - DIA))}: es tu momento para recargar energía y fijar metas.`);

    const amor = [];
    if (mesesAmor.length) amor.push(`Los meses más favorables para el amor son ${mesesAmor.map(mesNombre).join(', ').replace(/, ([^,]*)$/, ' y $1')}, cuando Venus pasa por tus casas del encuentro y el romance.`);
    else amor.push(elegir(rnd, T.AMOR[casa(meses[6].pos.Venus.signo)]));
    if (jup.some((t) => [5, 7].includes(t.casa))) amor.push(T.JUPITER_BONUS[jup.find((t) => [5, 7].includes(t.casa)).casa]);
    if (venusRetro.length) amor.push(`Venus retrógrado, del ${diaMes(venusRetro[0].desde)} al ${diaMes(venusRetro[0].hasta)}, invita a revisar vínculos antes de tomar decisiones.`);

    const dinero = [];
    if (mesesTrabajo.length) dinero.push(`Para el trabajo y el dinero, los meses con más empuje son ${mesesTrabajo.map(mesNombre).join(', ').replace(/, ([^,]*)$/, ' y $1')}.`);
    if (jup.some((t) => [2, 6, 10].includes(t.casa))) dinero.push(T.JUPITER_BONUS[jup.find((t) => [2, 6, 10].includes(t.casa)).casa]);
    if (mercurioRetro.length) dinero.push(`Con Mercurio retrógrado (${mercurioRetro.map((r) => `del ${diaMes(r.desde)} al ${diaMes(r.hasta)}`).join(', ')}) conviene revisar contratos y mensajes dos veces.`);
    if (!dinero.length) dinero.push(elegir(rnd, T.DINERO[casa(meses[6].pos.Mars.signo)]));

    const salud = [elegir(rnd, SALUD.media)];
    if (sat.some((t) => t.casa === 6)) salud.push('Saturno en tu casa de la salud pide rutinas firmes y chequeos al día.');
    if (jup.some((t) => t.casa === 6)) salud.push(T.JUPITER_BONUS[6]);

    const datos = [
      ...jup.map((t) => `Júpiter en ${N(t.signo)} (casa ${t.casa}: ${CASA_TEMA[t.casa]}) ${rango(t)}`),
      ...sat.map((t) => `Saturno en ${N(t.signo)} (casa ${t.casa}: ${CASA_TEMA[t.casa]}) ${rango(t)}`),
      ...ecl.map((e) => `Eclipse ${e.tipo} ${e.detalle} el ${diaMes(e.fecha)} en ${N(e.signo)} (casa ${e.casa}: ${CASA_TEMA[e.casa]})`),
      ...mercurioRetro.map((r) => `Mercurio retrógrado ${rango(r)} en ${N(r.signo)}`),
      ...venusRetro.map((r) => `Venus retrógrado ${rango(r)} en ${N(r.signo)}`),
      ...marteRetro.map((r) => `Marte retrógrado ${rango(r)} en ${N(r.signo)}`),
      `Meses favorables para el amor: ${mesesAmor.map(mesNombre).join(', ') || 'ninguno destacado'}`,
      `Meses con empuje para el trabajo: ${mesesTrabajo.map(mesNombre).join(', ') || 'ninguno destacado'}`,
      `Temporada del signo: del ${diaMes(temporada.inicio)} al ${diaMes(new Date(temporada.fin.getTime() - DIA))}`,
    ];

    signos[id] = {
      borrador: {
        titular: elegir(rnd, TITULARES[jup.some((t) => [1, 5, 9, 10, 11].includes(t.casa)) ? 'alta' : 'media']),
        general: general.join(' '),
        amor: amor.join(' '),
        dinero: dinero.join(' '),
        salud: salud.join(' '),
        consejo: elegir(rnd, T.CONSEJOS.filter((c) => !/hoy/i.test(c))),
      },
      jupiter: jup, saturno: sat, eclipses: ecl, mesesAmor, mesesTrabajo, temporada, datos,
    };
  }
  return { anio, inicio, fin, rango, mercurioRetro, venusRetro, marteRetro, eclipses, jupiter, saturno, signos };
}
