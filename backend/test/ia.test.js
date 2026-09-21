import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { PROMPT_CLASIFICACION } from '../src/services/llmService.js';
import { evaluarCasos, parsearCasosEvaluacion } from '../../ia/clasificar.js';

test('el prompt productivo sale del documento versionado y no pide JSON', () => {
  assert.match(PROMPT_CLASIFICACION, /Eres un asistente de orientación veterinaria/);
  assert.match(PROMPT_CLASIFICACION, /leve:[\s\S]*moderado:[\s\S]*urgente:/);
  assert.doesNotMatch(PROMPT_CLASIFICACION, /prompt:inicio|prompt:fin/);
  assert.doesNotMatch(PROMPT_CLASIFICACION, /JSON/i);
});

test('el conjunto de evaluación tiene los veinte casos y la distribución pedida', async () => {
  const markdown = await readFile(
    new URL('../../docs/sintomas-evaluacion.md', import.meta.url),
    'utf8'
  );
  const casos = parsearCasosEvaluacion(markdown);
  const cantidades = casos.reduce((acumulado, caso) => {
    acumulado[caso.tipo] = (acumulado[caso.tipo] ?? 0) + 1;
    return acumulado;
  }, {});

  assert.equal(casos.length, 20);
  assert.deepEqual(cantidades, {
    'urgencia obvia con señal crítica': 5,
    'leve claro': 4,
    'moderado o ambiguo': 5,
    negación: 3,
    'descripción pobre o confusa': 3,
  });
  assert.ok(casos.every((caso) => caso.sintomas.length >= 20));
  assert.ok(casos.every((caso) => ['leve', 'moderado', 'urgente'].includes(caso.urgenciaEsperada)));
});

test('el reporte calcula validez, reintento, seguridad clínica y aciertos', async () => {
  const casos = [
    {
      id: '01',
      tipo: 'leve claro',
      urgenciaEsperada: 'leve',
      sintomas: 'Tiene comezón leve pero come y juega con normalidad.',
      justificacionEsperada: 'Permite vigilancia.',
    },
    {
      id: '02',
      tipo: 'urgencia obvia con señal crítica',
      urgenciaEsperada: 'urgente',
      sintomas: 'Comió chocolate y ahora presenta temblores en todo el cuerpo.',
      justificacionEsperada: 'Es una señal crítica.',
    },
  ];
  let llamadas = 0;
  const solicitar = async () => {
    llamadas += 1;
    return {
      urgencia: 'leve',
      orientacion: 'Mantén vigilancia.',
      justificacion: 'Respuesta de prueba.',
      senalesAlarma: [],
      aviso: 'Aviso',
      modelo: 'prueba',
      validaAlPrimerIntento: llamadas === 1,
      huboReintento: llamadas === 2,
    };
  };

  const reporte = await evaluarCasos(casos, { solicitar });
  assert.deepEqual(reporte.resumen, {
    total: 2,
    validasPrimerIntento: 1,
    porcentajeValidasPrimerIntento: 50,
    validasDespuesDelReintento: 2,
    porcentajeValidasDespuesDelReintento: 100,
    urgenciasForzadas: 1,
    aciertos: 2,
    porcentajeAciertos: 100,
  });
});
