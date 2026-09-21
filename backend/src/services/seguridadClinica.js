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

export function aplicarSeguridadClinica(sintomas, respuesta) {
  const senalCritica = buscarSenalCritica(sintomas);
  const debeElevar = Boolean(senalCritica) && respuesta.urgencia !== 'urgente';

  if (!debeElevar) {
    return { ...respuesta, urgenciaForzada: false };
  }

  return {
    ...respuesta,
    urgencia: 'urgente',
    orientacion: `${INDICACION_URGENTE} ${respuesta.orientacion}`,
    urgenciaForzada: true,
  };
}
