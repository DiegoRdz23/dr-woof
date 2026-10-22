import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

import { ErrorApi } from '../middleware/error.js';
import { DURACIONES, ETAPAS, SENALES, ZONAS } from './catalogos.js';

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

/**
 * Forma que debe tener la salida del modelo (contrato v2).
 *
 *   orientacion          lo que el dueno puede hacer AHORA
 *   recomendaciones      cuando acudir (proximas 24 h) y que vigilar (si empeora)
 *   factores             lo que subio o bajo el nivel, para la tarjeta "Por que"
 *
 * Los limites de cantidad (1 a 5 factores) no van en el esquema: se revisan
 * despues en validarRespuestaModelo, porque no todas las restricciones de
 * Zod se traducen al formato estructurado del proveedor.
 */
const EsquemaOrientacion = z.object({
  urgencia: z.enum(['leve', 'moderado', 'urgente']),
  orientacion: z.string(),
  justificacion: z.string(),
  factores: z.array(
    z.object({
      nombre: z.string(),
      efecto: z.enum(['eleva', 'reduce']),
    })
  ),
  recomendaciones: z.object({
    proximas24h: z.string(),
    siEmpeora: z.string(),
  }),
  senalesAlarma: z.array(z.string()),
});

const MAXIMO_FACTORES = 5;

/**
 * Respuesta del modo sin gasto (sin LLM_API_KEY).
 *
 * Varia con las zonas marcadas para que la demostracion recorra mas de un
 * nivel: sin zonas responde leve, con zonas moderado. Las senales de alarma
 * las eleva despues la red de seguridad clinica, igual que con el modelo real.
 */
function respuestaSimulada({ contexto } = {}) {
  const conZonas = (contexto?.zonas ?? []).length > 0;
  const conSenales = (contexto?.senales ?? []).length > 0;
  // Los factores no deben contradecir lo que marco la persona: si hay una
  // senal de alarma, ninguno puede decir "sin senales".
  const factorSenales = conSenales ? [] : [{ nombre: 'Sin señales de alarma marcadas', efecto: 'reduce' }];
  return {
    stop_reason: 'end_turn',
    parsed_output: {
      urgencia: conZonas ? 'moderado' : 'leve',
      orientacion: conZonas
        ? 'Mantén a tu mascota en reposo, con agua fresca a su alcance, y evita darle comida durante unas horas.'
        : 'Mantén a tu mascota en reposo y obsérvala de cerca durante el día.',
      justificacion:
        'Respuesta simulada: permite probar el flujo completo sin consumir crédito del proveedor de IA.',
      factores: [
        conZonas
          ? { nombre: 'Molestia localizada en una zona', efecto: 'eleva' }
          : { nombre: 'Malestar sin zona definida', efecto: 'eleva' },
        ...factorSenales,
      ],
      recomendaciones: {
        proximas24h: conZonas
          ? 'Agenda una revisión con tu veterinario en las próximas 24 horas.'
          : 'Si los síntomas siguen mañana, consulta a tu veterinario.',
        siEmpeora: 'Si vomita sangre, no se levanta o le cuesta respirar, acude de inmediato.',
      },
      senalesAlarma: ['Dificultad para respirar', 'Pérdida de conciencia'],
    },
  };
}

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

  const { urgencia, orientacion, justificacion, factores, recomendaciones, senalesAlarma } =
    validacion.data;
  if (!orientacion.trim()) {
    return { valida: false, reglaIncumplida: 'orientacion debe ser una cadena no vacía' };
  }
  if (!justificacion.trim()) {
    return { valida: false, reglaIncumplida: 'justificacion debe ser una cadena no vacía' };
  }
  if (factores.length < 1 || factores.length > MAXIMO_FACTORES) {
    return {
      valida: false,
      reglaIncumplida: `factores debe tener entre 1 y ${MAXIMO_FACTORES} elementos`,
    };
  }
  if (factores.some((factor) => !factor.nombre.trim())) {
    return { valida: false, reglaIncumplida: 'cada factor necesita un nombre no vacío' };
  }
  if (!recomendaciones.proximas24h.trim() || !recomendaciones.siEmpeora.trim()) {
    return {
      valida: false,
      reglaIncumplida: 'recomendaciones.proximas24h y recomendaciones.siEmpeora no pueden ir vacías',
    };
  }

  return {
    valida: true,
    respuesta: {
      urgencia,
      orientacion: orientacion.trim(),
      justificacion: justificacion.trim(),
      factores: factores.map((factor) => ({ nombre: factor.nombre.trim(), efecto: factor.efecto })),
      recomendaciones: {
        proximas24h: recomendaciones.proximas24h.trim(),
        siEmpeora: recomendaciones.siEmpeora.trim(),
      },
      senalesAlarma,
      // El aviso se agrega fuera del esquema porque su texto no depende del modelo.
      aviso: AVISO_OFICIAL,
    },
  };
}

/** Convierte una lista de ids a sus etiquetas, o devuelve `vacio`. */
function etiquetas(ids, catalogo, vacio) {
  return ids?.length ? ids.map((id) => catalogo[id] ?? id).join(', ') : vacio;
}

/**
 * Arma el mensaje para el modelo.
 *
 * `mascota` puede ser un perfil guardado (consulta con cuenta) o solo
 * especie y etapa (consulta rapida). `contexto` trae lo que se marco en el
 * triaje: zonas, duracion y senales de alarma.
 */
export function construirContenidoModelo({ mascota, sintomas, contexto = {} }, reglaIncumplida = null) {
  const datosMascota = mascota.nombre
    ? [
        'Datos de la mascota:',
        `Nombre: ${mascota.nombre}`,
        `Especie: ${mascota.especie}`,
        `Raza: ${mascota.raza || 'desconocida'}`,
        `Edad en meses: ${mascota.edadMeses ?? 'desconocida'}`,
        `Antecedentes: ${mascota.antecedentes || 'ninguno informado'}`,
      ]
    : [
        'Consulta rápida sin perfil guardado.',
        `Especie: ${mascota.especie || 'no indicada'}`,
        `Etapa de vida: ${ETAPAS[mascota.etapa] ?? 'no indicada'}`,
      ];

  const lineasContexto = [
    `Zonas señaladas en el mapa del cuerpo: ${etiquetas(contexto.zonas, ZONAS, 'ninguna (el dueño no está seguro)')}`,
    `Desde cuándo: ${DURACIONES[contexto.duracion] ?? 'no indicado'}`,
    `Señales de alarma marcadas por el dueño: ${etiquetas(contexto.senales, SENALES, 'ninguna')}`,
  ];

  const contenido = [
    ...datosMascota,
    '',
    ...lineasContexto,
    '',
    'Síntomas descritos por el dueño:',
    sintomas.slice(0, 1000),
  ].join('\n');

  if (!reglaIncumplida) return contenido;

  return [
    contenido,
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
        ? respuestaSimulada(datos)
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
