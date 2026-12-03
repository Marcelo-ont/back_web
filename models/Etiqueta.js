import mongoose from "mongoose";

const etiquetaSchema = new mongoose.Schema({
  folio: { type: Number, required: true, unique: true },
  pedido: { type: Number, required: true },
  cliente: { type: String, required: true },
  producto: { type: String, required: true },
  caja: { type: Number, required: true, min: 1 },
  piezas: { type: Number, required: true, min: 1 },
  fecha: { type: Date, default: Date.now },
  empleado: { type: Number, required: true },
  empleadoNombre: { type: String, required: true },
  turno: { type: String, required: true },
});

etiquetaSchema.index({ pedido: 1, caja: 1 }, { unique: true });

export default mongoose.model("Etiqueta", etiquetaSchema);
