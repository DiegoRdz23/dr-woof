/**
 * Pantalla de resultado.
 *
 * SEGURIDAD: todo lo que se pinta aqui viene de un modelo de lenguaje. Se
 * escribe SIEMPRE con textContent, nunca con innerHTML. Si el modelo
 * devolviera algo con etiquetas HTML, textContent lo muestra como texto y
 * no lo ejecuta. Esta regla no se negocia en este archivo.
 */

import { leer } from './simulacion.js';

const NS_SVG = 'http://www.w3.org/2000/svg';

/**
 * Presentacion de cada nivel de urgencia (plan, seccion 6.4).
 *
 * El color NUNCA viaja solo: cada nivel trae tambien palabra e icono con
 * forma distinta. Cerca del 8% de los hombres no distingue bien rojo de
 * verde, y esta es la pantalla que no le puede fallar a nadie.
 */
const NIVELES = {
  leve: {
    clase: 'veredicto--leve',
    titulo: 'Atención en casa',
    // Circulo
    forma: { etiqueta: 'circle', atributos: { cx: 12, cy: 12, r: 8 } },
  },
  moderado: {
    clase: 'veredicto--moderado',
    titulo: 'Consultar pronto',
    // Triangulo
    forma: { etiqueta: 'polygon', atributos: { points: '12,3 22,20 2,20' } },
  },
  urgente: {
    clase: 'veredicto--urgente',
    titulo: 'Atención veterinaria inmediata',
    // Cuadrado
    forma: { etiqueta: 'rect', atributos: { x: 4, y: 4, width: 16, height: 16 } },
  },
};

const cargando = document.getElementById('cargando');
const sinConsulta = document.getElementById('sin-consulta');
const resultado = document.getElementById('resultado');

/** Dibuja el icono del nivel dentro del svg, sin usar innerHTML. */
function dibujarIcono(svg, forma) {
  const figura = document.createElementNS(NS_SVG, forma.etiqueta);
  for (const [atributo, valor] of Object.entries(forma.atributos)) {
    figura.setAttribute(atributo, String(valor));
  }
  svg.replaceChildren(figura);
}

/** Pinta la lista de senales de alarma. */
function pintarSenales(lista) {
  const contenedor = document.getElementById('senales');

  const elementos = (lista ?? []).map((senal) => {
    const li = document.createElement('li');
    li.className = 'senales__item';
    li.textContent = senal; // texto del modelo: nunca innerHTML
    return li;
  });

  if (elementos.length === 0) {
    const li = document.createElement('li');
    li.className = 'senales__item';
    li.textContent = 'No se identificaron señales de alarma específicas.';
    elementos.push(li);
  }

  contenedor.replaceChildren(...elementos);
}

function pintar(consulta, esSimulado) {
  // Si la urgencia no es una de las tres del contrato, no se inventa un
  // color: se muestra el estado mas prudente y se manda al veterinario.
  const nivel = NIVELES[consulta.urgencia] ?? {
    clase: 'veredicto--urgente',
    titulo: 'Consulta a un veterinario',
    forma: NIVELES.urgente.forma,
  };

  const veredicto = document.getElementById('veredicto');
  veredicto.classList.add(nivel.clase);

  dibujarIcono(document.getElementById('veredicto-icono'), nivel.forma);

  document.getElementById('nivel').textContent = nivel.titulo;
  document.getElementById('accion').textContent = consulta.orientacion ?? '';
  document.getElementById('justificacion').textContent = consulta.justificacion ?? '';
  document.getElementById('sintomas').textContent = consulta.sintomas ?? '';

  // El aviso lo escribe el backend, pero si llegara vacio se pone el oficial:
  // esta pantalla nunca se muestra sin aviso de responsabilidad.
  document.getElementById('aviso').textContent =
    consulta.aviso ||
    'Esta orientación es informativa y no sustituye el diagnóstico de un médico veterinario.';

  pintarSenales(consulta.senalesAlarma);

  // Cuando la red de seguridad clinica elevo la urgencia, se dice. El usuario
  // merece saber que la decision no fue solo del modelo.
  if (consulta.urgenciaForzada) {
    const marca = document.getElementById('forzado');
    marca.textContent = 'Elevado por una señal crítica detectada en tu descripción';
    marca.hidden = false;
  }

  const pie = document.getElementById('pie-modelo');
  pie.textContent = esSimulado
    ? 'Datos simulados: el motor de orientación todavía no está conectado.'
    : `Orientación generada con ${consulta.modelo ?? 'el modelo configurado'}.`;

  cargando.hidden = true;
  resultado.hidden = false;
}

/* --- Arranque ------------------------------------------------------------- */

const consulta = leer('consulta');

if (!consulta) {
  cargando.hidden = true;
  sinConsulta.hidden = false;
} else {
  pintar(consulta, leer('simulado', false));
}
