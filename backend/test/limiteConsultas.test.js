import test from 'node:test';
import assert from 'node:assert/strict';

import { consumirConsulta, consumirConsultaRapida, reiniciarLimites } from '../src/services/limiteConsultas.js';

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

test('la consulta rápida tiene tope por IP y tope global', () => {
  const anteriores = {
    LLM_RAPIDAS_POR_IP_HORA: process.env.LLM_RAPIDAS_POR_IP_HORA,
    LLM_RAPIDAS_GLOBAL_HORA: process.env.LLM_RAPIDAS_GLOBAL_HORA,
  };
  process.env.LLM_RAPIDAS_POR_IP_HORA = '2';
  process.env.LLM_RAPIDAS_GLOBAL_HORA = '3';
  reiniciarLimites();
  const esLimite = (error) => error.codigo === 'LIMITE_EXCEDIDO' && error.http === 429;

  try {
    consumirConsultaRapida('1.1.1.1', 1_000);
    consumirConsultaRapida('1.1.1.1', 1_001);
    assert.throws(() => consumirConsultaRapida('1.1.1.1', 1_002), esLimite);

    // Otra IP tiene cupo propio, pero el global ya va en 2 de 3.
    consumirConsultaRapida('2.2.2.2', 1_003);
    assert.throws(() => consumirConsultaRapida('3.3.3.3', 1_004), esLimite);

    // La consulta rechazada por la IP no gasto el cupo global.
    reiniciarLimites();
    consumirConsultaRapida('1.1.1.1', 2_000);
    consumirConsultaRapida('1.1.1.1', 2_001);
    assert.throws(() => consumirConsultaRapida('1.1.1.1', 2_002), esLimite);
    assert.doesNotThrow(() => consumirConsultaRapida('4.4.4.4', 2_003));
  } finally {
    reiniciarLimites();
    for (const [variable, valor] of Object.entries(anteriores)) {
      if (valor === undefined) delete process.env[variable];
      else process.env[variable] = valor;
    }
  }
});
