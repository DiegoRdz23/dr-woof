/**
 * Validaciones de formulario.
 *
 * IMPORTANTE: esto valida en el navegador para darle buena experiencia al
 * usuario, no para proteger el sistema. Cualquiera puede llamar la API con
 * PowerShell y saltarse el formulario, asi que el backend vuelve a validar
 * TODO (plan, seccion 6.2). Si aqui se relaja una regla, hay que relajarla
 * alla tambien; si se endurece, igual.
 *
 * Cada funcion devuelve:
 *   { valido: true }
 *   { valido: false, mensaje: 'texto que ve el usuario' }
 */

/* ==========================================================================
   Limites. Tienen que coincidir con los del backend.
   ========================================================================== */

export const LIMITES = {
  passwordMin: 8,
  nombreMin: 2,
  nombreMax: 60,
  sintomasMin: 20,
  sintomasMax: 1000,
  edadMesesMax: 360, // 30 anios, mas que la vida de cualquier perro o gato
  razaMax: 60,
  antecedentesMax: 500,
};

export const ESPECIES = ['perro', 'gato', 'otro'];

const ok = { valido: true };
const falla = (mensaje) => ({ valido: false, mensaje });

/* ==========================================================================
   Validaciones por campo
   ========================================================================== */

/**
 * Correo electronico.
 *
 * Deliberadamente permisiva. Validar correos con expresion regular estricta
 * rechaza direcciones reales y raras pero validas; la comprobacion de verdad
 * la hace Firebase Auth al registrar.
 */
export function validarEmail(valor) {
  const texto = (valor ?? '').trim();

  if (!texto) return falla('Escribe tu correo.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(texto)) {
    return falla('Ese correo no parece valido. Revisa que tenga @ y un dominio.');
  }
  return ok;
}

/**
 * Contrasena.
 *
 * Solo longitud minima, como pide el plan. No se exigen mayusculas ni
 * simbolos a proposito: esas reglas empujan a la gente a contrasenas
 * predecibles del tipo "Password1!" y no suman seguridad real.
 */
export function validarPassword(valor) {
  const texto = valor ?? '';

  if (!texto) return falla('Escribe una contrasena.');
  if (texto.length < LIMITES.passwordMin) {
    return falla(`La contrasena necesita al menos ${LIMITES.passwordMin} caracteres.`);
  }
  return ok;
}

/** Confirmacion de contrasena. */
export function validarPasswordRepetida(valor, original) {
  if (!valor) return falla('Repite tu contrasena.');
  if (valor !== original) return falla('Las contrasenas no coinciden.');
  return ok;
}

/** Nombre de la persona. */
export function validarNombre(valor) {
  const texto = (valor ?? '').trim();

  if (!texto) return falla('Escribe tu nombre.');
  if (texto.length < LIMITES.nombreMin) return falla('Ese nombre es muy corto.');
  if (texto.length > LIMITES.nombreMax) {
    return falla(`El nombre no puede pasar de ${LIMITES.nombreMax} caracteres.`);
  }
  return ok;
}

/** Campo obligatorio generico. */
export function validarObligatorio(valor, etiqueta = 'Este campo') {
  const texto = typeof valor === 'string' ? valor.trim() : valor;
  if (texto === '' || texto === null || texto === undefined) {
    return falla(`${etiqueta} es obligatorio.`);
  }
  return ok;
}

/**
 * Descripcion de sintomas.
 *
 * El minimo de 20 caracteres no es capricho: con "vomita" el modelo no
 * tiene con que clasificar y la orientacion sale generica o equivocada.
 * En una app de triage, una respuesta generica es peor que ninguna.
 */
export function validarSintomas(valor) {
  const texto = (valor ?? '').trim();

  if (!texto) return falla('Describe lo que le pasa a tu mascota.');
  if (texto.length < LIMITES.sintomasMin) {
    const faltan = LIMITES.sintomasMin - texto.length;
    return falla(
      `Cuentanos un poco mas: faltan ${faltan} ${faltan === 1 ? 'caracter' : 'caracteres'}. ` +
        'Entre mas detalle, mejor la orientacion.'
    );
  }
  if (texto.length > LIMITES.sintomasMax) {
    return falla(`La descripcion no puede pasar de ${LIMITES.sintomasMax} caracteres.`);
  }
  return ok;
}

/** Nombre de la mascota. */
export function validarNombreMascota(valor) {
  const texto = (valor ?? '').trim();
  if (!texto) return falla('Escribe el nombre de tu mascota.');
  if (texto.length > LIMITES.nombreMax) {
    return falla(`El nombre no puede pasar de ${LIMITES.nombreMax} caracteres.`);
  }
  return ok;
}

/** Especie. Tiene que ser una de las tres del contrato. */
export function validarEspecie(valor) {
  if (!valor) return falla('Elige una especie.');
  if (!ESPECIES.includes(valor)) return falla('Elige una especie de la lista.');
  return ok;
}

/**
 * Raza. Opcional (contrato 6.7.3).
 *
 * Buena parte de las mascotas en Mexico son rescatadas y su dueno no sabe
 * la raza. Exigirla deja fuera del producto justo a esos usuarios.
 */
export function validarRaza(valor) {
  const texto = (valor ?? '').trim();
  if (!texto) return ok;
  if (texto.length > LIMITES.razaMax) {
    return falla(`La raza no puede pasar de ${LIMITES.razaMax} caracteres.`);
  }
  return ok;
}

/** Antecedentes medicos. Opcional (contrato 6.7.3). */
export function validarAntecedentes(valor) {
  const texto = (valor ?? '').trim();
  if (!texto) return ok;
  if (texto.length > LIMITES.antecedentesMax) {
    return falla(`Los antecedentes no pueden pasar de ${LIMITES.antecedentesMax} caracteres.`);
  }
  return ok;
}

/**
 * Edad en meses. Opcional: no todo el mundo sabe la edad de un rescatado.
 */
export function validarEdadMeses(valor) {
  if (valor === '' || valor === null || valor === undefined) return ok;

  const numero = Number(valor);
  if (!Number.isInteger(numero)) return falla('La edad debe ser un numero entero de meses.');
  if (numero < 0) return falla('La edad no puede ser negativa.');
  if (numero > LIMITES.edadMesesMax) {
    return falla(`Esa edad es demasiado alta. El maximo son ${LIMITES.edadMesesMax} meses.`);
  }
  return ok;
}

/**
 * Edad en anios, como la pide la pantalla de perfil. Opcional.
 *
 * Acepta medios anios (0.5 = 6 meses) para que los cachorros no queden
 * todos en "0". El backend guarda meses: la pantalla convierte con
 * aniosAMeses() y el limite coincide (30 anios = 360 meses).
 */
export function validarEdadAnios(valor) {
  if (valor === '' || valor === null || valor === undefined) return ok;

  const numero = Number(valor);
  if (!Number.isFinite(numero)) return falla('Escribe la edad con numeros, por ejemplo 3 o 0.5.');
  if (numero < 0) return falla('La edad no puede ser negativa.');
  if (numero * 12 > LIMITES.edadMesesMax) {
    return falla(`Esa edad es demasiado alta. El maximo son ${LIMITES.edadMesesMax / 12} años.`);
  }
  return ok;
}

/** Convierte anios (texto o numero) a meses enteros; vacio -> null. */
export function aniosAMeses(valor) {
  if (valor === '' || valor === null || valor === undefined) return null;
  return Math.round(Number(valor) * 12);
}

/** Convierte meses a anios con a lo mas un decimal; null -> ''. */
export function mesesAAnios(meses) {
  if (meses === null || meses === undefined || meses === '') return '';
  return String(Math.round((Number(meses) / 12) * 10) / 10);
}

/* ==========================================================================
   Enlace con el formulario
   ========================================================================== */

/**
 * Valida un formulario completo.
 *
 * @param {object} valores  { campo: valor }
 * @param {object} reglas   { campo: funcion validadora }
 * @returns {{ valido: boolean, errores: object }}
 */
export function validarFormulario(valores, reglas) {
  const errores = {};

  for (const [campo, validar] of Object.entries(reglas)) {
    const resultado = validar(valores[campo], valores);
    if (!resultado.valido) {
      errores[campo] = resultado.mensaje;
    }
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

/**
 * Pinta o limpia el error de un campo en el DOM.
 *
 * Usa aria-invalid y aria-describedby para que un lector de pantalla
 * anuncie el error. Marcar el borde en rojo solo no le sirve a nadie que
 * no lo vea.
 *
 * Espera esta estructura:
 *   <div class="campo" data-campo="email">
 *     <label class="campo__etiqueta" for="email">Correo</label>
 *     <input class="campo__control" id="email">
 *     <p class="campo__error" id="email-error" hidden></p>
 *   </div>
 */
export function mostrarError(nombreCampo, mensaje) {
  const contenedor = document.querySelector(`[data-campo="${nombreCampo}"]`);
  if (!contenedor) return;

  const control = contenedor.querySelector('.campo__control');
  const salidaError = contenedor.querySelector('.campo__error');

  if (mensaje) {
    contenedor.classList.add('campo--error');
    if (control) {
      control.setAttribute('aria-invalid', 'true');
      if (salidaError?.id) control.setAttribute('aria-describedby', salidaError.id);
    }
    if (salidaError) {
      salidaError.textContent = mensaje;
      salidaError.hidden = false;
    }
  } else {
    contenedor.classList.remove('campo--error');
    if (control) {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    }
    if (salidaError) {
      salidaError.textContent = '';
      salidaError.hidden = true;
    }
  }
}

/** Limpia todos los errores visibles del formulario. */
export function limpiarErrores(formulario) {
  formulario.querySelectorAll('[data-campo]').forEach((contenedor) => {
    mostrarError(contenedor.dataset.campo, null);
  });
}

/**
 * Conecta un formulario con sus reglas.
 *
 * Comportamiento pensado para no estorbar:
 * - No valida mientras la persona escribe por primera vez (molesta marcar
 *   en rojo un correo a medio escribir).
 * - Valida al salir del campo.
 * - Una vez que un campo ya fallo, si revalida al escribir, para que el
 *   error desaparezca en cuanto se corrige.
 *
 * @returns {Function} funcion que valida todo y devuelve { valido, errores }
 */
export function conectarFormulario(formulario, reglas) {
  const yaTocados = new Set();

  const leerValores = () => Object.fromEntries(new FormData(formulario).entries());

  const validarCampo = (campo) => {
    const resultado = reglas[campo](leerValores()[campo], leerValores());
    mostrarError(campo, resultado.valido ? null : resultado.mensaje);
    return resultado.valido;
  };

  for (const campo of Object.keys(reglas)) {
    const control = formulario.querySelector(`[name="${campo}"]`);
    if (!control) continue;

    control.addEventListener('blur', () => {
      yaTocados.add(campo);
      validarCampo(campo);
    });

    control.addEventListener('input', () => {
      if (yaTocados.has(campo)) validarCampo(campo);
    });
  }

  return () => {
    const { valido, errores } = validarFormulario(leerValores(), reglas);

    for (const campo of Object.keys(reglas)) {
      yaTocados.add(campo);
      mostrarError(campo, errores[campo] ?? null);
    }

    // Llevar el foco al primer campo con error: en celular, el error puede
    // quedar fuera de la pantalla y el usuario no entiende por que no pasa nada.
    if (!valido) {
      const primero = Object.keys(errores)[0];
      formulario.querySelector(`[name="${primero}"]`)?.focus();
    }

    return { valido, errores };
  };
}
