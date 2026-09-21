import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

import { ErrorApi } from '../middleware/error.js';

export const AVISO_OFICIAL =
  'Esta orientación es informativa y no sustituye el diagnóstico de un médico veterinario.';

function cargarPromptVersionado() {
  const documento = readFileSync(
    new URL('../../../ia/prompt.md', import.meta.url),
    'utf8'
  );
  const marcadorInicio = '<!-- prompt:inicio -->';
  const marcadorFin = '<!-- prompt:fin -->';
  const inicio = documento.indexOf(marcadorInicio);
  const fin = documento.indexOf(marcadorFin);

  if (inicio === -1 || fin === -1 || fin <= inicio) {
    throw new Error('ia/prompt.md no contiene los marcadores del prompt versionado.');
  }

  return documento.slice(inicio + marcadorInicio.length, fin).trim();
}

// El backend y el evaluador leen la misma fuente para que el entregable mida
// exactamente el prompt que atiende las peticiones de producción.
export const PROMPT_CLASIFICACION = cargarPromptVersionado();

const EsquemaOrientacion = z.object({
  urgencia: z.enum(['leve', 'moderado', 'urgente']),
  orientacion: z.string(),
  justificacion: z.string(),
  senalesAlarma: z.array(z.string()),
});

const RESPUESTA_SIMULADA = {
  stop_reason: 'end_turn',
  parsed_output: {
    urgencia: 'leve',
    orientacion:
      'Mantén a tu mascota en reposo, obsérvala de cerca y consulta a un médico veterinario si empeora.',
    justificacion:
      'La respuesta simulada permite probar el flujo sin consumir crédito del proveedor de IA.',
    senalesAlarma: ['Dificultad para respirar', 'Pérdida de conciencia'],
  },
};

function describirProblemaZod(error) {
  const primeraRegla = error.issues[0];
  if (!primeraRegla) return 'la salida no cumple el esquema estructurado';
  return `${primeraRegla.path.join('.') || 'respuesta'}: ${primeraRegla.message}`;
}

export function validarRespuestaModelo(respuesta) {
  if (respuesta?.stop_reason === 'refusal') {
    return { valida: false, reglaIncumplida: 'el modelo rechazó la solicitud' };
  }

  if (respuesta?.parsed_output == null) {
    return { valida: false, reglaIncumplida: 'parsed_output vino vacío' };
  }

  const validacion = EsquemaOrientacion.safeParse(respuesta.parsed_output);
  if (!validacion.success) {
    return { valida: false, reglaIncumplida: describirProblemaZod(validacion.error) };
  }

  const { urgencia, orientacion, justificacion, senalesAlarma } = validacion.data;
  if (!orientacion.trim()) {
    return { valida: false, reglaIncumplida: 'orientacion debe ser una cadena no vacía' };
  }
  if (!justificacion.trim()) {
    return { valida: false, reglaIncumplida: 'justificacion debe ser una cadena no vacía' };
  }

  return {
    valida: true,
    respuesta: {
      urgencia,
      orientacion: orientacion.trim(),
      justificacion: justificacion.trim(),
      senalesAlarma,
      // El aviso se agrega fuera del esquema porque su texto no depende del modelo.
      aviso: AVISO_OFICIAL,
    },
  };
}

export function construirContenidoModelo({ mascota, sintomas }, reglaIncumplida = null) {
  const contexto = [
    'Datos de la mascota:',
    `Nombre: ${mascota.nombre}`,
    `Especie: ${mascota.especie}`,
    `Raza: ${mascota.raza || 'desconocida'}`,
    `Edad en meses: ${mascota.edadMeses ?? 'desconocida'}`,
    `Antecedentes: ${mascota.antecedentes || 'ninguno informado'}`,
    '',
    'Síntomas descritos por el dueño:',
    sintomas.slice(0, 1000),
  ].join('\n');

  if (!reglaIncumplida) return contexto;

  return [
    contexto,
    `El intento anterior incumplió esta regla: ${reglaIncumplida}. Corrige ese problema.`,
  ].join('\n\n');
}

export function construirSolicitudModelo({ modelo, contenido }) {
  return {
    model: modelo,
    max_tokens: 2000,
    system: PROMPT_CLASIFICACION,
    messages: [{ role: 'user', content: contenido }],
    output_config: { format: zodOutputFormat(EsquemaOrientacion) },
  };
}

async function invocarModeloReal({ apiKey, modelo, contenido }) {
  const cliente = new Anthropic({ apiKey });
  return cliente.messages.parse(construirSolicitudModelo({ modelo, contenido }));
}

function obtenerMaximoReintentos() {
  const configurado = Number.parseInt(process.env.LLM_MAX_REINTENTOS ?? '1', 10);
  return Number.isInteger(configurado) ? Math.min(1, Math.max(0, configurado)) : 1;
}

export async function solicitarOrientacion(datos, opciones = {}) {
  const usaModoSinGasto = !process.env.LLM_API_KEY;
  const invocar = opciones.invocarModelo ?? invocarModeloReal;
  const modelo = usaModoSinGasto
    ? 'simulado'
    : process.env.LLM_MODEL || 'claude-haiku-4-5';
  const maxReintentos = obtenerMaximoReintentos();
  let reglaIncumplida = null;

  for (let intento = 0; intento <= maxReintentos; intento += 1) {
    try {
      const respuestaCruda = usaModoSinGasto
        ? structuredClone(RESPUESTA_SIMULADA)
        : await invocar({
            apiKey: process.env.LLM_API_KEY,
            modelo,
            contenido: construirContenidoModelo(datos, reglaIncumplida),
          });
      const validacion = validarRespuestaModelo(respuestaCruda);

      if (validacion.valida) {
        return {
          ...validacion.respuesta,
          modelo,
          validaAlPrimerIntento: intento === 0,
          huboReintento: intento > 0,
        };
      }

      reglaIncumplida = validacion.reglaIncumplida;
    } catch (error) {
      // El detalle queda solo en servidor; al cliente siempre le llega el código cerrado 502.
      console.error('[ia] Falló la llamada al proveedor:', error.message);
      reglaIncumplida = 'la llamada al modelo no produjo una respuesta validable';
    }
  }

  throw new ErrorApi('IA_NO_DISPONIBLE');
}
