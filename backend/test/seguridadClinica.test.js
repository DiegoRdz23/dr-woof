import test from 'node:test';
import assert from 'node:assert/strict';

import { aplicarSeguridadClinica, buscarSenalCritica } from '../src/services/seguridadClinica.js';

test('detecta señales críticas con mayúsculas y acentos', () => {
  assert.equal(buscarSenalCritica('Mi perro tuvo una CONVULSIÓN anoche.'), 'convulsion');
});

test('eleva una clasificación leve y conserva la orientación del modelo', () => {
  const resultado = aplicarSeguridadClinica('Mi perro tuvo convulsiones.', {
    urgencia: 'leve',
    orientacion: 'Mantenlo en reposo.',
  });

  assert.equal(resultado.urgencia, 'urgente');
  assert.equal(resultado.urgenciaForzada, true);
  assert.match(resultado.orientacion, /^Acude a un médico veterinario de inmediato\./);
  assert.match(resultado.orientacion, /Mantenlo en reposo\./);
});

test('no marca como forzada una urgencia que el modelo ya clasificó así', () => {
  const resultado = aplicarSeguridadClinica('No puede respirar.', {
    urgencia: 'urgente',
    orientacion: 'Busca atención inmediata.',
  });

  assert.equal(resultado.urgencia, 'urgente');
  assert.equal(resultado.urgenciaForzada, false);
});

test('una señal de alarma marcada eleva a urgente aunque el texto no la mencione', () => {
  const resultado = aplicarSeguridadClinica(
    'Está decaído y no quiere comer desde la mañana.',
    { urgencia: 'leve', orientacion: 'Vigila.', factores: [{ nombre: 'Come poco', efecto: 'eleva' }] },
    ['conv']
  );

  assert.equal(resultado.urgencia, 'urgente');
  assert.equal(resultado.urgenciaForzada, true);
  assert.match(resultado.orientacion, /^Acude a un médico veterinario de inmediato\./);
  assert.deepEqual(resultado.factores[0], {
    nombre: 'Señal de alarma marcada: convulsiones o desmayo',
    efecto: 'eleva',
  });
  assert.equal(resultado.factores.length, 2);
});

test('sin señales marcadas ni críticas no toca el nivel', () => {
  const respuesta = { urgencia: 'leve', orientacion: 'Vigila.', factores: [] };
  const resultado = aplicarSeguridadClinica('Se rasca un poco detrás de la oreja.', respuesta, []);
  assert.equal(resultado.urgencia, 'leve');
  assert.equal(resultado.urgenciaForzada, false);
});
