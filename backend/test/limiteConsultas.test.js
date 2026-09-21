import test from 'node:test';
import assert from 'node:assert/strict';

import { consumirConsulta, reiniciarLimites } from '../src/services/limiteConsultas.js';

test('rechaza con 429 las consultas que superan el tope por usuario', () => {
  const limiteAnterior = process.env.LLM_CONSULTAS_POR_HORA;
  process.env.LLM_CONSULTAS_POR_HORA = '20';
  reiniciarLimites();

  try {
    for (let numero = 0; numero < 20; numero += 1) {
      consumirConsulta('usuario-a', 1_000_000 + numero);
    }

    assert.throws(
      () => consumirConsulta('usuario-a', 1_000_100),
      (error) => error.codigo === 'LIMITE_EXCEDIDO' && error.http === 429
    );
    assert.doesNotThrow(() => consumirConsulta('usuario-b', 1_000_100));
  } finally {
    reiniciarLimites();
    if (limiteAnterior === undefined) delete process.env.LLM_CONSULTAS_POR_HORA;
    else process.env.LLM_CONSULTAS_POR_HORA = limiteAnterior;
  }
});

test('libera la cuota cuando las llamadas salen de la ventana de una hora', () => {
  const limiteAnterior = process.env.LLM_CONSULTAS_POR_HORA;
  process.env.LLM_CONSULTAS_POR_HORA = '1';
  reiniciarLimites();

  try {
    consumirConsulta('usuario-a', 1_000);
    assert.doesNotThrow(() => consumirConsulta('usuario-a', 3_601_001));
  } finally {
    reiniciarLimites();
    if (limiteAnterior === undefined) delete process.env.LLM_CONSULTAS_POR_HORA;
    else process.env.LLM_CONSULTAS_POR_HORA = limiteAnterior;
  }
});
