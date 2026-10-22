/**
 * Catalogos cerrados del triaje.
 *
 * Son los mismos ids que usa la pantalla de triaje (seccion 10 de la
 * especificacion de interfaz). Si se agrega una zona o una senal, se agrega
 * aqui Y en frontend/js/triaje-datos.js: el backend rechaza cualquier id que
 * no este en esta lista.
 *
 * Las etiquetas son las que se le pasan al modelo y las que se muestran.
 */

/** Zonas del mapa del cuerpo. */
export const ZONAS = {
  cabeza: 'Cabeza',
  ojos: 'Ojos y boca',
  pecho: 'Pecho',
  abdomen: 'Abdomen',
  patas: 'Patas',
  piel: 'Piel y cola',
};

/** Senales de alarma que se revisan antes de enviar. */
export const SENALES = {
  resp: 'Dificultad para respirar',
  conv: 'Convulsiones o desmayo',
  sang: 'Sangrado abundante',
  toxi: 'Comió algo tóxico',
  abd: 'Abdomen hinchado y duro',
};

/** Desde cuando se notan los sintomas. */
export const DURACIONES = {
  hoy: 'Hoy',
  '1-3': 'De 1 a 3 días',
  'mas-3': 'Más de 3 días',
};

/** Etapa de vida, solo para la consulta rapida sin cuenta. */
export const ETAPAS = {
  cachorro: 'Cachorro',
  adulto: 'Adulto',
  senior: 'Senior',
};
