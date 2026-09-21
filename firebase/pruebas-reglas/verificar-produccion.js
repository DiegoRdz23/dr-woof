/**
 * Verifica que las reglas publicadas en el proyecto REAL bloqueen al cliente.
 *
 * A diferencia de reglas.test.js, esto no usa el emulador: se conecta al
 * proyecto de produccion con la misma configuracion publica que usa el
 * navegador, e intenta leer Firestore directamente.
 *
 * El resultado que buscamos es un RECHAZO. Si logra leer, las reglas no
 * estan publicadas o estan mal.
 *
 * Es seguro: solo intenta leer, nunca escribe.
 *
 *     node verificar-produccion.js
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, collection, getDocs } from 'firebase/firestore';

const configPublica = {
  apiKey: 'AIzaSyB0aa1h0UAfDYrXPcOuoBY4L0Jjc1E6TP4',
  authDomain: 'dr-woof-9bd11.firebaseapp.com',
  projectId: 'dr-woof-9bd11',
};

const db = getFirestore(initializeApp(configPublica));

/** Corre un intento y reporta si fue bloqueado. Bloqueado = exito. */
async function intentar(descripcion, operacion) {
  try {
    await operacion();
    console.log(`  FALLA  ${descripcion} -> PERMITIDO (las reglas no protegen)`);
    return false;
  } catch (error) {
    const bloqueado =
      error?.code === 'permission-denied' || /permission|insufficient/i.test(error?.message ?? '');
    if (bloqueado) {
      console.log(`  OK     ${descripcion} -> bloqueado`);
      return true;
    }
    console.log(`  ?      ${descripcion} -> error inesperado: ${error?.code ?? error?.message}`);
    return false;
  }
}

console.log(`Proyecto real: ${configPublica.projectId}`);
console.log('Intentando acceder a Firestore como lo haria un navegador sin sesion:\n');

const resultados = [
  await intentar('leer usuarios/cualquiera', () => getDoc(doc(db, 'usuarios', 'cualquiera'))),
  await intentar('leer mascotas/cualquiera', () => getDoc(doc(db, 'mascotas', 'cualquiera'))),
  await intentar('leer consultas/cualquiera', () => getDoc(doc(db, 'consultas', 'cualquiera'))),
  await intentar('listar la coleccion mascotas', () => getDocs(collection(db, 'mascotas'))),
  await intentar('listar la coleccion usuarios', () => getDocs(collection(db, 'usuarios'))),
];

const todosBloqueados = resultados.every(Boolean);
console.log('');
console.log(
  todosBloqueados
    ? 'RESULTADO: las reglas publicadas bloquean todo acceso directo del cliente.'
    : 'RESULTADO: hay accesos permitidos. Revisar las reglas publicadas.'
);

process.exit(todosBloqueados ? 0 : 1);
