import { ErrorApi } from '../middleware/error.js';

const UNA_HORA_MS = 60 * 60 * 1000;

/**
 * Marcas de tiempo de las consultas recientes, por clave.
 * Las claves son "uid:<uid>", "ip:<ip>" o "global:rapida".
 *
 * Vive en memoria: si el servidor se reinicia, las cuotas empiezan de cero.
 * Para un prototipo con un solo proceso es suficiente.
 */
const consultasPorClave = new Map();

function leerLimite(variable, porOmision) {
  const configurado = Number.parseInt(process.env[variable] ?? String(porOmision), 10);
  return Number.isInteger(configurado) && configurado > 0 ? configurado : porOmision;
}

/** Consultas de la ultima hora para esa clave, ya sin las vencidas. */
function recientesDe(clave, ahora) {
  const inicioVentana = ahora - UNA_HORA_MS;
  const recientes = (consultasPorClave.get(clave) ?? []).filter(
    (marcaDeTiempo) => marcaDeTiempo > inicioVentana
  );
  consultasPorClave.set(clave, recientes);
  return recientes;
}

/**
 * Revisa varias cuotas y, solo si TODAS tienen lugar, las consume juntas.
 * Asi una consulta rechazada por una cuota no gasta las demas.
 */
function consumirCuotas(cuotas, ahora) {
  const listas = cuotas.map(({ clave, limite }) => ({ limite, recientes: recientesDe(clave, ahora) }));

  if (listas.some(({ limite, recientes }) => recientes.length >= limite)) {
    throw new ErrorApi('LIMITE_EXCEDIDO');
  }

  for (const { recientes } of listas) recientes.push(ahora);
}

/** Consulta con cuenta: tope por usuario (LLM_CONSULTAS_POR_HORA, 20). */
export function consumirConsulta(uid, ahora = Date.now()) {
  consumirCuotas([{ clave: `uid:${uid}`, limite: leerLimite('LLM_CONSULTAS_POR_HORA', 20) }], ahora);
}

/**
 * Consulta rapida sin cuenta. Dos topes a la vez:
 *   - por IP (LLM_RAPIDAS_POR_IP_HORA, 5): frena a una sola persona.
 *   - global (LLM_RAPIDAS_GLOBAL_HORA, 100): frena a muchas IPs juntas.
 *     Es lo que protege el credito del proveedor de IA si alguien reparte
 *     las peticiones entre muchas direcciones.
 */
export function consumirConsultaRapida(ip, ahora = Date.now()) {
  consumirCuotas(
    [
      { clave: `ip:${ip}`, limite: leerLimite('LLM_RAPIDAS_POR_IP_HORA', 5) },
      { clave: 'global:rapida', limite: leerLimite('LLM_RAPIDAS_GLOBAL_HORA', 100) },
    ],
    ahora
  );
}

export function reiniciarLimites() {
  consultasPorClave.clear();
}
