/**
 * Pantalla 2 · Inicio con asistente de IA (EDT 1.5.2.6).
 *
 * El asistente ocupa el centro: se elige la mascota, se marcan zonas y se
 * describe lo que se observa. "Analizar" NO manda la consulta: lleva todo al
 * triaje, donde se revisan las senales de alarma antes de enviar. Saltarse
 * esa revision seria analizar sin haber preguntado si es una emergencia.
 *
 * Debajo: patron detectado (si existe), acceso a emergencias y las ultimas
 * tres orientaciones.
 */

import { consultarSalud, listarMascotas, listarConsultas, interpretarError } from './api.js';
import { prepararSesion, nombreVisible } from './sesion.js';
import { conRespaldo, guardar, leer, MASCOTAS_EJEMPLO, consultasEjemplo } from './simulacion.js';
import { crearAvatarMascota, crearEtiquetaUrgencia, formatearFechaCorta } from './presentacion.js';
import { conectarGrupo } from './chips.js';
import { conectarDictado } from './dictado.js';
import { guardarBorrador } from './borrador.js';
import { detectarPatrones } from './patrones.js';
import { etiquetaZona } from './triaje-datos.js';

const ESPECIES = { perro: 'Perro', gato: 'Gato', otro: 'Otro' };
const $ = (id) => document.getElementById(id);

let mascotas = [];
let seleccionMascota = null;

/* ==========================================================================
   Estado de conexion
   --------------------------------------------------------------------------
   Es diagnostico para el equipo, no informacion para el usuario. Por eso el
   indicador arranca oculto y SOLO aparece cuando algo falla.
   ========================================================================== */

async function comprobarConexion() {
  try {
    await consultarSalud();
  } catch (error) {
    const { mensaje } = interpretarError(error);
    $('conexion').classList.add('conexion--falla');
    $('conexion-texto').textContent = mensaje;
    $('conexion').hidden = false;
    console.error('[inicio] Fallo la comprobacion de salud:', error);
  }
}

/* ==========================================================================
   Caja del asistente
   ========================================================================== */

/** Un boton del selector: avatar con inicial, nombre y especie. */
function crearOpcionMascota(mascota) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'asistente__mascota';
  boton.dataset.valor = mascota.id;
  boton.setAttribute('aria-pressed', 'false');

  const texto = document.createElement('span');
  const nombre = document.createElement('strong');
  nombre.textContent = mascota.nombre; // lo escribio el usuario: textContent
  const especie = document.createElement('span');
  especie.textContent = ESPECIES[mascota.especie] ?? mascota.especie;
  texto.append(nombre, especie);

  boton.append(crearAvatarMascota(mascota.nombre, { chico: true, especie: mascota.especie }), texto);
  return boton;
}

function pintarAsistente() {
  if (mascotas.length === 0) {
    // Sin mascotas, la caja invita a registrar la primera (estado de la
    // especificacion). El selector y los campos no tendrian sentido.
    $('asistente-campos').hidden = true;
    $('selector-mascotas').hidden = true;
    $('asistente-vacio').hidden = false;
    return;
  }

  const selector = $('selector-mascotas');
  selector.replaceChildren(...mascotas.map(crearOpcionMascota));
  seleccionMascota = conectarGrupo(selector);
  seleccionMascota.fijar(mascotas[0].id);
}

const zonas = conectarGrupo($('chips-zonas'), { multiple: true });
conectarDictado($('microfono'), $('descripcion'));

$('asistente').addEventListener('submit', (evento) => {
  evento.preventDefault();
  guardarBorrador({
    mascotaId: seleccionMascota?.valor() || undefined,
    zonas: zonas.valor(),
    descripcion: $('descripcion').value.trim(),
  });
  const mascotaId = seleccionMascota?.valor();
  window.location.href = mascotaId ? `sintomas.html?mascota=${encodeURIComponent(mascotaId)}` : 'sintomas.html';
});

/* ==========================================================================
   Patron y ultimas orientaciones
   ========================================================================== */

function pintarPatron(consultas) {
  const nombres = new Map(mascotas.map((m) => [m.id, m.nombre]));
  const [patron] = detectarPatrones(consultas, nombres);
  if (!patron) return; // sin patron, la tarjeta no aparece

  $('patron-texto').textContent = patron.texto;
  $('tarjeta-patron').href = `historial.html?mascota=${encodeURIComponent(patron.mascotaId)}`;
  $('tarjeta-patron').hidden = false;
}

/** Tarjeta de una orientacion reciente. Es un enlace: lleva al resultado. */
function crearTarjetaOrientacion(consulta) {
  const mascota = mascotas.find((m) => m.id === consulta.mascotaId);
  const nombre = mascota?.nombre ?? 'Mascota';

  const tarjeta = document.createElement('a');
  tarjeta.className = 'tarjeta tarjeta--compacta tarjeta--enlace lift orientacion up';
  tarjeta.href = 'resultado.html';

  const arriba = document.createElement('div');
  arriba.className = 'fila fila--separada';
  arriba.append(
    crearAvatarMascota(nombre, { chico: true, especie: mascota?.especie }),
    crearEtiquetaUrgencia(consulta.urgencia)
  );

  const titulo = document.createElement('p');
  titulo.className = 'tarjeta__titulo';
  titulo.textContent = nombre;

  const zona = (consulta.zonas ?? []).map(etiquetaZona).join(', ') || 'Sin zona';
  const meta = document.createElement('p');
  meta.className = 'tarjeta__meta';
  meta.textContent = `${zona} · ${formatearFechaCorta(consulta.creadoEn)}`;

  tarjeta.append(arriba, titulo, meta);

  // La pantalla de resultado lee la consulta de la pestana.
  tarjeta.addEventListener('click', () => {
    guardar('consulta', consulta);
    guardar('consultaRapida', false);
    guardar('mascotaConsulta', mascota ?? null);
  });

  return tarjeta;
}

function pintarUltimas(consultas) {
  const recientes = [...consultas]
    .sort((a, b) => new Date(b.creadoEn) - new Date(a.creadoEn))
    .slice(0, 3);

  // Escalonadas: cada tarjeta entra un poco despues que la anterior.
  const tarjetas = recientes.map((consulta, indice) => {
    const tarjeta = crearTarjetaOrientacion(consulta);
    tarjeta.style.setProperty('--retraso', `${0.1 + indice * 0.12}s`);
    return tarjeta;
  });

  // Sin consultas solo queda la tarjeta de agregar (estado de la especificacion).
  $('ultimas').prepend(...tarjetas);
}

/* ==========================================================================
   Arranque
   ========================================================================== */

comprobarConexion();

// El await es indispensable: sin el, la peticion sale antes de que Firebase
// restaure la sesion, va sin token y el backend responde 401 a alguien que si
// habia iniciado sesion.
const usuario = await prepararSesion();
if (usuario) {
  $('saludo').textContent = `Hola, ${nombreVisible(usuario)} · tu asistente está listo`;
}

try {
  const respuesta = await conRespaldo(
    async () => (await listarMascotas()).mascotas,
    leer('mascotas', MASCOTAS_EJEMPLO)
  );
  mascotas = respuesta.datos;
  if (respuesta.esSimulado) {
    guardar('mascotas', mascotas);
    $('cinta-demo').hidden = false;
  }
} catch (error) {
  $('error-servidor-texto').textContent = interpretarError(error).mensaje;
  $('error-servidor').hidden = false;
}

pintarAsistente();

try {
  const { datos: consultas, esSimulado } = await conRespaldo(
    async () => (await listarConsultas()).consultas,
    consultasEjemplo()
  );
  guardar('simulado', esSimulado);
  pintarPatron(consultas);
  pintarUltimas(consultas);
} catch (error) {
  // Sin historial la pantalla sigue sirviendo: el asistente es lo principal.
  console.error('[inicio] No se pudo cargar el historial:', error);
}
