/**
 * Borrador de consulta.
 *
 * La portada y el inicio dejan elegir especie, zonas y escribir una
 * descripcion ANTES de llegar al triaje. Este modulo lleva esos datos de una
 * pantalla a otra para que la persona no tenga que repetirlos.
 *
 * Vive en sessionStorage: se borra al cerrar la pestana y nunca sale del
 * navegador. No es el historial; el historial lo guarda el backend.
 *
 * Forma del borrador (todos los campos son opcionales):
 *   {
 *     mascotaId:   'abc123',          // solo con cuenta
 *     especie:     'perro' | 'gato' | 'otro',
 *     etapa:       'cachorro' | 'adulto' | 'senior',
 *     zonas:       ['abdomen', 'patas'],
 *     descripcion: 'Desde ayer no quiere comer...'
 *   }
 */

const CLAVE = 'drwoof-borrador';

export function guardarBorrador(borrador) {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(borrador));
  } catch {
    // Modo privado o almacenamiento lleno: el triaje simplemente empieza
    // vacio. No vale la pena interrumpir a la persona por esto.
  }
}

export function leerBorrador() {
  try {
    const borrador = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null');
    return borrador && typeof borrador === 'object' ? borrador : {};
  } catch {
    return {};
  }
}

export function limpiarBorrador() {
  try {
    sessionStorage.removeItem(CLAVE);
  } catch {
    // Sin almacenamiento no hay nada que limpiar.
  }
}
