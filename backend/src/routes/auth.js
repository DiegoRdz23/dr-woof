/**
 * Rutas de sesion:  /api/auth
 *
 * Reparto de responsabilidades (seccion 6.2.1 del plan). Es la parte donde mas
 * facil se desalinea el equipo, porque hay dos SDK de Firebase en juego:
 *
 *   1. REGISTRO      el frontend llama POST /api/auth/register.
 *                    El backend crea el usuario con admin.auth().createUser()
 *                    y el documento usuarios/{uid}. Devuelve { uid }, NUNCA un token.
 *   2. INICIO SESION el frontend llama signInWithEmailAndPassword del SDK
 *                    CLIENTE. De ahi sale el idToken. El backend no participa.
 *   3. PETICIONES    el frontend manda Authorization: Bearer <idToken>.
 *   4. CIERRE        signOut del SDK cliente. El backend no guarda sesion.
 *
 * La contrasena viaja al backend solo en el paso 1 y no se guarda ni se
 * registra en ningun log.
 */

import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { ErrorApi } from '../middleware/error.js';
import { requiereAuth } from '../middleware/auth.js';
import { obtenerAuth, obtenerFirestore } from '../config/firebase.js';
import { validarRegistro } from '../services/validaciones.js';

const router = Router();

// POST /api/auth/register  { email, password, nombre }  ->  { uid }
// Publica: es la unica ruta que se llama sin haber iniciado sesion.
router.post('/register', async (req, res, next) => {
  let usuarioCreado = null;

  try {
    const datos = validarRegistro(req.body);
    usuarioCreado = await obtenerAuth().createUser({
      email: datos.email,
      password: datos.password,
      displayName: datos.nombre,
    });

    await obtenerFirestore().collection('usuarios').doc(usuarioCreado.uid).set({
      nombre: datos.nombre,
      email: datos.email,
      creadoEn: FieldValue.serverTimestamp(),
    });

    res.status(201).json({ uid: usuarioCreado.uid });
  } catch (error) {
    if (usuarioCreado) {
      // Auth y Firestore no comparten transacciones; compensamos para no dejar
      // una cuenta sin perfil cuando falle la segunda escritura.
      await obtenerAuth().deleteUser(usuarioCreado.uid).catch((errorCompensacion) => {
        console.error('[auth] No se pudo revertir el usuario incompleto:', errorCompensacion);
      });
    }

    if (error?.code === 'auth/email-already-exists') {
      return next(
        new ErrorApi('DATOS_INVALIDOS', 'El campo email ya está registrado.')
      );
    }

    return next(error);
  }
});

// GET /api/auth/me  ->  { uid, nombre, email }
router.get('/me', requiereAuth, async (req, res, next) => {
  try {
    const documento = await obtenerFirestore().collection('usuarios').doc(req.uid).get();

    if (!documento.exists) {
      throw new ErrorApi('NO_ENCONTRADO');
    }

    const { nombre, email } = documento.data();
    res.json({ uid: req.uid, nombre, email });
  } catch (error) {
    next(error);
  }
});

export default router;
