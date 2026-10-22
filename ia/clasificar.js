import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

await import('../backend/src/config/entorno.js');
const { solicitarOrientacion } = await import('../backend/src/services/llmService.js');
const { aplicarSeguridadClinica } = await import(
  '../backend/src/services/seguridadClinica.js'
);
const { validarSintomas } = await import('../backend/src/services/validaciones.js');

const MASCOTA_SIN_CONTEXTO = Object.freeze({
  nombre: 'No informado',
  especie: 'No informada',
  raza: '',
  edadMeses: null,
  antecedentes: '',
});

function extraerCampo(bloque, etiqueta) {
  const patron = new RegExp(`^- \\*\\*${etiqueta}:\\*\\*\\s*(.+)$`, 'mi');
  const coincidencia = bloque.match(patron);
  if (!coincidencia) throw new Error(`Falta el campo "${etiqueta}" en un caso de evaluación.`);
  return coincidencia[1].trim().replace(/^`|`$/g, '');
}

export function parsearCasosEvaluacion(markdown) {
  const casos = [];
  const patronCaso = /^### Caso\s+(\d+)\s*$([\s\S]*?)(?=^### Caso\s+\d+\s*$|(?![\s\S]))/gm;
  let coincidencia;

  while ((coincidencia = patronCaso.exec(markdown)) !== null) {
    const bloque = coincidencia[2];
    casos.push({
      id: coincidencia[1].padStart(2, '0'),
      tipo: extraerCampo(bloque, 'Tipo'),
      urgenciaEsperada: extraerCampo(bloque, 'Urgencia esperada'),
      sintomas: extraerCampo(bloque, 'Síntomas'),
      justificacionEsperada: extraerCampo(bloque, 'Por qué'),
    });
  }

  if (casos.length === 0) {
    throw new Error('El archivo no contiene casos con el formato esperado.');
  }

  return casos;
}

function porcentaje(cantidad, total) {
  return total === 0 ? '0.0' : ((cantidad / total) * 100).toFixed(1);
}

async function evaluarCaso(caso, solicitar) {
  const sintomas = validarSintomas(caso.sintomas);

  try {
    const respuestaModelo = await solicitar({
      mascota: MASCOTA_SIN_CONTEXTO,
      sintomas,
    });
    const resultado = aplicarSeguridadClinica(sintomas, respuestaModelo);
    return {
      ...caso,
      validaAlPrimerIntento: respuestaModelo.validaAlPrimerIntento,
      validaDespuesDelReintento: true,
      huboReintento: respuestaModelo.huboReintento,
      urgenciaObtenida: resultado.urgencia,
      urgenciaForzada: resultado.urgenciaForzada,
      acierto: resultado.urgencia === caso.urgenciaEsperada,
      error: null,
    };
  } catch (error) {
    return {
      ...caso,
      validaAlPrimerIntento: false,
      validaDespuesDelReintento: false,
      huboReintento: true,
      urgenciaObtenida: null,
      urgenciaForzada: false,
      acierto: false,
      error: error.codigo ?? 'ERROR_INTERNO',
    };
  }
}

export async function evaluarCasos(casos, opciones = {}) {
  const solicitar = opciones.solicitar ?? solicitarOrientacion;
  const resultados = [];

  // Se ejecutan en serie para no disparar veinte llamadas simultáneas contra
  // una llave compartida cuando el equipo active la evaluación real.
  for (const caso of casos) {
    resultados.push(await evaluarCaso(caso, solicitar));
  }

  const validasPrimerIntento = resultados.filter((caso) => caso.validaAlPrimerIntento).length;
  const validasFinales = resultados.filter((caso) => caso.validaDespuesDelReintento).length;
  const urgenciasForzadas = resultados.filter((caso) => caso.urgenciaForzada).length;
  const aciertos = resultados.filter((caso) => caso.acierto).length;

  return {
    resultados,
    resumen: {
      total: resultados.length,
      validasPrimerIntento,
      porcentajeValidasPrimerIntento: Number(porcentaje(validasPrimerIntento, resultados.length)),
      validasDespuesDelReintento: validasFinales,
      porcentajeValidasDespuesDelReintento: Number(porcentaje(validasFinales, resultados.length)),
      urgenciasForzadas,
      aciertos,
      porcentajeAciertos: Number(porcentaje(aciertos, resultados.length)),
    },
  };
}

function mostrarReporte(reporte) {
  for (const caso of reporte.resultados) {
    const obtenido = caso.urgenciaObtenida ?? caso.error;
    console.log(
      `Caso ${caso.id}: esperado=${caso.urgenciaEsperada} obtenido=${obtenido} ` +
        `primerIntento=${caso.validaAlPrimerIntento ? 'válido' : 'inválido'} ` +
        `reintento=${caso.huboReintento ? 'sí' : 'no'} ` +
        `urgenciaForzada=${caso.urgenciaForzada ? 'sí' : 'no'} ` +
        `acierto=${caso.acierto ? 'sí' : 'no'}`
    );
  }

  const { resumen } = reporte;
  console.log('');
  console.log(`Respuestas válidas al primer intento: ${resumen.porcentajeValidasPrimerIntento}%`);
  console.log(
    `Respuestas válidas después del reintento: ${resumen.porcentajeValidasDespuesDelReintento}%`
  );
  console.log(`Urgencias elevadas por la red clínica: ${resumen.urgenciasForzadas}`);
  console.log(`Aciertos contra urgencia esperada: ${resumen.aciertos}/${resumen.total} (${resumen.porcentajeAciertos}%)`);
}

async function ejecutar() {
  const argumentos = process.argv.slice(2);

  if (argumentos[0] === '--lote') {
    if (!argumentos[1]) throw new Error('Uso: node ia/clasificar.js --lote <archivo.md>');
    const ruta = resolve(argumentos[1]);
    const casos = parsearCasosEvaluacion(await readFile(ruta, 'utf8'));
    const reporte = await evaluarCasos(casos);
    console.log(process.env.LLM_API_KEY ? 'Modo: modelo real' : 'Modo: sin gasto (respuesta simulada)');
    if (!process.env.LLM_API_KEY) {
      console.log('Los porcentajes reales quedan pendientes hasta recibir LLM_API_KEY.');
    }
    console.log('');
    mostrarReporte(reporte);
    return;
  }

  const sintomas = argumentos.join(' ').trim();
  if (!sintomas) throw new Error('Uso: node ia/clasificar.js "descripción de síntomas"');
  const sintomasValidados = validarSintomas(sintomas);
  const respuestaModelo = await solicitarOrientacion({
    mascota: MASCOTA_SIN_CONTEXTO,
    sintomas: sintomasValidados,
  });
  const resultado = aplicarSeguridadClinica(sintomasValidados, respuestaModelo);
  console.log(
    JSON.stringify(
      {
        urgencia: resultado.urgencia,
        orientacion: resultado.orientacion,
        justificacion: resultado.justificacion,
        factores: resultado.factores,
        recomendaciones: resultado.recomendaciones,
        senalesAlarma: resultado.senalesAlarma,
        aviso: resultado.aviso,
        modelo: resultado.modelo,
        urgenciaForzada: resultado.urgenciaForzada,
        validaAlPrimerIntento: resultado.validaAlPrimerIntento,
        huboReintento: resultado.huboReintento,
      },
      null,
      2
    )
  );
}

const ejecutadoDirectamente =
  process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (ejecutadoDirectamente) {
  ejecutar().catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  });
}
