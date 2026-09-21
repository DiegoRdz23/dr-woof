/**
 * Aislamiento entre usuarios, contra el proyecto REAL de Firebase.
 *
 * Las pruebas de backend/test/aislamiento.test.js cubren lo mismo pero contra
 * el emulador. Esta corre contra produccion, que es donde de verdad importa:
 * comprueba que las credenciales, las reglas publicadas y el filtrado por uid
 * del backend funcionan juntos en el entorno que usaran los usuarios.
 *
 * QUE DEMUESTRA: que el usuario A no puede llegar a los datos del usuario B
 * NI SIQUIERA conociendo el identificador exacto del recurso. Eso es distinto
 * de que la interfaz no se los muestre: aqui se ataca la API directamente,
 * como lo haria alguien con la consola del navegador abierta.
 *
 * LIMPIEZA: crea dos usuarios temporales y AL TERMINAR los borra junto con
 * todos sus documentos. Si la prueba falla a la mitad, la limpieza corre
 * igual. Produccion queda como estaba.
 *
 * REQUISITO: el backend debe estar corriendo contra produccion en el 3000.
 *
 *     node aislamiento-produccion.js
 */

import { readFileSync } from 'node:fs';
import { initializeApp as iniciarCliente } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
// firebase-admin v13 en modulos ES expone la API modular, no el objeto
// `admin` con `admin.credential`. Las importaciones van por subruta.
import { initializeApp as iniciarAdmin, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth as getAuthAdmin } from 'firebase-admin/auth';

import { configFirebase } from '../../frontend/js/firebase-config.js';

const API = 'http://localhost:3000/api';
const PASSWORD = 'prueba-aislamiento-12345';
const sufijo = `${Date.now()}`;

/* --- Credenciales de administrador, para poder limpiar ------------------- */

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

const appAdmin = iniciarAdmin({
  credential: cert({
    projectId: env.FIREBASE_PROJECT_ID,
    clientEmail: env.FIREBASE_CLIENT_EMAIL,
    privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
});

const authCliente = getAuth(iniciarCliente(configFirebase));

/* --- Utilidades ----------------------------------------------------------- */

let pasadas = 0;
let falladas = 0;

function comprobar(descripcion, condicion, detalle = '') {
  if (condicion) {
    console.log(`  OK     ${descripcion}`);
    pasadas += 1;
  } else {
    console.log(`  FALLA  ${descripcion}${detalle ? ` -> ${detalle}` : ''}`);
    falladas += 1;
  }
}

async function peticion(ruta, { metodo = 'GET', cuerpo = null, token = null } = {}) {
  const respuesta = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: {
      ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}),
  });
  return { estado: respuesta.status, datos: await respuesta.json().catch(() => null) };
}

/** Crea un usuario real y devuelve su token de sesion. */
async function crearUsuario(etiqueta) {
  // Sin espacios: un correo con espacio es invalido y el servidor lo rechaza.
  const email = `aislamiento-${etiqueta}-${sufijo}@drwoof.test`;

  const registro = await peticion('/auth/register', {
    metodo: 'POST',
    cuerpo: { email, password: PASSWORD, nombre: `Usuario ${etiqueta.toUpperCase()}` },
  });
  if (!registro.datos?.uid) {
    throw new Error(`No se pudo registrar ${etiqueta}: ${JSON.stringify(registro.datos)}`);
  }

  const credencial = await signInWithEmailAndPassword(authCliente, email, PASSWORD);
  return { uid: registro.datos.uid, email, token: await credencial.user.getIdToken() };
}

/** Borra los usuarios de prueba y todos sus documentos. */
async function limpiar(usuarios) {
  const db = getFirestore(appAdmin);
  const auth = getAuthAdmin(appAdmin);

  for (const usuario of usuarios) {
    if (!usuario?.uid) continue;

    for (const coleccion of ['mascotas', 'consultas']) {
      const documentos = await db.collection(coleccion).where('ownerId', '==', usuario.uid).get();
      await Promise.all(documentos.docs.map((d) => d.ref.delete()));
    }

    await db.collection('usuarios').doc(usuario.uid).delete().catch(() => {});
    await auth.deleteUser(usuario.uid).catch(() => {});
  }
}

/* --- La prueba ------------------------------------------------------------ */

const usuarios = [];

try {
  console.log(`Proyecto real: ${env.FIREBASE_PROJECT_ID}\n`);

  const a = await crearUsuario('a');
  const b = await crearUsuario('b');
  usuarios.push(a, b);
  console.log('  OK     dos usuarios creados en Firebase Auth real');
  pasadas += 1;

  // Cada uno registra una mascota y hace una consulta.
  const mascotaA = await peticion('/mascotas', {
    metodo: 'POST',
    token: a.token,
    cuerpo: { nombre: 'Perro de A', especie: 'perro', raza: '', edadMeses: null, antecedentes: '' },
  });
  const mascotaB = await peticion('/mascotas', {
    metodo: 'POST',
    token: b.token,
    cuerpo: { nombre: 'Gato de B', especie: 'gato', raza: '', edadMeses: null, antecedentes: '' },
  });

  const consultaB = await peticion('/consultas', {
    metodo: 'POST',
    token: b.token,
    cuerpo: {
      mascotaId: mascotaB.datos.id,
      sintomas: 'Lleva dos dias comiendo poco y esta algo decaido, sin otros sintomas.',
    },
  });

  comprobar('cada usuario pudo crear lo suyo', Boolean(mascotaA.datos?.id && consultaB.datos?.id));

  console.log('\n  El usuario A ataca los recursos del usuario B, con los ids exactos:\n');

  // 1. Leer la mascota de B conociendo su id
  const r1 = await peticion(`/mascotas/${mascotaB.datos.id}`, { token: a.token });
  comprobar('GET mascota de B -> 404', r1.estado === 404, `devolvio ${r1.estado}`);
  comprobar('y nunca 403 (un 403 confirmaria que existe)', r1.estado !== 403);

  // 2. Consultar usando la mascota de B
  const r2 = await peticion('/consultas', {
    metodo: 'POST',
    token: a.token,
    cuerpo: { mascotaId: mascotaB.datos.id, sintomas: 'Intento de consulta sobre mascota ajena.' },
  });
  comprobar('POST consulta con mascota de B -> 404', r2.estado === 404, `devolvio ${r2.estado}`);

  // 3. Historial filtrado por la mascota de B
  const r3 = await peticion(`/consultas?mascotaId=${mascotaB.datos.id}`, { token: a.token });
  comprobar('GET historial de la mascota de B -> 404', r3.estado === 404, `devolvio ${r3.estado}`);

  // 4. El listado de A no incluye nada de B
  const r4 = await peticion('/mascotas', { token: a.token });
  const idsA = (r4.datos?.mascotas ?? []).map((m) => m.id);
  comprobar('listado de mascotas de A no contiene la de B', !idsA.includes(mascotaB.datos.id));

  // 5. El historial global de A no incluye la consulta de B
  const r5 = await peticion('/consultas', { token: a.token });
  const idsConsultas = (r5.datos?.consultas ?? []).map((c) => c.id);
  comprobar(
    'historial global de A no contiene la consulta de B',
    !idsConsultas.includes(consultaB.datos.id)
  );

  // 6. Mandar el ownerId de B en el cuerpo no cambia al dueno
  const r6 = await peticion('/mascotas', {
    metodo: 'POST',
    token: a.token,
    cuerpo: {
      nombre: 'Intruso',
      especie: 'otro',
      raza: '',
      edadMeses: null,
      antecedentes: '',
      ownerId: b.uid,
    },
  });
  const listaB = await peticion('/mascotas', { token: b.token });
  const idsB = (listaB.datos?.mascotas ?? []).map((m) => m.id);
  comprobar(
    'ownerId enviado en el cuerpo se ignora: la mascota queda de A',
    Boolean(r6.datos?.id) && !idsB.includes(r6.datos.id)
  );

  // 7. Sin token no se llega a nada
  const r7 = await peticion(`/mascotas/${mascotaB.datos.id}`);
  comprobar('sin token -> 401', r7.estado === 401, `devolvio ${r7.estado}`);
} catch (error) {
  console.log(`\n  ERROR inesperado: ${error.message}`);
  falladas += 1;
} finally {
  console.log('\n  Limpiando usuarios y documentos de prueba…');
  await limpiar(usuarios);
  console.log('  Listo: produccion queda como estaba.');
}

console.log(`\nRESULTADO: ${pasadas} correctas, ${falladas} fallidas.`);
process.exit(falladas === 0 ? 0 : 1);
