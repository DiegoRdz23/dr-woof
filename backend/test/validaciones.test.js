import test from 'node:test';
import assert from 'node:assert/strict';

import { ErrorApi } from '../src/middleware/error.js';
import {
  validarContextoTriaje,
  validarEdadMeses,
  validarEtapa,
  validarMascota,
  validarEmail,
  validarEspecie,
  validarNombre,
  validarPassword,
  validarSintomas,
} from '../src/services/validaciones.js';

function esperarDatosInvalidos(fn) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof ErrorApi);
    assert.equal(error.codigo, 'DATOS_INVALIDOS');
    assert.equal(error.http, 400);
    return true;
  });
}

test('acepta los límites válidos definidos por el contrato', () => {
  assert.equal(validarNombre('Lu'), 'Lu');
  assert.equal(validarNombre('a'.repeat(60)), 'a'.repeat(60));
  assert.equal(validarPassword('12345678'), '12345678');
  assert.equal(validarSintomas('a'.repeat(20)), 'a'.repeat(20));
  assert.equal(validarSintomas('a'.repeat(1000)), 'a'.repeat(1000));
  assert.equal(validarEdadMeses(0), 0);
  assert.equal(validarEdadMeses(360), 360);
});

test('aplica los valores opcionales de mascota definidos en 6.7.3', () => {
  assert.deepEqual(validarMascota({ nombre: 'F', especie: 'otro' }), {
    nombre: 'F',
    especie: 'otro',
    raza: '',
    edadMeses: null,
    antecedentes: '',
  });
});

test('valida los máximos de raza y antecedentes', () => {
  assert.equal(
    validarMascota({
      nombre: 'Luna',
      especie: 'gato',
      raza: 'a'.repeat(60),
      antecedentes: 'b'.repeat(500),
    }).raza.length,
    60
  );
  esperarDatosInvalidos(() =>
    validarMascota({ nombre: 'Luna', especie: 'gato', raza: 'a'.repeat(61) })
  );
  esperarDatosInvalidos(() =>
    validarMascota({ nombre: 'Luna', especie: 'gato', antecedentes: 'a'.repeat(501) })
  );
});

test('rechaza una contraseña de tres caracteres con DATOS_INVALIDOS', () => {
  esperarDatosInvalidos(() => validarPassword('123'));
});

test('rechaza los datos fuera de los límites del contrato', () => {
  esperarDatosInvalidos(() => validarEmail('correo-invalido'));
  esperarDatosInvalidos(() => validarNombre('A'));
  esperarDatosInvalidos(() => validarSintomas('muy pocos'));
  esperarDatosInvalidos(() => validarEdadMeses(-1));
  esperarDatosInvalidos(() => validarEdadMeses(2.5));
  esperarDatosInvalidos(() => validarEspecie('conejo'));
});

test('valida el contexto del triaje contra los catálogos cerrados', () => {
  assert.deepEqual(
    validarContextoTriaje({ zonas: ['abdomen', 'abdomen', 'patas'], duracion: '1-3', senales: ['resp'] }),
    { zonas: ['abdomen', 'patas'], duracion: '1-3', senales: ['resp'] }
  );
  assert.deepEqual(validarContextoTriaje({}), { zonas: [], duracion: null, senales: [] });

  const esInvalido = (error) => error.codigo === 'DATOS_INVALIDOS' && error.http === 400;
  assert.throws(() => validarContextoTriaje({ zonas: ['cola'] }), esInvalido);
  assert.throws(() => validarContextoTriaje({ zonas: 'abdomen' }), esInvalido);
  assert.throws(() => validarContextoTriaje({ duracion: 'semana' }), esInvalido);
  assert.throws(() => validarContextoTriaje({ senales: [42] }), esInvalido);
  assert.throws(() => validarEtapa('anciano'), esInvalido);
  assert.equal(validarEtapa(undefined), null);
});
