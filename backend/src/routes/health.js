/**
 * GET /api/health
 *
 * Ruta de vida del servidor. Es la primera llamada real que hace el frontend
 * (criterio de aceptacion de T4) y sirve para confirmar de un vistazo que el
 * servidor responde y que CORS esta bien configurado.
 *
 * No pide token: tiene que poder consultarse antes de iniciar sesion.
 */

import { Router } from 'express';
import { readFileSync } from 'node:fs';
import { firebaseListo, motivoFirebase } from '../config/firebase.js';

const router = Router();

// La version sale del package.json para no tener el numero en dos lugares.
const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url)));

router.get('/', (_req, res) => {
  res.json({
    ok: true,
    version,
    // Extras utiles para depurar durante la sesion de arranque.
    // No exponen nada sensible: solo dicen si los servicios estan enchufados.
    servicios: {
      firebase: firebaseListo() ? 'conectado' : `apagado (${motivoFirebase()})`,
      modelo: process.env.LLM_API_KEY ? 'con llave' : 'modo sin gasto',
    },
  });
});

export default router;
