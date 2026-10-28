/**
 * Piezas de presentacion compartidas entre pantallas.
 *
 * Existe para que la urgencia y las fechas se vean IGUAL en todos lados. Si
 * cada pantalla arma su propia etiqueta, tarde o temprano una dice "Urgente"
 * y otra "Atencion inmediata" para el mismo dato, y el usuario deja de
 * confiar en lo que lee.
 *
 * SEGURIDAD: todo se construye con createElement y textContent. Nada aqui
 * usa innerHTML, porque varios de estos textos vienen del modelo o los
 * escribio el usuario.
 */

/** Devuelve una inicial estable incluso si el dato llegara vacio o no fuera texto. */
export function obtenerInicialMascota(nombre) {
  if (typeof nombre !== 'string') return '?';
  return nombre.trim().charAt(0).toUpperCase() || '?';
}

/**
 * Avatar con la inicial de la mascota. El fondo depende de la especie
 * (perro durazno, gato menta, otro lila), como pide la especificacion.
 */
export function crearAvatarMascota(nombre, { chico = false, especie = 'perro' } = {}) {
  const avatar = document.createElement('span');
  avatar.className = `avatar avatar--${['perro', 'gato', 'otro'].includes(especie) ? especie : 'perro'}`;
  if (chico) avatar.classList.add('avatar--chico');
  avatar.textContent = obtenerInicialMascota(nombre);
  avatar.setAttribute('aria-hidden', 'true');
  return avatar;
}

/**
 * Presentacion de cada nivel de urgencia. Debe coincidir con resultado.js:
 * misma palabra en todas las pantallas.
 */
export const NIVELES = {
  leve: { clase: 'etiqueta-nivel--leve', titulo: 'Observa en casa y vigila cambios', corto: 'Leve' },
  moderado: { clase: 'etiqueta-nivel--moderado', titulo: 'Consulta pronto a tu veterinario', corto: 'Moderado' },
  urgente: { clase: 'etiqueta-nivel--urgente', titulo: 'Acude de inmediato a un veterinario', corto: 'Urgente' },
};

/**
 * Etiqueta de nivel para listas: pildora "● Nivel".
 *
 * Si la urgencia no es una de las tres del contrato no se inventa un color:
 * queda en gris y dice "Sin clasificar". Mejor eso que pintar de verde algo
 * que nadie clasifico.
 */
export function crearEtiquetaUrgencia(urgencia) {
  const nivel = NIVELES[urgencia];

  const span = document.createElement('span');
  span.className = 'etiqueta-nivel';

  if (!nivel) {
    span.textContent = 'Sin clasificar';
    return span;
  }

  span.classList.add(nivel.clase);
  span.append(nivel.corto);

  // El texto corto basta en pantalla, pero un lector de pantalla necesita la
  // frase completa para que tenga sentido fuera de contexto.
  const completo = document.createElement('span');
  completo.className = 'solo-lectores';
  completo.textContent = `: ${nivel.titulo}`;
  span.appendChild(completo);

  return span;
}

/** Fecha corta para listas: "12 oct". */
export function formatearFechaCorta(iso) {
  const fecha = new Date(iso);
  if (!iso || Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }).replace('.', '');
}

/** Mes y anio para agrupar el historial: "octubre de 2026". */
export function formatearMes(iso) {
  const fecha = new Date(iso);
  if (!iso || Number.isNaN(fecha.getTime())) return 'Sin fecha';
  return fecha.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
}

/**
 * Fecha legible en espanol de Mexico: "14 de septiembre, 9:05 a.m."
 *
 * `creadoEn` llega como cadena ISO-8601 (contrato 6.7.2). Si viniera vacia o
 * mal formada, se devuelve un guion en vez de "Invalid Date".
 */
export function formatearFecha(iso) {
  if (!iso) return '—';

  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '—';

  return fecha.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Edad legible: 8 meses, 1 año, 3 años 2 meses. */
export function formatearEdad(edadMeses) {
  if (edadMeses === null || edadMeses === undefined || edadMeses === '') return 'No especificada';

  const meses = Number(edadMeses);
  if (!Number.isFinite(meses) || meses < 0) return 'No especificada';
  if (meses < 12) return `${meses} ${meses === 1 ? 'mes' : 'meses'}`;

  const anios = Math.floor(meses / 12);
  const resto = meses % 12;
  const textoAnios = `${anios} ${anios === 1 ? 'año' : 'años'}`;

  return resto === 0 ? textoAnios : `${textoAnios} ${resto} ${resto === 1 ? 'mes' : 'meses'}`;
}

/** Crea un bloque de estado vacio con su llamada a la accion. */
export function crearEstadoVacio({ titulo, descripcion, accion }) {
  const contenedor = document.createElement('div');
  contenedor.className = 'estado';

  const tituloEl = document.createElement('p');
  tituloEl.className = 'estado__titulo';
  tituloEl.textContent = titulo;
  contenedor.appendChild(tituloEl);

  if (descripcion) {
    const p = document.createElement('p');
    p.textContent = descripcion;
    contenedor.appendChild(p);
  }

  if (accion) {
    const parrafo = document.createElement('p');
    const enlace = document.createElement('a');
    enlace.className = 'boton boton--principal';
    enlace.href = accion.href;
    enlace.textContent = accion.texto;
    parrafo.appendChild(enlace);
    contenedor.appendChild(parrafo);
  }

  return contenedor;
}
