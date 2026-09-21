import { ErrorApi } from '../middleware/error.js';

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ESPECIES_VALIDAS = new Set(['perro', 'gato', 'otro']);

function exigirCadena(valor, campo) {
  if (typeof valor !== 'string') {
    throw new ErrorApi('DATOS_INVALIDOS', `El campo ${campo} debe ser texto.`);
  }

  return valor.trim();
}

export function validarEmail(email) {
  const emailLimpio = exigirCadena(email, 'email');

  if (!CORREO_VALIDO.test(emailLimpio)) {
    throw new ErrorApi('DATOS_INVALIDOS', 'El campo email debe tener un formato válido.');
  }

  return emailLimpio;
}

export function validarPassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    throw new ErrorApi(
      'DATOS_INVALIDOS',
      'El campo password debe tener al menos 8 caracteres.'
    );
  }

  // No se recorta porque los espacios pueden formar parte de una contraseña elegida por el usuario.
  return password;
}

export function validarNombre(nombre) {
  const nombreLimpio = exigirCadena(nombre, 'nombre');

  if (nombreLimpio.length < 2 || nombreLimpio.length > 60) {
    throw new ErrorApi(
      'DATOS_INVALIDOS',
      'El campo nombre debe tener entre 2 y 60 caracteres.'
    );
  }

  return nombreLimpio;
}

export function validarNombreMascota(nombre) {
  const nombreLimpio = exigirCadena(nombre, 'nombre');

  if (nombreLimpio.length < 1 || nombreLimpio.length > 60) {
    throw new ErrorApi(
      'DATOS_INVALIDOS',
      'El campo nombre debe tener entre 1 y 60 caracteres.'
    );
  }

  return nombreLimpio;
}

export function validarSintomas(sintomas) {
  const sintomasLimpios = exigirCadena(sintomas, 'sintomas');

  if (sintomasLimpios.length < 20 || sintomasLimpios.length > 1000) {
    throw new ErrorApi(
      'DATOS_INVALIDOS',
      'El campo sintomas debe tener entre 20 y 1000 caracteres.'
    );
  }

  return sintomasLimpios;
}

export function validarEdadMeses(edadMeses) {
  if (edadMeses === undefined || edadMeses === null || edadMeses === '') {
    return null;
  }

  if (!Number.isInteger(edadMeses) || edadMeses < 0 || edadMeses > 360) {
    throw new ErrorApi(
      'DATOS_INVALIDOS',
      'El campo edadMeses debe ser un número entero entre 0 y 360.'
    );
  }

  return edadMeses;
}

function validarCadenaOpcional(valor, campo, maximo) {
  if (valor === undefined || valor === null) return '';

  const valorLimpio = exigirCadena(valor, campo);
  if (valorLimpio.length > maximo) {
    throw new ErrorApi(
      'DATOS_INVALIDOS',
      `El campo ${campo} debe tener como máximo ${maximo} caracteres.`
    );
  }

  return valorLimpio;
}

export function validarRaza(raza) {
  return validarCadenaOpcional(raza, 'raza', 60);
}

export function validarAntecedentes(antecedentes) {
  return validarCadenaOpcional(antecedentes, 'antecedentes', 500);
}

export function validarEspecie(especie) {
  if (typeof especie !== 'string' || !ESPECIES_VALIDAS.has(especie)) {
    throw new ErrorApi(
      'DATOS_INVALIDOS',
      'El campo especie debe ser perro, gato u otro.'
    );
  }

  return especie;
}

export function validarRegistro({ email, password, nombre } = {}) {
  return {
    email: validarEmail(email),
    password: validarPassword(password),
    nombre: validarNombre(nombre),
  };
}

export function validarMascota({ nombre, especie, raza, edadMeses, antecedentes } = {}) {
  return {
    nombre: validarNombreMascota(nombre),
    especie: validarEspecie(especie),
    raza: validarRaza(raza),
    edadMeses: validarEdadMeses(edadMeses),
    antecedentes: validarAntecedentes(antecedentes),
  };
}
