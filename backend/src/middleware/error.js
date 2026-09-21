/**
 * Manejo central de errores.
 *
 * Todo error que salga de la API tiene la misma forma (seccion 6.2 del plan):
 *   { error: { codigo, mensaje } }
 *
 * El `mensaje` va en espanol y es apto para mostrarse al usuario tal cual.
 * El detalle tecnico se registra en el servidor y NUNCA se devuelve: un stack
 * trace le dice a un atacante que version de cada libreria estamos usando.
 */

/** Catalogo cerrado de codigos de error. Si se necesita uno nuevo, se agrega aqui. */
export const CODIGOS = {
  NO_AUTENTICADO: { http: 401, mensaje: 'Necesitas iniciar sesion para continuar.' },
  TOKEN_VENCIDO: { http: 401, mensaje: 'Tu sesion expiro. Vuelve a iniciar sesion.' },
  DATOS_INVALIDOS: { http: 400, mensaje: 'Los datos enviados no son validos.' },
  NO_ENCONTRADO: { http: 404, mensaje: 'No encontramos lo que buscas.' },
  LIMITE_EXCEDIDO: { http: 429, mensaje: 'Hiciste demasiadas consultas. Espera un momento.' },
  IA_NO_DISPONIBLE: { http: 502, mensaje: 'El servicio de orientacion no esta disponible ahora.' },
  NO_IMPLEMENTADO: { http: 501, mensaje: 'Esta funcion todavia no esta disponible.' },
  ERROR_INTERNO: { http: 500, mensaje: 'Ocurrio un error inesperado. Intenta de nuevo.' },
};

/**
 * Error de la aplicacion con un codigo del catalogo.
 *
 * Se usa asi:  throw new ErrorApi('NO_ENCONTRADO')
 * o con un mensaje propio: throw new ErrorApi('DATOS_INVALIDOS', 'La edad debe ser un numero.')
 */
export class ErrorApi extends Error {
  constructor(codigo, mensaje) {
    const entrada = CODIGOS[codigo] ?? CODIGOS.ERROR_INTERNO;
    super(mensaje ?? entrada.mensaje);
    this.name = 'ErrorApi';
    this.codigo = CODIGOS[codigo] ? codigo : 'ERROR_INTERNO';
    this.http = entrada.http;
  }
}

/** Atajo para las rutas que todavia no estan implementadas. */
export function noImplementado(_req, _res, next) {
  next(new ErrorApi('NO_IMPLEMENTADO'));
}

/** Ruta inexistente: se convierte en un 404 con el formato uniforme. */
export function manejadorNoEncontrado(_req, _res, next) {
  next(new ErrorApi('NO_ENCONTRADO'));
}

/**
 * Manejador central. Va montado al final de index.js, despues de las rutas.
 *
 * Express reconoce un manejador de errores porque recibe CUATRO parametros.
 * Si le quitas `next`, deja de funcionar aunque el codigo se vea igual.
 */
// eslint-disable-next-line no-unused-vars
export function manejadorErrores(err, _req, res, _next) {
  // Los errores de parseo ocurren antes de entrar a una ruta, pero siguen
  // siendo datos inválidos del cliente y no fallos internos del servidor.
  const errorNormalizado =
    err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large'
      ? new ErrorApi('DATOS_INVALIDOS', 'El cuerpo de la petición no es JSON válido.')
      : err;
  const esConocido = errorNormalizado instanceof ErrorApi;
  const codigo = esConocido ? errorNormalizado.codigo : 'ERROR_INTERNO';
  const http = esConocido ? errorNormalizado.http : 500;

  // Los errores inesperados si se registran completos, pero solo del lado del servidor.
  if (!esConocido) {
    console.error('[error no controlado]', err);
  }

  res.status(http).json({
    error: {
      codigo,
      mensaje: esConocido ? errorNormalizado.message : CODIGOS.ERROR_INTERNO.mensaje,
    },
  });
}
