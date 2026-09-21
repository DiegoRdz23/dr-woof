/**
 * Pantalla de inicio.
 *
 * El hero contiene el campo de sintomas: no un boton que lleve a el. Quien
 * llega con una mascota enferma no quiere navegar, y cada paso de mas es un
 * paso donde alguien nervioso se pierde.
 *
 * Debajo va el resumen de la seccion 6.4, pantalla 6: mascotas registradas y
 * ultima consulta.
 */

import {
  consultarSalud,
  listarMascotas,
  listarConsultas,
  crearConsulta,
  interpretarError,
} from './api.js';
import { prepararSesion } from './sesion.js';
import { conectarFormulario, validarSintomas, LIMITES } from './validaciones.js';
import {
  conRespaldo,
  backendNoListo,
  guardar,
  leer,
  MASCOTAS_EJEMPLO,
  consultaEjemplo,
} from './simulacion.js';
import {
  crearAvatarMascota,
  crearEtiquetaUrgencia,
  formatearFecha,
  crearEstadoVacio,
  obtenerPersonalizacionHero,
} from './presentacion.js';

/* ==========================================================================
   Estado de conexion
   --------------------------------------------------------------------------
   Es diagnostico para el equipo, no informacion para el usuario. Por eso el
   indicador arranca oculto y SOLO aparece cuando algo falla: a quien viene
   con una mascota enferma no le importa la version del servidor.
   ========================================================================== */

const contenedorConexion = document.getElementById('conexion');
const textoConexion = document.getElementById('conexion-texto');

async function comprobarConexion() {
  try {
    await consultarSalud();
  } catch (error) {
    const { mensaje } = interpretarError(error);
    contenedorConexion.classList.add('conexion--falla');
    textoConexion.textContent = mensaje;
    contenedorConexion.hidden = false;
    console.error('[inicio] Fallo la comprobacion de salud:', error);
  }
}

/* ==========================================================================
   Formulario del hero
   ========================================================================== */

const formulario = document.getElementById('form-hero');
const grupoMascota = document.getElementById('grupo-mascota');
const selector = document.getElementById('mascotaId');
const areaSintomas = document.getElementById('sintomas');
const contador = document.getElementById('contador');
const boton = document.getElementById('enviar');
const cintaError = document.getElementById('error-servidor');
const cintaErrorTexto = document.getElementById('error-servidor-texto');
const tituloHero = document.getElementById('titulo-hero');
const lineaContexto = document.getElementById('linea-contexto');
const contextoAvatar = document.getElementById('contexto-avatar');
const contextoNombre = document.getElementById('contexto-nombre');
const contextoDetalle = document.getElementById('contexto-detalle');

const validarTodo = conectarFormulario(formulario, { sintomas: validarSintomas });

function mostrarErrorServidor(mensaje) {
  cintaErrorTexto.textContent = mensaje;
  cintaError.hidden = false;
}

function marcarOcupado(ocupado) {
  boton.disabled = ocupado;
  boton.setAttribute('aria-busy', String(ocupado));
  // Se cambia el TEXTO, no solo un girito: un lector de pantalla anuncia el
  // texto, la animacion no le dice nada.
  boton.textContent = ocupado ? 'Analizando síntomas…' : 'Obtener orientación';
}

function actualizarContador() {
  const largo = areaSintomas.value.trim().length;

  if (largo < LIMITES.sintomasMin) {
    contador.textContent = `${largo} de ${LIMITES.sintomasMin} caracteres mínimos`;
    contador.classList.add('campo__contador--corto');
  } else {
    contador.textContent = `${largo} de ${LIMITES.sintomasMax} caracteres`;
    contador.classList.remove('campo__contador--corto');
  }
}

areaSintomas.addEventListener('input', actualizarContador);

function crearOpcion(valor, texto) {
  const opcion = document.createElement('option');
  opcion.value = valor;
  opcion.textContent = texto;
  return opcion;
}

/**
 * Personaliza la portada solo cuando la identidad de la mascota es inequivoca.
 * Sin sesion no se usan los datos de ejemplo para fingir que conocemos al
 * usuario; con varias mascotas el selector ya hace la pregunta necesaria.
 */
function personalizarHero(mascotas, usuario) {
  const personalizacion = obtenerPersonalizacionHero(mascotas, Boolean(usuario));

  if (!personalizacion) {
    tituloHero.textContent = '¿Qué le pasa a tu mascota?';
    lineaContexto.hidden = true;
    return;
  }

  tituloHero.textContent = `¿Cómo está ${personalizacion.nombre} hoy?`;
  contextoAvatar.textContent = personalizacion.inicial;
  contextoNombre.textContent = personalizacion.nombre;
  contextoDetalle.textContent = personalizacion.detalle
    ? ` · ${personalizacion.detalle}`
    : '';
  lineaContexto.hidden = false;
}

/**
 * Llena el selector de mascotas.
 *
 * Si solo hay una, el selector se queda oculto y se usa esa: preguntar "de
 * cual mascota" cuando solo existe una es ruido.
 */
function prepararSelector(mascotas) {
  if (mascotas.length <= 1) {
    grupoMascota.hidden = true;
    selector.replaceChildren(
      ...(mascotas.length === 1 ? [crearOpcion(mascotas[0].id, mascotas[0].nombre)] : [])
    );
    if (mascotas.length === 1) selector.value = mascotas[0].id;
    return;
  }

  grupoMascota.hidden = false;
  selector.replaceChildren(
    crearOpcion('', 'Elige una…'),
    ...mascotas.map((m) => crearOpcion(m.id, `${m.nombre} · ${m.especie}`))
  );
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  cintaError.hidden = true;

  const { valido } = validarTodo();
  if (!valido) return;

  const mascotaId = selector.value;
  if (!mascotaId) {
    mostrarErrorServidor(
      grupoMascota.hidden
        ? 'Registra primero a tu mascota para poder consultar.'
        : 'Elige de cuál mascota se trata.'
    );
    return;
  }

  const peticion = { mascotaId, sintomas: areaSintomas.value.trim() };
  marcarOcupado(true);

  try {
    const consulta = await crearConsulta(peticion);
    guardar('consulta', consulta);
    guardar('simulado', false);
    window.location.href = 'pages/resultado.html';
  } catch (error) {
    if (await backendNoListo(error)) {
      guardar('consulta', consultaEjemplo(peticion));
      guardar('simulado', true);
      window.location.href = 'pages/resultado.html';
      return;
    }
    const { mensaje } = interpretarError(error);
    mostrarErrorServidor(mensaje);
    marcarOcupado(false);
  }
});

/* ==========================================================================
   Resumen de mascotas
   ========================================================================== */

const resumenMascotas = document.getElementById('resumen-mascotas');

function pintarResumenMascotas(mascotas) {
  if (mascotas.length === 0) {
    resumenMascotas.replaceChildren(
      crearEstadoVacio({
        titulo: 'Todavía no tienes mascotas registradas',
        descripcion: 'Regístralas para llevar el historial de sus consultas.',
        accion: { href: 'pages/perfil.html', texto: 'Registrar una mascota' },
      })
    );
    return;
  }

  const rejilla = document.createElement('div');
  rejilla.className = 'rejilla';

  for (const mascota of mascotas) {
    const tarjeta = document.createElement('a');
    tarjeta.className = 'tarjeta tarjeta--enlace';
    tarjeta.href = 'pages/perfil.html';

    const identidad = document.createElement('div');
    identidad.className = 'entrada__izquierda';

    const datos = document.createElement('div');

    const nombre = document.createElement('p');
    nombre.className = 'tarjeta__titulo';
    // Nombre escrito por el usuario: textContent, nunca innerHTML.
    nombre.textContent = mascota.nombre;

    const meta = document.createElement('p');
    meta.className = 'tarjeta__meta';
    meta.style.margin = '0';
    meta.textContent = [mascota.especie, mascota.raza].filter(Boolean).join(' · ');

    datos.append(nombre, meta);
    identidad.append(crearAvatarMascota(mascota.nombre), datos);
    tarjeta.appendChild(identidad);
    rejilla.appendChild(tarjeta);
  }

  resumenMascotas.replaceChildren(rejilla);
}

/* ==========================================================================
   Ultima consulta
   ========================================================================== */

const seccionUltima = document.getElementById('seccion-ultima');
const resumenConsulta = document.getElementById('resumen-consulta');

function pintarUltimaConsulta(consulta, nombresPorId) {
  if (!consulta) return;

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
    window.location.href = 'pages/resultado.html';
  });

  resumenConsulta.replaceChildren(boton);
  seccionUltima.hidden = false;
}

/* ==========================================================================
   Arranque
   ========================================================================== */

async function cargarResumen(usuario) {
  let mascotas = [];

  try {
    const resultado = await conRespaldo(
      async () => (await listarMascotas()).mascotas,
      leer('mascotas', MASCOTAS_EJEMPLO)
    );
    mascotas = resultado.datos;
    personalizarHero(mascotas, usuario);
    pintarResumenMascotas(mascotas);
    prepararSelector(mascotas);
  } catch (error) {
    const { mensaje } = interpretarError(error);
    resumenMascotas.replaceChildren(
      crearEstadoVacio({ titulo: 'No pudimos cargar tus mascotas', descripcion: mensaje })
    );
    return;
  }

  // La ultima consulta es secundaria: si falla, el resto de la pantalla sigue
  // siendo util y no se le muestra un error al usuario por esto.
  try {
    const { datos } = await conRespaldo(
      async () => (await listarConsultas()).consultas,
      (() => {
        const ultima = leer('consulta', null);
        return ultima ? [ultima] : [];
      })()
    );

    const ordenadas = [...datos].sort(
      (a, b) => new Date(b.creadoEn ?? 0) - new Date(a.creadoEn ?? 0)
    );

    pintarUltimaConsulta(ordenadas[0], new Map(mascotas.map((m) => [m.id, m.nombre])));
  } catch (error) {
    console.error('[inicio] No se pudo cargar la ultima consulta:', error);
  }
}

comprobarConexion();
actualizarContador();

// El await es indispensable: sin el, la peticion sale antes de que Firebase
// restaure la sesion y se mostrarian mascotas de ejemplo a alguien que entro.
const usuario = await prepararSesion();
await cargarResumen(usuario);
