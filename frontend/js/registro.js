/**
 * Pantalla de registro e inicio de sesion.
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
import { iniciarSesion, ErrorSesion } from './auth.js';
import { prepararSesion } from './sesion.js';
import {
  conectarFormulario,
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

const titulo = document.getElementById('titulo');
const subtitulo = document.getElementById('subtitulo');
const grupoNombre = document.getElementById('grupo-nombre');
const grupoRepetida = document.getElementById('grupo-repetida');
const textoCambio = document.getElementById('texto-cambio');
const botonCambio = document.getElementById('cambiar-modo');

/**
 * 'registro' o 'sesion'.
 *
 * Se puede llegar directo al inicio de sesion con ?modo=sesion. Sirve para
 * enlazar desde otras pantallas a quien ya tiene cuenta, sin obligarlo a
 * cambiar de modo a mano.
 */
let modo =
  new URLSearchParams(window.location.search).get('modo') === 'sesion' ? 'sesion' : 'registro';

/* ==========================================================================
   Cambio de modo
   ========================================================================== */

const TEXTOS = {
  registro: {
    titulo: 'Crear cuenta',
    subtitulo: 'Con una cuenta guardamos el historial de consultas de cada mascota.',
    boton: 'Crear cuenta',
    ocupado: 'Creando cuenta…',
    cambio: '¿Ya tienes cuenta?',
    botonCambio: 'Iniciar sesión',
  },
  sesion: {
    titulo: 'Iniciar sesión',
    subtitulo: 'Entra para ver tus mascotas y su historial de consultas.',
    boton: 'Entrar',
    ocupado: 'Entrando…',
    cambio: '¿Todavía no tienes cuenta?',
    botonCambio: 'Crear una',
  },
};

function aplicarModo() {
  const t = TEXTOS[modo];
  const esRegistro = modo === 'registro';

  titulo.textContent = t.titulo;
  subtitulo.textContent = t.subtitulo;
  boton.textContent = t.boton;
  textoCambio.textContent = t.cambio;
  botonCambio.textContent = t.botonCambio;

  // Nombre y confirmacion solo hacen falta al crear la cuenta.
  grupoNombre.hidden = !esRegistro;
  grupoRepetida.hidden = !esRegistro;

  // `required` tiene que irse con el campo: si no, el navegador bloquea el
  // envio por un campo que ni se ve.
  document.getElementById('nombre').required = esRegistro;
  document.getElementById('passwordRepetida').required = esRegistro;
  document.getElementById('password').autocomplete = esRegistro
    ? 'new-password'
    : 'current-password';

  cintaError.hidden = true;
}

botonCambio.addEventListener('click', () => {
  modo = modo === 'registro' ? 'sesion' : 'registro';
  aplicarModo();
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
   Envio
   ========================================================================== */

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  cintaError.hidden = true;

  const { valido } = validarTodo();
  if (!valido) return; // conectarFormulario ya enfoco el primer campo con error

  const datos = Object.fromEntries(new FormData(formulario).entries());
  const email = datos.email.trim();
  const password = datos.password;

  marcarOcupado(true);

  try {
    if (modo === 'registro') {
      await registrar({ email, password, nombre: datos.nombre.trim() });
    }

    // Paso indispensable en AMBOS modos: sin esto no hay token y toda la
    // aplicacion se comporta como si nadie hubiera entrado.
    await iniciarSesion(email, password);

    window.location.href = 'perfil.html';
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
      window.location.href = 'sintomas.html';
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
  document.getElementById('ya-dentro-nombre').textContent =
    usuario.displayName || usuario.email || 'tu cuenta';
  document.getElementById('ya-dentro').hidden = false;

  formulario.hidden = true;
  titulo.textContent = 'Ya estás dentro';
  subtitulo.hidden = true;
}
