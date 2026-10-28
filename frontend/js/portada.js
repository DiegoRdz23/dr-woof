/**
 * Pantalla 0 · Pagina publica.
 *
 * La tarjeta "Consulta rapida" no llama al backend: solo junta especie,
 * etapa, zonas y descripcion, y los lleva al triaje, que es donde se revisan
 * las senales de alarma antes de enviar. Saltarse ese paso seria mandar a
 * analizar una consulta sin haber preguntado si es una emergencia.
 */

import { conectarGrupo } from './chips.js';
import { guardarBorrador } from './borrador.js';

const formulario = document.getElementById('consulta');

const especie = conectarGrupo(formulario.querySelector('[data-grupo="especie"]'));
const etapa = conectarGrupo(formulario.querySelector('[data-grupo="etapa"]'));
const zonas = conectarGrupo(formulario.querySelector('[data-grupo="zonas"]'), { multiple: true });

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();

  guardarBorrador({
    especie: especie.valor(),
    etapa: etapa.valor(),
    zonas: zonas.valor(),
    descripcion: formulario.elements.descripcion.value.trim(),
  });

  // rapida=1 le dice al triaje que es una consulta sin cuenta.
  window.location.href = 'pages/sintomas.html?rapida=1';
});
