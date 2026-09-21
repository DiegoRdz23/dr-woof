import { FieldValue } from 'firebase-admin/firestore';

import { ErrorApi } from '../middleware/error.js';
import { obtenerFirestore } from '../config/firebase.js';
import { serializarMascota } from './serializacion.js';

export async function listarMascotas(uid) {
  const resultado = await obtenerFirestore()
    .collection('mascotas')
    .where('ownerId', '==', uid)
    .get();

  // Ordenar aquí evita exigir un índice compuesto adicional para el prototipo,
  // sin renunciar al orden descendente que forma parte del contrato.
  return resultado.docs
    .sort(
      (a, b) => b.data().creadoEn.toMillis() - a.data().creadoEn.toMillis()
    )
    .map(serializarMascota);
}

export async function crearMascota(uid, datos) {
  const referencia = await obtenerFirestore().collection('mascotas').add({
    ownerId: uid,
    nombre: datos.nombre,
    especie: datos.especie,
    raza: datos.raza,
    edadMeses: datos.edadMeses,
    antecedentes: datos.antecedentes,
    creadoEn: FieldValue.serverTimestamp(),
  });

  return referencia.id;
}

export async function obtenerMascota(uid, id) {
  const documento = await obtenerFirestore().collection('mascotas').doc(id).get();

  if (!documento.exists || documento.data().ownerId !== uid) {
    // La misma respuesta para inexistente y ajeno evita revelar recursos de otro usuario.
    throw new ErrorApi('NO_ENCONTRADO');
  }

  return serializarMascota(documento);
}
