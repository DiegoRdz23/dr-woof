/**
 * Pantalla de registro.
 *
 * Valida en el navegador y llama a POST /api/auth/register. Mientras el
 * backend no pueda atender esa ruta, continua el recorrido con datos
 * simulados para poder probar el flujo completo (T5a).
 *
 * Recordatorio: esta validacion es para la experiencia del usuario, no para
 * la seguridad. El servidor vuelve a validar todo (plan, seccion 6.2).
 */

import { registrar, interpretarError } from './api.js';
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

const validarTodo = conectarFormulario(formulario, {
  nombre: validarNombre,
  email: validarEmail,
  password: validarPassword,
  // El segundo argumento trae todos los valores del formulario, para poder
  // comparar contra la primera contrasena.
  passwordRepetida: (valor, valores) => validarPasswordRepetida(valor, valores.password),
});

function mostrarErrorServidor(mensaje) {
  cintaErrorTexto.textContent = mensaje;
  cintaError.hidden = false;
  cintaError.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function ocultarErrorServidor() {
  cintaError.hidden = true;
}

/** Bloquea el boton mientras la peticion esta en curso. */
function marcarOcupado(ocupado) {
  boton.disabled = ocupado;
  boton.setAttribute('aria-busy', String(ocupado));
  // Se cambia el TEXTO, no solo un girito: un lector de pantalla anuncia el
  // texto, la animacion no le dice nada.
  boton.textContent = ocupado ? 'Creando cuenta…' : 'Crear cuenta';
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  ocultarErrorServidor();

  const { valido } = validarTodo();
  if (!valido) return; // conectarFormulario ya enfoco el primer campo con error

  const datos = Object.fromEntries(new FormData(formulario).entries());
  marcarOcupado(true);

  try {
    const respuesta = await registrar({
      email: datos.email.trim(),
      password: datos.password,
      nombre: datos.nombre.trim(),
    });

    guardar('uid', respuesta.uid);
    guardar('nombre', datos.nombre.trim());
    window.location.href = 'perfil.html';
  } catch (error) {
    if (await backendNoListo(error)) {
      // El backend aun no atiende esta ruta. Se continua el recorrido con
      // datos simulados para poder probar el flujo de punta a punta.
      guardar('nombre', datos.nombre.trim());
      guardar('simulado', true);
      window.location.href = 'sintomas.html';
      return;
    }

    const { mensaje } = interpretarError(error);
    mostrarErrorServidor(mensaje);
    marcarOcupado(false);
  }
});
