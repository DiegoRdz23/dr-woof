function convertirFecha(fecha) {
  if (typeof fecha?.toDate === 'function') return fecha.toDate().toISOString();
  if (fecha instanceof Date) return fecha.toISOString();
  throw new Error('El documento no contiene un creadoEn válido.');
}

export function serializarMascota(documento) {
  const datos = documento.data();
  return {
    id: documento.id,
    nombre: datos.nombre,
    especie: datos.especie,
    raza: datos.raza,
    edadMeses: datos.edadMeses,
    antecedentes: datos.antecedentes,
    creadoEn: convertirFecha(datos.creadoEn),
  };
}

export function serializarConsulta(documento) {
  const datos = documento.data();
  return {
    id: documento.id,
    mascotaId: datos.mascotaId,
    sintomas: datos.sintomas,
    urgencia: datos.urgencia,
    orientacion: datos.orientacion,
    justificacion: datos.justificacion,
    senalesAlarma: datos.senalesAlarma,
    aviso: datos.aviso,
    modelo: datos.modelo,
    urgenciaForzada: datos.urgenciaForzada,
    creadoEn: convertirFecha(datos.creadoEn),
  };
}
