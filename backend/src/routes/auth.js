/**
 * Rutas de sesion:  /api/auth
 *
 * ESQUELETO. Responden 501 hasta que se implementen.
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
import { noImplementado } from '../middleware/error.js';
import { requiereAuth } from '../middleware/auth.js';

const router = Router();

// POST /api/auth/register  { email, password, nombre }  ->  { uid }
// Publica: es la unica ruta que se llama sin haber iniciado sesion.
router.post('/register', noImplementado);

// GET /api/auth/me  ->  { uid, nombre, email }
router.get('/me', requiereAuth, noImplementado);

export default router;
