import test from 'node:test';
import assert from 'node:assert/strict';

import { serializarConsulta, serializarMascota } from '../src/services/serializacion.js';

const creadoEn = { toDate: () => new Date('2026-09-21T03:14:00.000Z') };

test('serializa una mascota sin ownerId y con fecha ISO-8601', () => {
  const resultado = serializarMascota({
    id: 'mascota-1',
    data: () => ({
      ownerId: 'privado',
      nombre: 'Luna',
      especie: 'gato',
      raza: '',
      edadMeses: null,
      antecedentes: '',
      creadoEn,
    }),
  });

  assert.deepEqual(resultado, {
    id: 'mascota-1',
    nombre: 'Luna',
    especie: 'gato',
    raza: '',
    edadMeses: null,
    antecedentes: '',
    creadoEn: '2026-09-21T03:14:00.000Z',
  });
  assert.equal('ownerId' in resultado, false);
});

test('serializa una consulta con la forma exacta pública', () => {
  const resultado = serializarConsulta({
    id: 'consulta-1',
    data: () => ({
      ownerId: 'privado',
      mascotaId: 'mascota-1',
      sintomas: 'Tiene malestar desde hace varias horas.',
      urgencia: 'moderado',
      orientacion: 'Consulta pronto.',
      justificacion: 'Requiere valoración.',
      senalesAlarma: [],
      aviso: 'Aviso',
      modelo: 'claude-haiku-4-5',
      urgenciaForzada: false,
      creadoEn,
    }),
  });

  assert.equal(resultado.id, 'consulta-1');
  assert.equal(resultado.creadoEn, '2026-09-21T03:14:00.000Z');
  assert.equal('ownerId' in resultado, false);
  assert.deepEqual(Object.keys(resultado), [
    'id',
    'mascotaId',
    'sintomas',
    'zonas',
    'duracion',
    'senales',
    'urgencia',
    'orientacion',
    'justificacion',
    'factores',
    'recomendaciones',
    'senalesAlarma',
    'aviso',
    'modelo',
    'urgenciaForzada',
    'creadoEn',
  ]);
});

test('una consulta anterior al contrato v2 sale con los campos nuevos vacíos', () => {
  const resultado = serializarConsulta({
    id: 'consulta-vieja',
    data: () => ({
      ownerId: 'privado',
      mascotaId: 'mascota-1',
      sintomas: 'Tiene malestar desde hace varias horas.',
      urgencia: 'leve',
      orientacion: 'Vigila.',
      justificacion: 'Sin señales.',
      senalesAlarma: [],
      aviso: 'Aviso',
      modelo: 'simulado',
      urgenciaForzada: false,
      creadoEn,
    }),
  });

  assert.deepEqual(resultado.zonas, []);
  assert.equal(resultado.duracion, null);
  assert.deepEqual(resultado.senales, []);
  assert.deepEqual(resultado.factores, []);
  assert.deepEqual(resultado.recomendaciones, { proximas24h: '', siEmpeora: '' });
});
