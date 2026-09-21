/**
 * Rutas de mascotas:  /api/mascotas
 *
 * ESQUELETO. Responden 501 hasta que se implementen.
 *
 * Todas exigen sesion iniciada y TODAS filtran por req.uid.
 *
 * Regla de aislamiento (seccion 6.2 del plan): pedir la mascota de otro usuario
 * responde 404, nunca 403. Un 403 confirma que ese recurso existe, y eso ya es
 * informacion que no le corresponde a quien pregunta.
 */

import { Router } from 'express';
import { noImplementado } from '../middleware/error.js';
import { requiereAuth } from '../middleware/auth.js';

const router = Router();

// Ninguna ruta de este archivo es publica.
router.use(requiereAuth);

// GET /api/mascotas  ->  { mascotas: [] }  (solo las del usuario del token)
router.get('/', noImplementado);

// POST /api/mascotas  { nombre, especie, raza, edadMeses, antecedentes }  ->  { id }
router.post('/', noImplementado);

// GET /api/mascotas/:id  ->  mascota, o 404 si no existe o es de otro usuario
router.get('/:id', noImplementado);

export default router;
