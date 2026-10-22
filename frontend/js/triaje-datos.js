/**
 * Datos del triaje (seccion 10 de la especificacion de interfaz).
 *
 * Los ids tienen que coincidir con backend/src/services/catalogos.js: el
 * backend rechaza cualquier zona, senal o duracion que no conozca.
 */

/** Zonas del mapa del cuerpo. x, y: posicion del punto sobre el perro. */
export const ZONAS = [
  { id: 'cabeza', etiqueta: 'Cabeza', x: '82%', y: '22%' },
  { id: 'ojos', etiqueta: 'Ojos y boca', x: '93%', y: '42%' },
  { id: 'pecho', etiqueta: 'Pecho', x: '72%', y: '60%' },
  { id: 'abdomen', etiqueta: 'Abdomen', x: '52%', y: '52%' },
  { id: 'patas', etiqueta: 'Patas', x: '42%', y: '86%' },
  { id: 'piel', etiqueta: 'Piel y cola', x: '22%', y: '20%' },
];

/** Senales de alarma que se revisan antes de enviar. */
export const SENALES = [
  { id: 'resp', etiqueta: 'Dificultad para respirar' },
  { id: 'conv', etiqueta: 'Convulsiones o desmayo' },
  { id: 'sang', etiqueta: 'Sangrado abundante' },
  { id: 'toxi', etiqueta: 'Comió algo tóxico' },
  { id: 'abd', etiqueta: 'Abdomen hinchado y duro' },
];

/** Respuestas rapidas a "Desde cuando notas estos sintomas?". */
export const DURACIONES = [
  { id: 'hoy', etiqueta: 'Hoy' },
  { id: '1-3', etiqueta: '1 a 3 días' },
  { id: 'mas-3', etiqueta: 'Más de 3 días' },
];

/** Etiqueta legible de una zona, o el id si no existe. */
export function etiquetaZona(id) {
  return ZONAS.find((zona) => zona.id === id)?.etiqueta ?? id;
}

export function etiquetaSenal(id) {
  return SENALES.find((senal) => senal.id === id)?.etiqueta ?? id;
}

export function etiquetaDuracion(id) {
  return DURACIONES.find((duracion) => duracion.id === id)?.etiqueta ?? null;
}

/**
 * Estimacion preliminar del medidor en vivo (seccion 10.3).
 *
 * Es solo una pista visual en el navegador: el nivel final lo asigna el
 * modelo al enviar.
 *
 * Diferencia con la especificacion: sin zonas ni senales NO se muestra
 * "Leve" sino "sin datos". Decir "Leve" cuando la persona aun no ha marcado
 * nada la tranquilizaria sin ningun motivo (decision del 21 de octubre).
 *
 * @param {string[]} zonas    ids de zonas marcadas
 * @param {string[]} senales  ids de senales de alarma marcadas
 * @returns {{ nivel: 'sin-datos'|'moderado'|'urgente', posicion: string }}
 */
export function nivelPreliminar(zonas, senales) {
  if (senales.length > 0) return { nivel: 'urgente', posicion: '88%' };
  if (zonas.length === 0) return { nivel: 'sin-datos', posicion: '50%' };
  return { nivel: 'moderado', posicion: `${Math.min(42 + zonas.length * 6, 64)}%` };
}
