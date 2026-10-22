import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AVISO_OFICIAL,
  construirContenidoModelo,
  construirSolicitudModelo,
  solicitarOrientacion,
  validarRespuestaModelo,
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
            factores: [{ nombre: 'Decaimiento', efecto: 'eleva' }],
            recomendaciones: {
              proximas24h: 'Acude a revisión mañana.',
              siEmpeora: 'Si deja de comer, acude de inmediato.',
            },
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

const respuestaValida = (cambios = {}) => ({
  stop_reason: 'end_turn',
  parsed_output: {
    urgencia: 'moderado',
    orientacion: 'Mantén reposo.',
    justificacion: 'Requiere revisión.',
    factores: [{ nombre: 'Vómito repetido', efecto: 'eleva' }],
    recomendaciones: { proximas24h: 'Ve al veterinario.', siEmpeora: 'Acude de inmediato.' },
    senalesAlarma: [],
    ...cambios,
  },
});

test('valida factores y recomendaciones del contrato v2', () => {
  assert.equal(validarRespuestaModelo(respuestaValida()).valida, true);

  const sinFactores = validarRespuestaModelo(respuestaValida({ factores: [] }));
  assert.equal(sinFactores.valida, false);
  assert.match(sinFactores.reglaIncumplida, /factores/);

  const seisFactores = Array.from({ length: 6 }, (_, i) => ({ nombre: `F${i}`, efecto: 'eleva' }));
  assert.equal(validarRespuestaModelo(respuestaValida({ factores: seisFactores })).valida, false);

  const efectoInvalido = respuestaValida({ factores: [{ nombre: 'X', efecto: 'sube' }] });
  assert.equal(validarRespuestaModelo(efectoInvalido).valida, false);

  const recomendacionVacia = respuestaValida({
    recomendaciones: { proximas24h: '  ', siEmpeora: 'Acude.' },
  });
  assert.match(validarRespuestaModelo(recomendacionVacia).reglaIncumplida, /recomendaciones/);
});

test('el mensaje incluye zonas, duración y señales marcadas con sus etiquetas', () => {
  const contenido = construirContenidoModelo({
    ...datos,
    contexto: { zonas: ['abdomen', 'ojos'], duracion: 'mas-3', senales: ['resp'] },
  });

  assert.match(contenido, /Zonas señaladas en el mapa del cuerpo: Abdomen, Ojos y boca/);
  assert.match(contenido, /Desde cuándo: Más de 3 días/);
  assert.match(contenido, /Señales de alarma marcadas por el dueño: Dificultad para respirar/);
});

test('sin zonas el mensaje lo dice en vez de omitirlo', () => {
  const contenido = construirContenidoModelo(datos);
  assert.match(contenido, /ninguna \(el dueño no está seguro\)/);
  assert.match(contenido, /Desde cuándo: no indicado/);
});

test('la consulta rápida manda especie y etapa en lugar del perfil', () => {
  const contenido = construirContenidoModelo({
    mascota: { especie: 'gato', etapa: 'cachorro' },
    sintomas: datos.sintomas,
  });
  assert.match(contenido, /Consulta rápida sin perfil guardado/);
  assert.match(contenido, /Etapa de vida: Cachorro/);
  assert.doesNotMatch(contenido, /Nombre:/);
});

test('el modo sin gasto responde moderado cuando hay zonas marcadas', async () => {
  const llaveAnterior = process.env.LLM_API_KEY;
  delete process.env.LLM_API_KEY;

  try {
    const respuesta = await solicitarOrientacion({ ...datos, contexto: { zonas: ['patas'] } });
    assert.equal(respuesta.urgencia, 'moderado');
    assert.ok(respuesta.factores.length >= 1);
    assert.ok(respuesta.recomendaciones.proximas24h);
  } finally {
    if (llaveAnterior !== undefined) process.env.LLM_API_KEY = llaveAnterior;
  }
});
