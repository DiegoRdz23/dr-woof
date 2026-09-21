/**
 * Pantalla de inicio.
 *
 * Por ahora solo comprueba la conexion con el backend. Cuando las rutas
 * dejen de responder 501, aqui se cargan tambien el resumen de mascotas y
 * la ultima consulta (plan, seccion 6.4, pantalla 6).
 */

import { consultarSalud, interpretarError } from './api.js';

const contenedor = document.getElementById('conexion');
const texto = document.getElementById('conexion-texto');

/**
 * Llama a GET /api/health y refleja el resultado en pantalla.
 *
 * Es el criterio de aceptacion de T4 y, en la practica, el primer aviso de
 * que algo esta mal: si esto falla, no vale la pena depurar las demas
 * pantallas hasta arreglarlo.
 */
async function comprobarConexion() {
  try {
    const salud = await consultarSalud();

    contenedor.classList.add('conexion--ok');
    texto.textContent = `Servidor conectado · v${salud.version}`;

    // Los servicios de Firebase y del modelo pueden estar apagados aunque
    // el servidor responda. Decirlo evita perseguir errores fantasma.
    const apagados = [];
    if (salud.servicios?.firebase?.startsWith('apagado')) apagados.push('Firebase');
    if (salud.servicios?.modelo === 'modo sin gasto') apagados.push('modelo (simulado)');

    if (apagados.length > 0) {
      texto.textContent += ` · sin ${apagados.join(' ni ')}`;
    }
  } catch (error) {
    const { mensaje } = interpretarError(error);
    contenedor.classList.add('conexion--falla');
    texto.textContent = mensaje;

    // El detalle tecnico va a la consola, no a la pantalla: al usuario no
    // le sirve y al equipo si.
    console.error('[inicio] Fallo la comprobacion de salud:', error);
  }
}

comprobarConexion();
