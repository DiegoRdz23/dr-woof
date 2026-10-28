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
  pintarCuenta(usuario);
  return usuario;
}

/** Nombre corto para mostrar: el nombre, o el correo antes de la arroba. */
export function nombreVisible(usuario) {
  if (!usuario) return '';
  return usuario.displayName || (usuario.email ?? '').split('@')[0];
}

/** Cierra la sesion, limpia lo simulado y vuelve a la portada. */
async function salir() {
  await cerrarSesion();
  // Se limpia lo simulado para no mezclar datos de ejemplo con los reales
  // en la siguiente sesion.
  try {
    sessionStorage.clear();
  } catch {
    // Modo privado del navegador: no es critico.
  }
  // Las pantallas de pages/ estan un nivel abajo de la portada.
  const enSubcarpeta = window.location.pathname.includes('/pages/');
  window.location.href = enSubcarpeta ? '../index.html' : 'index.html';
}

/**
 * Avatar de la cuenta en el encabezado de usuario registrado.
 *
 * Muestra la inicial de quien entro y, al tocarlo, un menu con su nombre y
 * "Cerrar sesion". Sin sesion (modo demostracion) dice "Entrar" y lleva al
 * inicio de sesion, para que nadie crea que esta dentro cuando no.
 */
function pintarCuenta(usuario) {
  const boton = document.querySelector('[data-cuenta]');
  const menu = document.querySelector('[data-menu-cuenta]');
  if (!boton) return;

  if (!usuario) {
    boton.textContent = '?';
    boton.setAttribute('aria-label', 'Sin sesión iniciada. Entrar');
    boton.addEventListener('click', () => {
      const enSubcarpeta = window.location.pathname.includes('/pages/');
      window.location.href = enSubcarpeta ? 'registro.html' : 'pages/registro.html';
    });
    return;
  }

  const nombre = nombreVisible(usuario);
  boton.textContent = nombre.charAt(0).toUpperCase() || '?';
  boton.setAttribute('aria-label', `Cuenta de ${nombre}`);
  if (!menu) return;

  boton.setAttribute('aria-expanded', 'false');
  boton.setAttribute('aria-controls', menu.id);
  menu.querySelector('[data-cuenta-nombre]').textContent = nombre;

  const alternar = (abrir) => {
    menu.hidden = !abrir;
    boton.setAttribute('aria-expanded', String(abrir));
  };

  boton.addEventListener('click', () => alternar(menu.hidden));
  menu.querySelector('[data-cerrar-sesion]').addEventListener('click', salir);

  // El menu se cierra con Escape o al hacer clic fuera, como cualquier menu.
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !menu.hidden) {
      alternar(false);
      boton.focus();
    }
  });
  document.addEventListener('click', (evento) => {
    if (!menu.hidden && !menu.contains(evento.target) && evento.target !== boton) {
      alternar(false);
    }
  });
}

/** true si hay sesion iniciada en este momento. */
export function haySesionIniciada() {
  return Boolean(usuarioActual());
}
