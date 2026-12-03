import mongoose from "mongoose";

const pedidoSchema = new mongoose.Schema({
  numero: { type: Number, required: true, unique: true },
  cliente: { type: String, required: true },
  producto: { type: String, required: true },
  cantidad: { type: Number, required: true, min: 1 },
  piezasPorCaja: { type: Number, required: true, min: 1 },
  cajas: { type: Number, required: true },
  fecha: { type: Date, default: Date.now },
  estatus: {
    type: String,
    enum: ["no iniciado", "progreso", "terminado"],
    default: "no iniciado",
  },
});

export default mongoose.model("Pedido", pedidoSchema);
