import test from 'node:test';
import assert from 'node:assert/strict';

import { manejadorErrores } from '../src/middleware/error.js';

function ejecutarManejador(error) {
  const respuesta = {
    estado: null,
    cuerpo: null,
    status(codigo) {
      this.estado = codigo;
      return this;
    },
    json(cuerpo) {
      this.cuerpo = cuerpo;
      return this;
    },
  };

  manejadorErrores(error, {}, respuesta, () => {});
  return respuesta;
}

test('convierte JSON malformado en 400 sin exponer el error técnico', () => {
  const error = new SyntaxError('detalle interno del parser');
  error.type = 'entity.parse.failed';
  const respuesta = ejecutarManejador(error);

  assert.equal(respuesta.estado, 400);
  assert.deepEqual(respuesta.cuerpo, {
    error: {
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'El cuerpo de la petición no es JSON válido.',
    },
  });
  assert.doesNotMatch(JSON.stringify(respuesta.cuerpo), /detalle interno/);
});

test('un error inesperado nunca devuelve stack ni mensaje interno', () => {
  const consoleErrorOriginal = console.error;
  console.error = () => {};
  let respuesta;

  try {
    respuesta = ejecutarManejador(new Error('secreto técnico'));
  } finally {
    console.error = consoleErrorOriginal;
  }

  assert.equal(respuesta.estado, 500);
  assert.equal(respuesta.cuerpo.error.codigo, 'ERROR_INTERNO');
  assert.doesNotMatch(JSON.stringify(respuesta.cuerpo), /secreto técnico|stack/);
});
