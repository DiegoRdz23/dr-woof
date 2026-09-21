import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AVISO_OFICIAL,
  construirContenidoModelo,
  construirSolicitudModelo,
  solicitarOrientacion,
} from '../src/services/llmService.js';

const datos = {
  mascota: { nombre: 'Firulais', especie: 'perro', edadMeses: 24 },
  sintomas: 'Tiene malestar desde hace varias horas y está decaído.',
};

test('construye la solicitud estructurada de Haiku sin thinking ni JSON en el prompt', () => {
  const contenido = construirContenidoModelo(datos);
  const solicitud = construirSolicitudModelo({
    modelo: 'claude-haiku-4-5',
    contenido,
  });

  assert.equal(solicitud.model, 'claude-haiku-4-5');
  assert.equal(solicitud.max_tokens, 2000);
  assert.equal('thinking' in solicitud, false);
  assert.equal(solicitud.output_config.format.type, 'json_schema');
  assert.doesNotMatch(solicitud.system, /JSON/i);
  assert.deepEqual(solicitud.messages, [{ role: 'user', content: contenido }]);
});

test('incluye los datos clínicos disponibles de la mascota en el mensaje', () => {
  const contenido = construirContenidoModelo({
    mascota: {
      nombre: 'Firulais',
      especie: 'perro',
      raza: 'mestizo',
      edadMeses: 24,
      antecedentes: 'alergia alimentaria',
    },
    sintomas: 'Comió chocolate y presenta temblores desde hace veinte minutos.',
  });

  assert.match(contenido, /Nombre: Firulais/);
  assert.match(contenido, /Especie: perro/);
  assert.match(contenido, /Raza: mestizo/);
  assert.match(contenido, /Edad en meses: 24/);
  assert.match(contenido, /Antecedentes: alergia alimentaria/);
  assert.match(contenido, /Comió chocolate/);
});

test('el modo sin gasto devuelve una respuesta válida y el aviso oficial', async () => {
  const llaveAnterior = process.env.LLM_API_KEY;
  delete process.env.LLM_API_KEY;

  try {
    const respuesta = await solicitarOrientacion(datos);
    assert.equal(respuesta.urgencia, 'leve');
    assert.equal(respuesta.aviso, AVISO_OFICIAL);
    assert.equal(respuesta.modelo, 'simulado');
    assert.equal(respuesta.validaAlPrimerIntento, true);
  } finally {
    if (llaveAnterior === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = llaveAnterior;
  }
});

test('reintenta una respuesta inválida indicando la regla incumplida', async () => {
  const llaveAnterior = process.env.LLM_API_KEY;
  const reintentosAnteriores = process.env.LLM_MAX_REINTENTOS;
  process.env.LLM_API_KEY = 'llave-de-prueba';
  process.env.LLM_MAX_REINTENTOS = '1';
  const contenidos = [];

  try {
    const respuesta = await solicitarOrientacion(datos, {
      invocarModelo: async ({ contenido, modelo }) => {
        contenidos.push(contenido);
        assert.equal(modelo, 'claude-haiku-4-5');
        if (contenidos.length === 1) {
          return {
            stop_reason: 'end_turn',
            parsed_output: {
              urgencia: 'grave',
              orientacion: 'Observa a la mascota.',
              justificacion: 'Respuesta inválida para probar el reintento.',
              senalesAlarma: [],
            },
          };
        }
        return {
          stop_reason: 'end_turn',
          parsed_output: {
            urgencia: 'moderado',
            orientacion: 'Agenda una revisión veterinaria.',
            justificacion: 'Los síntomas requieren vigilancia profesional.',
            senalesAlarma: [],
          },
        };
      },
    });

    assert.equal(contenidos.length, 2);
    assert.match(contenidos[1], /urgencia/);
    assert.doesNotMatch(contenidos[0], /JSON/i);
    assert.equal(respuesta.huboReintento, true);
    assert.equal(respuesta.aviso, AVISO_OFICIAL);
  } finally {
    if (llaveAnterior === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = llaveAnterior;
    if (reintentosAnteriores === undefined) delete process.env.LLM_MAX_REINTENTOS;
    else process.env.LLM_MAX_REINTENTOS = reintentosAnteriores;
  }
});

test('devuelve IA_NO_DISPONIBLE si ambos intentos incumplen el contrato', async () => {
  const llaveAnterior = process.env.LLM_API_KEY;
  process.env.LLM_API_KEY = 'llave-de-prueba';

  try {
    await assert.rejects(
      solicitarOrientacion(datos, {
        invocarModelo: async () => ({
          stop_reason: 'end_turn',
          parsed_output: {
            urgencia: 'grave',
            orientacion: 'Observa a la mascota.',
            justificacion: 'Respuesta inválida para probar el error.',
            senalesAlarma: [],
          },
        }),
      }),
      (error) => error.codigo === 'IA_NO_DISPONIBLE' && error.http === 502
    );
  } finally {
    if (llaveAnterior === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = llaveAnterior;
  }
});

test('un rechazo del modelo se reintenta y termina en 502 si persiste', async () => {
  const llaveAnterior = process.env.LLM_API_KEY;
  process.env.LLM_API_KEY = 'llave-de-prueba';

  try {
    await assert.rejects(
      solicitarOrientacion(datos, {
        invocarModelo: async () => ({ stop_reason: 'refusal', parsed_output: null }),
      }),
      (error) => error.codigo === 'IA_NO_DISPONIBLE' && error.http === 502
    );
  } finally {
    if (llaveAnterior === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = llaveAnterior;
  }
});
