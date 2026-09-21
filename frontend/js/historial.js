/**
 * Pantalla de historial.
 *
 * Lista las consultas del usuario, de la mas reciente a la mas antigua, con
 * filtro opcional por mascota. El filtro "Todas" llama a GET /api/consultas
 * sin parametro, que el contrato 6.7.2 define como opcional.
 *
 * Al elegir una consulta se abre la pantalla de resultado con ese dato, en
 * vez de duplicar aqui la presentacion del veredicto.
 */

import { listarMascotas, listarConsultas, interpretarError } from './api.js';
import { prepararSesion } from './sesion.js';
import { conRespaldo, guardar, leer, MASCOTAS_EJEMPLO } from './simulacion.js';
import {
  crearAvatarMascota,
  crearEtiquetaUrgencia,
  formatearFecha,
  crearEstadoVacio,
} from './presentacion.js';

const filtro = document.getElementById('filtro');
const lista = document.getElementById('lista');
const cintaError = document.getElementById('error-servidor');
const cintaErrorTexto = document.getElementById('error-servidor-texto');

/** Nombre de cada mascota por id, para no mostrar identificadores crudos. */
let nombresPorId = new Map();

function mostrarErrorServidor(mensaje) {
  cintaErrorTexto.textContent = mensaje;
  cintaError.hidden = false;
}

/* --- Pintado -------------------------------------------------------------- */

function crearOpcion(valor, texto) {
  const opcion = document.createElement('option');
  opcion.value = valor;
  opcion.textContent = texto;
  return opcion;
}

/**
 * Una entrada del historial.
 *
 * Es un <button>, no un <div> con onclick: asi funciona con teclado y los
 * lectores de pantalla lo anuncian como algo accionable, sin tener que
 * agregar tabindex ni role a mano.
 */
function crearEntrada(consulta) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'entrada';

  const encabezado = document.createElement('div');
  encabezado.className = 'entrada__encabezado';

  const izquierda = document.createElement('div');
  izquierda.className = 'entrada__izquierda';

  const nombreMascota = nombresPorId.get(consulta.mascotaId) ?? 'Mascota';
  izquierda.append(
    crearAvatarMascota(nombreMascota, { chico: true }),
    crearEtiquetaUrgencia(consulta.urgencia)
  );

  const nombre = document.createElement('strong');
  nombre.textContent = nombreMascota;
  izquierda.appendChild(nombre);

  const fecha = document.createElement('span');
  fecha.className = 'entrada__fecha';
  fecha.textContent = formatearFecha(consulta.creadoEn);

  encabezado.append(izquierda, fecha);
  boton.appendChild(encabezado);

  const sintomas = document.createElement('p');
  sintomas.className = 'entrada__sintomas';
  sintomas.textContent = consulta.sintomas ?? '';
  boton.appendChild(sintomas);

  boton.addEventListener('click', () => {
    guardar('consulta', consulta);
    guardar('simulado', Boolean(leer('simulado', false)));
    window.location.href = 'resultado.html';
  });

  return boton;
}

function pintarLista(consultas) {
  if (consultas.length === 0) {
    const hayFiltro = filtro.value !== '';
    lista.replaceChildren(
      crearEstadoVacio({
        titulo: hayFiltro ? 'Esta mascota no tiene consultas' : 'Todavía no hay consultas',
        descripcion: hayFiltro
          ? 'Cuando le hagas una consulta a esta mascota, aparecerá aquí.'
          : 'Cuando describas los síntomas de una mascota, la orientación quedará guardada aquí.',
        accion: { href: 'sintomas.html', texto: 'Describir síntomas' },
      })
    );
    return;
  }

  lista.replaceChildren(...consultas.map(crearEntrada));
}

/* --- Carga ---------------------------------------------------------------- */

async function cargarMascotas() {
  try {
    const { datos } = await conRespaldo(
      async () => (await listarMascotas()).mascotas,
      leer('mascotas', MASCOTAS_EJEMPLO)
    );

    nombresPorId = new Map(datos.map((m) => [m.id, m.nombre]));

    filtro.replaceChildren(
      crearOpcion('', 'Todas las mascotas'),
      ...datos.map((m) => crearOpcion(m.id, m.nombre))
    );
  } catch {
    // Sin la lista de mascotas el historial todavia sirve: solo se veran los
    // identificadores en vez de los nombres. No vale la pena romper por esto.
  }
}

/**
 * Consultas simuladas.
 *
 * Solo existe la ultima que se hizo en la pestana, asi que el historial
 * simulado tiene a lo mucho un elemento. Es suficiente para probar el
 * recorrido y la presentacion.
 */
function consultasSimuladas(mascotaId) {
  const ultima = leer('consulta', null);
  if (!ultima) return [];
  if (mascotaId && ultima.mascotaId !== mascotaId) return [];
  return [ultima];
}

async function cargarConsultas() {
  const mascotaId = filtro.value || undefined;
  lista.replaceChildren(
    crearEstadoVacio({ titulo: 'Cargando…' })
  );

  try {
    const { datos } = await conRespaldo(
      async () => (await listarConsultas(mascotaId)).consultas,
      consultasSimuladas(mascotaId)
    );

    // El contrato dice que el backend ya las manda de la mas reciente a la
    // mas antigua. Se reordena aqui de todas formas: si esa garantia se
    // rompiera, el usuario veria su historial desordenado sin que nada fallara.
    const ordenadas = [...datos].sort(
      (a, b) => new Date(b.creadoEn ?? 0) - new Date(a.creadoEn ?? 0)
    );

    pintarLista(ordenadas);
  } catch (error) {
    const { mensaje } = interpretarError(error);
    mostrarErrorServidor(mensaje);
    lista.replaceChildren(
      crearEstadoVacio({ titulo: 'No pudimos cargar el historial', descripcion: mensaje })
    );
  }
}

filtro.addEventListener('change', cargarConsultas);

// El await es indispensable: sin el, las peticiones salen antes de que
// Firebase restaure la sesion y el backend responde 401.
await prepararSesion();
await cargarMascotas();
await cargarConsultas();
