/**
 * Rutas de mascotas:  /api/mascotas
 *
 * Todas exigen sesion iniciada y TODAS filtran por req.uid.
 *
 * Regla de aislamiento (seccion 6.2 del plan): pedir la mascota de otro usuario
 * responde 404, nunca 403. Un 403 confirma que ese recurso existe, y eso ya es
 * informacion que no le corresponde a quien pregunta.
 */

import { Router } from 'express';
import { requiereAuth } from '../middleware/auth.js';
import { validarMascota } from '../services/validaciones.js';
import {
  actualizarMascota,
  crearMascota,
  listarMascotas,
  obtenerMascota,
} from '../services/mascotasService.js';

const router = Router();

// Ninguna ruta de este archivo es publica.
router.use(requiereAuth);

// GET /api/mascotas  ->  { mascotas: [] }  (solo las del usuario del token)
router.get('/', async (req, res, next) => {
  try {
    res.json({ mascotas: await listarMascotas(req.uid) });
  } catch (error) {
    next(error);
  }
});

// POST /api/mascotas  { nombre, especie, raza, edadMeses, antecedentes }  ->  { id }
router.post('/', async (req, res, next) => {
  try {
    const datos = validarMascota(req.body);
    const id = await crearMascota(req.uid, datos);
    res.status(201).json({ id });
  } catch (error) {
    next(error);
  }
});

// GET /api/mascotas/:id  ->  mascota, o 404 si no existe o es de otro usuario
router.get('/:id', async (req, res, next) => {
  try {
    res.json(await obtenerMascota(req.uid, req.params.id));
  } catch (error) {
    next(error);
  }
});

// PUT /api/mascotas/:id  { nombre, especie, raza, edadMeses, antecedentes }  ->  mascota
// Mismas reglas que el alta. 404 si no existe o es de otro usuario.
router.put('/:id', async (req, res, next) => {
  try {
    const datos = validarMascota(req.body);
    res.json(await actualizarMascota(req.uid, req.params.id, datos));
  } catch (error) {
    next(error);
  }
});

export default router;
