/**
 * Inicializacion de firebase-admin.
 *
 * NOTA DE ALCANCE: este archivo es de la tarea T2 (Bernardo). Aqui queda la
 * version minima para que el middleware de autenticacion de T1 pueda importarlo
 * y el servidor arranque sin credenciales. T2 lo completa con el script de
 * verificacion de escritura y lectura en Firestore.
 *
 * El backend es el UNICO componente que habla con Firestore (seccion 4 del plan).
 * El navegador nunca llega aqui: lo bloquean las reglas de firestore.rules.
 */

import admin from 'firebase-admin';

let app = null;
let error = null;

/**
 * Arranca firebase-admin si hay credenciales.
 *
 * Si faltan, NO revienta el servidor: solo deja Firebase apagado. Asi el equipo
 * puede trabajar en `/api/health` y en el frontend aunque la llave de servicio
 * todavia no llegue (plan B del riesgo R1).
 */
export function iniciarFirebase() {
  if (app) return app;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const usaEmulador = Boolean(
    process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST
  );
  // La llave viene del .env con los saltos de linea escapados como \n.
  // Hay que devolverlos a saltos reales o firebase-admin falla con un error de
  // formato PEM que no dice nada util.
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || (!usaEmulador && (!clientEmail || !privateKey))) {
    error = 'faltan credenciales en .env';
    console.warn(
      '[firebase] Sin credenciales: Firestore y Auth quedan apagados.\n' +
        '           /api/health funciona igual. Pide las llaves a Daniel y\n' +
        '           llena FIREBASE_* en backend\\.env para activarlos.'
    );
    return null;
  }

  try {
    // Los emuladores aceptan solo el projectId; exigir una llave allí anularía
    // precisamente el entorno sin secretos definido para el desarrollo local.
    const opciones = usaEmulador
      ? { projectId }
      : { credential: admin.credential.cert({ projectId, clientEmail, privateKey }) };

    app = admin.initializeApp(opciones);
    console.log(
      `[firebase] Conectado al proyecto "${projectId}"${usaEmulador ? ' mediante emuladores' : ''}.`
    );
    return app;
  } catch (err) {
    error = err.message;
    console.error('[firebase] No se pudo inicializar:', err.message);
    return null;
  }
}

/** true si firebase-admin quedo listo para usarse. */
export function firebaseListo() {
  return app !== null;
}

/** Motivo por el que Firebase no esta listo, para mostrarlo en /api/health. */
export function motivoFirebase() {
  return app ? null : (error ?? 'sin inicializar');
}

/** Acceso a Firebase Auth. Lanza si se usa sin haber inicializado. */
export function obtenerAuth() {
  if (!app) throw new Error('Firebase no esta inicializado.');
  return admin.auth(app);
}

/** Acceso a Firestore. Lanza si se usa sin haber inicializado. */
export function obtenerFirestore() {
  if (!app) throw new Error('Firebase no esta inicializado.');
  return admin.firestore(app);
}
