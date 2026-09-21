/**
 * Piezas de presentacion compartidas entre pantallas.
 *
 * Existe para que la urgencia y las fechas se vean IGUAL en todos lados. Si
 * cada pantalla arma su propia etiqueta, tarde o temprano una dice "Urgente"
 * y otra "Atencion inmediata" para el mismo dato, y el usuario deja de
 * confiar en lo que lee.
 *
 * SEGURIDAD: todo se construye con createElement y textContent. Nada aqui
 * usa innerHTML, porque varios de estos textos vienen del modelo o los
 * escribio el usuario.
 */

const NS_SVG = 'http://www.w3.org/2000/svg';

/** Devuelve una inicial estable incluso si el dato llegara vacio o no fuera texto. */
export function obtenerInicialMascota(nombre) {
  if (typeof nombre !== 'string') return '?';
  return nombre.trim().charAt(0).toUpperCase() || '?';
}

/** Crea el avatar compartido sin interpolar HTML escrito por el usuario. */
export function crearAvatarMascota(nombre, { chico = false } = {}) {
  const avatar = document.createElement('span');
  avatar.className = chico ? 'avatar avatar--chico' : 'avatar';
  avatar.textContent = obtenerInicialMascota(nombre);
  avatar.setAttribute('aria-hidden', 'true');
  return avatar;
}

/**
 * Resuelve el saludo de portada sin depender del DOM.
 * Solo devuelve datos cuando una sesion real tiene exactamente una mascota;
 * asi los datos simulados nunca aparentan conocer a una persona anonima.
 */
export function obtenerPersonalizacionHero(mascotas, haySesion) {
  if (!haySesion || !Array.isArray(mascotas) || mascotas.length !== 1) return null;

  const mascota = mascotas[0];
  const nombre = typeof mascota?.nombre === 'string' ? mascota.nombre.trim() : '';
  if (!nombre) return null;

  const detalle = [];
  if (typeof mascota.especie === 'string' && mascota.especie.trim()) {
    detalle.push(mascota.especie.trim());
  }
  const edad = formatearEdad(mascota.edadMeses);
  if (edad !== 'No especificada') detalle.push(edad);

  return {
    nombre,
    inicial: obtenerInicialMascota(nombre),
    detalle: detalle.join(', '),
  };
}

/**
 * Presentacion de cada nivel de urgencia (plan, seccion 6.4).
 * Debe coincidir con la de resultado.js: color, palabra e icono.
 */
export const NIVELES = {
  leve: {
    clase: 'etiqueta-urgencia--leve',
    titulo: 'Atención en casa',
    corto: 'Leve',
    forma: { etiqueta: 'circle', atributos: { cx: 12, cy: 12, r: 8 } },
  },
  moderado: {
    clase: 'etiqueta-urgencia--moderado',
    titulo: 'Consultar pronto',
    corto: 'Moderado',
    forma: { etiqueta: 'polygon', atributos: { points: '12,3 22,20 2,20' } },
  },
  urgente: {
    clase: 'etiqueta-urgencia--urgente',
    titulo: 'Atención veterinaria inmediata',
    corto: 'Urgente',
    forma: { etiqueta: 'rect', atributos: { x: 4, y: 4, width: 16, height: 16 } },
  },
};

/** Crea un svg con la figura del nivel. */
function crearIcono(forma, clase) {
  const svg = document.createElementNS(NS_SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', clase);

  const figura = document.createElementNS(NS_SVG, forma.etiqueta);
  for (const [atributo, valor] of Object.entries(forma.atributos)) {
    figura.setAttribute(atributo, String(valor));
  }
  svg.appendChild(figura);
  return svg;
}

/**
 * Etiqueta compacta de urgencia para listas.
 *
 * Si la urgencia no es una de las tres del contrato no se inventa un color:
 * queda en gris y dice "Sin clasificar". Mejor eso que pintar de verde algo
 * que nadie clasifico.
 */
export function crearEtiquetaUrgencia(urgencia) {
  const nivel = NIVELES[urgencia];

  const span = document.createElement('span');
  span.className = 'etiqueta-urgencia';

  if (!nivel) {
    span.textContent = 'Sin clasificar';
    return span;
  }

  span.classList.add(nivel.clase);
  span.appendChild(crearIcono(nivel.forma, 'etiqueta-urgencia__icono'));

  const texto = document.createElement('span');
  texto.textContent = nivel.corto;
  span.appendChild(texto);

  // El texto corto basta en pantalla, pero un lector de pantalla necesita la
  // frase completa para que tenga sentido fuera de contexto.
  const completo = document.createElement('span');
  completo.className = 'solo-lectores';
  completo.textContent = `: ${nivel.titulo}`;
  span.appendChild(completo);

  return span;
}

/**
 * Fecha legible en espanol de Mexico: "14 de septiembre, 9:05 a.m."
 *
 * `creadoEn` llega como cadena ISO-8601 (contrato 6.7.2). Si viniera vacia o
 * mal formada, se devuelve un guion en vez de "Invalid Date".
 */
export function formatearFecha(iso) {
  if (!iso) return '—';

  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '—';

  return fecha.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Edad legible: 8 meses, 1 año, 3 años 2 meses. */
export function formatearEdad(edadMeses) {
  if (edadMeses === null || edadMeses === undefined || edadMeses === '') return 'No especificada';

  const meses = Number(edadMeses);
  if (!Number.isFinite(meses) || meses < 0) return 'No especificada';
  if (meses < 12) return `${meses} ${meses === 1 ? 'mes' : 'meses'}`;

  const anios = Math.floor(meses / 12);
  const resto = meses % 12;
  const textoAnios = `${anios} ${anios === 1 ? 'año' : 'años'}`;

  return resto === 0 ? textoAnios : `${textoAnios} ${resto} ${resto === 1 ? 'mes' : 'meses'}`;
}

/** Crea un bloque de estado vacio con su llamada a la accion. */
export function crearEstadoVacio({ titulo, descripcion, accion }) {
  const contenedor = document.createElement('div');
  contenedor.className = 'estado';

  const tituloEl = document.createElement('p');
  tituloEl.className = 'estado__titulo';
  tituloEl.textContent = titulo;
  contenedor.appendChild(tituloEl);

  if (descripcion) {
    const p = document.createElement('p');
    p.textContent = descripcion;
    contenedor.appendChild(p);
  }

  if (accion) {
    const parrafo = document.createElement('p');
    const enlace = document.createElement('a');
    enlace.className = 'boton boton--principal';
    enlace.href = accion.href;
    enlace.textContent = accion.texto;
    parrafo.appendChild(enlace);
    contenedor.appendChild(parrafo);
  }

  return contenedor;
}
