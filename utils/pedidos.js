import Pedido from "../models/Pedido.js";
import Etiqueta from "../models/Etiqueta.js";

export async function siguienteCaja(pedido) {
  const usadas = await Etiqueta.find({ pedido: pedido.numero }).distinct("caja");

  for (let caja = 1; caja <= pedido.cajas; caja++) {
    if (!usadas.includes(caja)) {
      const esLaUltima = caja === pedido.cajas;
      const piezas = esLaUltima
        ? pedido.cantidad - pedido.piezasPorCaja * (pedido.cajas - 1)
        : pedido.piezasPorCaja;
      return { caja, piezas };
    }
  }

  return null;
}

export async function actualizarEstatus(numeroPedido) {
  const pedido = await Pedido.findOne({ numero: numeroPedido });
  if (!pedido) return;

  const hechas = await Etiqueta.countDocuments({ pedido: numeroPedido });

  if (hechas === 0) pedido.estatus = "no iniciado";
  else if (hechas < pedido.cajas) pedido.estatus = "progreso";
  else pedido.estatus = "terminado";

  await pedido.save();
}

export function leerFecha(valor) {
  if (!valor) return new Date();

  const partes = String(valor).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (partes) {
    const [, dia, mes, anio] = partes;
    return new Date(Number(anio), Number(mes) - 1, Number(dia), 12);
  }

  const fecha = new Date(valor);
  return isNaN(fecha) ? new Date() : fecha;
}
