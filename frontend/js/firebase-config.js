/**
 * Configuracion publica de Firebase para el SDK cliente.
 *
 * ESTO NO ES UN SECRETO y por eso si va versionado en el repositorio.
 *
 * El `apiKey` de Firebase Web no es una contrasena: identifica al proyecto y
 * esta pensado para viajar dentro del codigo del navegador, donde cualquiera
 * puede leerlo. Quien protege los datos son las reglas de Firestore y Firebase
 * Auth, no el hecho de ocultar esta cadena.
 *
 * LO QUE SI ES SECRETO es la llave de la cuenta de servicio del backend
 * (FIREBASE_PRIVATE_KEY en backend/.env). Esa nunca entra al repositorio y
 * nunca se pega en un chat.
 */

export const configFirebase = {
  apiKey: 'AIzaSyB0aa1h0UAfDYrXPcOuoBY4L0Jjc1E6TP4',
  authDomain: 'dr-woof-9bd11.firebaseapp.com',
  projectId: 'dr-woof-9bd11',
};

/**
 * Version del SDK de Firebase que usa auth.js.
 *
 * Solo como referencia: la version real va escrita en la URL del import de
 * auth.js, porque un import estatico no admite variables. Si se actualiza
 * alla, hay que actualizarla aqui.
 */
export const VERSION_SDK = '12.0.0';
