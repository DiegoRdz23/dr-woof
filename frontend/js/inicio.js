/**
 * Pantalla de inicio.
 *
 * Resumen de la seccion 6.4, pantalla 6: mascotas registradas, ultima
 * consulta y acceso rapido a sintomas. Ademas comprueba la conexion con el
 * backend, que es el criterio de aceptacion de T4.
 */

import { consultarSalud, listarMascotas, listarConsultas, interpretarError } from './api.js';
import { prepararSesion } from './sesion.js';
import { conRespaldo, guardar, leer, MASCOTAS_EJEMPLO } from './simulacion.js';
import { crearEtiquetaUrgencia, formatearFecha, crearEstadoVacio } from './presentacion.js';

/* ==========================================================================
   Estado de conexion con el backend
   ========================================================================== */

const contenedorConexion = document.getElementById('conexion');
const textoConexion = document.getElementById('conexion-texto');

/**
 * Llama a GET /api/health y refleja el resultado.
 *
 * En la practica es el primer aviso de que algo esta mal: si esto falla, no
 * vale la pena depurar las demas pantallas hasta arreglarlo.
 */
async function comprobarConexion() {
  try {
    const salud = await consultarSalud();

    contenedorConexion.classList.add('conexion--ok');
    textoConexion.textContent = `Servidor conectado · v${salud.version}`;

    // Los servicios pueden estar apagados aunque el servidor responda.
    // Decirlo evita perseguir errores fantasma.
    const apagados = [];
    if (salud.servicios?.firebase?.startsWith('apagado')) apagados.push('Firebase');
    if (salud.servicios?.modelo === 'modo sin gasto') apagados.push('modelo (simulado)');

    if (apagados.length > 0) {
      textoConexion.textContent += ` · sin ${apagados.join(' ni ')}`;
    }
  } catch (error) {
    const { mensaje } = interpretarError(error);
    contenedorConexion.classList.add('conexion--falla');
    textoConexion.textContent = mensaje;
    console.error('[inicio] Fallo la comprobacion de salud:', error);
  }
}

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

  const tarjeta = document.createElement('div');
  tarjeta.className = 'tarjeta';

  const cuenta = document.createElement('p');
  cuenta.className = 'tarjeta__titulo';
  cuenta.textContent =
    mascotas.length === 1 ? '1 mascota registrada' : `${mascotas.length} mascotas registradas`;
  tarjeta.appendChild(cuenta);

  // Los nombres los escribio el usuario: se unen como TEXTO, nunca como HTML.
  const nombres = document.createElement('p');
  nombres.className = 'tarjeta__meta';
  nombres.textContent = mascotas.map((m) => m.nombre).join(' · ');
  tarjeta.appendChild(nombres);

  const acciones = document.createElement('p');
  acciones.style.margin = 'var(--e4) 0 0';

  const ver = document.createElement('a');
  ver.className = 'boton boton--secundario';
  ver.href = 'pages/perfil.html';
  ver.textContent = 'Ver mis mascotas';

  acciones.appendChild(ver);
  tarjeta.appendChild(acciones);

  resumenMascotas.replaceChildren(tarjeta);
}

/* ==========================================================================
   Ultima consulta
   ========================================================================== */

const seccionUltima = document.getElementById('seccion-ultima');
const resumenConsulta = document.getElementById('resumen-consulta');

function pintarUltimaConsulta(consulta, nombresPorId) {
  if (!consulta) return; // la seccion se queda oculta: no hay nada que resumir

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'entrada';

  const encabezado = document.createElement('div');
  encabezado.className = 'entrada__encabezado';

  const izquierda = document.createElement('div');
  izquierda.style.display = 'flex';
  izquierda.style.alignItems = 'center';
  izquierda.style.gap = 'var(--e3)';
  izquierda.style.flexWrap = 'wrap';
  izquierda.appendChild(crearEtiquetaUrgencia(consulta.urgencia));

  const nombre = document.createElement('strong');
  nombre.textContent = nombresPorId.get(consulta.mascotaId) ?? 'Mascota';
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

async function cargarResumen() {
  let mascotas = [];

  try {
    const resultado = await conRespaldo(
      async () => (await listarMascotas()).mascotas,
      leer('mascotas', MASCOTAS_EJEMPLO)
    );
    mascotas = resultado.datos;
    pintarResumenMascotas(mascotas);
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

// La salud no depende de la sesion, asi que arranca de inmediato.
comprobarConexion();

// El resumen si: sin esperar a que Firebase restaure la sesion, la peticion
// sale sin token y se mostrarian mascotas de ejemplo a alguien que ya entro.
await prepararSesion();
await cargarResumen();
