import test from 'node:test';
import assert from 'node:assert/strict';

import {
  listarConsultas,
  normalizarMascotaIdOpcional,
} from '../src/services/consultasService.js';

test('permite listar consultas sin filtro de mascota', () => {
  assert.equal(normalizarMascotaIdOpcional(undefined), null);
  assert.equal(normalizarMascotaIdOpcional(null), null);
  assert.equal(normalizarMascotaIdOpcional(''), null);
});

test('normaliza un filtro de mascota enviado', () => {
  assert.equal(normalizarMascotaIdOpcional('  mascota-1  '), 'mascota-1');
});

test('sin mascotaId consulta todas las consultas propias sin agregar otro filtro', async () => {
  const filtros = [];
  const consulta = {
    where(campo, operador, valor) {
      filtros.push([campo, operador, valor]);
      return this;
    },
    async get() {
      return { docs: [] };
    },
  };
  const db = {
    collection(nombre) {
      assert.equal(nombre, 'consultas');
      return consulta;
    },
  };

  assert.deepEqual(await listarConsultas('usuario-a', undefined, { db }), []);
  assert.deepEqual(filtros, [['ownerId', '==', 'usuario-a']]);
});
