/**
 * Grupos de chips seleccionables.
 *
 * Especie, etapa de vida, zonas, filtros del historial y duracion se eligen
 * con chips. Todos funcionan igual, asi que la logica vive en un solo lugar.
 *
 * El estado se guarda en aria-pressed de cada <button>. El CSS se pinta a
 * partir de ese atributo, asi lo que ve la persona y lo que anuncia el
 * lector de pantalla nunca se contradicen.
 *
 * Estructura esperada:
 *
 *     <div role="group" aria-label="Especie">
 *       <button type="button" class="chip" data-valor="perro" aria-pressed="true">Perro</button>
 *       <button type="button" class="chip" data-valor="gato" aria-pressed="false">Gato</button>
 *     </div>
 */

/**
 * Conecta un grupo de chips.
 *
 * @param {HTMLElement} grupo     contenedor de los botones
 * @param {object} opciones
 * @param {boolean} opciones.multiple    true si se pueden marcar varios
 * @param {boolean} opciones.obligatorio true si en un grupo de uno solo no
 *                                       se permite dejarlo vacio
 * @param {Function} opciones.alCambiar  recibe el valor nuevo
 * @returns {{ valor: Function, fijar: Function }}
 */
export function conectarGrupo(grupo, { multiple = false, obligatorio = true, alCambiar } = {}) {
  const botones = () => [...grupo.querySelectorAll('[data-valor]')];

  const valor = () => {
    const marcados = botones()
      .filter((boton) => boton.getAttribute('aria-pressed') === 'true')
      .map((boton) => boton.dataset.valor);
    return multiple ? marcados : (marcados[0] ?? '');
  };

  /** Marca exactamente los valores indicados (cadena o arreglo). */
  const fijar = (nuevo) => {
    const elegidos = new Set(Array.isArray(nuevo) ? nuevo : [nuevo]);
    for (const boton of botones()) {
      boton.setAttribute('aria-pressed', String(elegidos.has(boton.dataset.valor)));
    }
  };

  grupo.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-valor]');
    if (!boton || !grupo.contains(boton)) return;

    const estabaMarcado = boton.getAttribute('aria-pressed') === 'true';

    if (multiple) {
      boton.setAttribute('aria-pressed', String(!estabaMarcado));
    } else {
      // En un grupo de uno solo, volver a tocar el elegido no lo desmarca
      // si el grupo es obligatorio (no tiene sentido "ninguna especie").
      if (estabaMarcado && obligatorio) return;
      fijar(estabaMarcado ? [] : boton.dataset.valor);
    }

    alCambiar?.(valor());
  });

  return { valor, fijar };
}
