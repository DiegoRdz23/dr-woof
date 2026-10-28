import { SENALES } from './catalogos.js';

const SENALES_CRITICAS = [
  'convulsion',
  'convulsiones',
  'ataque',
  'sangrado',
  'hemorragia',
  'sangre',
  'no respira',
  'dificultad para respirar',
  'envenenamiento',
  'veneno',
  'intoxicacion',
  'atropellado',
  'atropello',
  'golpe fuerte',
  'no reacciona',
  'inconsciente',
  'desmayo',
  'vientre hinchado',
  'abdomen duro',
  'no puede orinar',
  'chocolate',
  'uvas',
  'xilitol',
  'cebolla',
  'parto',
  'no puede parir',
];

const INDICACION_URGENTE = 'Acude a un médico veterinario de inmediato.';

export function normalizarTexto(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function buscarSenalCritica(sintomas) {
  const textoNormalizado = normalizarTexto(sintomas);
  return SENALES_CRITICAS.find((senal) => textoNormalizado.includes(senal)) ?? null;
}

/**
 * Red de seguridad clinica (seccion 6.5 del plan).
 *
 * Eleva a urgente, sin importar lo que dijo el modelo, en dos casos:
 *   1. La descripcion menciona una senal critica (lista de arriba).
 *   2. El dueno marco al menos una casilla de "Es una emergencia?".
 *      Si la persona dice que su mascota convulsiona, ningun modelo debe
 *      poder contestarle "leve".
 *
 * El motivo se agrega como PRIMER factor, para que la tarjeta "Por que?"
 * explique por que el nivel no coincide con lo que el modelo razono.
 */
export function aplicarSeguridadClinica(sintomas, respuesta, senalesMarcadas = []) {
  const senalCritica = buscarSenalCritica(sintomas);
  const senalMarcada = senalesMarcadas.length > 0 ? SENALES[senalesMarcadas[0]] : null;
  const motivo = senalMarcada
    ? `Señal de alarma marcada: ${senalMarcada.toLowerCase()}`
    : senalCritica
      ? `Señal crítica en la descripción: ${senalCritica}`
      : null;
  const debeElevar = Boolean(motivo) && respuesta.urgencia !== 'urgente';

  if (!debeElevar) {
    return { ...respuesta, urgenciaForzada: false };
  }

  return {
    ...respuesta,
    urgencia: 'urgente',
    orientacion: `${INDICACION_URGENTE} ${respuesta.orientacion}`,
    factores: [{ nombre: motivo, efecto: 'eleva' }, ...(respuesta.factores ?? [])],
    urgenciaForzada: true,
  };
}
