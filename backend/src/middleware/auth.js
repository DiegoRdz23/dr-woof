/**
 * Verificacion del token de Firebase Auth.
 *
 * El frontend se autentica con el SDK cliente y manda el token en cada peticion:
 *   Authorization: Bearer <idToken>
 *
 * Aqui se verifica ese token con firebase-admin y se coloca `req.uid`.
 * De ahi en adelante, TODA consulta a Firestore filtra por ese uid: es la
 * segunda barrera de aislamiento, ademas de las reglas de Firestore.
 */

import { ErrorApi } from './error.js';
import { obtenerAuth, firebaseListo } from '../config/firebase.js';

/**
 * Saca el token del encabezado Authorization.
 * Devuelve null si el encabezado falta o no tiene el formato esperado.
 */
function extraerToken(req) {
  const encabezado = req.get('Authorization');
  if (!encabezado) return null;

  const [esquema, token] = encabezado.split(' ');
  if (esquema !== 'Bearer' || !token) return null;

  return token.trim();
}

/**
 * Middleware que exige sesion iniciada.
 * Se monta en las rutas protegidas:  router.use(requiereAuth)
 */
export async function requiereAuth(req, _res, next) {
  const token = extraerToken(req);

  if (!token) {
    return next(new ErrorApi('NO_AUTENTICADO'));
  }

  // Sin credenciales de Firebase no hay forma de verificar nada. Se responde
  // 401 en vez de dejar pasar: fallar cerrado, nunca abierto.
  if (!firebaseListo()) {
    console.warn('[auth] Firebase no esta configurado; se rechaza la peticion.');
    return next(new ErrorApi('NO_AUTENTICADO'));
  }

  try {
    const decodificado = await obtenerAuth().verifyIdToken(token);
    req.uid = decodificado.uid;
    req.email = decodificado.email;
    return next();
  } catch (err) {
    // Firebase distingue el token vencido del token invalido. Al usuario le
    // sirve saber la diferencia: uno se arregla volviendo a entrar.
    const codigo = err?.code === 'auth/id-token-expired' ? 'TOKEN_VENCIDO' : 'NO_AUTENTICADO';
    return next(new ErrorApi(codigo));
  }
}
