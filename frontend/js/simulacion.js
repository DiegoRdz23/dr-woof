/**
 * Datos simulados mientras el backend responde 501.
 *
 * COMO FUNCIONA: cada pantalla llama primero a la API real. Si el backend
 * responde NO_IMPLEMENTADO, cae aqui y sigue con datos de mentira. En cuanto
 * la ruta se implemente, la pantalla usa la respuesta real sin que haya que
 * tocar una linea.
 *
 * TEMPORAL: este archivo se borra cuando las ocho rutas del contrato esten
 * implementadas. Mientras exista, `esSimulado` viene en true y la pantalla
 * lo muestra, para que nadie confunda una demostracion con el producto.
 */

import { ErrorApi, haySesion } from './api.js';

/**
 * true si el error significa "el backend todavia no puede atender esto".
 *
 * Hay DOS formas de que eso pase, y confundirlas costaria caro:
 *
 * 1. NO_IMPLEMENTADO (501) - la ruta existe pero responde 501. Es el caso de
 *    POST /api/auth/register.
 *
 * 2. NO_AUTENTICADO (401) SIN sesion iniciada - las rutas de mascotas y
 *    consultas estan detras del middleware de autenticacion, que corre ANTES
 *    del de "no implementado". Sin token responden 401, nunca 501, aunque su
 *    logica no exista todavia.
 *
 * La condicion "sin sesion iniciada" es la que hace esto seguro: en cuanto
 * exista el inicio de sesion, habra token, y un 401 volvera a significar lo
 * que debe significar - sesion invalida - en vez de caer en la simulacion.
 * Es decir, este respaldo se apaga solo.
 */
export async function backendNoListo(error) {
  if (!(error instanceof ErrorApi)) return false;
  if (error.codigo === 'NO_IMPLEMENTADO') return true;
  if (error.codigo === 'NO_AUTENTICADO') return !(await haySesion());
  return false;
}

/**
 * Ejecuta la llamada real y, si el backend todavia no puede atenderla,
 * devuelve el respaldo simulado.
 */
export async function conRespaldo(llamadaReal, respaldo) {
  try {
    return { datos: await llamadaReal(), esSimulado: false };
  } catch (error) {
    if (await backendNoListo(error)) {
      return { datos: respaldo, esSimulado: true };
    }
    throw error;
  }
}

/* ==========================================================================
   Almacen temporal en el navegador
   --------------------------------------------------------------------------
   Guarda lo que el usuario captura durante el recorrido para que las
   pantallas se comuniquen entre si. Se borra al cerrar la pestana.
   ========================================================================== */

const CLAVE = 'drwoof-simulacion';

function leerTodo() {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE) ?? '{}');
  } catch {
    return {};
  }
}

export function guardar(clave, valor) {
  try {
    const todo = leerTodo();
    todo[clave] = valor;
    sessionStorage.setItem(CLAVE, JSON.stringify(todo));
  } catch {
    // Modo privado del navegador o almacenamiento lleno. No es critico:
    // la pantalla siguiente usa sus datos de ejemplo.
  }
}

export function leer(clave, porOmision = null) {
  return leerTodo()[clave] ?? porOmision;
}

/* ==========================================================================
   Datos de ejemplo
   ========================================================================== */

export const MASCOTAS_EJEMPLO = [
  {
    id: 'sim-1',
    nombre: 'Canela',
    especie: 'perro',
    raza: 'Mestiza',
    edadMeses: 36,
    antecedentes: '',
    creadoEn: '2026-09-10T18:22:00.000Z',
  },
  {
    id: 'sim-2',
    nombre: 'Michi',
    especie: 'gato',
    raza: '',
    edadMeses: null,
    antecedentes: 'Rescatado, sin historial previo',
    creadoEn: '2026-09-14T09:05:00.000Z',
  },
];

const AVISO_OFICIAL =
  'Esta orientación es informativa y no sustituye el diagnóstico de un médico veterinario.';

/**
 * Arma una consulta simulada a partir de los sintomas capturados.
 *
 * Incluye la red de seguridad clinica de la seccion 6.5 para que la pantalla
 * de resultado se pueda probar con un caso urgente de verdad. La version que
 * cuenta es la del backend; esta solo existe para la demostracion.
 */
export function consultaEjemplo({ mascotaId, sintomas }) {
  const texto = (sintomas ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

  const senalesCriticas = [
    'convulsion', 'convulsiones', 'ataque', 'sangrado', 'hemorragia', 'sangre',
    'no respira', 'dificultad para respirar', 'envenenamiento', 'veneno',
    'intoxicacion', 'atropellado', 'atropello', 'golpe fuerte', 'no reacciona',
    'inconsciente', 'desmayo', 'vientre hinchado', 'abdomen duro',
    'no puede orinar', 'chocolate', 'uvas', 'xilitol', 'cebolla', 'parto',
  ];

  const hayAlarma = senalesCriticas.some((senal) => texto.includes(senal));

  if (hayAlarma) {
    return {
      id: 'sim-consulta-1',
      mascotaId,
      sintomas,
      urgencia: 'urgente',
      urgenciaForzada: true,
      orientacion:
        'Acude a una clínica veterinaria de inmediato. En el trayecto, mantén a tu mascota ' +
        'abrigada, sin darle comida ni agua, y evita moverla más de lo necesario.',
      justificacion:
        'La descripción menciona una señal crítica que requiere atención profesional sin demora.',
      senalesAlarma: [
        'Encías pálidas o azuladas',
        'Respiración muy rápida o entrecortada',
        'Pérdida de consciencia',
      ],
      aviso: AVISO_OFICIAL,
      modelo: 'simulado',
      creadoEn: new Date().toISOString(),
    };
  }

  return {
    id: 'sim-consulta-1',
    mascotaId,
    sintomas,
    urgencia: 'moderado',
    urgenciaForzada: false,
    orientacion:
      'Observa a tu mascota durante las próximas 24 horas. Ofrécele agua fresca en pequeñas ' +
      'cantidades y mantenla en un lugar tranquilo. Si no mejora o aparece alguna de las ' +
      'señales de abajo, acude al veterinario.',
    justificacion:
      'Los síntomas descritos pueden tener varias causas, algunas leves. El seguimiento cercano ' +
      'permite distinguir si se complica.',
    senalesAlarma: [
      'Vómito repetido por más de 12 horas',
      'Deja de beber agua',
      'Decaimiento marcado o no se levanta',
    ],
    aviso: AVISO_OFICIAL,
    modelo: 'simulado',
    creadoEn: new Date().toISOString(),
  };
}
