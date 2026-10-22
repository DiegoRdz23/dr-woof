/**
 * Pantalla 1 · Registro e inicio de sesion (EDT 1.5.2.1).
 *
 * Un solo formulario con dos modos:
 *   - 'sesion'   (por omision): correo y contrasena.   Entrar -> 2 · Inicio
 *   - 'registro' (?modo=registro): ademas nombre y confirmacion.
 *                                   Crear -> 3 · Perfil, para dar de alta
 *                                   la primera mascota.
 *
 * FLUJO (plan, seccion 6.2.1) — hay dos SDK en juego y el orden importa:
 *
 *   CREAR CUENTA
 *     1. POST /api/auth/register -> el BACKEND crea el usuario con
 *        firebase-admin y el documento usuarios/{uid}. Devuelve { uid }.
 *     2. Inmediatamente despues, este archivo inicia sesion con el SDK
 *        CLIENTE. De ahi sale el idToken.
 *
 *   El paso 2 no es opcional. Sin el, el usuario queda creado pero sin
 *   sesion: api.js no manda token, el backend responde 401 y la aplicacion
 *   se queda en modo simulado mostrando mascotas de ejemplo. Eso ya paso.
 */

import { registrar, interpretarError } from './api.js';
import { iniciarSesion, enviarRecuperacion, ErrorSesion } from './auth.js';
import { prepararSesion, nombreVisible } from './sesion.js';
import {
  conectarFormulario,
  mostrarError,
  validarNombre,
  validarEmail,
  validarPassword,
  validarPasswordRepetida,
} from './validaciones.js';
import { backendNoListo, guardar } from './simulacion.js';

const formulario = document.getElementById('form-registro');
const boton = document.getElementById('enviar');
const cintaError = document.getElementById('error-servidor');
const cintaErrorTexto = document.getElementById('error-servidor-texto');
const avisoRecuperacion = document.getElementById('aviso-recuperacion');
const avisoRecuperacionTexto = document.getElementById('aviso-recuperacion-texto');

const titulo = document.getElementById('titulo');
const subtitulo = document.getElementById('subtitulo');
const grupoNombre = document.getElementById('grupo-nombre');
const grupoRepetida = document.getElementById('grupo-repetida');
const ayudaPassword = document.getElementById('ayuda-password');
const botonOlvide = document.getElementById('olvide');
const textoCambio = document.getElementById('texto-cambio');
const botonCambio = document.getElementById('cambiar-modo');

/**
 * 'sesion' o 'registro'.
 *
 * La portada enlaza con ?modo=registro desde "Crear cuenta gratis", para no
 * obligar a cambiar de modo a mano a quien llega a crear su cuenta.
 */
let modo =
  new URLSearchParams(window.location.search).get('modo') === 'registro' ? 'registro' : 'sesion';

/* ==========================================================================
   Cambio de modo
   ========================================================================== */

const TEXTOS = {
  sesion: {
    pestana: 'Iniciar sesión — Dr. Woof',
    titulo: 'Bienvenido de nuevo',
    subtitulo: 'Inicia sesión para hablar con Dr. Woof.',
    boton: 'Entrar →',
    ocupado: 'Entrando…',
    cambio: '¿Primera vez aquí?',
    botonCambio: 'Crear una cuenta gratis',
  },
  registro: {
    pestana: 'Crear cuenta — Dr. Woof',
    titulo: 'Crea tu cuenta',
    subtitulo: 'Lleva la cartilla de tus mascotas y su historial de consultas.',
    boton: 'Crear cuenta →',
    ocupado: 'Creando cuenta…',
    cambio: '¿Ya tienes cuenta?',
    botonCambio: 'Iniciar sesión',
  },
};

function aplicarModo() {
  const t = TEXTOS[modo];
  const esRegistro = modo === 'registro';

  document.title = t.pestana;
  titulo.textContent = t.titulo;
  subtitulo.textContent = t.subtitulo;
  boton.textContent = t.boton;
  textoCambio.textContent = t.cambio;
  botonCambio.textContent = t.botonCambio;

  // Nombre y confirmacion solo hacen falta al crear la cuenta; la ayuda de
  // longitud tambien. "Olvide mi contrasena" solo tiene sentido al entrar.
  grupoNombre.hidden = !esRegistro;
  grupoRepetida.hidden = !esRegistro;
  ayudaPassword.hidden = !esRegistro;
  botonOlvide.hidden = esRegistro;

  // `required` tiene que irse con el campo: si no, el navegador bloquea el
  // envio por un campo que ni se ve.
  document.getElementById('nombre').required = esRegistro;
  document.getElementById('passwordRepetida').required = esRegistro;
  document.getElementById('password').autocomplete = esRegistro
    ? 'new-password'
    : 'current-password';

  cintaError.hidden = true;
  avisoRecuperacion.hidden = true;
}

botonCambio.addEventListener('click', () => {
  modo = modo === 'registro' ? 'sesion' : 'registro';
  aplicarModo();
  // El foco va al primer campo visible para seguir escribiendo sin buscarlo.
  document.getElementById(modo === 'registro' ? 'nombre' : 'email').focus();
});

/* ==========================================================================
   Validacion
   ========================================================================== */

const validarTodo = conectarFormulario(formulario, {
  nombre: (valor) => (modo === 'registro' ? validarNombre(valor) : { valido: true }),
  email: validarEmail,
  password: validarPassword,
  passwordRepetida: (valor, valores) =>
    modo === 'registro' ? validarPasswordRepetida(valor, valores.password) : { valido: true },
});

/* ==========================================================================
   Estado
   ========================================================================== */

function mostrarErrorServidor(mensaje) {
  avisoRecuperacion.hidden = true;
  cintaErrorTexto.textContent = mensaje;
  cintaError.hidden = false;
  cintaError.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function marcarOcupado(ocupado) {
  boton.disabled = ocupado;
  boton.setAttribute('aria-busy', String(ocupado));
  // Se cambia el TEXTO, no solo un girito: un lector de pantalla anuncia el
  // texto, la animacion no le dice nada.
  boton.textContent = ocupado ? TEXTOS[modo].ocupado : TEXTOS[modo].boton;
}

/* ==========================================================================
   Recuperacion de contrasena
   ========================================================================== */

botonOlvide.addEventListener('click', async () => {
  cintaError.hidden = true;

  // Se usa el correo que ya escribio. Si no hay uno valido, se le pide ahi
  // mismo en vez de abrir otra pantalla.
  const email = formulario.elements.email.value.trim();
  const resultado = validarEmail(email);
  if (!resultado.valido) {
    mostrarError('email', 'Escribe tu correo arriba y vuelve a tocar "¿Olvidaste tu contraseña?".');
    formulario.elements.email.focus();
    return;
  }

  botonOlvide.disabled = true;
  try {
    await enviarRecuperacion(email);
    // El mismo mensaje exista o no la cuenta: no se revela quien esta
    // registrado.
    avisoRecuperacionTexto.textContent =
      `Si ${email} tiene cuenta, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.`;
    avisoRecuperacion.hidden = false;
  } catch (error) {
    mostrarErrorServidor(error instanceof ErrorSesion ? error.message : 'No pudimos enviar el correo. Intenta de nuevo.');
  } finally {
    botonOlvide.disabled = false;
  }
});

/* ==========================================================================
   Envio
   ========================================================================== */

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  cintaError.hidden = true;
  avisoRecuperacion.hidden = true;

  const { valido } = validarTodo();
  if (!valido) return; // conectarFormulario ya enfoco el primer campo con error

  const datos = Object.fromEntries(new FormData(formulario).entries());
  const email = datos.email.trim();
  const password = datos.password;
  const esRegistro = modo === 'registro';

  marcarOcupado(true);

  try {
    if (esRegistro) {
      await registrar({ email, password, nombre: datos.nombre.trim() });
    }

    // Paso indispensable en AMBOS modos: sin esto no hay token y toda la
    // aplicacion se comporta como si nadie hubiera entrado.
    await iniciarSesion(email, password);

    // Cuenta nueva: directo a dar de alta su primera mascota.
    window.location.href = esRegistro ? 'perfil.html?nueva=1' : 'inicio.html';
  } catch (error) {
    if (error instanceof ErrorSesion) {
      mostrarErrorServidor(error.message);
      marcarOcupado(false);
      return;
    }

    if (await backendNoListo(error)) {
      // El backend no atiende todavia: se continua el recorrido con datos
      // simulados para poder probar el flujo de punta a punta.
      guardar('nombre', (datos.nombre ?? '').trim());
      guardar('simulado', true);
      window.location.href = esRegistro ? 'perfil.html?nueva=1' : 'inicio.html';
      return;
    }

    const { mensaje } = interpretarError(error);
    mostrarErrorServidor(mensaje);
    marcarOcupado(false);
  }
});

/* ==========================================================================
   Arranque
   ========================================================================== */

aplicarModo();

const usuario = await prepararSesion();

// Si ya hay sesion se oculta el formulario completo. Mostrarle un formulario
// de inicio de sesion a alguien que ya entro no solo estorba: lo hace dudar
// de si de verdad esta dentro.
if (usuario) {
  document.getElementById('ya-dentro-nombre').textContent = nombreVisible(usuario) || 'tu cuenta';
  document.getElementById('ya-dentro').hidden = false;

  formulario.hidden = true;
  titulo.textContent = 'Ya estás dentro';
  subtitulo.hidden = true;
}
