/**
 * Pantalla de mascotas: alta y listado.
 *
 * Mientras el backend no pueda atender (sin sesion iniciada), trabaja contra
 * datos simulados guardados en la pestana, para que el recorrido se pueda
 * probar completo.
 */

import { listarMascotas, crearMascota, interpretarError } from './api.js';
import { prepararSesion } from './sesion.js';
import {
  conectarFormulario,
  validarNombreMascota,
  validarEspecie,
  validarRaza,
  validarEdadMeses,
  validarAntecedentes,
} from './validaciones.js';
import { conRespaldo, backendNoListo, guardar, leer, MASCOTAS_EJEMPLO } from './simulacion.js';
import { crearAvatarMascota, formatearEdad, crearEstadoVacio } from './presentacion.js';

const listado = document.getElementById('listado');
const formulario = document.getElementById('form-mascota');
const boton = document.getElementById('enviar');
const cintaError = document.getElementById('error-servidor');
const cintaErrorTexto = document.getElementById('error-servidor-texto');

const ESPECIES_LEGIBLES = { perro: 'Perro', gato: 'Gato', otro: 'Otro' };

const validarTodo = conectarFormulario(formulario, {
  nombre: validarNombreMascota,
  especie: validarEspecie,
  raza: validarRaza,
  edadMeses: validarEdadMeses,
  antecedentes: validarAntecedentes,
});

/* --- Pintado --------------------------------------------------------------
   Todo con createElement y textContent: el nombre, la raza y los
   antecedentes los escribe el usuario. */

function crearDato(etiqueta, valor) {
  const fila = document.createElement('div');
  fila.className = 'ficha__dato';

  const dt = document.createElement('dt');
  dt.textContent = `${etiqueta}:`;

  const dd = document.createElement('dd');
  dd.textContent = valor;

  fila.append(dt, dd);
  return fila;
}

function crearFicha(mascota) {
  const tarjeta = document.createElement('article');
  tarjeta.className = 'tarjeta';

  const encabezado = document.createElement('div');
  encabezado.className = 'ficha__encabezado';

  const titulo = document.createElement('h3');
  titulo.className = 'tarjeta__titulo';
  titulo.style.margin = '0';
  titulo.textContent = mascota.nombre;

  const identidad = document.createElement('div');
  identidad.className = 'entrada__izquierda';
  identidad.append(crearAvatarMascota(mascota.nombre), titulo);

  const especie = document.createElement('span');
  especie.className = 'ficha__especie';
  especie.textContent = ESPECIES_LEGIBLES[mascota.especie] ?? mascota.especie;

  encabezado.append(identidad, especie);
  tarjeta.appendChild(encabezado);

  const datos = document.createElement('dl');
  datos.className = 'pila-apretada';
  datos.style.margin = '0';
  datos.appendChild(crearDato('Raza', mascota.raza || 'No especificada'));
  datos.appendChild(crearDato('Edad', formatearEdad(mascota.edadMeses)));
  if (mascota.antecedentes) {
    datos.appendChild(crearDato('Antecedentes', mascota.antecedentes));
  }
  tarjeta.appendChild(datos);

  const acciones = document.createElement('p');
  acciones.style.marginTop = 'var(--e4)';
  acciones.style.marginBottom = '0';

  const consultar = document.createElement('a');
  consultar.className = 'boton boton--secundario';
  consultar.href = 'sintomas.html';
  consultar.textContent = 'Consultar síntomas';

  acciones.appendChild(consultar);
  tarjeta.appendChild(acciones);

  return tarjeta;
}

function pintarListado(mascotas) {
  if (mascotas.length === 0) {
    listado.replaceChildren(
      crearEstadoVacio({
        titulo: 'Todavía no tienes mascotas registradas',
        descripcion:
          'Registra a tu primera mascota abajo. Con eso podremos guardar el historial de sus consultas.',
      })
    );
    return;
  }

  const rejilla = document.createElement('div');
  rejilla.className = 'rejilla';
  rejilla.append(...mascotas.map(crearFicha));
  listado.replaceChildren(rejilla);
}

/* --- Errores y estado ----------------------------------------------------- */

function mostrarErrorServidor(mensaje) {
  cintaErrorTexto.textContent = mensaje;
  cintaError.hidden = false;
}

function marcarOcupado(ocupado) {
  boton.disabled = ocupado;
  boton.setAttribute('aria-busy', String(ocupado));
  boton.textContent = ocupado ? 'Registrando…' : 'Registrar mascota';
}

/* --- Carga ---------------------------------------------------------------- */

/**
 * Las mascotas simuladas se guardan en la pestana para que sobrevivan al
 * cambio de pantalla. Asi, una mascota registrada aqui aparece luego en el
 * selector de sintomas.
 */
function mascotasSimuladas() {
  return leer('mascotas', MASCOTAS_EJEMPLO);
}

async function cargar() {
  try {
    const { datos, esSimulado } = await conRespaldo(
      async () => (await listarMascotas()).mascotas,
      mascotasSimuladas()
    );
    if (esSimulado) guardar('mascotas', datos);
    pintarListado(datos);
  } catch (error) {
    const { mensaje } = interpretarError(error);
    listado.replaceChildren(
      crearEstadoVacio({ titulo: 'No pudimos cargar tus mascotas', descripcion: mensaje })
    );
  }
}

/* --- Alta ----------------------------------------------------------------- */

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  cintaError.hidden = true;

  const { valido } = validarTodo();
  if (!valido) return;

  const datos = Object.fromEntries(new FormData(formulario).entries());
  const nueva = {
    nombre: datos.nombre.trim(),
    especie: datos.especie,
    // Cadena vacia, no null: el contrato 6.7.3 pide una forma estable para
    // que el frontend no tenga que comprobar tres variantes del mismo campo.
    raza: (datos.raza ?? '').trim(),
    edadMeses: datos.edadMeses === '' ? null : Number(datos.edadMeses),
    antecedentes: (datos.antecedentes ?? '').trim(),
  };

  marcarOcupado(true);

  try {
    await crearMascota(nueva);
    formulario.reset();
    await cargar();
  } catch (error) {
    if (await backendNoListo(error)) {
      const lista = [
        ...mascotasSimuladas(),
        { ...nueva, id: `sim-${Date.now()}`, creadoEn: new Date().toISOString() },
      ];
      guardar('mascotas', lista);
      formulario.reset();
      pintarListado(lista);
      return;
    }

    const { mensaje } = interpretarError(error);
    mostrarErrorServidor(mensaje);
  } finally {
    marcarOcupado(false);
  }
});

// El await es indispensable: sin el, la peticion sale antes de que Firebase
// restaure la sesion, va sin token y el backend responde 401 a alguien que si
// habia iniciado sesion.
await prepararSesion();
await cargar();
