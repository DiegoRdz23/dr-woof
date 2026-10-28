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

/**
 * Forma publica de una consulta. Una sola funcion para la consulta guardada
 * y la rapida, asi las dos salen identicas.
 *
 * Las consultas guardadas antes del contrato v2 no tienen zonas, duracion,
 * senales, factores ni recomendaciones: se rellenan con valores vacios para
 * que el frontend siempre reciba la misma forma.
 */
export function formaPublicaConsulta(datos) {
  return {
    id: datos.id,
    mascotaId: datos.mascotaId,
    sintomas: datos.sintomas,
    zonas: datos.zonas ?? [],
    duracion: datos.duracion ?? null,
    senales: datos.senales ?? [],
    urgencia: datos.urgencia,
    orientacion: datos.orientacion,
    justificacion: datos.justificacion,
    factores: datos.factores ?? [],
    recomendaciones: datos.recomendaciones ?? { proximas24h: '', siEmpeora: '' },
    senalesAlarma: datos.senalesAlarma,
    aviso: datos.aviso,
    modelo: datos.modelo,
    urgenciaForzada: datos.urgenciaForzada,
    creadoEn: datos.creadoEn,
  };
}

export function serializarConsulta(documento) {
  const datos = documento.data();
  return formaPublicaConsulta({
    ...datos,
    id: documento.id,
    creadoEn: convertirFecha(datos.creadoEn),
  });
}
