/**
 * Pantalla de sintomas.
 *
 * Carga las mascotas del usuario, valida la descripcion y pide la orientacion
 * al backend. Mientras el backend no pueda atender esas rutas, usa datos
 * simulados (ver simulacion.js).
 */

import { listarMascotas, crearConsulta, interpretarError } from './api.js';
import { prepararSesion } from './sesion.js';
import { conectarFormulario, validarSintomas, validarObligatorio, LIMITES } from './validaciones.js';
import {
  conRespaldo,
  backendNoListo,
  guardar,
  leer,
  MASCOTAS_EJEMPLO,
  consultaEjemplo,
} from './simulacion.js';

const formulario = document.getElementById('form-sintomas');
const selector = document.getElementById('mascotaId');
const areaSintomas = document.getElementById('sintomas');
const contador = document.getElementById('contador');
const boton = document.getElementById('enviar');
const cintaError = document.getElementById('error-servidor');
const cintaErrorTexto = document.getElementById('error-servidor-texto');

const validarTodo = conectarFormulario(formulario, {
  mascotaId: (valor) => validarObligatorio(valor, 'La mascota'),
  sintomas: validarSintomas,
});

/* --- Carga de mascotas ---------------------------------------------------- */

/** Etiqueta legible: "Canela · perro". La especie ayuda a distinguir tocayos. */
function etiquetaMascota(mascota) {
  return `${mascota.nombre} · ${mascota.especie}`;
}

/**
 * Construye una opcion del selector.
 *
 * Se usa createElement y textContent, NO innerHTML con plantillas: el nombre
 * de la mascota lo escribe el usuario, y si alguien registrara una mascota
 * llamada `"><script>...` una plantilla lo inyectaria como HTML. Con
 * textContent el navegador lo trata siempre como texto.
 */
function crearOpcion(valor, texto) {
  const opcion = document.createElement('option');
  opcion.value = valor;
  opcion.textContent = texto;
  return opcion;
}

/** Reemplaza el contenido del selector sin usar innerHTML. */
function llenarSelector(opciones) {
  selector.replaceChildren(...opciones);
}

async function cargarMascotas() {
  try {
    // Se lee la lista GUARDADA, no la fija: si el usuario acaba de registrar
    // una mascota en modo simulado, tiene que poder elegirla aqui. Usar
    // MASCOTAS_EJEMPLO directo hacia que su mascota no apareciera.
    const { datos } = await conRespaldo(
      async () => (await listarMascotas()).mascotas,
      leer('mascotas', MASCOTAS_EJEMPLO)
    );

    if (datos.length === 0) {
      llenarSelector([crearOpcion('', 'Todavía no tienes mascotas')]);
      selector.disabled = true;
      mostrarErrorServidor(
        'Registra primero a tu mascota para poder consultar. Ve a «Mis mascotas».'
      );
      return;
    }

    llenarSelector([
      crearOpcion('', 'Elige una…'),
      ...datos.map((m) => crearOpcion(m.id, etiquetaMascota(m))),
    ]);

    // Si solo hay una, se selecciona sola: un paso menos para alguien con prisa.
    if (datos.length === 1) selector.value = datos[0].id;
  } catch (error) {
    const { mensaje } = interpretarError(error);
    llenarSelector([crearOpcion('', 'No se pudieron cargar')]);
    mostrarErrorServidor(mensaje);
  }
}

/* --- Contador de caracteres ----------------------------------------------- */

function actualizarContador() {
  const largo = areaSintomas.value.trim().length;

  if (largo < LIMITES.sintomasMin) {
    contador.textContent = `${largo} de ${LIMITES.sintomasMin} caracteres mínimos`;
    contador.classList.add('campo__contador--corto');
  } else {
    contador.textContent = `${largo} de ${LIMITES.sintomasMax} caracteres`;
    contador.classList.remove('campo__contador--corto');
  }
}

areaSintomas.addEventListener('input', actualizarContador);

/* --- Envio ---------------------------------------------------------------- */

function mostrarErrorServidor(mensaje) {
  cintaErrorTexto.textContent = mensaje;
  cintaError.hidden = false;
}

function marcarOcupado(ocupado) {
  boton.disabled = ocupado;
  boton.setAttribute('aria-busy', String(ocupado));
  // La llamada al modelo tarda varios segundos. Decirlo evita que la persona
  // piense que no paso nada y vuelva a picarle.
  boton.textContent = ocupado ? 'Analizando síntomas…' : 'Obtener orientación';
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  cintaError.hidden = true;

  const { valido } = validarTodo();
  if (!valido) return;

  const datos = Object.fromEntries(new FormData(formulario).entries());
  const peticion = { mascotaId: datos.mascotaId, sintomas: datos.sintomas.trim() };

  marcarOcupado(true);

  try {
    const consulta = await crearConsulta(peticion);
    guardar('consulta', consulta);
    guardar('simulado', false);
    window.location.href = 'resultado.html';
  } catch (error) {
    if (await backendNoListo(error)) {
      guardar('consulta', consultaEjemplo(peticion));
      guardar('simulado', true);
      window.location.href = 'resultado.html';
      return;
    }

    const { mensaje } = interpretarError(error);
    mostrarErrorServidor(mensaje);
    marcarOcupado(false);
  }
});

// El await es indispensable: sin el, la peticion sale antes de que Firebase
// restaure la sesion, va sin token y el backend responde 401 a alguien que si
// habia iniciado sesion.
await prepararSesion();
await cargarMascotas();
actualizarContador();
