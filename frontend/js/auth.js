/**
 * Puente con Firebase Auth (SDK cliente).
 *
 * Este es el unico archivo del frontend que sabe que existe Firebase. El
 * resto de las pantallas hablan con api.js y nunca ven un token.
 *
 * REPARTO (plan, seccion 6.2.1) - hay dos SDK en juego y confundirlos es el
 * error mas facil de cometer:
 *
 *   REGISTRO       lo hace el BACKEND con firebase-admin, via
 *                  POST /api/auth/register. Devuelve { uid }, nunca un token.
 *   INICIO SESION  lo hace ESTE archivo con el SDK cliente. De aqui sale el
 *                  idToken.
 *   PETICIONES     api.js manda el idToken en Authorization: Bearer.
 *   CIERRE         cerrarSesion(), tambien SDK cliente.
 *
 * El backend no guarda sesion: es sin estado y solo verifica el token.
 */

// La version va fijada en la URL a proposito. Un import estatico no admite
// variables, y usar "latest" significaria que una actualizacion del SDK
// pueda romper el proyecto sin que nadie haya tocado nada.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js';

import { configFirebase } from './firebase-config.js';
import { configurarToken } from './api.js';

const app = initializeApp(configFirebase);
const auth = getAuth(app);

/**
 * Le entrega a api.js la forma de obtener el token.
 *
 * No se cachea el token a mano: getIdToken() ya lo refresca solo cuando esta
 * por vencer. Guardarlo en una variable propia produce el bug clasico de
 * mandar un token vencido y recibir 401 sin entender por que.
 */
configurarToken(async () => {
  const usuario = auth.currentUser;
  if (!usuario) return null;
  return usuario.getIdToken();
});

/* ==========================================================================
   Operaciones de sesion
   ========================================================================== */

/**
 * Traduce los codigos de error de Firebase a algo que una persona entienda.
 *
 * Los mensajes del SDK vienen en ingles y con formato tecnico
 * ("Firebase: Error (auth/invalid-credential)"). Mostrarlos tal cual no le
 * sirve a nadie.
 *
 * Nota: a proposito NO se distingue "el correo no existe" de "la contrasena
 * es incorrecta". Decirlo revelaria que ese correo si tiene cuenta aqui.
 */
function mensajeDeError(codigo) {
  switch (codigo) {
    case 'auth/invalid-email':
      return 'Ese correo no tiene un formato valido.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'El correo o la contrasena no coinciden.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera unos minutos antes de volver a probar.';
    case 'auth/network-request-failed':
      return 'No pudimos conectar. Revisa tu conexion e intenta de nuevo.';
    case 'auth/user-disabled':
      return 'Esta cuenta esta deshabilitada.';
    default:
      return 'No pudimos iniciar sesion. Intenta de nuevo.';
  }
}

/** Error de sesion con mensaje listo para mostrarse al usuario. */
export class ErrorSesion extends Error {
  constructor(codigo) {
    super(mensajeDeError(codigo));
    this.name = 'ErrorSesion';
    this.codigo = codigo;
  }
}

/**
 * Inicia sesion con correo y contrasena.
 * @returns {Promise<{uid: string, email: string}>}
 */
export async function iniciarSesion(email, password) {
  try {
    const credencial = await signInWithEmailAndPassword(auth, email, password);
    return { uid: credencial.user.uid, email: credencial.user.email };
  } catch (error) {
    throw new ErrorSesion(error?.code);
  }
}

/**
 * Envia el correo de recuperacion de contrasena de Firebase.
 *
 * Si el correo no tiene cuenta, Firebase puede responder con error; aqui se
 * trata igual que un exito. La pantalla siempre dice "si el correo tiene
 * cuenta, te enviamos un enlace", para no revelar que correos estan
 * registrados. Solo se avisa de errores que no dicen nada sobre la cuenta:
 * formato invalido, red caida o demasiados intentos.
 */
export async function enviarRecuperacion(email) {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    const codigo = error?.code;
    if (
      codigo === 'auth/invalid-email' ||
      codigo === 'auth/network-request-failed' ||
      codigo === 'auth/too-many-requests'
    ) {
      throw new ErrorSesion(codigo);
    }
    // Cualquier otro caso (incluido "usuario no encontrado") se calla.
  }
}

/** Cierra la sesion en el navegador. El backend no tiene nada que limpiar. */
export async function cerrarSesion() {
  await signOut(auth);
}

/** true si hay alguien con sesion iniciada en este momento. */
export function usuarioActual() {
  return auth.currentUser;
}

/**
 * Avisa cada vez que cambia el estado de sesion.
 *
 * Se dispara tambien al cargar la pagina, cuando el SDK termina de restaurar
 * la sesion guardada. Por eso las pantallas protegidas deben esperar a este
 * evento antes de decidir que el usuario no tiene sesion: si redirigen antes,
 * expulsan a alguien que si estaba dentro.
 */
export function alCambiarSesion(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Espera a que el SDK resuelva el estado inicial de sesion.
 * @returns {Promise<object|null>} el usuario, o null si no hay sesion
 */
export function esperarSesion() {
  return new Promise((resolver) => {
    const cancelar = onAuthStateChanged(auth, (usuario) => {
      cancelar();
      resolver(usuario);
    });
  });
}
