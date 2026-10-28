/**
 * Ilustraciones de las mascotas (seccion 5 de la especificacion de interfaz).
 *
 * Viven aqui y no copiadas en cada HTML: son cinco dibujos que se repiten en
 * siete pantallas, y si alguien ajusta las orejas del perro tiene que pasar
 * en todos lados a la vez.
 *
 * USO: en el HTML basta con
 *
 *     <div class="ilustracion" data-ilustracion="perro"></div>
 *
 * y al importar este modulo se rellenan todos los elementos con ese atributo.
 *
 * Los colores van escritos en hexadecimal dentro del dibujo a proposito: son
 * parte de la ilustracion, no de la interfaz, y no cambian con el tema.
 *
 * SEGURIDAD: se usa innerHTML porque el contenido son cadenas CONSTANTES de
 * este archivo. Nunca se arma un SVG con datos del usuario.
 */

const SVG = {
  // Perro de frente (5.2). Los ojos llevan la clase "blink".
  perro: `
<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <ellipse cx="50" cy="88" rx="20" ry="42" fill="#A8652E" transform="rotate(14 50 88)"/>
  <ellipse cx="150" cy="88" rx="20" ry="42" fill="#A8652E" transform="rotate(-14 150 88)"/>
  <path d="M52 200 Q56 142 100 140 Q144 142 148 200Z" fill="#E3A15F"/>
  <ellipse cx="100" cy="178" rx="18" ry="30" fill="#F3D9B5"/>
  <ellipse cx="100" cy="84" rx="54" ry="52" fill="#E3A15F"/>
  <ellipse cx="100" cy="62" rx="11" ry="30" fill="#F3D9B5"/>
  <ellipse cx="100" cy="106" rx="30" ry="22" fill="#F6E4C8"/>
  <g class="blink"><circle cx="78" cy="80" r="6" fill="#1E1E1E"/><circle cx="122" cy="80" r="6" fill="#1E1E1E"/></g>
  <circle cx="80" cy="78" r="2" fill="#fff"/><circle cx="124" cy="78" r="2" fill="#fff"/>
  <circle cx="68" cy="100" r="8" fill="#F2A79B" opacity="0.6"/><circle cx="132" cy="100" r="8" fill="#F2A79B" opacity="0.6"/>
  <ellipse cx="100" cy="97" rx="9" ry="6.5" fill="#2A2A2A"/>
  <path d="M88 108 Q100 118 112 108" fill="none" stroke="#2A2A2A" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M95 112 Q100 128 105 112Z" fill="#EF7A86"/>
  <rect x="62" y="136" width="76" height="14" rx="6" fill="#0E6E7A"/>
  <circle cx="100" cy="156" r="8" fill="#5ED3C4"/>
</svg>`,

  // Gato de frente (5.3).
  gato: `
<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <path d="M60 200 Q62 136 100 132 Q138 136 140 200Z" fill="#858D96"/>
  <ellipse cx="100" cy="176" rx="20" ry="30" fill="#F2F2F2"/>
  <polygon points="48,72 58,18 92,48" fill="#858D96"/><polygon points="152,72 142,18 108,48" fill="#858D96"/>
  <polygon points="58,60 62,32 80,48" fill="#F4A9B4"/><polygon points="142,60 138,32 120,48" fill="#F4A9B4"/>
  <ellipse cx="100" cy="84" rx="54" ry="46" fill="#858D96"/>
  <path d="M92 44 L92 58 M100 42 L100 58 M108 44 L108 58" stroke="#6B727B" stroke-width="3" stroke-linecap="round"/>
  <g class="blink">
    <ellipse cx="78" cy="82" rx="9" ry="10" fill="#9BD36B"/><ellipse cx="122" cy="82" rx="9" ry="10" fill="#9BD36B"/>
    <ellipse cx="78" cy="83" rx="3" ry="7" fill="#1E1E1E"/><ellipse cx="122" cy="83" rx="3" ry="7" fill="#1E1E1E"/>
  </g>
  <ellipse cx="100" cy="104" rx="20" ry="13" fill="#F2F2F2"/>
  <path d="M95 97 L105 97 L100 103Z" fill="#F08A9B"/>
  <path d="M100 103 Q94 110 89 106 M100 103 Q106 110 111 106" fill="none" stroke="#2A2A2A" stroke-width="2" stroke-linecap="round"/>
  <path d="M78 102 L48 96 M78 107 L48 110 M122 102 L152 96 M122 107 L152 110" stroke="#2A2A2A" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
  <rect x="68" y="126" width="64" height="11" rx="5" fill="#E86A6A"/>
  <circle cx="100" cy="143" r="6" fill="#F2C14E"/>
</svg>`,

  // Perro de perfil para el mapa del cuerpo (5.4). La cola lleva "wag".
  perroPerfil: `
<svg viewBox="0 0 400 260" aria-hidden="true" focusable="false">
  <path class="wag" d="M118 116 Q74 92 84 44" fill="none" stroke="#E3A15F" stroke-width="16" stroke-linecap="round"/>
  <rect x="128" y="160" width="26" height="80" rx="13" fill="#CF8A4C"/>
  <rect x="258" y="160" width="26" height="80" rx="13" fill="#CF8A4C"/>
  <rect x="160" y="160" width="26" height="82" rx="13" fill="#E3A15F"/>
  <rect x="290" y="160" width="26" height="82" rx="13" fill="#E3A15F"/>
  <rect x="108" y="92" width="214" height="98" rx="49" fill="#E3A15F"/>
  <ellipse cx="215" cy="168" rx="70" ry="20" fill="#F3D9B5"/>
  <rect x="282" y="104" width="34" height="14" rx="6" fill="#0E6E7A" transform="rotate(-62 299 111)"/>
  <circle cx="322" cy="80" r="48" fill="#E3A15F"/>
  <ellipse cx="364" cy="98" rx="30" ry="21" fill="#F6E4C8"/>
  <ellipse cx="300" cy="90" rx="16" ry="34" fill="#A8652E"/>
  <ellipse cx="388" cy="90" rx="8" ry="6" fill="#2A2A2A"/>
  <circle class="blink" cx="336" cy="68" r="6" fill="#1E1E1E"/>
  <path d="M360 110 Q372 118 384 110" fill="none" stroke="#2A2A2A" stroke-width="2.5" stroke-linecap="round"/>
</svg>`,

  // Huella del logotipo (5.1). Toma el color del texto que la rodea.
  huella: `
<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <g fill="currentColor">
    <circle cx="6" cy="9" r="2.2"/><circle cx="10" cy="5.5" r="2.2"/>
    <circle cx="14" cy="5.5" r="2.2"/><circle cx="18" cy="9" r="2.2"/>
    <path d="M12 10.5c3 0 5.5 3.6 5.5 6 0 1.8-1.5 2.5-3 2.5-1 0-1.6-.5-2.5-.5s-1.5.5-2.5.5c-1.5 0-3-.7-3-2.5 0-2.4 2.5-6 5.5-6z"/>
  </g>
</svg>`,
};

/** true si existe una ilustracion con ese nombre. */
export function existeIlustracion(nombre) {
  return Object.hasOwn(SVG, nombre);
}

/**
 * Pone una ilustracion dentro de un elemento, reemplazando lo que tuviera.
 * Si el nombre no existe, deja el elemento vacio en vez de fallar.
 */
export function dibujar(elemento, nombre) {
  elemento.innerHTML = existeIlustracion(nombre) ? SVG[nombre] : '';
}

/** Rellena todos los [data-ilustracion] dentro de `raiz`. */
export function pintarIlustraciones(raiz = document) {
  raiz.querySelectorAll('[data-ilustracion]').forEach((elemento) => {
    dibujar(elemento, elemento.dataset.ilustracion);
  });
}

// Los modulos se ejecutan cuando el HTML ya esta completo, asi que se puede
// rellenar todo de una vez al importar.
pintarIlustraciones();
