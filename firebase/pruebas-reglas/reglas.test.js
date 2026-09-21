/**
 * Pruebas de las reglas de seguridad de Firestore.
 *
 * QUE DEMUESTRAN: que ningun cliente — ni anonimo, ni con sesion iniciada,
 * ni siquiera sobre sus propios datos — puede leer o escribir Firestore
 * directamente. El unico camino es el backend con firebase-admin.
 *
 * Son la evidencia del entregable 6 ("base de datos operativa con reglas de
 * seguridad") y de la actividad V del plan.
 *
 * REQUISITO: el emulador de Firestore debe estar corriendo. Desde la raiz
 * del repositorio, en PowerShell:
 *
 *     $env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot"
 *     $env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
 *     firebase emulators:start --project demo-drwoof --only firestore
 *
 * Y luego, en otra terminal:
 *
 *     cd firebase\pruebas-reglas
 *     npm install
 *     npm test
 *
 * El emulador exige JDK 21 o superior: corre sobre JVM.
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

import {
  initializeTestEnvironment,
  assertFails,
} from '@firebase/rules-unit-testing';

import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';

const UID_A = 'usuario-a';
const UID_B = 'usuario-b';

const entorno = await initializeTestEnvironment({
  projectId: 'demo-drwoof',
  firestore: {
    rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'),
    host: '127.0.0.1',
    port: 8080,
  },
});

/**
 * Siembra datos saltandose las reglas.
 *
 * withSecurityRulesDisabled simula lo que hace el backend con firebase-admin:
 * escribir sin pasar por las reglas. Sin esto no habria nada que intentar
 * leer, y las pruebas pasarian por la razon equivocada — porque el documento
 * no existe, no porque las reglas lo impidan.
 */
await entorno.withSecurityRulesDisabled(async (contexto) => {
  const db = contexto.firestore();
  await setDoc(doc(db, 'usuarios', UID_A), { nombre: 'Ana', email: 'a@test.com' });
  await setDoc(doc(db, 'usuarios', UID_B), { nombre: 'Beto', email: 'b@test.com' });
  await setDoc(doc(db, 'mascotas', 'mascota-de-a'), { ownerId: UID_A, nombre: 'Canela' });
  await setDoc(doc(db, 'mascotas', 'mascota-de-b'), { ownerId: UID_B, nombre: 'Michi' });
  await setDoc(doc(db, 'consultas', 'consulta-de-b'), { ownerId: UID_B, sintomas: 'no come' });
});

test.after(() => entorno.cleanup());

/* ==========================================================================
   El usuario A contra los datos del usuario B — el caso clasico
   ========================================================================== */

test('A no puede leer la mascota de B', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(getDoc(doc(db, 'mascotas', 'mascota-de-b')));
});

test('A no puede modificar la mascota de B', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(setDoc(doc(db, 'mascotas', 'mascota-de-b'), { nombre: 'robada' }));
});

test('A no puede borrar la mascota de B', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(deleteDoc(doc(db, 'mascotas', 'mascota-de-b')));
});

test('A no puede leer la consulta de B', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(getDoc(doc(db, 'consultas', 'consulta-de-b')));
});

test('A no puede leer el perfil de B', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(getDoc(doc(db, 'usuarios', UID_B)));
});

/* ==========================================================================
   Lo que hace distinta a esta arquitectura: A tampoco puede leer LO SUYO
   --------------------------------------------------------------------------
   Aqui es donde estas reglas se separan de las de un proyecto normal de
   Firebase. No basta con aislar usuarios entre si: el navegador no habla
   con Firestore, punto. Todo pasa por el backend.
   ========================================================================== */

test('A no puede leer su PROPIA mascota desde el navegador', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(getDoc(doc(db, 'mascotas', 'mascota-de-a')));
});

test('A no puede leer su PROPIO perfil desde el navegador', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(getDoc(doc(db, 'usuarios', UID_A)));
});

test('A no puede crear una mascota desde el navegador', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(setDoc(doc(db, 'mascotas', 'nueva'), { ownerId: UID_A, nombre: 'Rex' }));
});

/* ==========================================================================
   Sin sesion iniciada
   ========================================================================== */

test('un visitante anonimo no puede leer nada', async () => {
  const db = entorno.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, 'mascotas', 'mascota-de-a')));
});

test('un visitante anonimo no puede escribir nada', async () => {
  const db = entorno.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, 'mascotas', 'intruso'), { nombre: 'x' }));
});

/* ==========================================================================
   Listados completos: el intento mas goloso
   ========================================================================== */

test('nadie puede listar la coleccion completa de mascotas', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(getDocs(collection(db, 'mascotas')));
});

test('nadie puede listar la coleccion completa de usuarios', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(getDocs(collection(db, 'usuarios')));
});

/* ==========================================================================
   Una coleccion que todavia no existe tambien nace cerrada
   ========================================================================== */

test('una coleccion nueva tambien queda denegada', async () => {
  const db = entorno.authenticatedContext(UID_A).firestore();
  await assertFails(setDoc(doc(db, 'coleccion-futura', 'x'), { dato: 1 }));
  await assertFails(getDoc(doc(db, 'coleccion-futura', 'x')));
});

/* ==========================================================================
   Control: la siembra si funciono
   --------------------------------------------------------------------------
   Sin esta prueba, si la siembra fallara en silencio todas las de arriba
   pasarian porque los documentos no existen, no porque las reglas sirvan.
   ========================================================================== */

test('control: los datos sembrados si existen (leidos sin reglas)', async () => {
  await entorno.withSecurityRulesDisabled(async (contexto) => {
    const instantanea = await getDoc(doc(contexto.firestore(), 'mascotas', 'mascota-de-b'));
    assert.equal(instantanea.exists(), true, 'la siembra deberia haber creado mascota-de-b');
    assert.equal(instantanea.data().nombre, 'Michi');
  });
});
