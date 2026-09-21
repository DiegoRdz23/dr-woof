/**
 * Rutas de consultas:  /api/consultas
 *
 * ESQUELETO. Responden 501 hasta que se implementen.
 *
 * Esta es la ruta mas delicada del sistema. Cuando se implemente (T6 y
 * actividad L), POST /api/consultas tiene que hacer, en este orden:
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
import { noImplementado } from '../middleware/error.js';
import { requiereAuth } from '../middleware/auth.js';

const router = Router();

router.use(requiereAuth);

// POST /api/consultas  { mascotaId, sintomas }  ->  consulta con la orientacion
router.post('/', noImplementado);

// GET /api/consultas?mascotaId=  ->  { consultas: [] }  de la mas reciente a la mas antigua
router.get('/', noImplementado);

export default router;
