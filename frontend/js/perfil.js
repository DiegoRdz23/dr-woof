/**
 * Pantalla 3 · Perfil de la mascota (EDT 1.5.2.2).
 *
 * Alta y edicion en la misma pantalla:
 *   - perfil.html?id=<id>  abre esa mascota para editarla
 *   - perfil.html?nueva=1  abre el formulario vacio para darla de alta
 *   - perfil.html          abre la primera mascota, o el alta si no hay
 *
 * Guardar y Cancelar regresan a 2 · Inicio, como pide la especificacion.
 *
 * Mientras el backend no pueda atender (sin sesion iniciada), trabaja contra
 * datos simulados guardados en la pestana, para que el recorrido se pueda
 * probar completo.
 */

import { listarMascotas, crearMascota, actualizarMascota, interpretarError } from './api.js';
import { prepararSesion } from './sesion.js';
import {
  conectarFormulario,
  limpiarErrores,
  validarNombreMascota,
  validarEspecie,
  validarRaza,
  validarEdadAnios,
  validarAntecedentes,
  aniosAMeses,
  mesesAAnios,
} from './validaciones.js';
import { conRespaldo, backendNoListo, guardar, leer, MASCOTAS_EJEMPLO } from './simulacion.js';
import { conectarGrupo } from './chips.js';
import { dibujar } from './ilustraciones.js';

const pestanas = document.getElementById('pestanas');
const botonAgregar = document.getElementById('agregar');
const formulario = document.getElementById('form-mascota');
const boton = document.getElementById('enviar');
const cintaError = document.getElementById('error-servidor');
const cintaErrorTexto = document.getElementById('error-servidor-texto');
const nombreGrande = document.getElementById('nombre-grande');
const avatar = document.getElementById('avatar-perfil');
const avatarDibujo = document.getElementById('avatar-dibujo');
const campoEspecie = document.getElementById('especie');

/** Ilustracion de cada especie (tabla de la pantalla 3). */
const DIBUJO_POR_ESPECIE = { perro: 'perro', gato: 'gato', otro: 'huella' };

let mascotas = [];
let esSimulado = false;
/** id de la mascota abierta, o null si es un alta. */
let idActual = null;

/* ==========================================================================
   Especie y avatar
   ========================================================================== */

/** Cambia la ilustracion y el fondo del avatar, con la animacion "pop". */
function pintarAvatar(especie) {
  avatar.dataset.especie = especie;
  dibujar(avatarDibujo, DIBUJO_POR_ESPECIE[especie] ?? 'huella');

  // Reiniciar la animacion: quitar la clase, forzar un repintado y volver
  // a ponerla. Sin el repintado el navegador ignora el cambio.
  avatarDibujo.classList.remove('pop');
  void avatarDibujo.offsetWidth;
  avatarDibujo.classList.add('pop');
}

const especie = conectarGrupo(document.getElementById('grupo-especie'), {
  alCambiar: (valor) => {
    campoEspecie.value = valor;
    pintarAvatar(valor);
  },
});

/* El nombre grande sigue lo que se escribe, para que se sienta suyo. */
formulario.elements.nombre.addEventListener('input', () => {
  nombreGrande.textContent = formulario.elements.nombre.value.trim() || 'Nueva mascota';
});

/* ==========================================================================
   Validacion
   ========================================================================== */

const validarTodo = conectarFormulario(formulario, {
  nombre: validarNombreMascota,
  especie: validarEspecie,
  raza: validarRaza,
  edadAnios: validarEdadAnios,
  antecedentes: validarAntecedentes,
});

/* ==========================================================================
   Pestanas
   ========================================================================== */

function pintarPestanas() {
  // Se quitan las pestanas anteriores pero se conserva el boton de agregar.
  pestanas.querySelectorAll('[data-id]').forEach((pestana) => pestana.remove());

  for (const mascota of mascotas) {
    const pestana = document.createElement('button');
    pestana.type = 'button';
    pestana.className = 'chip';
    pestana.dataset.id = mascota.id;
    // textContent: el nombre lo escribio el usuario.
    pestana.textContent = mascota.nombre;
    pestana.setAttribute('aria-pressed', String(mascota.id === idActual));
    pestanas.insertBefore(pestana, botonAgregar);
  }

  botonAgregar.setAttribute('aria-pressed', String(idActual === null));
}

pestanas.addEventListener('click', (evento) => {
  const pestana = evento.target.closest('[data-id]');
  if (pestana) abrir(pestana.dataset.id);
});

botonAgregar.addEventListener('click', () => abrir(null));

/* ==========================================================================
   Abrir una mascota o un alta
   ========================================================================== */

/**
 * Llena el formulario con la mascota `id`, o lo vacia si `id` es null.
 * Actualiza la URL sin recargar, para que recargar la pagina deje a la
 * persona en la misma mascota.
 */
function abrir(id) {
  const mascota = mascotas.find((m) => m.id === id) ?? null;
  idActual = mascota ? mascota.id : null;

  formulario.reset();
  limpiarErrores(formulario);
  cintaError.hidden = true;

  const valorEspecie = mascota?.especie ?? 'perro';
  formulario.elements.nombre.value = mascota?.nombre ?? '';
  formulario.elements.raza.value = mascota?.raza ?? '';
  formulario.elements.edadAnios.value = mesesAAnios(mascota?.edadMeses);
  formulario.elements.antecedentes.value = mascota?.antecedentes ?? '';
  campoEspecie.value = valorEspecie;
  especie.fijar(valorEspecie);
  pintarAvatar(valorEspecie);

  nombreGrande.textContent = mascota?.nombre || 'Nueva mascota';
  boton.textContent = mascota ? 'Guardar cambios' : 'Guardar mascota';

  const url = new URL(window.location.href);
  url.search = mascota ? `?id=${encodeURIComponent(mascota.id)}` : '?nueva=1';
  history.replaceState(null, '', url);

  pintarPestanas();
}

/* ==========================================================================
   Carga
   ========================================================================== */

function mascotasSimuladas() {
  return leer('mascotas', MASCOTAS_EJEMPLO);
}

async function cargar() {
  try {
    const respuesta = await conRespaldo(
      async () => (await listarMascotas()).mascotas,
      mascotasSimuladas()
    );
    mascotas = respuesta.datos;
    esSimulado = respuesta.esSimulado;
    if (esSimulado) guardar('mascotas', mascotas);
    document.getElementById('cinta-demo').hidden = !esSimulado;
  } catch (error) {
    mostrarErrorServidor(interpretarError(error).mensaje);
    mascotas = [];
  }

  const parametros = new URLSearchParams(window.location.search);
  if (parametros.get('nueva') === '1' || mascotas.length === 0) {
    abrir(null);
  } else {
    abrir(parametros.get('id') ?? mascotas[0].id);
  }
}

/* ==========================================================================
   Guardar
   ========================================================================== */

function mostrarErrorServidor(mensaje) {
  cintaErrorTexto.textContent = mensaje;
  cintaError.hidden = false;
  cintaError.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function marcarOcupado(ocupado) {
  boton.disabled = ocupado;
  boton.setAttribute('aria-busy', String(ocupado));
  boton.textContent = ocupado ? 'Guardando…' : idActual ? 'Guardar cambios' : 'Guardar mascota';
}

/** Guarda en la pestana cuando el backend no atiende (modo demostracion). */
function guardarSimulado(datos) {
  const lista = mascotasSimuladas();
  if (idActual) {
    guardar(
      'mascotas',
      lista.map((m) => (m.id === idActual ? { ...m, ...datos } : m))
    );
  } else {
    guardar('mascotas', [
      ...lista,
      { ...datos, id: `sim-${Date.now()}`, creadoEn: new Date().toISOString() },
    ]);
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  cintaError.hidden = true;

  const { valido } = validarTodo();
  if (!valido) return;

  const valores = Object.fromEntries(new FormData(formulario).entries());
  const datos = {
    nombre: valores.nombre.trim(),
    especie: valores.especie,
    // Cadena vacia, no null: el contrato 6.7.3 pide una forma estable para
    // que el frontend no tenga que comprobar tres variantes del mismo campo.
    raza: (valores.raza ?? '').trim(),
    edadMeses: aniosAMeses(valores.edadAnios),
    antecedentes: (valores.antecedentes ?? '').trim(),
  };

  marcarOcupado(true);

  try {
    if (esSimulado) {
      guardarSimulado(datos);
    } else if (idActual) {
      await actualizarMascota(idActual, datos);
    } else {
      await crearMascota(datos);
    }
    window.location.href = 'inicio.html';
  } catch (error) {
    if (await backendNoListo(error)) {
      guardarSimulado(datos);
      window.location.href = 'inicio.html';
      return;
    }
    mostrarErrorServidor(interpretarError(error).mensaje);
    marcarOcupado(false);
  }
});

// El await es indispensable: sin el, la peticion sale antes de que Firebase
// restaure la sesion, va sin token y el backend responde 401 a alguien que si
// habia iniciado sesion.
await prepararSesion();
await cargar();
