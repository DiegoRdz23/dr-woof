import { FieldValue } from 'firebase-admin/firestore';

import { ErrorApi } from '../middleware/error.js';
import { obtenerFirestore } from '../config/firebase.js';
import {
  validarContextoTriaje,
  validarEspecie,
  validarEtapa,
  validarSintomas,
} from './validaciones.js';
import { consumirConsulta, consumirConsultaRapida } from './limiteConsultas.js';
import { solicitarOrientacion } from './llmService.js';
import { aplicarSeguridadClinica } from './seguridadClinica.js';
import { serializarConsulta, formaPublicaConsulta } from './serializacion.js';

export function normalizarMascotaIdOpcional(mascotaId) {
  if (mascotaId === undefined || mascotaId === null || mascotaId === '') return null;
  if (typeof mascotaId !== 'string' || !mascotaId.trim()) {
    throw new ErrorApi('DATOS_INVALIDOS', 'El campo mascotaId debe ser un identificador válido.');
  }
  return mascotaId.trim();
}

function exigirMascotaId(mascotaId) {
  const idNormalizado = normalizarMascotaIdOpcional(mascotaId);
  if (!idNormalizado) {
    throw new ErrorApi('DATOS_INVALIDOS', 'El campo mascotaId es obligatorio.');
  }
  return idNormalizado;
}

async function obtenerMascotaPropia(uid, mascotaId, db = obtenerFirestore()) {
  const documento = await db.collection('mascotas').doc(mascotaId).get();

  if (!documento.exists || documento.data().ownerId !== uid) {
    throw new ErrorApi('NO_ENCONTRADO');
  }

  return documento.data();
}

/** Deja constancia de cada llamada al modelo, sin datos del usuario. */
function registrarBitacora(resultado, tipo) {
  console.info(
    '[bitacora-ia]',
    JSON.stringify({
      fecha: new Date().toISOString(),
      tipo,
      modelo: resultado.modelo,
      validaAlPrimerIntento: resultado.validaAlPrimerIntento,
      huboReintento: resultado.huboReintento,
      urgenciaForzada: resultado.urgenciaForzada,
    })
  );
}

/** Campos de la orientacion que se guardan y se devuelven. */
function camposOrientacion(resultado) {
  return {
    urgencia: resultado.urgencia,
    orientacion: resultado.orientacion,
    justificacion: resultado.justificacion,
    factores: resultado.factores,
    recomendaciones: resultado.recomendaciones,
    senalesAlarma: resultado.senalesAlarma,
    aviso: resultado.aviso,
    modelo: resultado.modelo,
    urgenciaForzada: resultado.urgenciaForzada,
  };
}

export async function crearConsulta(uid, cuerpo, opciones = {}) {
  const db = opciones.db ?? obtenerFirestore();
  const sintomas = validarSintomas(cuerpo?.sintomas);
  const contexto = validarContextoTriaje(cuerpo);
  const mascotaId = exigirMascotaId(cuerpo?.mascotaId);
  const mascota = await obtenerMascotaPropia(uid, mascotaId, db);

  // El contador se consume después de validar propiedad para que solicitudes
  // inválidas o intentos contra recursos ajenos no gasten la cuota del usuario.
  consumirConsulta(uid);

  const respuestaModelo = await solicitarOrientacion(
    { mascota, sintomas, contexto },
    opciones.llm
  );
  const resultado = aplicarSeguridadClinica(sintomas, respuestaModelo, contexto.senales);
  const referencia = await db.collection('consultas').add({
    ownerId: uid,
    mascotaId,
    sintomas,
    ...contexto,
    ...camposOrientacion(resultado),
    creadoEn: FieldValue.serverTimestamp(),
  });

  registrarBitacora(resultado, 'cuenta');

  // Se relee el documento para devolver el timestamp de servidor ya resuelto
  // como ISO-8601, tal como exige la forma pública de la ruta.
  return serializarConsulta(await referencia.get());
}

/**
 * Consulta rapida sin cuenta (pantalla 0 -> 4 -> 5).
 *
 * NO se guarda en Firestore: no hay dueno al cual asociarla y la portada
 * promete "esta consulta no se guarda". Devuelve la misma forma publica que
 * una consulta guardada, con id y mascotaId en null, para que la pantalla de
 * resultado no tenga que distinguir dos formatos.
 *
 * @param {string} ip  direccion del cliente, para el limite por IP
 */
export async function crearConsultaRapida(ip, cuerpo, opciones = {}) {
  const sintomas = validarSintomas(cuerpo?.sintomas);
  const contexto = validarContextoTriaje(cuerpo);
  const mascota = {
    especie: validarEspecie(cuerpo?.especie ?? 'perro'),
    etapa: validarEtapa(cuerpo?.etapa),
  };

  // Igual que con cuenta: el cupo se gasta solo con datos validos.
  consumirConsultaRapida(ip);

  const respuestaModelo = await solicitarOrientacion(
    { mascota, sintomas, contexto },
    opciones.llm
  );
  const resultado = aplicarSeguridadClinica(sintomas, respuestaModelo, contexto.senales);

  registrarBitacora(resultado, 'rapida');

  return formaPublicaConsulta({
    id: null,
    mascotaId: null,
    sintomas,
    ...contexto,
    ...camposOrientacion(resultado),
    creadoEn: new Date().toISOString(),
  });
}

export async function listarConsultas(uid, mascotaIdRecibido, opciones = {}) {
  const db = opciones.db ?? obtenerFirestore();
  const mascotaId = normalizarMascotaIdOpcional(mascotaIdRecibido);
  if (mascotaId) await obtenerMascotaPropia(uid, mascotaId, db);

  let consulta = db.collection('consultas').where('ownerId', '==', uid);
  if (mascotaId) consulta = consulta.where('mascotaId', '==', mascotaId);
  const resultado = await consulta.get();

  return resultado.docs
    .sort(
      (a, b) => b.data().creadoEn.toMillis() - a.data().creadoEn.toMillis()
    )
    .map(serializarConsulta);
}
