/**
 * Deteccion de patrones y franja de 30 dias (secciones 10.4 y 10.6).
 *
 * Funciones puras: reciben datos y devuelven datos, sin tocar el DOM. Asi se
 * pueden probar sin navegador y las usan igual el inicio y el historial.
 */

import { etiquetaZona } from './triaje-datos.js';

const UN_DIA_MS = 24 * 60 * 60 * 1000;
export const DIAS_VENTANA = 30;
export const MINIMO_PATRON = 3;

/** Orden de gravedad, para quedarse con el nivel mas alto de un dia. */
const GRAVEDAD = { leve: 1, moderado: 2, urgente: 3 };

/** Medianoche local del dia de `fecha`, en milisegundos. */
function inicioDelDia(fecha) {
  const copia = new Date(fecha);
  copia.setHours(0, 0, 0, 0);
  return copia.getTime();
}

/** true si la consulta cae dentro de los ultimos 30 dias (hoy incluido). */
function dentroDeVentana(consulta, ahora) {
  const fecha = new Date(consulta.creadoEn).getTime();
  if (Number.isNaN(fecha)) return false;
  const inicioVentana = inicioDelDia(ahora) - (DIAS_VENTANA - 1) * UN_DIA_MS;
  return fecha >= inicioVentana && fecha <= ahora.getTime();
}

/**
 * Patron: una misma mascota con 3 o mas consultas en la MISMA ZONA en los
 * ultimos 30 dias, sin importar su nivel (decision del 21 de octubre: por
 * zona, no por sintoma, porque la zona es un dato cerrado y confiable).
 *
 * @param {object[]} consultas  consultas con mascotaId, zonas y creadoEn
 * @param {Map<string,string>} nombres  nombre de cada mascota por id
 * @param {Date} ahora
 * @returns {object[]} patrones, del mas repetido al menos repetido:
 *   { mascotaId, nombre, zona, etiquetaZona, cantidad, texto }
 */
export function detectarPatrones(consultas, nombres, ahora = new Date()) {
  const conteo = new Map();

  for (const consulta of consultas) {
    if (!consulta.mascotaId || !dentroDeVentana(consulta, ahora)) continue;
    // Una consulta con la misma zona repetida cuenta una sola vez.
    for (const zona of new Set(consulta.zonas ?? [])) {
      const clave = `${consulta.mascotaId}|${zona}`;
      conteo.set(clave, (conteo.get(clave) ?? 0) + 1);
    }
  }

  return [...conteo.entries()]
    .filter(([, cantidad]) => cantidad >= MINIMO_PATRON)
    .map(([clave, cantidad]) => {
      const [mascotaId, zona] = clave.split('|');
      const nombre = nombres.get(mascotaId) ?? 'Tu mascota';
      const etiqueta = etiquetaZona(zona);
      return {
        mascotaId,
        nombre,
        zona,
        etiquetaZona: etiqueta,
        cantidad,
        texto: `${nombre}: ${cantidad} consultas en ${etiqueta} en ${DIAS_VENTANA} días`,
      };
    })
    .sort((a, b) => b.cantidad - a.cantidad);
}

/**
 * Franja de los ultimos 30 dias: un elemento por dia, del mas antiguo a hoy.
 * Cada dia lleva el nivel MAS ALTO de sus consultas, o null si no hubo.
 *
 * @returns {{ fecha: Date, nivel: string|null, cantidad: number }[]}
 */
export function construirFranja(consultas, ahora = new Date()) {
  const hoy = inicioDelDia(ahora);
  const dias = Array.from({ length: DIAS_VENTANA }, (_, i) => ({
    fecha: new Date(hoy - (DIAS_VENTANA - 1 - i) * UN_DIA_MS),
    nivel: null,
    cantidad: 0,
  }));

  for (const consulta of consultas) {
    if (!dentroDeVentana(consulta, ahora)) continue;
    const indice = Math.round((inicioDelDia(consulta.creadoEn) - dias[0].fecha.getTime()) / UN_DIA_MS);
    const dia = dias[indice];
    if (!dia) continue;
    dia.cantidad += 1;
    if ((GRAVEDAD[consulta.urgencia] ?? 0) > (GRAVEDAD[dia.nivel] ?? 0)) {
      dia.nivel = consulta.urgencia;
    }
  }

  return dias;
}
