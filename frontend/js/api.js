/**
 * Cliente de la API de Dr. Woof.
 *
 * Todas las llamadas al backend pasan por aqui. Ninguna pantalla debe usar
 * fetch() directamente: si el contrato cambia, se cambia en un solo lugar.
 *
 * Contrato: seccion 6.2 del plan (docs/PLAN-DrWoof-21sep.md).
 */

/**
 * URL base del backend.
 *
 * En local, el backend corre en el puerto 3000 y el frontend se sirve con
 * Live Server en el 5500. Son origenes distintos, por eso el backend tiene
 * CORS configurado para aceptar exactamente 127.0.0.1:5500.
 *
 * En Vercel, frontend y backend comparten dominio (vercel.json manda /api/*
 * al backend), asi que basta la ruta relativa y no interviene CORS.
 */
const esLocal = window.location.port === '5500';
export const URL_BASE = esLocal ? 'http://localhost:3000/api' : '/api';

/**
 * Error que representa una respuesta fallida del backend.
 *
 * Guarda el codigo del catalogo (seccion 6.2) para que cada pantalla pueda
 * decidir que hacer: TOKEN_VENCIDO manda a iniciar sesion, LIMITE_EXCEDIDO
 * pide esperar, etc.
 */
export class ErrorApi extends Error {
  constructor(codigo, mensaje, http) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.codigo = codigo;
    this.http = http;
  }
}

/**
 * Mensajes para los casos en que el backend no alcanza a responder.
 * Un "Failed to fetch" en pantalla no le dice nada a un dueno preocupado.
 */
const MENSAJE_SIN_RED =
  'No pudimos conectar con el servidor. Revisa tu conexion e intenta de nuevo.';

/**
 * Obtiene el token de sesion del usuario.
 *
 * Se inyecta desde auth.js para que api.js no dependa del SDK de Firebase.
 * Mientras no haya sesion iniciada, devuelve null y las rutas protegidas
 * responden 401, que es justo lo que queremos durante el desarrollo.
 */
let obtenerToken = async () => null;

/** Lo llama auth.js al arrancar, pasandole su propia funcion. */
export function configurarToken(fn) {
  obtenerToken = fn;
}

/**
 * true si hay sesion iniciada de verdad.
 *
 * Sirve para distinguir dos 401 que se ven iguales pero significan cosas
 * opuestas: "todavia no existe el inicio de sesion en el producto" contra
 * "tu sesion no es valida". Ver simulacion.js.
 */
export async function haySesion() {
  return (await obtenerToken()) !== null;
}

/**
 * Hace una peticion al backend.
 *
 * @param {string} ruta      ruta relativa, por ejemplo '/mascotas'
 * @param {object} opciones  { metodo, cuerpo, conToken }
 * @returns {Promise<any>}   el cuerpo de la respuesta ya convertido
 * @throws  {ErrorApi}       si el backend respondio con error
 */
async function peticion(ruta, { metodo = 'GET', cuerpo = null, conToken = true } = {}) {
  const cabeceras = {};
  let bodyFinal;

  if (cuerpo !== null) {
    cabeceras['Content-Type'] = 'application/json';
    bodyFinal = JSON.stringify(cuerpo);
  }

  if (conToken) {
    const token = await obtenerToken();
    if (token) {
      cabeceras.Authorization = `Bearer ${token}`;
    }
  }

  let respuesta;
  try {
    respuesta = await fetch(`${URL_BASE}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: bodyFinal,
    });
  } catch {
    // Aqui caen el servidor apagado, la red caida y los bloqueos de CORS.
    // El navegador no distingue entre ellos por seguridad, asi que el
    // mensaje tiene que servir para los tres.
    throw new ErrorApi('SIN_CONEXION', MENSAJE_SIN_RED, 0);
  }

  // 204 y 205 no traen cuerpo: intentar leerlos como JSON revienta.
  if (respuesta.status === 204 || respuesta.status === 205) {
    return null;
  }

  let datos;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    const codigo = datos?.error?.codigo ?? 'ERROR_INTERNO';
    const mensaje = datos?.error?.mensaje ?? 'Ocurrio un error inesperado.';
    throw new ErrorApi(codigo, mensaje, respuesta.status);
  }

  return datos;
}

/* ==========================================================================
   Rutas del contrato (seccion 6.2)
   ========================================================================== */

/** GET /api/health — no pide token. */
export function consultarSalud() {
  return peticion('/health', { conToken: false });
}

/** POST /api/auth/register — publica. Devuelve { uid }, nunca un token. */
export function registrar({ email, password, nombre }) {
  return peticion('/auth/register', {
    metodo: 'POST',
    cuerpo: { email, password, nombre },
    conToken: false,
  });
}

/** GET /api/auth/me — devuelve { uid, nombre, email }. */
export function obtenerPerfil() {
  return peticion('/auth/me');
}

/** GET /api/mascotas — solo las del usuario del token. */
export function listarMascotas() {
  return peticion('/mascotas');
}

/** POST /api/mascotas — devuelve { id }. */
export function crearMascota({ nombre, especie, raza, edadMeses, antecedentes }) {
  return peticion('/mascotas', {
    metodo: 'POST',
    cuerpo: { nombre, especie, raza, edadMeses, antecedentes },
  });
}

/** PUT /api/mascotas/:id — mismas reglas que el alta. Devuelve la mascota. */
export function actualizarMascota(id, { nombre, especie, raza, edadMeses, antecedentes }) {
  return peticion(`/mascotas/${encodeURIComponent(id)}`, {
    metodo: 'PUT',
    cuerpo: { nombre, especie, raza, edadMeses, antecedentes },
  });
}

/** GET /api/mascotas/:id — 404 si no existe o es de otro usuario. */
export function obtenerMascota(id) {
  return peticion(`/mascotas/${encodeURIComponent(id)}`);
}

/**
 * POST /api/consultas — devuelve la consulta con la orientacion del modelo.
 * zonas, duracion y senales vienen del triaje y son opcionales.
 */
export function crearConsulta({ mascotaId, sintomas, zonas = [], duracion = null, senales = [] }) {
  return peticion('/consultas', {
    metodo: 'POST',
    cuerpo: { mascotaId, sintomas, zonas, duracion, senales },
  });
}

/**
 * POST /api/consultas/rapida — publica, sin cuenta. NO se guarda.
 * En lugar de mascotaId lleva especie y etapa de vida.
 */
export function crearConsultaRapida({ sintomas, zonas = [], duracion = null, senales = [], especie, etapa }) {
  return peticion('/consultas/rapida', {
    metodo: 'POST',
    cuerpo: { sintomas, zonas, duracion, senales, especie, etapa },
    conToken: false,
  });
}

/** GET /api/consultas?mascotaId= — de la mas reciente a la mas antigua. */
export function listarConsultas(mascotaId) {
  const query = mascotaId ? `?mascotaId=${encodeURIComponent(mascotaId)}` : '';
  return peticion(`/consultas${query}`);
}

/* ==========================================================================
   Ayuda para las pantallas
   ========================================================================== */

/**
 * Traduce un ErrorApi a lo que debe hacer la pantalla.
 *
 * Centralizarlo evita que cada pantalla invente su propia reaccion y que el
 * usuario reciba mensajes distintos para el mismo problema.
 */
export function interpretarError(error) {
  if (!(error instanceof ErrorApi)) {
    return { mensaje: 'Ocurrio un error inesperado.', accion: null };
  }

  switch (error.codigo) {
    case 'NO_AUTENTICADO':
    case 'TOKEN_VENCIDO':
      return { mensaje: error.message, accion: 'iniciar-sesion' };
    case 'LIMITE_EXCEDIDO':
      return { mensaje: error.message, accion: 'esperar' };
    case 'IA_NO_DISPONIBLE':
      return { mensaje: error.message, accion: 'reintentar' };
    case 'SIN_CONEXION':
      return { mensaje: error.message, accion: 'reintentar' };
    default:
      return { mensaje: error.message, accion: null };
  }
}
