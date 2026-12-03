import { Router } from "express";
import Pedido from "../models/Pedido.js";
import Etiqueta from "../models/Etiqueta.js";
import { soloRol } from "../middleware/auth.js";
import { siguienteCaja, leerFecha } from "../utils/pedidos.js";

const router = Router();

router.get("/", async (req, res) => {
  const pedidos = await Pedido.find().sort({ numero: 1 });

  const conteo = await Etiqueta.aggregate([{ $group: { _id: "$pedido", total: { $sum: 1 } } }]);
  const hechasPorPedido = {};
  conteo.forEach((fila) => (hechasPorPedido[fila._id] = fila.total));

  const respuesta = pedidos.map((pedido) => {
    const cajasHechas = hechasPorPedido[pedido.numero] || 0;
    return {
      ...pedido.toJSON(),
      cajasHechas,
      avance: Math.round((cajasHechas / pedido.cajas) * 100),
    };
  });

  res.json(respuesta);
});

router.get("/:id/siguiente", async (req, res) => {
  const pedido = await Pedido.findById(req.params.id);
  if (!pedido) return res.status(404).json({ error: "Pedido no encontrado" });

  const siguiente = await siguienteCaja(pedido);
  if (!siguiente) {
    return res.status(400).json({ error: "Este pedido ya tiene todas sus etiquetas" });
  }

  res.json(siguiente);
});

router.post("/importar", soloRol("administrador"), async (req, res) => {
  const filas = req.body.pedidos || [];
  const errores = [];
  let importados = 0;

  for (const [i, fila] of filas.entries()) {
    const renglon = i + 2;
    const numero = Number(fila.numero);
    const cantidad = Number(fila.cantidad);
    const piezasPorCaja = Number(fila.piezasPorCaja) || 50;

    if (!numero || !fila.cliente || !fila.producto || !(cantidad > 0)) {
      errores.push(`Renglón ${renglon}: faltan datos (pedido, cliente, producto o cantidad)`);
      continue;
    }

    const existe = await Pedido.findOne({ numero });
    if (existe) {
      errores.push(`Renglón ${renglon}: el pedido ${numero} ya existe`);
      continue;
    }

    await Pedido.create({
      numero,
      cliente: String(fila.cliente).trim(),
      producto: String(fila.producto).trim().toLowerCase(),
      cantidad,
      piezasPorCaja,
      cajas: Math.ceil(cantidad / piezasPorCaja),
      fecha: leerFecha(fila.fecha),
    });
    importados++;
  }

  res.json({ importados, errores });
});

router.delete("/:id", soloRol("administrador"), async (req, res) => {
  const pedido = await Pedido.findById(req.params.id);
  if (!pedido) return res.status(404).json({ error: "Pedido no encontrado" });

  if (pedido.estatus !== "no iniciado") {
    return res.status(400).json({ error: "Solo se pueden eliminar pedidos no iniciados" });
  }

  await pedido.deleteOne();
  res.status(204).end();
});

export default router;
