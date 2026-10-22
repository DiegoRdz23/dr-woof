/**
 * Pantalla 4 · Triaje visual de sintomas (EDT 1.5.2.3).
 *
 * La persona senala zonas en el mapa del cuerpo, conversa con Dr. Woof
 * (descripcion y "desde cuando") y revisa las senales de alarma. Al tocar
 * "Ver mi orientacion" se manda todo junto al backend.
 *
 * Dos modos:
 *   - cuenta:  hay sesion y al menos una mascota. Se guarda en su historial.
 *   - rapida:  sin sesion (o sin mascotas). Va a la ruta publica y NO se
 *              guarda. En lugar de la ficha de la mascota se elige especie
 *              y etapa de vida.
 *
 * SEGURIDAD: lo que escribe la persona se pinta con textContent, nunca con
 * innerHTML.
 */

import {
  listarMascotas,
  crearConsulta,
  crearConsultaRapida,
  interpretarError,
} from './api.js';
import { prepararSesion } from './sesion.js';
import { LIMITES } from './validaciones.js';
import { backendNoListo, guardar, consultaEjemplo } from './simulacion.js';
import { leerBorrador, limpiarBorrador } from './borrador.js';
import { conectarGrupo } from './chips.js';
import { dibujar } from './ilustraciones.js';
import { formatearEdad } from './presentacion.js';
import { conectarDictado } from './dictado.js';
import { ZONAS, SENALES, DURACIONES, nivelPreliminar, etiquetaZona } from './triaje-datos.js';

const NS_SVG = 'http://www.w3.org/2000/svg';
const ESPECIES = { perro: 'Perro', gato: 'Gato', otro: 'Otro' };
const DIBUJO_POR_ESPECIE = { perro: 'perro', gato: 'gato', otro: 'huella' };
const ETAPAS = { cachorro: 'Cachorro', adulto: 'Adulto', senior: 'Senior' };

/* ==========================================================================
   Estado
   ========================================================================== */

const estado = {
  modo: 'rapida',
  mascotas: [],
  mascota: null,
  zonas: new Set(),
  senales: new Set(),
  duracion: null,
  /** Cada mensaje que la persona envio; al final se unen en la descripcion. */
  mensajes: [],
  preguntoDuracion: false,
  confirmoListo: false,
};

const $ = (id) => document.getElementById(id);
const chat = $('chat');
const campoMensaje = $('mensaje');
const botonEnviar = $('enviar');

/* ==========================================================================
   Zonas: mapa y chips se activan juntos
   ========================================================================== */

function construirZonas() {
  const chips = $('chips-zonas');
  const mapa = $('mapa');

  ZONAS.forEach((zona, indice) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip chip--triaje';
    chip.dataset.zona = zona.id;
    chip.textContent = zona.etiqueta;
    chip.setAttribute('aria-pressed', 'false');
    chips.appendChild(chip);

    // El punto lleva el numero; su nombre completo va en aria-label.
    const punto = document.createElement('button');
    punto.type = 'button';
    punto.className = 'mapa__punto';
    punto.dataset.zona = zona.id;
    punto.textContent = String(indice + 1);
    punto.setAttribute('aria-label', `Zona ${indice + 1}: ${zona.etiqueta}`);
    punto.setAttribute('aria-pressed', 'false');
    punto.style.setProperty('--x', zona.x);
    punto.style.setProperty('--y', zona.y);
    mapa.appendChild(punto);
  });

  const alTocar = (evento) => {
    const boton = evento.target.closest('[data-zona]');
    if (boton) alternarZona(boton.dataset.zona);
  };
  chips.addEventListener('click', alTocar);
  mapa.addEventListener('click', alTocar);
}

function alternarZona(id, { refrescar = true } = {}) {
  if (estado.zonas.has(id)) estado.zonas.delete(id);
  else estado.zonas.add(id);

  const marcada = String(estado.zonas.has(id));
  document.querySelectorAll(`[data-zona="${id}"]`).forEach((boton) => {
    boton.setAttribute('aria-pressed', marcada);
  });

  if (refrescar) {
    pintarSaludo();
    pintarMedidor();
  }
}

/* ==========================================================================
   Senales de alarma
   ========================================================================== */

function crearPalomita() {
  const svg = document.createElementNS(NS_SVG, 'svg');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('aria-hidden', 'true');
  const trazo = document.createElementNS(NS_SVG, 'path');
  trazo.setAttribute('d', 'M2 6.5l2.5 2.5L10 3');
  trazo.setAttribute('fill', 'none');
  trazo.setAttribute('stroke', 'currentColor');
  trazo.setAttribute('stroke-width', '2');
  trazo.setAttribute('stroke-linecap', 'round');
  svg.appendChild(trazo);
  return svg;
}

function construirSenales() {
  const lista = $('casillas-alarma');

  for (const senal of SENALES) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'casilla-alarma';
    boton.dataset.senal = senal.id;
    boton.setAttribute('aria-pressed', 'false');

    const cuadro = document.createElement('span');
    cuadro.className = 'casilla-alarma__cuadro';
    cuadro.appendChild(crearPalomita());

    boton.append(cuadro, senal.etiqueta);

    const item = document.createElement('li');
    item.appendChild(boton);
    lista.appendChild(item);
  }

  lista.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-senal]');
    if (!boton) return;

    const id = boton.dataset.senal;
    if (estado.senales.has(id)) estado.senales.delete(id);
    else estado.senales.add(id);
    boton.setAttribute('aria-pressed', String(estado.senales.has(id)));

    $('aviso-inmediato').hidden = estado.senales.size === 0;
    pintarMedidor();
  });
}

/* ==========================================================================
   Medidor en vivo
   ========================================================================== */

const TEXTO_NIVEL = { 'sin-datos': 'Sin datos aún', moderado: 'Moderado', urgente: 'Urgente' };

function pintarMedidor() {
  const { nivel, posicion } = nivelPreliminar([...estado.zonas], [...estado.senales]);
  const medidor = $('medidor');

  medidor.classList.remove('medidor--sin-datos', 'medidor--leve', 'medidor--moderado', 'medidor--urgente');
  medidor.classList.add(`medidor--${nivel}`);
  medidor.style.setProperty('--posicion', posicion);
  $('medidor-nivel').textContent = TEXTO_NIVEL[nivel];
}

/* ==========================================================================
   Conversacion
   ========================================================================== */

/** Agrega una burbuja al chat. `contenido` puede ser texto o un nodo. */
function agregarBurbuja(autor, contenido) {
  const burbuja = document.createElement('div');
  burbuja.className = `burbuja burbuja--${autor} up`;
  if (typeof contenido === 'string') burbuja.textContent = contenido;
  else burbuja.append(...[contenido].flat());
  chat.appendChild(burbuja);
  return burbuja;
}

/** Une varias etiquetas: "abdomen", "abdomen y patas", "a, b y c". */
function unirEnLista(textos) {
  if (textos.length <= 1) return textos.join('');
  return `${textos.slice(0, -1).join(', ')} y ${textos.at(-1)}`;
}

/** El primer mensaje de Dr. Woof cambia segun las zonas marcadas. */
let saludo = null;
function pintarSaludo() {
  const zonas = [...estado.zonas].map((id) => etiquetaZona(id).toLowerCase());
  const partes = zonas.length
    ? ['¡Hola! Soy Dr. Woof. Marcaste ', Object.assign(document.createElement('strong'), { textContent: unirEnLista(zonas) }), '. Cuéntame qué has notado.']
    : ['¡Hola! Soy Dr. Woof. Si sabes dónde le molesta, márcalo en el mapa; si no, no pasa nada. Cuéntame qué has notado.'];

  if (!saludo) saludo = agregarBurbuja('ia', partes);
  else saludo.replaceChildren(...partes);
}

/** Pregunta "Desde cuando" con respuestas rapidas. */
function preguntarDuracion() {
  if (estado.preguntoDuracion) return;
  estado.preguntoDuracion = true;

  const grupo = document.createElement('div');
  grupo.className = 'respuestas-rapidas';
  grupo.setAttribute('role', 'group');
  grupo.setAttribute('aria-label', 'Desde cuándo');

  for (const opcion of DURACIONES) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'respuesta-rapida';
    boton.dataset.valor = opcion.id;
    boton.textContent = opcion.etiqueta;
    boton.setAttribute('aria-pressed', String(estado.duracion === opcion.id));
    grupo.appendChild(boton);
  }

  conectarGrupo(grupo, {
    obligatorio: false,
    alCambiar: (valor) => {
      estado.duracion = valor || null;
      confirmarListo();
    },
  });

  agregarBurbuja('ia', ['Gracias por contarme. ¿Desde cuándo notas estos síntomas?', grupo]);
}

function confirmarListo() {
  if (estado.confirmoListo || !estado.duracion) return;
  estado.confirmoListo = true;
  agregarBurbuja(
    'ia',
    'Perfecto. Revisa las señales de alarma y, cuando estés listo, toca «Ver mi orientación».'
  );
}

/** La persona envia un mensaje desde la barra. */
function recibirMensaje(texto) {
  const limpio = texto.trim();
  if (!limpio) return;

  estado.mensajes.push(limpio);
  agregarBurbuja('usuario', limpio);

  if (!estado.preguntoDuracion) preguntarDuracion();
  else if (!estado.duracion) agregarBurbuja('ia', 'Anotado. ¿Desde cuándo lo notas?');
  else agregarBurbuja('ia', 'Anotado. Lo tomaré en cuenta.');
}

$('form-mensaje').addEventListener('submit', (evento) => {
  evento.preventDefault();
  recibirMensaje(campoMensaje.value);
  campoMensaje.value = '';
});

/* ==========================================================================
   Ficha de la mascota
   ========================================================================== */

function pintarAvatarFicha(especie) {
  $('ficha-avatar').dataset.especie = especie;
  dibujar($('ficha-dibujo'), DIBUJO_POR_ESPECIE[especie] ?? 'huella');
}

function pintarFichaMascota() {
  const mascota = estado.mascota;
  pintarAvatarFicha(mascota.especie);

  $('ficha-nombre').textContent = mascota.nombre;
  const detalle = [ESPECIES[mascota.especie] ?? mascota.especie];
  if (mascota.raza) detalle.push(mascota.raza);
  if (mascota.edadMeses !== null && mascota.edadMeses !== undefined) {
    detalle.push(formatearEdad(mascota.edadMeses));
  }
  $('ficha-detalle').textContent = detalle.join(' · ');

  const perfil = $('ficha-perfil');
  perfil.href = `perfil.html?id=${encodeURIComponent(mascota.id)}`;
  perfil.hidden = false;

  $('titulo-mascota').textContent = mascota.nombre;
  $('chat-para').textContent = `Consulta para ${mascota.nombre}`;

  $('ficha-mascotas')
    .querySelectorAll('[data-valor]')
    .forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.valor === mascota.id)));
}

/** Con mas de una mascota, chips para cambiar de mascota sin salir. */
function construirSelectorMascotas() {
  if (estado.mascotas.length < 2) return;

  const grupo = $('ficha-mascotas');
  for (const mascota of estado.mascotas) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.dataset.valor = mascota.id;
    chip.textContent = mascota.nombre;
    grupo.appendChild(chip);
  }
  grupo.hidden = false;

  conectarGrupo(grupo, {
    alCambiar: (id) => {
      estado.mascota = estado.mascotas.find((m) => m.id === id);
      pintarFichaMascota();
    },
  });
}

/** Consulta rapida: especie y etapa en lugar de la ficha. */
let especie;
let etapa;
function prepararFichaRapida(borrador) {
  $('ficha-rapida').hidden = false;
  $('ficha-detalle').textContent = 'Sin cuenta · no se guarda';

  especie = conectarGrupo($('grupo-especie'), {
    alCambiar: (valor) => {
      pintarAvatarFicha(valor);
      $('titulo-mascota').textContent = `tu ${ESPECIES[valor].toLowerCase()}`;
    },
  });
  etapa = conectarGrupo($('grupo-etapa'));

  if (borrador.especie && ESPECIES[borrador.especie]) especie.fijar(borrador.especie);
  if (borrador.etapa && ETAPAS[borrador.etapa]) etapa.fijar(borrador.etapa);

  const valorEspecie = especie.valor();
  pintarAvatarFicha(valorEspecie);
  $('titulo-mascota').textContent =
    valorEspecie === 'otro' ? 'tu mascota' : `tu ${ESPECIES[valorEspecie].toLowerCase()}`;
}

/* ==========================================================================
   Envio
   ========================================================================== */

function mostrarErrorServidor(mensaje) {
  $('error-servidor-texto').textContent = mensaje;
  $('error-servidor').hidden = false;
  $('error-servidor').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function marcarOcupado(ocupado) {
  botonEnviar.disabled = ocupado;
  botonEnviar.setAttribute('aria-busy', String(ocupado));
  // La llamada al modelo tarda varios segundos. Decirlo evita que la persona
  // piense que no paso nada y vuelva a picarle.
  botonEnviar.textContent = ocupado ? 'Analizando síntomas…' : 'Ver mi orientación →';
  $('analizando').hidden = !ocupado;
}

botonEnviar.addEventListener('click', async () => {
  $('error-servidor').hidden = true;

  // Si dejo algo escrito sin enviarlo, tambien cuenta.
  if (campoMensaje.value.trim()) {
    recibirMensaje(campoMensaje.value);
    campoMensaje.value = '';
  }

  const sintomas = estado.mensajes.join(' ').trim();
  if (sintomas.length < LIMITES.sintomasMin) {
    agregarBurbuja(
      'ia',
      sintomas
        ? 'Cuéntame un poco más: qué hace, desde cuándo, si come o toma agua. Con más detalle te oriento mejor.'
        : 'Antes de orientarte necesito que me cuentes qué has notado. Escríbelo abajo.'
    );
    campoMensaje.focus();
    return;
  }

  const contexto = {
    sintomas: sintomas.slice(0, LIMITES.sintomasMax),
    zonas: [...estado.zonas],
    duracion: estado.duracion,
    senales: [...estado.senales],
  };

  marcarOcupado(true);

  try {
    let consulta;
    if (estado.modo === 'cuenta') {
      consulta = await crearConsulta({ ...contexto, mascotaId: estado.mascota.id });
    } else {
      consulta = await crearConsultaRapida({ ...contexto, especie: especie.valor(), etapa: etapa.valor() });
    }
    terminar(consulta, false);
  } catch (error) {
    if (estado.modo === 'cuenta' && (await backendNoListo(error))) {
      terminar(consultaEjemplo({ ...contexto, mascotaId: estado.mascota.id }), true);
      return;
    }
    const { mensaje } = interpretarError(error);
    mostrarErrorServidor(mensaje);
    agregarBurbuja('ia', `No pude completar el análisis: ${mensaje}`);
    marcarOcupado(false);
  }
});

/** Deja la consulta lista para la pantalla de resultado y navega. */
function terminar(consulta, esSimulado) {
  guardar('consulta', consulta);
  guardar('simulado', esSimulado);
  guardar('consultaRapida', estado.modo === 'rapida');
  guardar(
    'mascotaConsulta',
    estado.modo === 'cuenta'
      ? estado.mascota
      : { nombre: null, especie: especie.valor(), etapa: etapa.valor() }
  );
  limpiarBorrador();
  window.location.href = 'resultado.html';
}

/* ==========================================================================
   Arranque
   ========================================================================== */

construirZonas();
construirSenales();
conectarDictado($('microfono'), campoMensaje);

// El await es indispensable: sin el, la peticion sale antes de que Firebase
// restaure la sesion, va sin token y el backend responde 401 a alguien que si
// habia iniciado sesion.
const usuario = await prepararSesion();
const borrador = leerBorrador();

if (usuario) {
  try {
    estado.mascotas = (await listarMascotas()).mascotas;
  } catch (error) {
    mostrarErrorServidor(interpretarError(error).mensaje);
  }
}

if (usuario && estado.mascotas.length > 0) {
  estado.modo = 'cuenta';
  const pedida = new URLSearchParams(window.location.search).get('mascota') ?? borrador.mascotaId;
  estado.mascota = estado.mascotas.find((m) => m.id === pedida) ?? estado.mascotas[0];
  construirSelectorMascotas();
  pintarFichaMascota();
} else {
  estado.modo = 'rapida';
  prepararFichaRapida(borrador);
  if (usuario) {
    // Tiene cuenta pero aun no registra mascotas: se le dice por que no se
    // guardara esta consulta.
    $('ficha-detalle').textContent = 'Aún no registras mascotas: esta consulta no se guardará.';
  }
}

// Encabezado segun el modo. Sin sesion, la marca lleva a la portada.
document.querySelectorAll('[data-solo="cuenta"]').forEach((el) => { el.hidden = !usuario; });
document.querySelectorAll('[data-solo="visitante"]').forEach((el) => { el.hidden = Boolean(usuario); });
if (!usuario) $('enlace-marca').href = '../index.html';

// Lo que venia elegido desde la portada o el inicio.
for (const id of borrador.zonas ?? []) {
  if (ZONAS.some((zona) => zona.id === id)) alternarZona(id, { refrescar: false });
}
pintarSaludo();
pintarMedidor();
if (borrador.descripcion) recibirMensaje(borrador.descripcion);
