import { ErrorApi } from '../middleware/error.js';

const UNA_HORA_MS = 60 * 60 * 1000;
const consultasPorUsuario = new Map();

function obtenerLimite() {
  const configurado = Number.parseInt(process.env.LLM_CONSULTAS_POR_HORA ?? '20', 10);
  return Number.isInteger(configurado) && configurado > 0 ? configurado : 20;
}

export function consumirConsulta(uid, ahora = Date.now()) {
  const inicioVentana = ahora - UNA_HORA_MS;
  const recientes = (consultasPorUsuario.get(uid) ?? []).filter(
    (marcaDeTiempo) => marcaDeTiempo > inicioVentana
  );

  if (recientes.length >= obtenerLimite()) {
    consultasPorUsuario.set(uid, recientes);
    throw new ErrorApi('LIMITE_EXCEDIDO');
  }

  recientes.push(ahora);
  consultasPorUsuario.set(uid, recientes);
}

export function reiniciarLimites() {
  consultasPorUsuario.clear();
}
