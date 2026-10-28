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

/**
 * Historial de ejemplo para el modo demostracion.
 *
 * Las fechas se calculan contra HOY para que siempre caigan dentro de la
 * franja de 30 dias. Canela tiene tres consultas en abdomen: asi la
 * demostracion muestra tambien la tarjeta de patron detectado.
 */
export function consultasEjemplo(ahora = new Date()) {
  const haceDias = (dias, hora = 10) => {
    const fecha = new Date(ahora);
    fecha.setDate(fecha.getDate() - dias);
    fecha.setHours(hora, 15, 0, 0);
    return fecha.toISOString();
  };
  const consulta = (id, mascotaId, dias, zonas, urgencia, sintomas) => ({
    id: `sim-h${id}`,
    mascotaId,
    sintomas,
    zonas,
    duracion: '1-3',
    senales: [],
    urgencia,
    orientacion: 'Mantén a tu mascota en reposo y con agua fresca a su alcance.',
    justificacion: 'Consulta de ejemplo del modo demostración.',
    factores: [{ nombre: 'Consulta de ejemplo', efecto: 'eleva' }],
    recomendaciones: {
      proximas24h: 'Si no mejora, consulta a tu veterinario.',
      siEmpeora: 'Si no se levanta o le cuesta respirar, acude de inmediato.',
    },
    senalesAlarma: [],
    aviso: AVISO_OFICIAL,
    modelo: 'simulado',
    urgenciaForzada: false,
    creadoEn: haceDias(dias),
  });

  return [
    consulta(1, 'sim-1', 2, ['abdomen'], 'moderado', 'Vómito y decaimiento desde ayer.'),
    consulta(2, 'sim-2', 6, ['piel'], 'leve', 'Se rasca mucho detrás de las orejas.'),
    consulta(3, 'sim-1', 11, ['abdomen'], 'leve', 'Vomitó después de comer.'),
    consulta(4, 'sim-1', 17, ['patas'], 'urgente', 'No apoya la pata trasera.'),
    consulta(5, 'sim-1', 24, ['abdomen'], 'leve', 'Vomitó una vez en la mañana.'),
    consulta(6, 'sim-2', 38, ['ojos'], 'moderado', 'Lagrimeo en un ojo.'),
  ];
}

const AVISO_OFICIAL =
  'Esta orientación es informativa y no sustituye el diagnóstico de un médico veterinario.';

/**
 * Arma una consulta simulada a partir de lo capturado en el triaje.
 *
 * Sigue las mismas reglas que el backend en modo sin gasto, para que la
 * demostracion se parezca a lo real:
 *   - una senal de alarma marcada, o una palabra critica en el texto, eleva
 *     a urgente (red de seguridad clinica, seccion 6.5);
 *   - con zonas marcadas responde moderado; sin zonas, leve.
 * La version que cuenta es la del backend; esta solo existe para la
 * demostracion.
 */
export function consultaEjemplo({ mascotaId, sintomas, zonas = [], duracion = null, senales = [] }) {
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

  const palabraCritica = senalesCriticas.find((senal) => texto.includes(senal));
  const base = {
    id: `sim-consulta-${Date.now()}`,
    mascotaId,
    sintomas,
    zonas,
    duracion,
    senales,
    aviso: AVISO_OFICIAL,
    modelo: 'simulado',
    creadoEn: new Date().toISOString(),
  };

  if (senales.length > 0 || palabraCritica) {
    return {
      ...base,
      urgencia: 'urgente',
      urgenciaForzada: true,
      orientacion:
        'Acude a una clínica veterinaria de inmediato. En el trayecto, mantén a tu mascota ' +
        'abrigada, sin darle comida ni agua, y evita moverla más de lo necesario.',
      justificacion:
        'Marcaste o describiste una señal de alarma. Con esas señales no conviene esperar.',
      factores: [
        { nombre: senales.length ? 'Señal de alarma marcada' : `Mencionaste «${palabraCritica}»`, efecto: 'eleva' },
      ],
      recomendaciones: {
        proximas24h: 'Sigue las indicaciones del veterinario que lo atienda.',
        siEmpeora: 'Si pierde el conocimiento o deja de respirar, avisa al llegar a la clínica.',
      },
      senalesAlarma: ['Encías pálidas o azuladas', 'Respiración muy rápida', 'Pérdida de consciencia'],
    };
  }

  const conZonas = zonas.length > 0;
  return {
    ...base,
    urgencia: conZonas ? 'moderado' : 'leve',
    urgenciaForzada: false,
    orientacion:
      'Ofrécele agua fresca en pequeñas cantidades y mantenla en un lugar tranquilo.',
    justificacion: conZonas
      ? 'Hay una molestia localizada y no marcaste señales de alarma: conviene una revisión pronto.'
      : 'Los síntomas descritos pueden tener varias causas leves y no hay señales de alarma.',
    factores: conZonas
      ? [
          { nombre: 'Molestia localizada', efecto: 'eleva' },
          { nombre: 'Sin señales de alarma', efecto: 'reduce' },
        ]
      : [{ nombre: 'Sin señales de alarma', efecto: 'reduce' }],
    recomendaciones: {
      proximas24h: conZonas
        ? 'Agenda una revisión con tu veterinario en las próximas 24 horas.'
        : 'Si sigue igual mañana, consulta a tu veterinario.',
      siEmpeora: 'Vomita sangre, no se levanta o le cuesta respirar: acude de inmediato.',
    },
    senalesAlarma: ['Vómito repetido por más de 12 horas', 'Deja de beber agua', 'No se levanta'],
  };
}
