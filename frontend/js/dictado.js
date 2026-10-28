/**
 * Dictado por voz para los campos de descripcion.
 *
 * Usa la Web Speech API, que solo existe en Chrome y Edge. Donde no existe,
 * el boton del microfono se queda oculto: mejor no mostrar un boton que no
 * hace nada.
 *
 * Lo dictado se AGREGA al campo, no se envia solo: la persona lo revisa
 * antes, porque el reconocimiento de voz se equivoca con nombres y razas.
 *
 * @param {HTMLButtonElement} boton  boton del microfono (con aria-pressed)
 * @param {HTMLInputElement|HTMLTextAreaElement} campo
 */
export function conectarDictado(boton, campo) {
  const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Reconocimiento || !boton) return;

  const reconocimiento = new Reconocimiento();
  reconocimiento.lang = 'es-MX';
  reconocimiento.interimResults = false;

  boton.hidden = false;
  boton.addEventListener('click', () => {
    if (boton.getAttribute('aria-pressed') === 'true') {
      reconocimiento.stop();
      return;
    }
    boton.setAttribute('aria-pressed', 'true');
    reconocimiento.start();
  });

  reconocimiento.addEventListener('result', (evento) => {
    const dictado = [...evento.results].map((resultado) => resultado[0].transcript).join(' ');
    campo.value = `${campo.value} ${dictado}`.trim();
    campo.focus();
  });

  // Termina solo al dejar de hablar, al detenerlo o si hubo error.
  reconocimiento.addEventListener('end', () => boton.setAttribute('aria-pressed', 'false'));
}
