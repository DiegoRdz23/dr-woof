/**
 * Arranque de sesion comun a todas las pantallas.
 *
 * POR QUE EXISTE: importar este modulo es lo que hace que `auth.js` se
 * ejecute y le entregue a `api.js` la forma de obtener el token. Sin eso,
 * `api.js` nunca manda el encabezado Authorization, el backend responde 401,
 * y la aplicacion se queda en modo simulado aunque el usuario si tenga
 * cuenta. Ese bug ya ocurrio una vez; este modulo existe para que no vuelva.
 *
 * Toda pantalla que hable con el backend debe:
 *
 *     import { prepararSesion } from './sesion.js';
 *     const usuario = await prepararSesion();
 */

import { esperarSesion, cerrarSesion, usuarioActual } from './auth.js';

/**
 * Espera a que Firebase resuelva el estado inicial y actualiza el encabezado.
 *
 * El `await` no es opcional. El SDK tarda unos milisegundos en restaurar la
 * sesion guardada; si la pantalla pide datos antes, `currentUser` todavia es
 * null, la peticion sale sin token y el backend responde 401 a alguien que si
 * habia iniciado sesion.
 *
 * @returns {Promise<object|null>} el usuario, o null si no hay sesion
 */
export async function prepararSesion() {
  const usuario = await esperarSesion();
  pintarEstadoSesion(usuario);
  return usuario;
}

/**
 * Cambia el enlace "Entrar" del encabezado por el nombre de quien entro.
 *
 * No es adorno: sin esta senal, alguien puede recorrer toda la aplicacion
 * creyendo que tiene sesion mientras ve datos de ejemplo. Fue exactamente
 * asi como se escondio el bug que motivo este modulo.
 */
function pintarEstadoSesion(usuario) {
  const enlace = document.querySelector('[data-enlace-sesion]');
  if (!enlace) return;

  if (!usuario) {
    enlace.textContent = 'Entrar';
    enlace.removeAttribute('data-sesion-iniciada');
    return;
  }

  // Se muestra la parte del correo antes de la arroba: es lo bastante
  // identificable sin publicar el correo completo en pantalla.
  const nombre = usuario.displayName || (usuario.email ?? '').split('@')[0];

  enlace.textContent = `Salir (${nombre})`;
  enlace.setAttribute('data-sesion-iniciada', 'true');
  enlace.href = '#';

  enlace.addEventListener(
    'click',
    async (evento) => {
      evento.preventDefault();
      await cerrarSesion();
      // Se limpia lo simulado para no mezclar datos de ejemplo con los reales
      // en la siguiente sesion.
      try {
        sessionStorage.clear();
      } catch {
        // Modo privado del navegador: no es critico.
      }
      // Las pantallas de pages/ estan un nivel abajo del inicio.
      const enSubcarpeta = window.location.pathname.includes('/pages/');
      window.location.href = enSubcarpeta ? '../index.html' : 'index.html';
    },
    { once: true }
  );
}

/** true si hay sesion iniciada en este momento. */
export function haySesionIniciada() {
  return Boolean(usuarioActual());
}
