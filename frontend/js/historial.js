/**
 * Pantalla 6 · Historial de consultas (EDT 1.5.2.5).
 *
 * Cartilla de consultas en linea de tiempo, agrupada por mes, con la franja
 * de los ultimos 30 dias y el patron detectado.
 *
 * Las consultas se piden UNA vez y el filtro por mascota se aplica en el
 * navegador: cambiar de mascota es instantaneo y no gasta otra peticion. El
 * filtro afecta a la franja, al patron y a la linea de tiempo (seccion 10.6).
 *
 * Al elegir una consulta se abre la pantalla de resultado con ese dato, en
 * vez de duplicar aqui la presentacion del nivel.
 */

import { listarMascotas, listarConsultas, interpretarError } from './api.js';
import { prepararSesion } from './sesion.js';
import { conRespaldo, guardar, leer, MASCOTAS_EJEMPLO, consultasEjemplo } from './simulacion.js';
import {
  crearAvatarMascota,
  crearEtiquetaUrgencia,
  crearEstadoVacio,
  formatearFechaCorta,
  formatearMes,
  NIVELES,
} from './presentacion.js';
import { conectarGrupo } from './chips.js';
import { detectarPatrones, construirFranja } from './patrones.js';
import { etiquetaZona } from './triaje-datos.js';

const $ = (id) => document.getElementById(id);
const NS_SVG = 'http://www.w3.org/2000/svg';

let mascotas = [];
let consultas = [];
let esSimulado = false;
let filtro;

/* ==========================================================================
   Pintado
   ========================================================================== */

/** Consultas de la mascota elegida, o todas, de la mas reciente a la mas antigua. */
function consultasFiltradas() {
  const id = filtro?.valor() ?? '';
  return consultas
    .filter((consulta) => !id || consulta.mascotaId === id)
    .sort((a, b) => new Date(b.creadoEn ?? 0) - new Date(a.creadoEn ?? 0));
}

function pintarPatron(lista) {
  const nombres = new Map(mascotas.map((m) => [m.id, m.nombre]));
  const [patron] = detectarPatrones(lista, nombres);
  $('patron').hidden = !patron;
  if (!patron) return;

  $('patron-texto').textContent = patron.texto;
  $('generar-ficha').dataset.mascota = patron.mascotaId;
}

function pintarFranja(lista) {
  const celdas = construirFranja(lista).map((dia) => {
    const celda = document.createElement('span');
    celda.className = `franja__dia${dia.nivel ? ` franja__dia--${dia.nivel}` : ''}`;
    celda.setAttribute('role', 'listitem');

    const fecha = formatearFechaCorta(dia.fecha.toISOString());
    // El titulo aparece al pasar el mouse; aria-label lo lee el lector de
    // pantalla. El nivel va en texto, no solo en color.
    const descripcion = dia.nivel
      ? `${fecha}: ${NIVELES[dia.nivel].corto}${dia.cantidad > 1 ? ` (${dia.cantidad} consultas)` : ''}`
      : `${fecha}: sin consulta`;
    celda.setAttribute('aria-label', descripcion);
    if (dia.nivel) celda.title = descripcion;
    return celda;
  });

  $('franja').replaceChildren(...celdas);
}

function crearFlecha() {
  const svg = document.createElementNS(NS_SVG, 'svg');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const trazo = document.createElementNS(NS_SVG, 'path');
  trazo.setAttribute('d', 'M9 6l6 6-6 6');
  trazo.setAttribute('fill', 'none');
  trazo.setAttribute('stroke', 'currentColor');
  trazo.setAttribute('stroke-width', '2');
  trazo.setAttribute('stroke-linecap', 'round');
  svg.appendChild(trazo);
  return svg;
}

/** Resumen corto: "Abdomen · vomito y decaimiento desde ayer". */
function resumir(consulta) {
  const zona = (consulta.zonas ?? []).map(etiquetaZona).join(', ') || 'Sin zona';
  const sintomas = (consulta.sintomas ?? '').trim();
  const corto = sintomas.length > 60 ? `${sintomas.slice(0, 57)}…` : sintomas;
  return `${zona} · ${corto.charAt(0).toLowerCase()}${corto.slice(1)}`;
}

/**
 * Una fila de la linea de tiempo. La tarjeta es un enlace (<a>), no un
 * <div> con onclick: funciona con teclado y el lector de pantalla la anuncia
 * como algo que se puede abrir.
 */
function crearFila(consulta, indice) {
  const mascota = mascotas.find((m) => m.id === consulta.mascotaId);
  const nombre = mascota?.nombre ?? 'Mascota';

  const fila = document.createElement('li');
  fila.className = `linea-tiempo__fila linea-tiempo__fila--${consulta.urgencia} up`;
  // Las filas entran escalonadas cada 0.08 s.
  fila.style.setProperty('--retraso', `${indice * 0.08}s`);

  const fecha = document.createElement('span');
  fecha.className = 'linea-tiempo__fecha';
  fecha.textContent = formatearFechaCorta(consulta.creadoEn);

  const punto = document.createElement('span');
  punto.className = 'linea-tiempo__punto';
  punto.setAttribute('aria-hidden', 'true');

  const tarjeta = document.createElement('a');
  tarjeta.className = 'linea-tiempo__tarjeta';
  tarjeta.href = 'resultado.html';

  const texto = document.createElement('span');
  texto.className = 'linea-tiempo__texto';
  const titulo = document.createElement('span');
  titulo.className = 'linea-tiempo__nombre';
  titulo.textContent = nombre; // datos del usuario: textContent
  const resumen = document.createElement('span');
  resumen.className = 'linea-tiempo__resumen';
  resumen.textContent = resumir(consulta);
  texto.append(titulo, resumen);

  tarjeta.append(
    crearAvatarMascota(nombre, { especie: mascota?.especie }),
    texto,
    crearEtiquetaUrgencia(consulta.urgencia),
    crearFlecha()
  );

  // La pantalla de resultado lee la consulta de la pestana.
  tarjeta.addEventListener('click', () => {
    guardar('consulta', consulta);
    guardar('consultaRapida', false);
    guardar('simulado', esSimulado);
    guardar('mascotaConsulta', mascota ?? null);
  });

  fila.append(fecha, punto, tarjeta);
  return fila;
}

function pintarLinea(lista) {
  if (lista.length === 0) {
    $('linea').replaceChildren(
      crearEstadoVacio({
        titulo: filtro?.valor()
          ? 'Aún no hay consultas para esta mascota'
          : 'Aún no hay consultas',
        descripcion: 'Cuando describas sus síntomas, la orientación quedará guardada aquí.',
        accion: { href: 'sintomas.html', texto: 'Consultar a Dr. Woof' },
      })
    );
    return;
  }

  // Agrupar por mes, conservando el orden (ya vienen de la mas reciente).
  const grupos = new Map();
  for (const consulta of lista) {
    const mes = formatearMes(consulta.creadoEn);
    if (!grupos.has(mes)) grupos.set(mes, []);
    grupos.get(mes).push(consulta);
  }

  let indice = 0;
  const bloques = [...grupos.entries()].map(([mes, delMes]) => {
    const bloque = document.createElement('div');
    bloque.className = 'historial__mes';

    const titulo = document.createElement('h3');
    titulo.className = 'sobretitulo historial__mes-titulo';
    titulo.textContent = mes;

    const lista = document.createElement('ol');
    lista.className = 'linea-tiempo';
    lista.append(...delMes.map((consulta) => crearFila(consulta, indice++)));

    bloque.append(titulo, lista);
    return bloque;
  });

  $('linea').replaceChildren(...bloques);
}

function pintar() {
  const lista = consultasFiltradas();
  pintarPatron(lista);
  pintarFranja(lista);
  pintarLinea(lista);
}

/* ==========================================================================
   Filtros
   ========================================================================== */

function construirFiltros() {
  const grupo = $('filtros');
  for (const mascota of mascotas) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.dataset.valor = mascota.id;
    chip.textContent = mascota.nombre;
    chip.setAttribute('aria-pressed', 'false');
    grupo.appendChild(chip);
  }

  filtro = conectarGrupo(grupo, { alCambiar: pintar });

  // Desde "Ver en el historial" del inicio llega ?mascota=<id>.
  const pedida = new URLSearchParams(window.location.search).get('mascota');
  if (pedida && mascotas.some((m) => m.id === pedida)) filtro.fijar(pedida);
}

/**
 * "Generar ficha": deja solo la mascota del patron y abre la impresion,
 * donde se elige "Guardar como PDF". La hoja de impresion quita lo que no
 * sirve en papel.
 */
$('generar-ficha').addEventListener('click', (evento) => {
  const id = evento.currentTarget.dataset.mascota;
  if (id && filtro) {
    filtro.fijar(id);
    pintar();
  }
  window.print();
});

/* ==========================================================================
   Arranque
   ========================================================================== */

// El await es indispensable: sin el, las peticiones salen antes de que
// Firebase restaure la sesion y el backend responde 401.
await prepararSesion();

try {
  const respuestaMascotas = await conRespaldo(
    async () => (await listarMascotas()).mascotas,
    leer('mascotas', MASCOTAS_EJEMPLO)
  );
  mascotas = respuestaMascotas.datos;

  const respuestaConsultas = await conRespaldo(
    async () => (await listarConsultas()).consultas,
    consultasEjemplo()
  );
  consultas = respuestaConsultas.datos;
  esSimulado = respuestaConsultas.esSimulado;
  $('cinta-demo').hidden = !esSimulado;
} catch (error) {
  const { mensaje } = interpretarError(error);
  $('error-servidor-texto').textContent = mensaje;
  $('error-servidor').hidden = false;
}

construirFiltros();
pintar();
