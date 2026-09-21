/**
 * Inventario de lo que hay en el proyecto real.
 *
 * Sirve para dos cosas: confirmar que las pruebas limpiaron lo suyo, y ver
 * de un vistazo el estado de la base sin entrar a la consola.
 *
 * Solo lee. No modifica nada.
 *
 *     node inventario-produccion.js
 */

import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

function leerEnv() {
  const texto = readFileSync(new URL('../../backend/.env', import.meta.url), 'utf8');
  const valores = {};
  for (const linea of texto.split(/\r?\n/)) {
    const coincidencia = linea.match(/^\s*([A-Z_]+)\s*=\s*(.*)$/);
    if (coincidencia) valores[coincidencia[1]] = coincidencia[2].replace(/^"|"$/g, '');
  }
  return valores;
}

const env = leerEnv();

const app = initializeApp({
  credential: cert({
    projectId: env.FIREBASE_PROJECT_ID,
    clientEmail: env.FIREBASE_CLIENT_EMAIL,
    privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
});

const db = getFirestore(app);

console.log(`Proyecto: ${env.FIREBASE_PROJECT_ID}\n`);

for (const coleccion of ['usuarios', 'mascotas', 'consultas']) {
  const instantanea = await db.collection(coleccion).get();
  console.log(`  ${coleccion}: ${instantanea.size} documento(s)`);
}

const { users } = await getAuth(app).listUsers(1000);
console.log(`  usuarios en Auth: ${users.length}`);

for (const usuario of users) {
  console.log(`     ${usuario.email ?? '(sin correo)'}`);
}

// Las pruebas crean correos con este prefijo y deben borrarlos al terminar.
const residuos = users.filter((u) => (u.email ?? '').startsWith('aislamiento-'));
console.log(
  residuos.length === 0
    ? '\n  Sin residuos de pruebas: la limpieza funciono.'
    : `\n  ATENCION: quedaron ${residuos.length} usuario(s) de prueba sin borrar.`
);

process.exit(0);
