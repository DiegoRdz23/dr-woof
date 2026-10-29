/**
 * Pantalla 5 · Resultado y orientacion (EDT 1.5.2.4).
 *
 * Lee la consulta que dejo el triaje (o el historial) en sessionStorage y la
 * pinta: nivel, por que, que hacer, lo que se describio y la ficha para el
 * veterinario.
 *
 * SEGURIDAD: todo lo que se pinta aqui viene de un modelo de lenguaje o lo
 * escribio la persona. Se escribe SIEMPRE con textContent, nunca con
 * innerHTML. Si el modelo devolviera algo con etiquetas HTML, textContent lo
 * muestra como texto y no lo ejecuta. Esta regla no se negocia en este
 * archivo.
 */

import { prepararSesion } from './sesion.js';
import { leer, MASCOTAS_EJEMPLO } from './simulacion.js';
import { formatearFecha, formatearEdad, obtenerInicialMascota } from './presentacion.js';
import { dibujar } from './ilustraciones.js';
import { etiquetaZona, etiquetaSenal, etiquetaDuracion } from './triaje-datos.js';

/**
 * Presentacion de cada nivel (tabla "Variantes por nivel" de la pantalla 5).
 * El nivel se comunica por palabra, color y posicion en la escala: nunca
 * solo por color.
 */
const NIVELES = {
  leve: { palabra: 'Leve', mensaje: 'Observa en casa y vigila cambios' },
  moderado: { palabra: 'Moderado', mensaje: 'Consulta pronto a tu veterinario' },
  urgente: { palabra: 'Urgente', mensaje: 'Acude de inmediato a un veterinario' },
};

const ESPECIES = { perro: 'Perro', gato: 'Gato', otro: 'Otro' };
const ETAPAS = { cachorro: 'Cachorro', adulto: 'Adulto', senior: 'Senior' };
const DIBUJO_POR_ESPECIE = { perro: 'perro', gato: 'gato', otro: 'huella' };

/**
 * Largo de las barras de factores, por posicion. El modelo los entrega
 * ordenados del que mas influyo al que menos (prompt v2), asi que la barra
 * mas larga es el primero. No es una medida exacta: es el orden hecho
 * visible.
 */
const LARGO_POR_POSICION = ['92%', '74%', '60%', '48%', '38%'];

const $ = (id) => document.getElementById(id);

/* ==========================================================================
   Piezas
   ========================================================================== */

/** Busca los datos de la mascota de la consulta. */
function resolverMascota(consulta) {
  const guardada = leer('mascotaConsulta');
  if (guardada && (guardada.id === consulta.mascotaId || consulta.mascotaId === null)) {
    return guardada;
  }
  // Desde el historial: se busca en la lista de mascotas ya cargada.
  return leer('mascotas', MASCOTAS_EJEMPLO).find((m) => m.id === consulta.mascotaId) ?? null;
}

function pintarNivel(consulta) {
  // Si la urgencia no es una de las tres del contrato, no se inventa un
  // nivel tranquilizador: se muestra el mas prudente.
  const clave = NIVELES[consulta.urgencia] ? consulta.urgencia : 'urgente';
  const nivel = NIVELES[clave];

  $('nivel').classList.add(`nivel--${clave}`);
  $('nivel-palabra').textContent = nivel.palabra;
  $('nivel-mensaje').textContent = nivel.mensaje;
  $('mancha').classList.add(`mancha--${clave}`);

  document.querySelectorAll('.escala__segmento').forEach((segmento) => {
    segmento.classList.toggle('escala__segmento--activo', segmento.dataset.nivel === clave);
  });
  document.querySelectorAll('.escala__etiquetas [data-nivel]').forEach((etiqueta) => {
    etiqueta.setAttribute('aria-current', String(etiqueta.dataset.nivel === clave));
  });

  const etiquetaFicha = $('ficha-etiqueta');
  etiquetaFicha.classList.add(`etiqueta-nivel--${clave}`);
  etiquetaFicha.textContent = nivel.palabra;

  if (consulta.urgenciaForzada) {
    const forzado = $('forzado');
    // La red de seguridad eleva por dos motivos distintos; el mensaje dice cual fue,
    // para no hablar de una casilla marcada cuando la persona no marco ninguna.
    forzado.textContent = consulta.senales?.length
      ? 'Dr. Woof elevó el nivel a urgente porque marcaste una señal de alarma: con ella no conviene esperar.'
      : 'Dr. Woof elevó el nivel a urgente porque tu descripción menciona una posible señal de alarma. Por seguridad, no conviene esperar.';
    forzado.hidden = false;
  }

  return clave;
}

function pintarFactores(factores) {
  const lista = $('factores');
  if (!factores?.length) {
    lista.hidden = true;
    return;
  }

  let elevaVistos = 0;
  lista.replaceChildren(
    ...factores.map((factor, posicion) => {
      // El primer factor que eleva va en rojo; los siguientes en ambar.
      const tipo =
        factor.efecto === 'reduce' ? 'reduce' : elevaVistos++ === 0 ? 'eleva' : 'eleva-medio';

      const item = document.createElement('li');
      item.className = `factor factor--${tipo}`;

      const fila = document.createElement('div');
      fila.className = 'factor__fila';
      const nombre = document.createElement('span');
      nombre.textContent = factor.nombre;
      const efecto = document.createElement('span');
      efecto.className = `factor__efecto factor__efecto--${tipo}`;
      efecto.textContent = factor.efecto === 'reduce' ? 'Reduce' : 'Eleva';
      fila.append(nombre, efecto);

      const barra = document.createElement('div');
      barra.className = 'factor__barra';
      barra.setAttribute('aria-hidden', 'true');
      const relleno = document.createElement('span');
      relleno.style.setProperty('--valor', LARGO_POR_POSICION[posicion] ?? '30%');
      barra.appendChild(relleno);

      item.append(fila, barra);
      return item;
    })
  );
}

/**
 * Los tres pasos de "Que hacer".
 *
 * Si la red de seguridad elevo el nivel, el modelo habia escrito "Ahora" y
 * "Proximas 24 h" para un caso leve o moderado ("ve al veterinario en las
 * proximas 24 horas"). Mostrar ese texto debajo de "acude de inmediato" se
 * contradice, asi que en ese caso los dos primeros pasos son fijos. "Si
 * empeora" se conserva: son senales a vigilar y no contradicen la urgencia.
 * El dato guardado no cambia (PLAN 6.5); solo cambia lo que se muestra.
 */
function pasosQueHacer(consulta) {
  // Las consultas guardadas antes del contrato v2 no traen recomendaciones:
  // se usa un texto prudente en vez de dejar el paso vacio.
  const siEmpeora =
    consulta.recomendaciones?.siEmpeora ||
    'Vomita sangre, no se levanta o le cuesta respirar: acude de inmediato.';

  if (consulta.urgenciaForzada) {
    return {
      ahora: 'Acude a un médico veterinario de inmediato. No esperes a ver si mejora.',
      pronto: 'Sigue las indicaciones del veterinario que atienda a tu mascota.',
      siEmpeora,
    };
  }

  return {
    ahora: consulta.orientacion ?? '',
    pronto:
      consulta.recomendaciones?.proximas24h ||
      'Si los síntomas no mejoran, consulta a tu veterinario.',
    siEmpeora,
  };
}

function pintarQueHacer(consulta) {
  const pasos = pasosQueHacer(consulta);
  $('paso-ahora').textContent = pasos.ahora;
  $('paso-pronto').textContent = pasos.pronto;
  $('paso-empeora').textContent = pasos.siEmpeora;
}

/** Chip pequeno de solo lectura. */
function crearDato(texto, clase = '') {
  const chip = document.createElement('span');
  chip.className = `chip chip--dato resultado__dato ${clase}`.trim();
  chip.textContent = texto;
  return chip;
}

function pintarLoDescrito(consulta) {
  const datos = [
    ...(consulta.zonas ?? []).map((id) => crearDato(etiquetaZona(id), 'resultado__dato--zona')),
  ];
  const duracion = etiquetaDuracion(consulta.duracion);
  if (duracion) datos.push(crearDato(duracion, 'resultado__dato--duracion'));
  for (const id of consulta.senales ?? []) {
    datos.push(crearDato(etiquetaSenal(id), 'resultado__dato--senal'));
  }
  $('datos-capturados').replaceChildren(...datos);
  $('datos-capturados').hidden = datos.length === 0;

  $('cita').textContent = `“${consulta.sintomas ?? ''}”`;
}

function pintarFicha(consulta, mascota) {
  const nombre = mascota?.nombre || 'Consulta rápida';
  $('ficha-nombre').textContent = nombre;
  $('ficha-texto-nombre').textContent = mascota?.nombre || 'tu mascota';

  const avatar = $('ficha-avatar');
  avatar.textContent = mascota?.nombre ? obtenerInicialMascota(mascota.nombre) : '?';
  avatar.classList.add(`avatar--${mascota?.especie ?? 'perro'}`);

  const detalle = [ESPECIES[mascota?.especie] ?? 'Mascota'];
  if (mascota?.raza) detalle.push(mascota.raza);
  if (mascota?.edadMeses !== null && mascota?.edadMeses !== undefined) {
    detalle.push(formatearEdad(mascota.edadMeses));
  } else if (mascota?.etapa) {
    detalle.push(ETAPAS[mascota.etapa]);
  }
  $('ficha-detalle').textContent = detalle.join(' · ');

  $('ficha-zona').textContent =
    (consulta.zonas ?? []).map(etiquetaZona).join(', ') || 'No indicada';
  // En la ficha va un resumen: la descripcion completa esta arriba.
  const sintomas = consulta.sintomas ?? '';
  $('ficha-sintomas').textContent = sintomas.length > 70 ? `${sintomas.slice(0, 67)}…` : sintomas;
  $('ficha-desde').textContent = etiquetaDuracion(consulta.duracion) ?? 'No indicado';
  $('ficha-senales').textContent =
    (consulta.senales ?? []).map(etiquetaSenal).join(', ') || 'Ninguna';
  $('ficha-fecha').textContent = formatearFecha(consulta.creadoEn);
}

/* ==========================================================================
   Descargar y compartir
   ========================================================================== */

/**
 * "Descargar PDF" abre el dialogo de impresion del navegador, donde se
 * elige "Guardar como PDF". La hoja de estilos de impresion (pantallas.css)
 * deja solo el resultado y la ficha, sin encabezado ni botones.
 */
$('descargar').addEventListener('click', () => window.print());

function textoParaCompartir(consulta, mascota) {
  const nivel = NIVELES[consulta.urgencia]?.palabra ?? 'Sin clasificar';
  return [
    `Valoración de Dr. Woof${mascota?.nombre ? ` para ${mascota.nombre}` : ''}`,
    `Nivel sugerido: ${nivel}`,
    `Zona: ${(consulta.zonas ?? []).map(etiquetaZona).join(', ') || 'No indicada'}`,
    `Desde: ${etiquetaDuracion(consulta.duracion) ?? 'No indicado'}`,
    `Síntomas: ${consulta.sintomas ?? ''}`,
    `Qué hacer ahora: ${pasosQueHacer(consulta).ahora}`,
    '',
    'Orientación informativa; no sustituye el diagnóstico de un médico veterinario.',
  ].join('\n');
}

function conectarCompartir(consulta, mascota) {
  const estado = $('compartir-estado');
  $('compartir').addEventListener('click', async () => {
    const texto = textoParaCompartir(consulta, mascota);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Ficha de valoración · Dr. Woof', text: texto });
        return;
      }
      // Sin menu de compartir (la mayoria de los navegadores de escritorio):
      // se copia al portapapeles y se avisa.
      await navigator.clipboard.writeText(texto);
      estado.textContent = 'Copiamos la ficha al portapapeles. Pégala en un mensaje para tu veterinario.';
    } catch (error) {
      // Cancelar el menu de compartir no es un error que valga la pena mostrar.
      if (error?.name !== 'AbortError') {
        estado.textContent = 'No pudimos compartir la ficha. Usa «Descargar PDF».';
      }
    }
  });
}

/* ==========================================================================
   Arranque
   ========================================================================== */

const usuario = await prepararSesion();
document.querySelectorAll('[data-solo="cuenta"]').forEach((el) => { el.hidden = !usuario; });
document.querySelectorAll('[data-solo="visitante"]').forEach((el) => { el.hidden = Boolean(usuario); });
if (!usuario) $('enlace-marca').href = '../index.html';

const consulta = leer('consulta');

if (!consulta) {
  $('sin-consulta').hidden = false;
} else {
  const mascota = resolverMascota(consulta);
  const esRapida = leer('consultaRapida', false);
  const esSimulado = leer('simulado', false);

  $('mascota-nombre').textContent = mascota?.nombre || `tu ${(ESPECIES[mascota?.especie] ?? 'mascota').toLowerCase()}`;
  $('fecha').textContent = formatearFecha(consulta.creadoEn);
  dibujar($('escena-dibujo'), DIBUJO_POR_ESPECIE[mascota?.especie] ?? 'perro');
  $('escena-dibujo').dataset.especie = mascota?.especie ?? 'perro';

  pintarNivel(consulta);
  $('justificacion').textContent = consulta.justificacion ?? '';
  pintarFactores(consulta.factores);
  pintarQueHacer(consulta);
  pintarLoDescrito(consulta);
  pintarFicha(consulta, mascota);
  conectarCompartir(consulta, mascota);

  // El aviso lo escribe el backend, pero si llegara vacio se pone el
  // oficial: esta pantalla nunca se muestra sin aviso de responsabilidad.
  $('aviso-texto').textContent =
    consulta.aviso ||
    'Dr. Woof ofrece orientación informativa y no sustituye el diagnóstico de un médico veterinario.';

  // Consulta rapida: no se guardo, asi que no hay historial que ver.
  const botonHistorial = $('boton-historial');
  if (esRapida) {
    botonHistorial.textContent = 'Crear cuenta para guardarla';
    botonHistorial.href = 'registro.html?modo=registro';
  } else if (esSimulado) {
    $('cinta-demo').hidden = false;
  } else if (mascota?.nombre) {
    $('guardado').textContent = `✓ Guardado en el historial de ${mascota.nombre}`;
    $('guardado').hidden = false;
  }

  $('resultado').hidden = false;
}
