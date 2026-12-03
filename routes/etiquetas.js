import { Router } from "express";
import Etiqueta from "../models/Etiqueta.js";
import Pedido from "../models/Pedido.js";
import Bitacora from "../models/Bitacora.js";
import { soloRol } from "../middleware/auth.js";
import { siguienteCaja, actualizarEstatus } from "../utils/pedidos.js";

const router = Router();

function esDeHoy(fecha) {
  return new Date(fecha).toDateString() === new Date().toDateString();
}

function registrar(req, accion, etiqueta, detalle = "") {
  return Bitacora.create({
    accion,
    folio: etiqueta.folio,
    empleado: req.usuario.numero,
    empleadoNombre: `${req.usuario.nombre} ${req.usuario.apellido || ""}`.trim(),
    detalle,
  });
}

async function buscarEtiqueta(req, res) {
  const etiqueta = await Etiqueta.findById(req.params.id);
  if (!etiqueta) {
    res.status(404).json({ error: "Etiqueta no encontrada" });
    return null;
  }
  const esOperador = req.usuario.rol === "operador";
  if (esOperador && etiqueta.empleado !== req.usuario.numero) {
    res.status(403).json({ error: "Solo puedes modificar tus propias etiquetas" });
    return null;
  }
  return etiqueta;
}

router.get("/", async (req, res) => {
  const filtro = req.usuario.rol === "operador" ? { empleado: req.usuario.numero } : {};
  const etiquetas = await Etiqueta.find(filtro).sort({ folio: -1 });
  res.json(etiquetas);
});

router.get("/bitacora", soloRol("administrador"), async (req, res) => {
  const registros = await Bitacora.find().sort({ fecha: -1 });
  res.json(registros);
});

router.post("/", soloRol("operador"), async (req, res) => {
  const pedido = await Pedido.findOne({ numero: Number(req.body.pedido) });
  if (!pedido) return res.status(404).json({ error: "Pedido no encontrado" });

  const siguiente = await siguienteCaja(pedido);
  if (!siguiente) {
    return res.status(400).json({ error: "Este pedido ya tiene todas sus etiquetas" });
  }

  const ultima = await Etiqueta.findOne().sort({ folio: -1 });

  const etiqueta = await Etiqueta.create({
    folio: (ultima?.folio || 0) + 1,
    pedido: pedido.numero,
    cliente: pedido.cliente,
    producto: pedido.producto,
    caja: siguiente.caja,
    piezas: siguiente.piezas,
    empleado: req.usuario.numero,
    empleadoNombre: `${req.usuario.nombre} ${req.usuario.apellido || ""}`.trim(),
    turno: req.usuario.turno,
  });

  await actualizarEstatus(pedido.numero);
  res.status(201).json(etiqueta);
});

router.put("/:id", async (req, res) => {
  const etiqueta = await buscarEtiqueta(req, res);
  if (!etiqueta) return;

  const { pedido, cliente, producto } = req.body;
  const pedidoAnterior = etiqueta.pedido;
  const nuevoPedido = Number(pedido);

  if (!nuevoPedido || !cliente || !producto) {
    return res.status(400).json({ error: "Pedido, cliente y producto son obligatorios" });
  }

  if (nuevoPedido !== pedidoAnterior) {
    const existe = await Pedido.findOne({ numero: nuevoPedido });
    if (!existe) return res.status(400).json({ error: "Ese pedido no existe" });

    if (etiqueta.caja > existe.cajas) {
      return res.status(400).json({ error: `El pedido ${nuevoPedido} solo tiene ${existe.cajas} cajas` });
    }

    const repetida = await Etiqueta.findOne({ pedido: nuevoPedido, caja: etiqueta.caja });
    if (repetida) {
      return res.status(400).json({ error: `La caja ${etiqueta.caja} ya existe en el pedido ${nuevoPedido}` });
    }
  }

  const antes = `${etiqueta.pedido} / ${etiqueta.cliente} / ${etiqueta.producto}`;
  etiqueta.pedido = nuevoPedido;
  etiqueta.cliente = cliente;
  etiqueta.producto = producto;
  await etiqueta.save();

  await registrar(req, "editar", etiqueta, `Antes: ${antes}`);
  await actualizarEstatus(pedidoAnterior);
  await actualizarEstatus(nuevoPedido);

  res.json(etiqueta);
});

router.post("/:id/reimpresion", async (req, res) => {
  const etiqueta = await buscarEtiqueta(req, res);
  if (!etiqueta) return;

  await registrar(req, "reimprimir", etiqueta);
  res.status(204).end();
});

router.delete("/:id", soloRol("operador"), async (req, res) => {
  const etiqueta = await buscarEtiqueta(req, res);
  if (!etiqueta) return;

  if (!esDeHoy(etiqueta.fecha)) {
    return res.status(400).json({ error: "Solo puedes eliminar etiquetas de tu turno actual" });
  }

  await etiqueta.deleteOne();
  await registrar(req, "eliminar", etiqueta, `Pedido ${etiqueta.pedido}, caja ${etiqueta.caja}`);
  await actualizarEstatus(etiqueta.pedido);

  res.status(204).end();
});

export default router;
