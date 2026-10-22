/**
 * Rutas de consultas:  /api/consultas
 *
 * Esta es la ruta mas delicada del sistema. POST /api/consultas conserva este
 * orden para que el limite de consumo y la red clinica no puedan omitirse:
 *
 *   1. Validar en el servidor: sintomas de 20 a 1000 caracteres, mascotaId
 *      del usuario del token. Lo que valida el navegador se valida otra vez
 *      aqui: cualquiera puede llamar la API sin pasar por el formulario.
 *   2. Revisar el tope de consumo (seccion 6.6). Al excederlo: 429.
 *   3. Llamar al modelo y validar la respuesta contra el contrato 6.3.
 *      Si no cumple, reintentar UNA vez indicando la regla incumplida.
 *      Si el reintento tambien falla: 502 IA_NO_DISPONIBLE.
 *   4. Pasar la descripcion por la RED DE SEGURIDAD CLINICA (seccion 6.5).
 *      Si hay una senal critica y el modelo dijo leve o moderado, se eleva
 *      a urgente y se marca urgenciaForzada: true.
 *   5. Sobrescribir el campo `aviso` con el texto oficial. No se depende del
 *      modelo para que el aviso legal aparezca.
 *   6. Guardar en Firestore con creadoEn: FieldValue.serverTimestamp().
 *
 * Nunca se muestra texto crudo del modelo al usuario, ni en los errores.
 */

import { Router } from 'express';
import { requiereAuth } from '../middleware/auth.js';
import {
  crearConsulta,
  crearConsultaRapida,
  listarConsultas,
} from '../services/consultasService.js';

const router = Router();

// POST /api/consultas/rapida  { sintomas, zonas?, duracion?, senales?, especie?, etapa? }
// PUBLICA: consulta sin cuenta. No se guarda. Limite por IP y global.
// Va ANTES de requiereAuth para que ese middleware no la intercepte.
router.post('/rapida', async (req, res, next) => {
  try {
    res.json(await crearConsultaRapida(req.ip, req.body));
  } catch (error) {
    next(error);
  }
});

// Todo lo que sigue exige sesion iniciada.
router.use(requiereAuth);

// POST /api/consultas  { mascotaId, sintomas, zonas?, duracion?, senales? }  ->  consulta con la orientacion
router.post('/', async (req, res, next) => {
  try {
    res.status(201).json(await crearConsulta(req.uid, req.body));
  } catch (error) {
    next(error);
  }
});

// GET /api/consultas?mascotaId=  ->  { consultas: [] }  filtradas si se envia mascotaId
router.get('/', async (req, res, next) => {
  try {
    res.json({ consultas: await listarConsultas(req.uid, req.query.mascotaId) });
  } catch (error) {
    next(error);
  }
});

export default router;
