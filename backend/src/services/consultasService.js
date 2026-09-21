import { FieldValue } from 'firebase-admin/firestore';

import { ErrorApi } from '../middleware/error.js';
import { obtenerFirestore } from '../config/firebase.js';
import { validarSintomas } from './validaciones.js';
import { consumirConsulta } from './limiteConsultas.js';
import { solicitarOrientacion } from './llmService.js';
import { aplicarSeguridadClinica } from './seguridadClinica.js';
import { serializarConsulta } from './serializacion.js';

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

export async function crearConsulta(uid, cuerpo, opciones = {}) {
  const db = opciones.db ?? obtenerFirestore();
  const sintomas = validarSintomas(cuerpo?.sintomas);
  const mascotaId = exigirMascotaId(cuerpo?.mascotaId);
  const mascota = await obtenerMascotaPropia(uid, mascotaId, db);

  // El contador se consume después de validar propiedad para que solicitudes
  // inválidas o intentos contra recursos ajenos no gasten la cuota del usuario.
  consumirConsulta(uid);

  const respuestaModelo = await solicitarOrientacion(
    { mascota, sintomas },
    opciones.llm
  );
  const resultado = aplicarSeguridadClinica(sintomas, respuestaModelo);
  const consulta = {
    ownerId: uid,
    mascotaId,
    sintomas,
    urgencia: resultado.urgencia,
    orientacion: resultado.orientacion,
    justificacion: resultado.justificacion,
    senalesAlarma: resultado.senalesAlarma,
    aviso: resultado.aviso,
    modelo: resultado.modelo,
    urgenciaForzada: resultado.urgenciaForzada,
  };
  const referencia = await db.collection('consultas').add({
    ...consulta,
    creadoEn: FieldValue.serverTimestamp(),
  });

  console.info(
    '[bitacora-ia]',
    JSON.stringify({
      fecha: new Date().toISOString(),
      modelo: resultado.modelo,
      validaAlPrimerIntento: resultado.validaAlPrimerIntento,
      huboReintento: resultado.huboReintento,
      urgenciaForzada: resultado.urgenciaForzada,
    })
  );

  // Se relee el documento para devolver el timestamp de servidor ya resuelto
  // como ISO-8601, tal como exige la forma pública de la ruta.
  return serializarConsulta(await referencia.get());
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
